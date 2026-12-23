# NEXUS ERP v3.1 – Enterprise modules expansion

## Added to the existing interface
- Accounting & Ledger: manual double-entry journal drafts and a browser-local trial-balance preview.
- Warehouses & Stock Locations.
- Employee Attendance.
- Leave Management.
- Distribution & Deliveries.
- Returns & Refunds.
- Customer Support Centre.
- Fixed Asset Register.
- Approvals Centre.

Existing modules are retained: dashboard and charts, inventory, sales, partial payments, employees and payroll, procurement, customers/CRM, customer rewards, finance, marketing, reports and administration.

## PostgreSQL foundation
`backend/db/migrations/002_enterprise_operations.sql` adds database structures for users and roles, permissions, warehouses, product batches, stock movements, attendance, leave, deliveries, returns, support tickets, fixed assets, approvals, documents, notifications, bank accounts/transactions and supplier bills. The migration runner now applies migrations 001 and 002.

## Important deployment limitations
- The newly added operational registers and the new accounting journal preview currently save in browser localStorage. They are not yet connected to PostgreSQL and are not synchronised between computers.
- The accounting UI is a local draft/preview tool, not the production general ledger. Do not treat its trial-balance preview as audited financial statements.
- Migration 002 creates database tables only. Production login, session security, enforced role permissions, API endpoints for these modules, and browser-to-database synchronisation still need implementation and integration testing.
- Statutory payroll calculations for Uganda (including PAYE, NSSF and any applicable local deductions), payslip PDF generation, leave balances, overtime and payroll-to-ledger posting are not yet implemented.
- Bank reconciliation, document file storage, automatic notification delivery, and approval enforcement are not yet implemented.
- Do not expose the starter API directly to the public internet. Complete security controls, configure HTTPS, and test backups/restores before production deployment.

## Safe upgrade
Before replacing the old folder, download a JSON backup from Reports in the existing system. Keep the old project folder and backup unchanged until the upgraded version is verified.


## v3.2 user record controls
A Records Manager was added for editing and deleting records across available registers. Product forms support device gallery/file image selection and resizing. This does not yet connect browser records to PostgreSQL or enable multi-device synchronisation.
