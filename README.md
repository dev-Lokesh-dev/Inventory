# Inventory Management System

Full-stack inventory management app.

**Stack:** React + TypeScript + Vite + Tailwind + Framer Motion (frontend) ·
Node.js + Express (backend) · MongoDB + Mongoose · JWT + bcrypt (auth)

## Build status

This is being built in phases. Progress so far:

- [x] **Phase 1 — Foundation**: project scaffold, MongoDB schema (User,
      Category, InventoryItem, DispatchRecord, UserSettings), full auth
      (signup, login, logout, change password), JWT middleware, protected
      routes, security middleware (helmet, CORS, rate limiting), default
      categories seeded on signup, glassmorphism UI shell.
- [x] **Phase 2 — Dashboard + Category management**: `/api/dashboard/summary`
      (total items, total categories, total stock, low-stock list, recent
      dispatches, category cards — all aggregated live from MongoDB, no mock
      data), full category CRUD (`/api/categories`) with a guard that blocks
      deleting a category that still holds inventory, category search bar,
      glassmorphism dashboard UI with animated stat cards and category grid.
- [x] **Phase 3 — Inventory**: full CRUD (`/api/inventory`), instant search
      (name, unit, and serial number all match), category filter, pagination,
      server-side sorting. Bulk import/export was skipped per your request.
      Also in this phase: fixed a bug where the dashboard's category count
      didn't update after adding a category (the fix generalizes — every
      mutation now re-fetches the summary from the server instead of
      patching local state by hand, so totals stay correct automatically as
      inventory grows too), and reworked the UI shell with a persistent
      sidebar (mobile: slide-out drawer) instead of a bare header.
