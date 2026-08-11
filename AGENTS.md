# luminous-dtf

Direct-to-Film (DTF) printing service for the Algerian market (DZD pricing). Monorepo split into two self-contained npm apps under `apps/` — there is **no root package.json / npm workspace**; run every npm command from inside the app dir.

## apps/backend (Express + TypeScript API)

### Commands (run from `apps/backend`)
- `npm run dev` — tsx watch (hot reload)
- `npm run build` — `tsc`; **this is the only verification available** (no test/lint/format tooling exists)
- `npm start` — serve `dist`
- `npm run prisma:generate` — regenerate client (required after any schema change, and after a fresh clone where `src/generated/` is absent)
- `npm run prisma:migrate` — `prisma migrate dev`
- `npm run prisma:seed` — seed script; **not** run automatically by migrate

### Stack quirks you WILL get wrong without help
- **ESM**: package has `"type": "module"` and tsconfig uses `module: ES2022`. Every relative import **must use the `.js` extension** (`import app from './app.js'`). tsx and `node dist` both enforce this.
- **TypeScript is 7.0.2, the native (Go) compiler.** `moduleResolution: "node"`/`"node10"` is removed — do not add it; do not switch back to `module: "commonjs"` (it emits broken ESM). Keep `module: ES2022`.
- **Prisma is v7, not v6:**
  - Config lives in `prisma.config.ts` (env is **not** auto-loaded; the file imports `dotenv/config`). Do not reintroduce the deprecated `package.json#prisma` block.
  - Generator is `prisma-client` with explicit `output = "../src/generated/prisma"`, `moduleFormat = "esm"`.
  - The generated client is **gitignored** — import from `../generated/prisma/client.js`, never `@prisma/client`.
  - Prisma Client **requires a driver adapter**: `new PrismaClient({ adapter: new PrismaPg({ connectionString }) })`, wired once in `src/lib/prisma.ts` (global-cache singleton to survive tsx hot reload).
  - `DATABASE_URL` comes from `apps/backend/.env` (dotenv loads from cwd — run CLI commands from the app dir). Local PostgreSQL 18, DB `luminous-dtf`. Needs Node >= 20.19.

### Code flow & conventions
- Routes (`src/routes/`) → controllers (`src/controllers/`) → `prisma` singleton; zod validation lives in `src/validation/`.
- Controllers: `next(err)` for unexpected errors; the centralized 4-arg handler in `src/middleware/errorHandler.ts` logs and returns `{ error: <message> }` with `err.statusCode` or 500. `notFound.ts` catches unmatched `/api/*`.
- Auth: `POST /api/admin/login` (JWT via `src/lib/jwt.ts`, 7-day expiry, `JWT_SECRET`); protect routes with `src/middleware/requireAdmin.ts`, which sets `req.admin = { id, email }` (typed in `src/types/express.d.ts`).
- Seed creates one admin from `ADMIN_SEED_EMAIL`/`ADMIN_SEED_PASSWORD` (bcrypt) if absent; `.env` holds working dev credentials (`admin@luminous.dz`).
- Prices/amounts are integers (DZD); only `DTFRoll.stockMeters` is a `Float`.

## apps/frontend
Not started (empty directory).

## Design
`DESIGN.md` at repo root is the design-system spec (Inter, DZD-orange accents, spacing/token definitions) — follow it when building the frontend.