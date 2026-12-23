# NEXUS ERP v3.3 — Authentication foundation upgrade

This update adds the first backend authentication layer without replacing the existing frontend design or deleting existing ERP data.

## Included
- Additive PostgreSQL migration `003_authentication_sessions.sql`.
- First-time CEO account bootstrap endpoint (username fixed to `ceo`, setup-key protected).
- Password hashing using Node.js scrypt.
- Server-side opaque sessions stored as SHA-256 token hashes in PostgreSQL.
- HttpOnly, SameSite=Strict session cookies; production cookies use Secure.
- Login rate limiting and audit log entries for CEO creation and login.
- Session inspection and logout endpoints.
- Authentication and `finance.view` authorization on the accounting read endpoints.

## Not yet complete
The frontend login screen/gate, staff account administration, full role-permission matrix, and PostgreSQL APIs for operational records are not part of this stage. `app.js` still uses localStorage. Do not publish this frontend as a secure multi-user ERP until those remaining integrations are completed.

## Apply locally
1. Back up the current PostgreSQL database and keep the existing JSON backup.
2. Copy `backend/.env.example` to `backend/.env` and set the database connection, migration token, and a separate strong `NEXUS_SETUP_KEY` locally.
3. Run `npm install`, then `npm run db:migrate` in `backend`.
4. Start the API with `npm start`.
5. Use the first-time setup endpoint as described in `backend/README.md`. Do not send passwords or setup keys in chat.

The package has not been run against the user's live PostgreSQL instance; database migration and live sign-in still need to be run and verified in that environment.


## v3.3.2 login and employee management interface
- Added a login gate and first-time CEO setup screen to the existing frontend.
- Added employee account creation, account listing, and activate/disable controls for authorised administrators.
- Added migration 004 with least-privilege starter permissions for operational roles.
- Staff credentials are hashed with scrypt and accounts are stored in PostgreSQL.
- Existing local ERP records and UI modules are retained. Operational module data still uses browser localStorage and is not yet synchronised to PostgreSQL; this package must not be represented as fully production-secure until those APIs and server-side authorization are completed.
