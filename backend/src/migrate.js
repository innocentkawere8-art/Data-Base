'use strict';
require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const { Pool } = require('pg');

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required. Copy .env.example to .env and configure it locally.');
  const sslMode = (process.env.PGSSLMODE || 'disable').toLowerCase();
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: ['require','verify-ca','verify-full'].includes(sslMode) ? { rejectUnauthorized: sslMode !== 'require' } : false });
  const client = await pool.connect();
  try {
    for (const file of ['001_accounting_foundation.sql','002_enterprise_operations.sql','003_authentication_sessions.sql', '004_employee_account_management.sql']) {
      const sql = fs.readFileSync(path.join(__dirname, '../db/migrations', file), 'utf8');
      await client.query(sql);
    }
    const accounts = JSON.parse(fs.readFileSync(path.join(__dirname, '../db/chart-of-accounts.json'), 'utf8'));
    await client.query('BEGIN');
    for (const a of accounts) {
      await client.query(
        `INSERT INTO accounts(code,name,account_type,normal_balance,parent_code,is_control,is_system,description)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(code) DO NOTHING`,
        [a.code,a.name,a.type,a.normal,a.parent || null,!!a.control,!!a.system,'Seeded NEXUS standard account; confirm suitability with the company accountant.']
      );
    }
    await client.query('COMMIT');
    console.log(`Database foundation ready. Chart of Accounts: ${accounts.length} accounts (existing account codes left unchanged).`);
  } catch (e) {
    try { await client.query('ROLLBACK'); } catch {}
    throw e;
  } finally { client.release(); await pool.end(); }
}
main().catch(e => { console.error('Database migration failed:', e.message); process.exitCode = 1; });
