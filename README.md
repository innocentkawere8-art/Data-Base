# Blessed Supprovet NEXUS ERP — Executive Edition

## Run locally
1. Extract this folder.
2. Open `index.html` in Chrome/Edge, or use VS Code Live Server.
3. Use the period and category selectors in the Executive Performance Centre.

## What changed
- Official supplied company logo is used in the navigation sidebar.
- Forest-green and champagne-gold executive visual theme.
- Responsive sidebar navigation for mobile and desktop.
- Interactive SVG bar chart: monthly sales revenue vs recorded purchases + expenses.
- Interactive SVG line chart: estimated monthly operating result.
- Doughnut charts: sales category mix and payment collection status.
- Product ranking bars based on recorded sales value.
- 6/12 month period selector and sales category filter.
- Charts re-render when sales, purchases, expenses or other records are saved.
- Existing localStorage key `nexusBlessed` and existing data structures are preserved.

## Data definitions
Revenue is the sum of recorded sales totals. Recorded costs are purchases plus expenses. Estimated operating result is revenue minus recorded costs. This is a management estimate, not audited profit or a complete accounting statement. Product ranking uses sales value, not margin. Employee performance is not graphed because the current sales records do not store a responsible employee.

## Important limitations
This remains a local browser starter. Records are stored in this browser profile only; there is no server database, secure authentication, enforced roles, multi-device sync, or production security. Back up data using Reports before changing devices or browsers. Do not treat sample records as actual company results.


## CSS loading fix (2.8.1)
- Stylesheet reference now uses an explicit relative path (`./style.css`) and a cache-busting version query.
- Corrected the form-control font declaration.
- Keep `index.html`, `style.css`, `app.js`, and `assets-logo.jpg` together in this folder. Do not open `index.html` from inside the ZIP preview. Extract the entire ZIP first.

## Product catalogue update
- Added supplied product photographs for Quick Boost, Methoptus, Coccibloc, Chick Boost and Electro-Vit Glucose.
- Added Methoptus pack options shown in supplied images (1 Litre, 500 ml and 100 ml), Chick Boost 200 g and Electro-Vit Glucose 200 g. Coccibloc pack size is not legible in the supplied image, so it is listed as "Bottle".
- Product cards display current trade/retail prices and stock from the browser database. New catalogue entries start with zero price and zero stock because no current prices or stock counts were supplied; update these in Inventory before using them for sales.
- Existing saved records are retained. The app adds only missing product/pack combinations and attaches the supplied Quick Boost photo to existing Quick Boost entries.
- Added a low-opacity official company logo watermark behind the workspace.
- Product photos are stored locally under `assets/products/`; no external image hosting is required.

## Full accounting foundation — Phase 1
A new `backend/` folder has been added without changing the existing browser application. It contains a PostgreSQL schema, UGX/January/weighted-average accounting defaults, a 34-account starter Chart of Accounts, a protected legacy-backup staging API, and automated tests. See `backend/README.md` for Windows setup steps. This phase stages the existing JSON backup safely; it does not yet convert old records into opening balances or journal entries, and the backend must be connected and tested against a real PostgreSQL instance before use.


## Partial payments and customer balances

The Partial Payments section tracks open customer invoices and supports multiple instalments against the same invoice. Each new payment records its date, amount, method, optional transaction/receipt reference and notes. The system rejects zero/negative payments and payments larger than the remaining invoice balance, then recalculates the invoice's paid and outstanding amounts.

For existing browser records, an invoice's previously saved `paid` amount is preserved as one payment-history entry labelled **Previously recorded**. This is a migration placeholder for the already-known total only; it does not claim to reconstruct individual historical instalments. Download a JSON backup before upgrading an existing browser workspace. The application remains a local browser-storage starter until the PostgreSQL backend is connected and deployed.


## Employees & Monthly Payroll (Executive Edition 3.0)

The Employees & Payroll workspace adds:
- Employee register: employee ID, full name, department/role, phone, monthly basic salary, employment status and start date.
- Monthly payroll preparation: month, employee, basic salary, allowances and deductions.
- Net salary calculation: basic salary + allowances - deductions.
- Duplicate prevention: one payroll record per employee per month.
- Payment tracking: payroll starts as Pending and can be marked Paid with payment date, method and optional transaction reference.
- Payroll summary cards and CSV export.
- Employee and payroll records are included in the existing JSON backup.

Payroll is a basic operational tracker only. It does not automatically calculate Uganda PAYE, NSSF, local service tax, benefits, leave, overtime or other statutory/employment deductions. Have payroll rules and deductions reviewed by the company's accountant/HR adviser. Marking payroll as Paid records the status and payment details in this browser app; it does not yet create a PostgreSQL journal entry or bank transaction.


## NEXUS Enterprise Operations expansion (v3)
The interface now includes local registers for accounting journal drafts/trial-balance preview, warehouses, attendance, leave, deliveries, returns, customer support, fixed assets and approvals. These additional browser-side registers are stored in the existing `nexusBlessed` localStorage backup and are not yet synchronised to PostgreSQL. The local journal preview is not an audited ledger.

The PostgreSQL migration `backend/db/migrations/002_enterprise_operations.sql` adds foundational tables for user/role permissions, warehouses, batches and stock movements, attendance, leave, deliveries, returns, support tickets, fixed assets, approval requests, document register, notifications, bank transactions and supplier bills. Apply with `npm run db:migrate` after configuring `backend/.env`. This migration adds database structures only; production login/session enforcement, API endpoints, UI-to-PostgreSQL synchronisation, statutory payroll calculations, bank statement import, document storage and automated workflows remain to be implemented and tested before live deployment.


## v3.2 — User-managed records and product image upload
- Added a Records Manager register for editing and deleting saved records across available modules.
- Product creation accepts photographs from a computer or phone gallery; images are resized before saving to browser storage. Product images can also be replaced from the Records Manager.
- Existing localStorage structure and backend foundation are retained. This version is still a local browser application: cross-device synchronisation requires completing the PostgreSQL API integration and secure user authentication.
- Editing or deleting linked transactions may require correcting related stock/payment movements separately. Always download a backup before bulk changes.


## v3.3 — Flexible user-entered records
- Added **Add custom record** to Records Manager. It allows an authorised operator of the local workspace to add a JSON record to any available register, including operational registers that do not yet have a dedicated entry form.
- Existing Records Manager editing/deletion remains available for products, clients, employees, sales, purchases, expenses, payroll and other registers.
- Product photos can be selected from a computer or phone gallery/files when adding or editing a product. Images are resized before being stored with the browser record.
- Download a JSON backup before bulk edits or deletions. Custom records must be valid JSON objects.

## Important deployment and security boundary
This package remains a **local browser workspace** backed by browser `localStorage`. It is suitable for local testing and record-entry workflow demonstrations, but it is not yet a secure multi-user, multi-device production ERP. Browser data does not automatically synchronise between a computer and a phone. The PostgreSQL folder is a foundation and staged-backup utility; it does not yet provide normal application login, full API-backed CRUD, or enforced role permissions. Therefore the boss-only financial visibility rule is **not securely enforced** in this build. Do not expose real company financial data to staff through this version until server-side authentication, authorisation, data synchronisation, backups and security testing are completed.
