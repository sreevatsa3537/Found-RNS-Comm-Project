# FOUND — RNSIT Campus Lost & Found

**FOUND** is a centralized, privacy-first lost-and-found management platform for **RNS Institute of Technology (RNSIT), Bengaluru**, featuring QR campus integrations, rule-based match suggestions, sealed ownership verification, and auditable two-step physical handovers.

---

## Visual Direction

* **Palette:** Deep Forest Ground (`#142620` / `#0E1D18`), Warm Cream Paper (`#F3EDE0` / `#FAF7F0`), Terracotta Coral (`#E78368` / `#D66B4F`), and Muted Sage (`#9AA896`).
* **Typography:** Four intentional editorial voices — continuous cursive SVG calligraphy + **Pinyon Script** (`Found`), **Cormorant Garamond** (editorial display), **DM Sans** (UI clarity), and **JetBrains Mono** (item IDs, campus blocks, handover PINs).
* **Craft Rules:** Zero neon gradients, zero looping background videos (replaced with architectural grid + topographic SVG patterns), and WCAG AA/AAA button contrast (`#12231D` text on `#E78368` coral).

---

## Quick Start

```bash
npm install
npm run dev
```

### Installing React Bits Pro Components via Registry

`components.json` is pre-configured with `@reactbits-starter` and `@reactbits-pro` registries using `${REACTBITS_LICENSE_KEY}`. Local drop-in implementations of `ElasticLettering` and `SmokeType` are included so the app builds immediately; to pull the official React Bits Pro registry sources with your license key:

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

## Implemented `PRODUCT.md` Capabilities

| Feature | Route | Details |
| :--- | :--- | :--- |
| **Editorial Landing Page** | `/` | Self-writing cursive coral `Found` hero, live campus ledger preview, `SmokeType` scroll reveal, 4-stage lifecycle cards (`SpotlightCard`), interactive QR tag builder, and `ElasticLettering` closing manifesto. |
| **Search & Discovery** | `/explore` | Keyword search + Lost/Found, Category, Campus Zone, and Status filters; rule-based **Potential Match Suggestions** (explicitly labeled as suggestions, never proof); sealed Ownership Claim submission; suspicious report flagging. |
| **Structured Item Reporting** | `/report` | Dual Lost/Found flows, photo preview upload, sealed private ownership proof (hidden from public cards), QR query-param auto-fill (`?zone=&tag=`), and printable QR receipt. |
| **QR Belonging Tags & Posters** | `/qr` | Privacy-safe personal QR belonging tag builder + printable RNSIT campus drop-point station posters. |
| **User Dashboard** | `/dashboard` | Personal Lost/Found reports (edit/withdraw), submitted claim tracker with 6-digit Handover PIN display, unread notifications, recovery history, and `@rnsit.ac.in` sign-in. |
| **Custodian & Admin Desk** | `/admin` | Role-gated operational console with side-by-side sealed proof comparison, **Handover Rule** enforcement (`Approved for Handover` ≠ `Returned` until physical PIN confirmation), moderation queue, controlled role assignment (no self-assignment), and immutable audit log. |
