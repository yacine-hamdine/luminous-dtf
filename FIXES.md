# Bug audit and fixes — `dev` branch

A full-repo audit of `luminous-dtf` (Express/Prisma API + Next.js 16 storefront and admin),
followed by fixes for every issue found. **52 bugs** are addressed across security,
correctness, data integrity, controller/state handling, UI/accessibility and canvas behaviour.

Every claim below was verified against a live stack: PostgreSQL 18 in Docker, the real API,
and the real UI driven in headless Chromium.

## Verification summary

| Check | Result |
| --- | --- |
| Backend integration tests (new) | 21/21 pass |
| Browser UI checks (new) | 17/17 pass |
| `tsc` (backend) | clean |
| `next build` (frontend) | clean |
| `eslint` (frontend) | clean |
| `npm audit` (backend, prod deps) | 0 vulnerabilities |

The repo previously had no test tooling — `build` was the only verification. Two suites were
added under `apps/backend/tests/` using the built-in `node:test` runner and the existing `tsx`
dev dependency, so **no new dependencies were introduced anywhere**.

```bash
# from apps/backend, against a throwaway database
DATABASE_URL=postgresql://…/luminous-dtf-test npm run test:db:setup
DATABASE_URL=postgresql://…/luminous-dtf-test npm test
```

---

## Critical — verified exploitable before the fix

### 1. No stock validation or decrement on orders
`orderController.createOrder` never checked or reduced inventory.

**Proven:** ordered 999,999 units of a 25-stock item → `201 Created`, stock still 25.

Fixed by aggregating quantity per product (the same variant across several lines is summed),
checking availability, then decrementing inside a `$transaction` using a guarded `updateMany`
(`where: { id, stock: { gte: qty } }`). If the row is consumed between read and write the
update matches 0 rows and the order aborts — race-free without explicit locking.
Cancelling an order now restocks; un-cancelling re-consumes.

*Regression test:* 10 concurrent orders of 2 against 10 stock → exactly 5 succeed, stock lands
on 0, never negative.

### 2. No rate limit on admin login
`POST /api/admin/login` had no throttling at all.

**Proven:** 12 rapid failed logins, all served.

Added `loginLimiter` (10 per 15 min), keyed on **IP + email** so an attacker cannot lock out a
legitimate admin by flooding a different account, with `skipSuccessfulRequests`. IPv6 is
normalised via `ipKeyGenerator` so a client cannot cycle addresses inside its own /64.

### 3. Stored XSS in the admin panel
`designImageUrl` / `previewImageUrl` / `mockupImageUrl` were `z.string().min(1)`.

**Proven:** stored `javascript:alert(1)`, which the admin order page renders as
`<a href={item.designImageUrl} download>`.

Now validated as absolute `http(s)` URLs, additionally pinned to the `R2_PUBLIC_URL` origin
(every image in this app comes from our own upload endpoint, and `next/image` only whitelists
that host anyway). The admin download link also got an `isSafeHref` guard as defence in depth
for rows written before this existed.

### 4. Integer overflow → 500 leaking source code
A large order overflowed the `INTEGER` `totalPrice` column.

**Proven:** returned HTTP 500 whose body contained the **absolute filesystem path and a
snippet of the failing Prisma query**.

Two fixes: per-line caps (quantity ≤ 500, meters ≤ 500, ≤ 50 lines) plus an explicit
`MAX_ORDER_TOTAL` guard returning a 400; and `errorHandler` now only echoes messages that are
explicitly marked safe or carry a 4xx status — everything else becomes
`Internal Server Error`, with the full error still logged server-side.

---

## Security (remaining)

5. **HTML injection into notification emails** — customer name/address/notes were interpolated
   raw into the HTML body. All variable content is now escaped.
6. **Upload MIME type was client-controlled** — `fileFilter` trusted `file.mimetype`, so a
   renamed HTML/SVG file passed. Now magic bytes are sniffed (PNG/JPEG/WebP/GIF); the stored
   extension is derived from the detected format, never from user input. **SVG is rejected** —
   it is an XML document that can carry `<script>` and would execute on the media origin.
7. **JWT algorithm not pinned** — now `algorithms: ['HS256']` with an issuer claim.
8. **No env validation** — a missing `JWT_SECRET` only failed at the first login, and a missing
   `FRONTEND_URL` made `cors()` emit `Access-Control-Allow-Origin: null`, silently breaking
   every browser call. `validateEnv()` now fails fast at boot and warns on partially configured
   R2/SMTP groups. *(Checked: the unset-`FRONTEND_URL` case emits `null`, not a `*` wildcard —
   a config gap, not an open-CORS hole.)*
