# Brand assets + mockup adaptation

Implements the brand logo and favicon from `apps/frontend/public/`, and adapts the
frontend UI to the reference designs in `docs/mockups/`.

## Verification

| Check | Result |
| --- | --- |
| Backend integration tests | 21/21 pass |
| Browser UI checks | 17/17 pass |
| Canvas fit + calibrator accuracy | pass |
| End-to-end order through the restyled UI | pass |
| `next build` (dev and `NODE_ENV=production`) | clean |
| `eslint` | clean |

The end-to-end run places a real order through the redesigned checkout: it redirects to
the confirmation page, clears the cart, and decrements stock correctly (25 → 23 garments,
10 m → 7 m film). **No new dependencies were added.**

## Brand assets

- `app/icon.png` + `app/apple-icon.png` — the favicon, wired through the App Router icon
  convention so Next emits the tags automatically.
- **Removed `app/favicon.ico`.** It was the leftover Next.js default and took precedence
  over `icon.png`, so the brand icon would never have appeared in the tab. Recoverable
  from git if it was wanted.
- The square brand mark appears in the storefront header, footer and admin sidebar. The
  **full lockup** (`luminous_dtf_logo.png`) is used on the admin login screen, where there
  is room for it — at 36 px the lockup's own wordmark squashes illegibly, so pairing the
  mark with live text is both sharper and selectable.
- Root metadata now carries a proper title template, description, Open Graph block and
  `themeColor` (on the `viewport` export, which is where Next has wanted it since 14).

## Design system

All 11 mockups ship an identical Material-3 token set, transcribed verbatim into
`tailwind.config.ts` so the class names in our markup match the reference HTML and stay
checkable against it:

- **47 colour tokens** — `primary` `#ab3500`, `primary-container` `#ff6b35`, the full
  surface ramp (`surface-container-lowest` → `-highest`), `on-*` pairs, outline and error
  roles.
- **8 type styles** — `display-lg`, `display-lg-mobile`, `headline-md/sm`, `body-lg/md`,
  `label-bold/sm`, each with the mockups' line-height, tracking and weight.
- **Spacing and radii** — `margin-mobile` 20px, `margin-desktop` 64px, `gutter` 24px,
  `container-max` 1280px.

Note the mockups' `primary` (`#ab3500`) is a deeper burnt orange than the `#FF6B35` in
`DESIGN.md`; that value survives as `primary-container` and is used for accents, badges
and the hero highlight.

### Icons

The mockups render every icon with the Material Symbols webfont. That family is not
available through `next/font` in this Next version, and loading it from Google's CDN would
add an external request plus a ~100KB download for a few dozen glyphs. `components/Icon.tsx`
provides the same shapes as inline SVG — consistent with the inline-icon approach the
codebase already used.

## Screens adapted

**Storefront** — fixed blurred header with nav and cart badge; hero with status pill, split
headline and dual CTAs; three feature cards overlapping the hero; featured garments with
eyebrow and "View Catalog"; DTF gang-sheet section; four-column footer.

- **Shop** — full-bleed "Blank Canvas Collection" band, sticky sidebar with live search and
  category checkboxes, three-up product grid with hover "Customize" overlay and colour dots.
- **DTF Rolls** — spec-chip cards (width / price / stock / peel type), stock badges, live
  subtotal, add-to-cart with confirmation state.
- **Cart** — category pills ("Custom print" / "Raw material"), stepper controls, meters
  input, sticky order-summary card with production-time note.
- **Checkout** — shipping-details card with icon header, payment-method card (COD shown as
  a fixed selected state rather than a choice that does nothing), sticky summary.
- **Order confirmation** — large check mark, "ORDER RECEIVED!", order-number pill, and a
  "what happens next" timeline. The mockup lists line items; this page is reachable without
  auth, so showing order contents from the URL id would leak one customer's order to anyone
  with the link. The timeline conveys the same reassurance without the exposure.
- **Garment detail** — numbered "Select colour / size / upload" flow, swatches with
  out-of-stock overlays, estimated-total row.
- **Studio** — restyled dropzone and sticky action bar; the Konva logic is untouched.

**Admin** — sidebar shell with brand mark, grouped nav, "Exit to Store" and log out; top bar
with a storefront link (the page title lives in the content header, so it is not duplicated);
page headers with coloured eyebrows; stat cards (garments live, variants, out of stock; rolls
active, total stock, low-stock alerts); restyled tables with avatar initials, status pills and
icon pagination.

## Deliberate departures from the mockups

- **No user account chrome.** The mockups show a "My Orders" nav item, a profile avatar and a
  logged-in name. There is no customer authentication in this app, so shipping a fake signed-in
  user would be dishonest UI. Nav is Home / Custom Garments / DTF Rolls.
- **No invented commerce.** The mockups include "Bulk Discount Tiers", "Apply for Wholesale
  Account", "Download Pricing Sheet", sort-by and pagination controls, and badges like
  "Best Seller"/"New Color". None are backed by the API, so rather than add dead controls the
  DTF page keeps the real copy and the shop filters do real work (search and category both
  filter live).
- **Hero imagery** is a brand gradient. The mockups' photography is hosted on Google's CDN and
  is not in the repo; referencing those URLs would break the moment they expire.
- **Fabric-weight filter** is omitted — the `Garment` model has no such field.

## Other changes

- `lib/format.ts` — thousands separators for DZD amounts (the mockups show "2,500 DZD"; the
  app printed raw integers) and a meters formatter that trims trailing zeros.
- `next.config.ts` — `remotePatterns` now also accepts an **http** media host when it is
  localhost **and** `NODE_ENV !== "production"`. Production stays https-only. This makes a
  local R2/MinIO stub usable in development; without it `next/image` throws and takes the
  whole page down.

## Preserved from the previous round

Every fix from `FIXES.md` was re-verified after the restyle, specifically: the cart-badge
hydration guard, drawer focus trap and `inert` handling, the admin stuck-skeleton guard,
out-of-stock gating, phone-number normalisation, `aria-invalid` / `role="alert"` wiring,
stock enforcement and decrement, and the Konva fit/coordinate/opacity fixes.