- [x] **Phase 4 — Dispatch + dispatch history**: dispatch form (item, quantity,
      party name, bill number, dispatch date, checked by, notes) that
      atomically reduces stock and can never push it negative (uses a
      conditional `$inc` so there's no race window between checking and
      updating), permanent history (dispatch records are never edited or
      deleted — they're the audit trail) with filters for item, party, bill
      number, and date range, plus pagination.
- [x] **Phase 5 — Reports & export**: `/api/reports/pdf` generates a
      landscape, multi-page PDF (pdf-lib) with a company header, a summary
      block, the full inventory table, and the full dispatch history table,
      with accurate "Page X of Y" footers (pagination is computed in a
      deterministic plan-then-draw pass, not estimated, so the footer count
      is always right). `/api/reports/csv?type=inventory|dispatch` and
      `/api/reports/excel` (one workbook, two sheets) round out CSV/Excel
      export. Verified directly in this sandbox: generated a real PDF (5
      pages from 45 items + 30 dispatches), rasterized and visually
      inspected it, and confirmed the Excel file is a valid .xlsx.

  **Report filters** (added after initial Phase 5 delivery, per feedback):
  every export (PDF, CSV, Excel) now takes the same filter set — categories
  (multi-select, empty = all), quantity range, date range (applies to item
  updated-date and dispatch date), plus low-stock-only, party name, and bill
  number as extra filters. Category filters resolve through the item's
  category on the backend, then constrain dispatch rows by which items
  matched. The PDF summary block always states which filters were applied.
  Frontend: a slide-in filter drawer on the Reports page, applied filters
  persist across all four download buttons until reset.

  **Also this phase — full visual redesign.** Recolored the whole app away
  from the generic indigo/violet scheme to a warmer, more distinctive
  coral → amber → teal → magenta palette (see `tailwind.config.js`, the
  `brand.*` and `base.*` tokens) — because components reference those
  shared tokens rather than hardcoded colors, this one change recolors
  every page consistently. The Login/Signup pages are now a single combined
  page (`AuthPage.tsx`) with a split-screen branded panel and sliding
  Login/Signup tabs, matching the structure of the very first auth page
  built in this project, just restyled.

- [ ] Phase 6 — Settings + polish

**Follow-up fix:** the item picker dropdown on the Dispatch form (search and
select an item) had the same class of bug as the category dropdown — its
panel used the translucent `glass-card` background, meant for cards sitting
on the page, not for something that needs to sit *on top of* other fields.
That let the Party Name and Dispatch Date inputs bleed through and overlap
the dropdown's text, making both unreadable. Fixed by giving it the same
solid, opaque panel used by the category dropdown. Audited the rest of the
app for the same pattern (any `absolute`-positioned panel using `glass-card`)
and confirmed this was the only remaining instance.

## Settings (Company name + Low stock threshold) + PDF redesign

**What was actually missing:** there was no `/api/settings` endpoint at all
until now — `UserSettings` existed as a model since Phase 1, but nothing
read or wrote it. Added `GET/PUT /api/settings` and a real Settings page
(Company & Preferences card) so Company Name and Low Stock Threshold are
now genuinely editable and persist to MongoDB. The dashboard's low-stock
stat and the PDF's "Low Stock Items" count both already read
`lowStockThreshold` from `UserSettings` dynamically (built that way since
Phase 2's dashboard), so setting it here now actually takes effect
everywhere automatically — no other code needed to change. Same for company
name: `loadReportData` already pulled `settings.companyName` for the PDF
header, it just had no way to be set before now.

**On the "backend error" report:** I don't have your exact error text, so I
can't point to the specific line that failed for you. What I did instead:
re-tested the whole report pipeline end-to-end in this sandbox, including
the one code path I hadn't previously exercised (the category-filter
DB query that resolves category IDs to item IDs for the dispatch table) —
it's correct. If the PDF still fails after pulling this update, please run
`npm install` in `backend/` first (this update adds no new dependencies,
but if an earlier phase's `npm install` was skipped, `pdf-lib` or `exceljs`
being missing would cause exactly this symptom), then check the backend
terminal — every failure is logged there with a full stack trace — and
share that output so I can fix the exact cause instead of guessing.

**PDF redesign:** rebuilt the color scheme to match the app's actual brand
palette (teal for Inventory, coral for Dispatch History) instead of plain
navy/gray — colored top accent stripe, a proper summary card with a teal
accent border, colored table header underlines per section, and a colored
footer rule. Regenerated and visually inspected a 3-page test PDF (25 items,
15 dispatches) to confirm it renders correctly with the new palette.

## UI fix + polish pass (after Phase 5)

**Bug fix:** the category dropdown (Inventory filter, Add/Edit item form) was
using a native `<select>`. Native `<option>` styling is unreliable across
browsers — some ignore custom background/text colors entirely, which is why
the options looked washed out. Replaced it with a fully custom-rendered
dropdown (`components/ui/dropdown.tsx`) that renders its own option list, so
contrast is guaranteed and consistent everywhere, not just "hopefully
styled" by the browser.

**Polish pass:** cards now lift slightly on hover (`glass-card-interactive`),
page titles use a subtle gradient treatment, buttons have a touch more
tactile feedback (hover-lift, brighter borders), empty states got colored
icon badges instead of plain gray, and there's a custom on-brand scrollbar
instead of default OS chrome.

**Note on password reset:** per your instruction, no email/OTP service is
wired up, so there's no "forgot password" flow. Users change their password
from the dashboard while logged in. If you later add an email provider, a
proper reset-via-email flow can be layered on top of the same `User` model.

## Setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env:
#   MONGODB_URI   -> your MongoDB Atlas connection string
#   JWT_SECRET    -> generate with: openssl rand -hex 32
npm run dev
```

Runs on `http://localhost:5000`.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs on `http://localhost:5173` and proxies `/api` calls to the backend.

## Data isolation

Every document (`Category`, `InventoryItem`, `DispatchRecord`,
`UserSettings`) carries a `user` field and every query in later phases will
filter by `req.userId` (set by the `requireAuth` middleware from the JWT).
Nothing is shared across accounts.

## Data safety

- No destructive Mongo operations are used anywhere in the codebase
  (no `dropDatabase`, no collection drops). Mongoose creates
  collections/indexes on demand, which is non-destructive by nature.
- Dispatch history stores a denormalized snapshot of the item name so
  records remain readable even if an item is later renamed or deleted.
- Stock quantity is validated server-side to never go negative.
# Inventory
