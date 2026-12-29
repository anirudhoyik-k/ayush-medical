# Design Spec — MEDFILM DISTRIBUTOR Billing Web App

**Date:** 2026-12-29  
**Project Root:** `d:\ayush_medical`  
**Deployment Target:** Vercel (Static SPA)  
**User Model:** Single-user, local-first (no auth, no backend)

---

## 1. Intent & Why

Build a fast, single-user web billing application for **MEDFILM DISTRIBUTOR** (*X-Ray Film & Medical Imaging Supplies — Wholesale & Retail Supplier*) that feels like a **doctor-level clinical instrument** rather than a generic spreadsheet or ERP clone.

The owner needs to create, save, search, manage, and print **A4 Tally/GST-style bordered bills** whose *structure* matches the supplied reference slip, while containing **zero copied company, buyer, or product data** from that slip. All business identity, buyer details, bank info, and line items are driven by `MEDFILM DISTRIBUTOR` defaults and editable forms.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **One-person speed:** Create a complete invoice in seconds from saved buyers and saved medical imaging products (wholesale or retail price tier).
- **Exact Tally-style print geometry:** A4 bordered grid mirroring the reference structure:
  - Document title (`TAX INVOICE`, `SALES ORDER`, `PROFORMA INVOICE`, or `ESTIMATE / QUOTATION`)
  - Top split: Seller block (left) + metadata grid (right: Voucher No., Dated, Mode/Terms of Payment, Buyer's Ref./Order No., Other References, Dispatched Through, Destination, Terms of Delivery)
  - Buyer (Bill to) block with state name/code, GSTIN/ID, contact person, and phone
  - Itemized table: `Sl No.`, `Description of Goods` (plus optional batch/size sub-note), `HSN/SAC`, `GST Rate`, `Quantity`, `Rate`, `per`, `Amount`
  - Auto-computed tax rows: **IGST** (inter-state) or **CGST + SGST** (intra-state), driven automatically by comparing Seller state code vs. Buyer state code (with manual override)
  - Total row with total quantity and grand total in INR (`₹`)
  - Amount Chargeable (in words) using **Indian numbering system** (`Lakh`, `Crore`, `Paise`) + `E. & O.E.`
  - Bottom split: Company's PAN & Declaration (left) + Bank Details & `for MEDFILM DISTRIBUTOR` Authorised Signatory box (right) + optional signature/stamp upload
  - Footer: `This is a Computer Generated Document`
- **Doctor-level typography & visual craft:** Distinctive, calm, clinical font pairing (`Fraunces` display, `Plus Jakarta Sans` UI body, `IBM Plex Mono` tabular numerals) and a radiograph-inspired teal & slate palette.
- **Inspira UI polish (screen only):** Subtle, reduced-motion-safe Vue 3 effects (quiet dot-grid canvas, animated KPI number tickers, crisp hover highlights) that stay completely out of `@media print`.
- **Offline-safe persistence & backup:** Browser `localStorage` with schema versioning and **one-click Export / Import JSON backup**.
- **Vercel-ready:** Clean `vite build` output with `vercel.json` SPA config.

### Non-Goals
- Multi-user authentication, role-based access, or cloud database sync.
- E-invoicing / live GST portal API integration or payment gateway.
- Automated WhatsApp/email sending (user prints/saves PDF from browser).

### Anti-Goals (Would Make This a Failure)
- Copying *any* names, addresses, GSTINs, PANs, bank numbers, emails, phone numbers, or order numbers from the reference image.
- Cluttered dashboards, neon gradients, heavy 3D shaders, or animations that leak into the printed A4 bill.
- Broken print pagination, clipped borders, or overflowing table cells when printing from Chrome/Edge.
- Monolithic single-file Vue components that tangle tax math, storage, and layout.

---

## 3. Constraints

- **Platform:** Modern desktop browser (Chrome/Edge/Firefox) + responsive tablet/mobile preview.
- **Stack Constraint:** `inspira-ui` is Vue 3 / Nuxt native → Vue 3 + Vite + TypeScript + Tailwind CSS.
- **Environment:** Node `v24.13.1`, npm `11.8.0`. Python is not installed on this machine, so no Python tooling is required.
- **Print Standard:** Crisp A4 (`210mm × 297mm`) with `10mm` margins, pure black/slate borders, monochrome-safe ink usage, no background fills required (`print-color-adjust` safe).
- **Zero Reference Data:** Sample seed catalog and default seller profile use `MEDFILM DISTRIBUTOR` placeholders/realistic editable defaults clearly marked for the owner to fill in (e.g., `GSTIN: Enter your GSTIN`).

---

## 4. Approaches Considered

1. **Vue 3 + Vite + Tailwind CSS + Inspira UI + Local Storage (Selected)**
   - Zero-config static deployment on Vercel, instant cold start, offline-ready, native Inspira UI support, simple JSON backup/restore.
   - *Trade-off:* Browser-bound persistence unless backed up via JSON export (acceptable for single-user workflow).
2. **Nuxt 3 + Tailwind CSS + Inspira UI + Local Storage**
   - First-class Nuxt ecosystem, but adds SSR/routing overhead unnecessary for a single-user local billing SPA on Vercel.
3. **Vue 3 + Local Backend (Express / SQLite)**
   - Adds local DB file management and server hosting complexity—incompatible with simple zero-cost static Vercel deployment.

**Decision:** Approach 1 — best fit for single-user + Vercel deployment + Inspira UI.

---

## 5. Architecture & Clean Module Design

Following clean modular boundaries (`improve-codebase-architecture` principles):

```text
src/
├── types/
│   └── billing.ts              # All TypeScript interfaces (Company, Buyer, Product, Invoice, LineItem, Settings)
├── domain/                     # Pure, testable business logic (zero DOM / Vue deps)
│   ├── taxEngine.ts            # Line totals, IGST vs CGST/SGST split, rounding, grand total
│   ├── amountInWords.ts        # Indian numbering system (Crore / Lakh / Thousand / Hundred / Paise)
│   ├── formatters.ts           # INR currency formatter, date formatter (DD-MMM-YY), invoice numbering
│   └── invoiceFactory.ts       # Creates blank invoice drafts, clones invoices, increments voucher no.
├── data/
│   ├── indianStates.ts         # Indian state names + GST 2-digit codes (01–38)
│   └── seedData.ts             # Clean MEDFILM DISTRIBUTOR defaults + sample X-Ray Film catalog (NO slip data)
├── services/
│   └── storageService.ts       # Versioned localStorage repository + JSON Export/Import validator
├── composables/
│   └── useBillingStore.ts      # Reactive state orchestrating invoices, buyers, products, company settings
├── components/
│   ├── ui/                     # Inspira-inspired reusable Vue 3 UI primitives (reduced-motion safe)
│   │   ├── DotPattern.vue      # Quiet clinical blueprint/radiograph dot background
│   │   ├── NumberTicker.vue    # Smooth eased KPI counter
│   │   └── SpotlightCard.vue   # Subtle teal radial hover highlight card
│   ├── layout/
│   │   └── AppSidebar.vue      # Clean left navigation rail (Overview, New Bill, Invoices, Catalog, Buyers, Settings)
│   ├── billing/
│   │   ├── InvoiceEditor.vue   # Structured multi-section editor (Doc meta, Buyer picker, Line items, Tax/Terms)
│   │   ├── BillSheetPrint.vue  # Exact Tally-style A4 bordered print component (isolated for @media print)
│   │   └── PrintPreviewModal.vue # Full-screen A4 zoom preview + Print / Save PDF button
│   └── shared/
│       └── ToastBanner.vue     # Minimal status notifications
├── views/
│   ├── DashboardView.vue       # Overview KPIs (NumberTicker), quick actions, recent bills
│   ├── EditorView.vue          # Split-screen live editor + live scaled A4 BillSheet preview
│   ├── InvoicesView.vue        # Searchable/filterable bill history (duplicate, edit, print, delete, mark paid)
│   ├── CatalogView.vue         # X-Ray film & imaging supplies manager (wholesale & retail prices, HSN, GST)
│   ├── BuyersView.vue          # Hospital, diagnostic center, clinic & doctor directory
│   └── SettingsView.vue        # MEDFILM DISTRIBUTOR profile, GSTIN, PAN, bank, logo/signature upload, JSON backup
├── styles/
│   └── main.css                # Tailwind CSS, typography tokens, clinical CSS variables, @media print rules
├── App.vue
└── main.ts
```

### Key Architectural Invariants
- `domain/*` functions are **100% pure TypeScript** and unit-tested with Vitest before UI wiring.
- `BillSheetPrint.vue` receives a single typed `invoice` + `company` prop and renders **identically** both inside the live preview scale wrapper and during `window.print()`.
- `@media print` hides the entire workspace shell and prints **only** `BillSheetPrint.vue` at exact `210mm` A4 width with zero browser margin clipping.

---

## 6. Visual Design System (Clinical Precision)

### Typography (Google Fonts)
- **Display & Letterhead (`--font-display`):** `Fraunces` (optical size, weights 500, 600, 700) — distinctive, authoritative medical-journal serif for brand wordmark (`MEDFILM DISTRIBUTOR`), page headers, and the printed bill masthead.
- **UI Body & Descriptions (`--font-sans`):** `Plus Jakarta Sans` (weights 400, 500, 600, 700) — clean, high-legibility clinical sans.
- **Ledger Numerals & Codes (`--font-mono`):** `IBM Plex Mono` (weights 400, 500, 600) with `font-variant-numeric: tabular-nums` — razor-sharp alignment for HSN/SAC, GSTIN, PAN, quantities, rates, and INR amounts.

### Color Palette (Light Clinical Alabaster + Radiograph Teal)
- Canvas Background: `#F4F7F9`
- Elevated Surface: `#FFFFFF`
- Border Hairline: `#E2E8F0`
- Primary Ink: `#0B1526`
- Muted Ink: `#475569`
- Primary Accent (Surgical Teal): `#0F766E` / Hover: `#0D5D56` / Soft Wash: `#F0FDFA`
- Secondary Accent (Diagnostic Blue): `#1E40AF` (Inter-state IGST badge)
- Print Ink & Grid Borders: `#0F172A` on pure `#FFFFFF`

### Icons
- `lucide-vue-next` (consistent `1.75px` stroke width, zero emoji icons).

---

## 7. Bill Layout Specification (Structure Only — Zero Copied Data)

1. **Top Title:** Centered uppercase tracked document title (`TAX INVOICE` / `SALES ORDER` / `PROFORMA INVOICE` / `QUOTATION`).
2. **Upper Grid (2-column outer box):**
   - **Left Column:**
     - **Seller Block:** Company Name (`MEDFILM DISTRIBUTOR`), Tagline (`X-Ray Film & Medical Imaging Supplies — Wholesale & Retail Supplier`), optional small logo, Address, Branch (optional), GSTIN/UIN, State Name & Code, E-Mail, Phone.
     - **Buyer (Bill to) Block:** Buyer Name, Hospital/Clinic/Address, State Name & Code, GSTIN/ID (optional), Contact Person, Contact Phone.
   - **Right Column (nested 2-column metadata grid):**
     - `Voucher No.` | `Dated`
     - `Mode/Terms of Payment` (spans full right or paired with `Price Tier: Wholesale / Retail`)
     - `Buyer's Ref./Order No.` | `Other References`
     - `Dispatched through` | `Destination`
     - `Terms of Delivery` (full-width box)
3. **Itemized Table (full-width outer borders, vertical column dividers, minimum blank spacer height for classic Tally ledger feel):**
   - Columns: `Sl No.` | `Description of Goods` (bold item title + italic technical subtitle, e.g., micron/sheet count/batch) | `HSN/SAC` | `GST Rate` | `Quantity` | `Rate` | `per` | `Amount`
   - Tax Rows inside table body:
     - Inter-state (`IGST (TAX)` — single row with % & amount)
     - Intra-state (`CGST` + `SGST` — two rows with half % each & split amounts)
     - Optional `Round Off` row if enabled
   - **Total Row:** Bold total quantity (when uniform unit) and bold `₹` grand total.
4. **Amount in Words Row:**
   - Left: `Amount Chargeable (in words)` + bold `Indian Rupees ... Only`
   - Right: italic `E. & O.E.`
5. **Lower Grid (2-column footer box):**
   - **Left:** `Company's PAN`, underlined `Declaration` text.
   - **Right:** `Company's Bank Details` (A/c Holder's Name, Bank Name, A/c No., Branch & IFS Code) + inner bordered box: `for MEDFILM DISTRIBUTOR`, optional uploaded signature/stamp image, and `Authorised Signatory`.
6. **Bottom Note:** Centered `This is a Computer Generated Document`.

---

## 8. Verification & Build Plan

- Unit tests (`vitest`) for: `taxEngine`, `amountInWords`, `formatters`, `storageService` backup/restore validation.
- TypeScript check (`vue-tsc --noEmit`) + production build (`vite build`).
- Visual verification of both workspace screens and A4 print layout (desktop + print preview stylesheet audit).
- `vercel.json` included so deploying `d:\ayush_medical` to Vercel works out of the box.

---

## 9. Decisions Left to the Builder (My Calls)
- Use `vue-router` hash/state-based tab navigation so Vercel needs zero server-side edge config (plus a standard `vercel.json` fallback rewrite).
- Seed the catalog with 6 realistic, clearly editable **X-Ray Film & Medical Imaging** items (e.g., `8 × 10" X-Ray Film`, `10 × 12" X-Ray Film`, `14 × 17" X-Ray Film`, `Developer Chemical`, `Fixer Chemical`, `Lead Apron`) with placeholder HSN `37011010` / `37079010` and `5%` / `12%` GST options—clearly editable by the owner.
- Use `Vitest` for fast unit tests of the billing math and Indian words conversion.
