# FOUND — RNSIT Campus Lost & Found

**FOUND** is a centralized, privacy-first lost-and-found management platform for **RNS Institute of Technology (RNSIT), Bengaluru**, featuring QR campus integrations, rule-based match suggestions, live duplicate report detection, sealed ownership verification, recovery analytics, and auditable two-step physical handovers.

---

## Visual Direction

* **Palette:** Deep Forest Ground (`#142620` / `#0E1D18`), Warm Cream Paper (`#F3EDE0` / `#FAF7F0`), Terracotta Coral (`#E78368` / `#D66B4F`), and Muted Sage (`#9AA896`).
* **Typography:** Four intentional editorial voices — continuous self-writing calligraphic **Pinyon Script** (`Found`), **Cormorant Garamond** (editorial display), **DM Sans** (UI clarity), and **JetBrains Mono** (item IDs, campus blocks, handover PINs).
* **Craft Rules:** Zero neon gradients, zero looping background videos (replaced with an animated `TopographicCanvas` contour backdrop), restrained ReactBits interactions (`CountUp`, `Magnet`, `BlurText`, `ClickSpark`, `SpotlightCard`), and WCAG AA/AAA button contrast (`#12231D` text on `#E78368` coral).

---

## Quick Start

```bash
npm install
npm run dev
```

### Installing React Bits Pro Components via Registry

`components.json` is pre-configured with `@reactbits-starter` and `@reactbits-pro` registries using `${REACTBITS_LICENSE_KEY}`. Upgraded local drop-in implementations of `ElasticLettering` (pointer-velocity fling & elastic neighborhood stretch) and `SmokeType` (vapor-wisp letter condensation) are included so the app builds immediately; to pull the official React Bits Pro registry sources with your license key:

1. Copy `.env.example` to `.env` and add your key:
   ```env
   REACTBITS_LICENSE_KEY=your_license_key_here
   ```
2. Install both components directly via the shadcn CLI:
   ```bash
   npx shadcn@latest add @reactbits-starter/elastic-lettering-tw
   npx shadcn@latest add @reactbits-starter/smoke-type-tw
   ```

---

## Optional Supabase PostgreSQL + Realtime Backend

By default, FOUND runs in zero-config `localStorage` fallback mode so local development and offline demos work out of the box. To enable live multi-device sync across phones and custodian laptops:

1. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in the **Supabase SQL Editor**.
2. Add your project credentials to `.env`:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key_here
   ```
3. Promote your first Campus Administrator account in the SQL Editor after signing up:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE email = 'your.email@rnsit.ac.in';
   ```

### Database-Level Security Guarantees (`supabase/schema.sql`)
* **Physical Privacy Isolation (`item_private_proofs`):** Public `items` rows contain zero private proof fields. `private_details` is stored in a separate RLS-protected table readable only by the reporter, custodians, or admins—and intentionally excluded from public Realtime broadcasts.
* **Sealed Claim Evidence (`claims`):** `private_evidence` and `handover_pin` are restricted via RLS to the claimant and campus staff.
* **Trigger-Enforced Handover Rule:** A `BEFORE UPDATE` trigger rejects any direct attempt to set `items.status = 'Returned'`. Items transition to `Returned` exclusively through the two-step RPC sequence: `approve_claim_for_handover()` (issues 6-digit PIN) → `confirm_physical_handover()` (verifies PIN with row lock and logs an immutable audit event).
* **Append-Only Audit Log & Role Governance:** `audit_log` disallows `UPDATE`/`DELETE`; new auth accounts always default to `student`; only admins can invoke `assign_user_role()` (with self-modification blocked).

---

## Implemented `PRODUCT.md` Capabilities (Phase 1 & Phase 2)

| Feature | Route | Details |
| :--- | :--- | :--- |
| **Editorial Landing Page** | `/` | Self-writing cursive coral `Found` calligraphy hero, `TopographicCanvas` contour backdrop, `CountUp` live metrics, `Magnet` CTAs, `BlurText` headers, `SmokeType` scroll reveal, 4-stage `SpotlightCard` lifecycle, interactive QR tag builder, shadcn `Accordion` guidelines FAQ, and `ElasticLettering` closing manifesto. |
| **Search & Discovery** | `/explore` | Keyword search + Lost/Found, Category, Campus Zone, and Status filters; clickable Item Passport links; rule-based **Potential Match Suggestions** (explicitly labeled as suggestions, never proof); sealed Ownership Claim submission; suspicious report flagging. |
| **Deep-Link Item Passport** | `/item/:id` | Scannable QR passport page per item showing custody lifecycle stepper, privacy-guarded sealed proof, potential match leads, scoped audit history, inline claim/flag modals, copy link, and print layout. |
| **Structured Item Reporting** | `/report` | Dual Lost/Found flows, live **Duplicate Report Detection**, photo preview upload, sealed private ownership proof, QR query-param auto-fill (`?zone=&tag=`), and printable QR Item Passport receipt. |
| **QR Belonging Tags & Posters** | `/qr` | Privacy-safe personal QR belonging tag builder (with copy-link) + printable RNSIT campus drop-point station posters backed by `@media print` stylesheets. |
| **User Dashboard** | `/dashboard` | Personal Lost/Found reports (edit/withdraw), submitted claim tracker with 6-digit Handover PIN display, unread notifications, recovery history, and `@rnsit.ac.in` sign-in. |
| **Custodian & Admin Desk** | `/admin` | Role-gated operational console with side-by-side sealed proof comparison, **Handover Rule** enforcement (`Approved for Handover` ≠ `Returned` until physical PIN confirmation), **Recovery Analytics** with shadcn `Progress` bars, actionable moderation queue (dismiss flag / close listing), controlled role assignment (no self-assignment), and immutable audit log. |
