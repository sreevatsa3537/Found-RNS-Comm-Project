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