9. **`trust proxy` was commented out** — behind a reverse proxy every request shared the
   proxy's IP, so one visitor could exhaust the rate limit for everyone. Now enabled.
10. **Unbounded string input** — length caps on all free-text order/garment/roll fields.
11. **User enumeration via login timing** — a missing account skipped bcrypt entirely. Now
    compared against a dummy hash so both paths take the same time.
12. **Password length** — capped at 72 bytes, which is where bcrypt silently truncates.
13. `x-powered-by` disabled; JSON body limit tightened from 5 MB to 1 MB (no endpoint posts
    large JSON — uploads are multipart).

## Data integrity & error contract

14. **Deletes destroyed order history** — `OrderItem`'s foreign keys are `ON DELETE SET NULL`,
    so deleting a garment or roll silently stripped the product reference from every past order.
    Garments/rolls that appear in orders are now **deactivated** instead; variants return 409.
15. **`notFound` was imported but never wired** — unknown `/api/*` returned Express' HTML error
    page, breaking the JSON `{ error }` contract. Now mounted.
16. **Order size never validated** — any string was persisted and sent to the workshop. Now
    checked against `garment.sizes`.
17. `errorHandler` had no `res.headersSent` guard.
18. Empty `PATCH` bodies performed no-op writes — now rejected.
19. **Non-deterministic variant order** *(found during verification)* — `include: { variants: true }`
    has no `orderBy`, and Postgres relocates updated rows. The storefront keys its default colour
    and catalogue thumbnail off `variants[0]`, so **the displayed default silently changed after
    every order**. Observed live: Black moved from first to last after a stock decrement. Now
    ordered by `colorName`.
20. Missing indexes on `OrderItem.orderId`, `garmentColorVariantId`, `dtfRollId`,
    `GarmentColorVariant.garmentId`, `Order(status, createdAt)` — added via migration.
21. Mail transport was built at import time from unvalidated env, producing `port: NaN`. Now
    lazy, returning `null` when SMTP is unconfigured.
22. No graceful shutdown — SIGTERM/SIGINT now drain the server and disconnect Prisma.

## Frontend state & controllers

23. **Admin orders stuck on the skeleton forever** — clicking the already-active filter set
    `loading = true` without changing an effect dependency, so the fetch never re-ran. Guarded,
    and `loading` is now cleared in a `finally` so a failed request can never strand it.
24. **`NaN` cart quantities** — `Math.max(1, Math.floor(NaN))` is `NaN`, which poisoned the
    quantity and the cart total. All cart mutations now go through finite-checked clamps.
25. **Duplicate cart IDs** — adding the same DTF roll twice reused `roll.id`, producing
    duplicate React keys and making remove/update hit both rows. Roll lines now merge.
26. **Stale form values** — `RollForm` was not keyed, so switching from editing roll A to roll B
    kept A's values (`defaultValues` only apply on mount). Now keyed.
27. **Wrong toast on create** — `editingRoll ? "updated" : "created"` was always truthy because
    a sentinel object was used for "new". Split into an explicit `creating` flag.
28. **Garment "Active" checkbox did nothing** — the value was collected but never sent, so
    unchecking it still created a live garment. Now sent (and accepted by the API schema).
29. **Colour picker and hex field drifted apart** — `colorHex` was registered on two inputs with
    the same name, so react-hook-form kept only one ref. Now a single watched value.
30. Unhandled promise rejections from `refresh()` after save/delete.
31. Toast `setTimeout`s were never cleared on unmount.
32. `...options` was spread *after* `headers` in both API clients, so any caller passing headers
    would silently drop the merged `Content-Type`/`Authorization`.
33. `uploadFile` had no network-error handling — a raw `TypeError` reached the UI.
34. `adminAuth.setToken`/`clearToken` had no SSR guard (`getToken` did).

## UI & accessibility

35. **Cart badge hydration mismatch** — SSR rendered 0 while the client rendered the persisted
    count. `useCartCount` now returns 0 until rehydration. *(Verified: no hydration error with a
    persisted cart, badge still reaches the correct value.)*
36. Empty cart rendered a `0` badge — now hidden.
37. **Mobile drawer** — no focus trap, no `aria-modal`, and every link stayed keyboard-focusable
    while closed. Added focus trap, focus restore, scroll lock, `aria-modal`, and `inert`.
