# NEXUS ERP — Accounting foundation (Phase 1)

This folder adds a PostgreSQL accounting foundation alongside the existing browser ERP. The current `index.html`, `style.css`, `app.js`, logo, product images, and `localStorage` key `nexusBlessed` are intentionally unchanged.

## Confirmed project baseline

The current frontend is a static HTML/CSS/JavaScript application. It stores records in the browser under `nexusBlessed`; it does not currently have a server database, user authentication, or shared multi-device storage. Do not deploy it as a production accounting system yet.

## Phase 1 defaults

- Currency: UGX
- Financial year: January–December (`fiscal_year_start_month = 1`)
- Inventory cost method: moving weighted average (`weighted_average`)
- Chart of Accounts: 34 seeded accounts across assets, liabilities, equity, income and expenses
- Legacy import: exact JSON backup is stored as an immutable staged snapshot; it is NOT yet converted into journal entries or opening balances.

## Requirements

- Node.js 20 or newer
- PostgreSQL 14 or newer

## Local setup on Windows / PowerShell

1. Install PostgreSQL and create a database named `nexus_erp` and a database user for the application. Use a strong password locally; do not send it in chat.
2. Open this `backend` folder in VS Code.
3. Copy `.env.example` to `.env` and edit `DATABASE_URL` on your computer. Keep `.env` private; it is ignored by Git.
4. In the VS Code terminal, run:

```powershell
cd backend
npm install
npm test
npm run db:migrate
npm start
```

5. Visit `http://127.0.0.1:4000/health`. A successful response reports `database: connected`.
6. Visit `http://127.0.0.1:4000/api/accounting/accounts` to inspect the seeded Chart of Accounts.

For local development, the API binds to `127.0.0.1` by default. Do not expose this port to the public internet.

## Staging the existing NEXUS backup

1. In the existing browser ERP, use **Reports → Download JSON backup**. This exports the browser's current `nexusBlessed` data.
2. Keep the JSON backup in a private local folder. Do not upload it to public storage or paste it into chat.
3. The migration endpoint is protected by `NEXUS_MIGRATION_TOKEN`. Generate a long random token locally and set it in `.env`. Send the backup from your own machine using a local script or API client with an Authorization Bearer header. Never put the token in source code.
4. The endpoint validates the expected arrays and stages an exact JSON snapshot with a SHA-256 checksum. Re-uploading the same exact backup returns HTTP 409 rather than creating a duplicate.

Example PowerShell command (replace the file path; the token is read from your local environment, not shared):

```powershell
$token = $env:NEXUS_MIGRATION_TOKEN
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:4000/api/migration/legacy-import -Headers @{ Authorization = "Bearer $token" } -ContentType 'application/json' -InFile 'C:\private\NEXUS-ERP-backup.json'
```

## Safety and accounting notes

- No existing browser records are deleted, rewritten, or silently migrated by this phase.
- A staged backup is a preserved source snapshot. A later reconciliation step must map products, customers, suppliers, sales, purchases and expenses before any opening balances or journals are posted.
- Historical cost snapshots are absent from the current sales data. Historical gross profit must not be fabricated; agree opening inventory quantities and weighted-average unit costs before posting the opening inventory value.
- Journal lines enforce non-negative amounts and exactly one debit/credit side. PostgreSQL deferred constraint triggers prevent a journal from being committed in `posted` status unless it has at least two lines and equal debit/credit totals.
- The starter Chart of Accounts is a configurable template, not tax or audit advice. Have the company's accountant approve accounts, tax treatment and opening balances.
- Before production: add full employee authentication and role-based access, CSRF protections for browser sessions, HTTPS behind a trusted reverse proxy, secrets management, database least-privilege roles, encrypted off-site backups, restore drills, monitoring and an independent security review. The migration-token endpoint is a controlled migration utility, not a replacement for normal user authentication.


The migration runner applies both `001_accounting_foundation.sql` and `002_enterprise_operations.sql`. Migration 002 creates the additional enterprise tables; it does not by itself activate application login, enforce role permissions, or connect the browser modules to PostgreSQL. Do not expose this starter API to the public internet until authentication, authorization, rate limiting, TLS termination, and integration tests are completed.


## Authentication foundation (v3.3 upgrade)

Migration `003_authentication_sessions.sql` adds server-side sessions and seeds the permission catalogue. Run `npm run db:migrate` after configuring `.env`. The migration is additive and does not delete or rewrite existing ERP records.

### First CEO account

1. Generate a unique long random `NEXUS_SETUP_KEY` locally and add it to the backend `.env`. Never send it in chat or commit `.env`.
2. Start the API with `npm start`.
3. From the same origin as the API, make a JSON `POST /api/auth/setup` request with header `x-nexus-setup-key: <your-local-setup-key>` and body `{"username":"ceo","fullName":"Company Director","password":"a-private-password-at-least-12-characters"}`. Choose the password privately on the user's own device.
4. Sign in through `POST /api/auth/login` with `{"username":"ceo","password":"..."}`. The API sets an HttpOnly, SameSite=Strict session cookie. `GET /api/auth/me` checks the current session; `POST /api/auth/logout` revokes it.

The API enforces authentication and the `finance.view` permission on the accounting settings/accounts endpoints. Sessions expire after `NEXUS_SESSION_HOURS` (default 8 hours), password hashes use Node.js scrypt, and sign-in attempts are rate-limited per IP. Production deployment must use HTTPS (`NODE_ENV=production`) and a reverse proxy that serves the ERP and API on the same origin.

**Important current limitation:** this is the backend authentication foundation, not the completed ERP-wide security rollout. The existing `app.js` still uses browser `localStorage` for operational records and its screens have not yet been placed behind the login gate. Do not expose the current frontend publicly or treat non-accounting modules as protected until the frontend login gate, user administration, and PostgreSQL data APIs are integrated and tested.


## v3.3.2 — Login and employee account interface

The Node service now serves the ERP frontend and API from one origin. Start it from the `backend` directory, then open `http://127.0.0.1:4000/` (do not use VS Code Live Server for this authenticated build).

Apply all database migrations, including `004_employee_account_management.sql`, using `npm run db:migrate`. Configure a private `NEXUS_SETUP_KEY` in `.env` before the first run. On the first visit, the login screen asks for the CEO's full name, a password of at least 12 characters, and the setup key. The setup key is sent only in the request header; never put it in source code or share it in chat.

After signing in as the Director, open Administration → Employee login accounts to create staff users and assign a starter role. Account activation/deactivation and creation are restricted to accounts with `users.manage`. Director accounts are protected from deactivation through this interface.

Starter permissions are least-privilege defaults and must be reviewed by the company before staff use. Operational ERP records remain in browser localStorage at this stage; PostgreSQL-backed APIs and server-side permission enforcement for every operational module are still outstanding. Do not expose this release publicly as a fully secure multi-user ERP until that integration is completed, HTTPS is enabled, and a security review is performed.
