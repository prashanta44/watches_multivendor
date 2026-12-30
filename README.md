# Horae Collective

A multi-vendor, unisex luxury watch marketplace **prototype**. Five fictional independent ateliers sell sixteen watches (34–42 mm) through one storefront. The Main Admin and each Vendor work in fully isolated back-office workspaces.

Everything runs client-side: there is no backend, no real auth and no real payments. State persists in `localStorage`.

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # type-check + production bundle in dist/
npm run test:e2e     # Playwright: desktop 1440px + mobile 390px
```

Try the role switcher (top-right): **Guest → Demo Customer → Demo Vendor (pick an atelier) → Demo Main Admin**. Promo code: `HORAE10`.

---

## 1. Architecture

| Layer | Where | Notes |
| --- | --- | --- |
| Seed data | `src/data/seed.ts`, `types.ts` | 5 vendors, 16 watches, 3 orders. INR prices, mm sizes, lug-to-lug, movement, water resistance, straps, dials, stock |
| Store | `src/store/store.ts` | One immutable snapshot via `useSyncExternalStore`, persisted to `localStorage` (`horae:v1`) and synced across tabs with the `storage` event |
| RBAC guards | `store.ts` → `canManageWatch`, scoped selectors | Every mutating action checks the session. Vendor reads go through `selectScopedWatches` / `selectScopedOrders` |
| Router | `src/lib/router.ts` | Small hash router with its own store, so navigation can be flushed synchronously inside `document.startViewTransition` |
| Pricing | `src/lib/pricing.ts` | Groups the bag by vendor. Shipping is per atelier parcel (free from ₹50,000), GST is 18%, and the promo is 10% |
| Motion | `src/lib/motion.ts` | Theme iris, shared-element tagging, reveal, parallax, scroll progress, magnetic, fly-to-bag, focus trap |
| Media manifest | `src/data/media.ts` | 26 real photographs (Wikimedia Commons, open licences) with alt text, focal points, dimensions and credits. Each SKU has four angle slots (front, alt, movement, wrist), plus category, vendor, hero and section slots. `photoChain()` builds the fallback order |
| Photo | `src/components/Photo.tsx` | Aspect-ratio lock, lazy loading with async decode, `srcset` at 800/1600 w, focal `object-position`, a photo-to-photo fallback on `onError`, a `console.warn` in dev for every failed source, and a boot-time manifest check in dev |

### Role-isolation routing and state plan

```
App (root)
 ├─ session.role ∈ {guest, customer}  →  <Storefront/>  (header, 7 home sections, bag drawer, cursor)
 └─ session.role ∈ {admin, vendor}    →  <BackOffice/>  (own header + nav; storefront tree is NOT mounted)