38. **Phone placeholder contradicted validation** — it shows `06 12 34 56 78` but the regex
    rejected spaces. Separators are now stripped before validating.
39. Form errors were not associated with their inputs — added `aria-invalid`,
    `aria-describedby`, `role="alert"` on messages and `role="status"` on toasts.
40. **Out-of-stock items were still purchasable** — `Math.max(1, stock)` floored quantity at 1.
    Both the garment selector and roll card now block at zero.
41. Unknown order statuses rendered a blank pill (`Order.status` is a free-form column) — now
    falls back to a neutral pill showing the raw value.
42. Invalid dates rendered "Invalid Date" — now `—`.
43. Cart meters input clamped on every keystroke, making the field impossible to edit — now
    committed on blur/Enter.
44. Cart "Items" counted lines, not units.
45. Cart quantity was not capped by available stock.
46. Footer declared a 3-column grid for 2 children.

## Canvas (Konva)

47. **The uploaded preview baked in the editing chrome** — `stage.toDataURL()` captured the
    transformer handles and the dashed print-area guide into the image shown in the cart and
    sent to the workshop. Both are now hidden for the capture and restored in a `finally`.
48. **Large mockups were cropped** *(found during verification)* — Konva writes an inline
    `width` onto its container, which overrides the `w-full` class, so a mockup wider than its
    column rendered at full natural size and was clipped. **Measured live: a 1600px canvas inside
    an 888px wrapper, with the right-hand edge of the print-area guide invisible.** Seed data is
    600×800 so it never showed in dev, but real product photos are larger. Added a
    `useStageScale` hook that measures the container and scales the stage, keeping all geometry
    in natural-image coordinates. *(Verified at 1280px and 390px: canvas now fits, no overflow.)*
49. Because the stage is now scaled, pointer reads use `getRelativePointerPosition()` and the
    `dragBoundFunc`/`boundBoxFunc` limits are converted to screen space — those callbacks receive
    absolute coordinates. *(Verified: dragging 5%→55% of the displayed canvas yields
    `[29.8, 39.21, 300, 320]` against an expected `[30, 40, 300, 320]`.)*
50. **`fillOpacity` is not a Konva property** — it was ignored, so the print-area rectangle
    rendered as solid orange hiding the mockup underneath. Now `rgba(255,107,53,0.15)`.
    *(Confirmed by grepping the Konva source, and visually in a screenshot.)*
51. **DPI warning was computed once at upload** — scaling a small file up kept showing the
    original reassuring number. Now recomputed on every transform.
52. Other calibrator/studio fixes: the `saved` flag never reset so the print area could not be
    re-saved after adjusting; releasing the mouse outside the canvas left the draw state stuck;
    touch events were unsupported; rotation was ignored when clamping to the print area; design
    load errors failed silently; `<Stage pixelRatio>` is not a valid Stage prop (it only applies
    to `toDataURL`) — the export now uses a ratio that preserves natural resolution.

---

## Corrections to my own earlier analysis

Two things I initially flagged turned out **not** to be bugs, and I want them on record rather
than quietly dropped:

- **`error.tsx` using `retry`** — I expected `reset`. Next.js 16 renamed it; the bundled docs at
  `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/error.md` confirm
  `retry` is correct. The existing code was right.
- **Calibrator pointer coordinates** — I first claimed `offsetX/offsetY` were wrong because the
  stage was CSS-scaled. Measuring the real component showed the stage was *never* scaled
  (Konva's inline width wins), so both approaches agreed. The real defect was the cropping in
  #48 — which then genuinely required the coordinate change in #49.

## Notes for review

- Pinning the JWT issuer invalidates existing admin tokens: admins will be signed out once.
- `DELETE /api/garments/:id` and `/api/dtf-rolls/:id` now return **200 with `retired: true`**
  instead of 204 when the item appears in orders. The admin UI reflects this.
- `.env.example` documents three new optional vars: `ORDER_RATE_LIMIT`, `UPLOAD_RATE_LIMIT`,
  `LOGIN_RATE_LIMIT`.
- **Not changed, worth a look:** `GarmentCard` uses optimised `next/image` with no `onError`
  fallback, so an unreachable mockup leaves a broken card (the admin pages pass `unoptimized`).
  Making it degrade gracefully means converting a server component to a client one, which felt
  beyond a bug-fix pass.
- Admin JWTs still live in `localStorage`, which is XSS-reachable by design. Moving to an
  httpOnly cookie is a real improvement but a cross-cutting auth change, not a bug fix.