```

* **Root switch, not an overlay.** `App.tsx` renders one of the two trees. No storefront chrome, bag drawer or custom cursor exists in the DOM while a back-office role is active. The E2E suite asserts this.
* **Route guards.** `/office/*` is reachable only by admin or vendor. Every other path is reachable only by guest or customer. `/orders` requires the customer role. Wrong-surface URLs redirect.
* **The vendor scope is enforced twice.** The UI reads through scoped selectors, so other vendors' rows are never handed to vendor components, and the actions reject cross-vendor writes. `upsertWatch` forces `vendorId = session.vendorId` for vendors.
* **Sub-orders.** Each order is split into one `SubOrder` per vendor with its own status. Vendors see and update only their own sub-orders, with other ateliers' lines removed. The admin can update any of them.
* **Sync.** Sold-out toggles, pausing a vendor and status changes write to the store and show up in the storefront and order history immediately, including in other open tabs.
* `BackOffice` is keyed on `role:vendorId`, so switching ateliers remounts it with clean local state.

### Home: seven sections, seven motion roles

| | Section | Component | Distinct animation |
| --- | --- | --- | --- |
| a | Interactive hero | `Hero` | Layered photo plate with lerped 3D pointer orbit (`useOrbit`), a specular highlight that follows the pointer, a periodic glass sweep, a depth shadow and parallax chips. The angle switcher (Front / 3/4 / Caseback / Strap) cross-fades photos. The headline reveals line by line with clip-path |
| b | Atelier drop rail | `VendorRail` | Pinned and scroll-scrubbed sideways. Scroll velocity drives `--vel`, which tilts and skews the cards before they settle back |
| c | Calibre + unisex sizing | `CaliberSizing` | Pinned in two phases. First, movement macros cross-fade through three stages with measured hotspots. Then scroll scrubs case size from 34 to 42 mm over a wrist photo, with estimated lug-to-lug, a fit verdict and nearby SKUs. The slider and wrist chips take over |
| d | Catalog | `Catalog` | Staggered entry, and a hover/focus crossfade from the front photo to an alternate angle |
| e | Heritage vs. Modern | `HeritageModern` | Pinned split screen: a clip-path curtain wipes Modern in to the centre line, an iris opens on a movement medallion, then the copy rises |
| f | Collector trust | `TrustStrip` | Count-up stats derived from store data, staggered pillars and a pausable atelier marquee |
| g | Footer | `Footer` | Minimal editorial type, underline-grow links and photo credits |

## 2. Theme tokens

Defined in `src/styles/tokens.css` as CSS variables on `[data-theme]`:

| Token | Day | Night |
| --- | --- | --- |
| `--bg` / `--surface` | sandstone `#efe7da` / ivory `#f8f3ea` | obsidian `#121110` / charcoal `#1c1a17` |
| `--ink` / `--ink-2` | charcoal `#23201d` / `#574f46` | cream `#f0e7d7` / `#c2b6a3` |
| `--accent` / `--accent-ink` | brushed brass `#a07d3f` / `#77591f` | warm gold `#d4a85c` / `#e2b973` |
| `--accent-2` | muted saffron `#c9822b` | copper `#c8774a` |
| `--glass`, `--glass-rim`, `--glass-shine` | frosted ivory | smoked bronze |

Text pairs target WCAG AA (4.5:1 or better) on their surfaces in both modes. Theme is applied before first paint by an inline script, so there is no flash.

**Theme switch:** `switchTheme()` runs `document.startViewTransition` and animates `clip-path: circle()` on `::view-transition-new(root)`, anchored at the toggle button's centre. Without View Transitions it falls back to a 400 ms colour cross-fade. With reduced motion the switch is instant.

## 3. Motion map

| Effect | Where | Technique | Reduced motion |
| --- | --- | --- | --- |
| Pointer orbit + specular | Hero | `useOrbit` lerps the pointer (ease 0.085) into `--rx/--ry/--px/--py/--gx/--gy`. Layers read them at different depths | flat plate, no sweep; off on touch too |
| Clip-path headline | Hero | Per-line `clip-path: inset()` plus inner `translateY`, staggered by `--d` | visible |
| Pinned drop rail + velocity tilt | `VendorRail` | Sticky; vertical scroll becomes horizontal `translate3d`. `createVelocity()` sets `--vel` for `rotateY`/`skewX` | native scroll-snap row, no tilt |
| Pinned calibre → sizing | `CaliberSizing` | Scroll progress `--p` picks the stage, then scrubs the mm value. The ring width animates with a spring curve | both panels static and usable |
| Curtain + iris | `HeritageModern` | `clip-path: inset()` and `circle()` computed from `--p` with CSS `clamp()` | static 50/50 split |
| Count-up + marquee | `TrustStrip` | `useCountUp` (IntersectionObserver plus cubic ease-out). CSS marquee pauses on hover | final numbers, wrapped list |
| Route curtain (Fiddle-style) | Router | `data-vt="route"`: the old page lifts and dims, the new page wipes up with `clip-path`, and the header (`view-transition-name: store-header`) swaps in place | plain swap |
| Drawer stagger | Bag | Panel slides in, then groups and footer rise with a stagger (`--i`) | instant |
| Staggered grid reveals | Catalog, rail, related | `IntersectionObserver` + `--stagger` delay | visible immediately |
| Active-pill tracking | Category pills | Indicator `transform`/`width` follows the active pill | instant |
| Shared-element morph | Card → detail | `view-transition-name: watch-hero` set on the clicked card, matching the gallery stage | plain swap |
| Fly-to-bag arc | Add to bag | WAAPI on a cloned photo along a sampled quadratic Bézier, then a bag bump | bump only |
| Magnetic CTAs | Hero, Add to bag | Pointer offset → `translate3d` (fine pointers only) | off |
| Glass sheen | `.glass`, `.glass-sheen` | Clipped `::after` gradient sweep on hover/focus | instant |
| Context cursor ("Orbit", "Atelier", "View", "Inspect") | Storefront only | Spring physics (stiffness 0.16, damping 0.72), with the ring stretched along velocity. Labels come from `[data-cursor]` and are tinted per context | no lag, no stretch |
| Photo inspect zoom | Detail gallery | `transform-origin` follows the pointer, scale 1.9 | off |
| Drawer / modal | Bag, dialogs | `transform` slide / pop | instant |

Only `transform`, `opacity` and `clip-path` are animated on the main paths. The cursor is disabled on touch and coarse pointers, over inputs, selects, textareas, drawers, modals and dialogs, and whenever `body[data-overlay]` is set. It is never mounted in the back-office: `App` renders the storefront or the office, never both.

## Photography

* **Real photos only.** No illustrated or procedural watch art remains, and E2E asserts there are no non-icon SVGs in `main`. Every image is a real photograph, self-hosted as WebP in `public/media/<key>-{800,1600}.webp` (never upscaled). The Wikimedia original is the remote fallback.
* **Fallback order** (`photoChain`): the vendor's own upload or URL, then the manifest photo locally, then remotely, then the category photo, then the global photo. Each failure logs `[media] Failed to load …` in dev. If every source fails, the aspect-locked frame stays in place (with `role="img"` and the alt text) instead of a broken-image icon.
* **Brand hygiene.** The ateliers are fictional, so photos showing real brand names are excluded, or have the dial mark blurred (`edited` in the manifest). Edited photos never fall back to the original remote file.
* **Honesty.** The photos are editorial stand-ins, not the listed SKUs. Dial and strap swatches change the product data, not the photo. The hero angles come from different real watches. Credits and licences (CC0, CC BY, CC BY-SA, with adaptations noted) are listed at `#/credits`, linked from the footer.

## 4. Accessibility and responsive

* Layouts are checked at 390 px, 768 px and 1440 px with zero horizontal overflow. E2E asserts `scrollWidth ≤ innerWidth`.
* Drawer and modals: `role="dialog"`, `aria-modal`, focus trap, **Esc** to close, focus restore, scroll lock, `inert` when closed.
* Back-office tables collapse into labelled cards below 860 px, with no inner horizontal scrolling.
* Icon-only buttons have `aria-label`s. Filters use `aria-pressed`. Gallery views use tabs. Swatches are radio buttons. Live regions announce counts and toasts.
* Prices and totals use tabular numerals.

## 5. File tree

```
index.html                    pre-paint theme script, fonts
playwright.config.ts          desktop 1440 + mobile 390 projects
tests/e2e.spec.ts             isolation, vendor scope, sold-out sync, checkout, focus trap,
                              zero broken images, hero angles, desktop orbit + cursor, reduced motion
public/media/                 26 photos × 800/1600 w WebP
src/
  main.tsx  App.tsx           root role switch + route guards
  data/      types.ts seed.ts media.ts (photo manifest)
  store/     store.ts         state, persistence, RBAC guards, actions, selectors
  lib/       router.ts motion.ts pricing.ts format.ts toast.ts
  components/
             common.tsx       Icon, ThemeToggle, RoleSwitcher, Modal, ConfirmDialog, Toasts, badges, swatches
             Photo.tsx        Photo / WatchPhoto / KeyPhoto, fallback chain, dev manifest check
  storefront/
             Storefront.tsx Header.tsx (+Footer) Hero.tsx VendorRail.tsx CaliberSizing.tsx
             HeritageModern.tsx TrustStrip.tsx Credits.tsx
             Catalog.tsx ProductDetail.tsx BagDrawer.tsx Checkout.tsx OrderHistory.tsx Cursor.tsx
  backoffice/
             BackOffice.tsx Overview.tsx WatchesTable.tsx WatchForm.tsx
             OrdersQueue.tsx VendorsDirectory.tsx metrics.ts
  styles/    tokens.css base.css store.css office.css
```

## 6. Production swap checklist

**Auth and RBAC**
- [ ] Replace the demo role switcher with real identity (Auth0, Clerk, Cognito or Supabase Auth) using httpOnly session cookies. Never keep JWTs in `localStorage`.
- [ ] Move every guard in `store.ts` to the server: `role` and `vendor_id` claims, row-level security (for example Postgres RLS `vendor_id = auth.vendor_id()`), and per-route policy middleware.
- [ ] Return scoped data from the API, so the vendor endpoint never serialises other vendors' rows. Client filtering is only a UX layer.
- [ ] Add audit logs for SKU edits, status changes, vendor pauses and data resets. Add MFA for admin and vendor accounts.

**Catalog and orders**
- [ ] Postgres tables: `vendors`, `products`, `variants` (strap × dial), `inventory`, `orders`, `sub_orders`, `order_lines`, `status_events`.
- [ ] Reserve inventory transactionally at checkout and release it on payment failure or timeout. Use idempotency keys on order creation.
- [ ] Publish status changes over webhooks or SSE so customers get live updates. Send notifications by email, SMS or WhatsApp.

**Payments and split payouts**
- [ ] **Razorpay Route** (India): create a linked account per vendor, collect the payment once, then create transfers per sub-order (`amount = subtotal − commission`), with holds until delivery or the return window ends.
- [ ] Or **Stripe Connect** (Express or Custom accounts): destination charges or separate charges and transfers per sub-order, with `application_fee_amount` set to the platform commission.
- [ ] Handle COD reconciliation, refunds and partial refunds per sub-order, GST invoices per vendor (GSTIN), and TCS under section 52 for marketplace operators.
- [ ] Verify payment webhook signatures server-side. Do not trust client-side success.

**Media**
- [ ] Replace data-URL uploads with signed direct uploads to S3, R2 or GCS. Serve through a CDN with an image service (Cloudinary, imgix, Vercel or Cloudflare Images): AVIF/WebP, responsive `srcset`, a blur placeholder, and an EXIF strip.
- [ ] Validate MIME type and size server-side, and run a malware scan. Keep the manifest photo as the fallback.
- [ ] Replace the editorial stand-ins with owned, cleared product photography of each SKU at every angle (front, 3/4, caseback, strap, wrist). Keep `media.ts` as the slot map, but point it at the CDN.
- [ ] Send the dev `[media]` warnings to telemetry (for example Sentry) in production, and add a CI check that every manifest key resolves.

**Quality and operations**
- [ ] Extend E2E (Playwright) to cover cross-browser runs (WebKit, Firefox), axe-core accessibility scans in both themes, visual regression at 390, 768 and 1440, and a reduced-motion project.
- [ ] Add unit tests for `pricing.ts`, the guards and selectors, and contract tests for the API.
- [ ] Add CI (lint, type-check, build, E2E on preview deploys), error tracking (Sentry), analytics and Web Vitals budgets.
- [ ] Add CSP and security headers, rate limiting, and bot protection on checkout and auth.
