'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { inspectLegacyPayload } = require('../src/legacy');
const coa = require('../db/chart-of-accounts.json');

test('legacy backup is inspected without mutating it', () => {
  const payload = { products: [{id:1}], sales: [{id:2}], customers: [], purchases: [] };
  const before = JSON.stringify(payload);
  const result = inspectLegacyPayload(payload);
  assert.equal(result.totalRecords, 2);
  assert.equal(result.counts.products, 1);
  assert.equal(JSON.stringify(payload), before);
});

test('rejects malformed or incomplete legacy backups', () => {
  assert.throws(() => inspectLegacyPayload([]), /JSON object/);
  assert.throws(() => inspectLegacyPayload({products:[]}), /products or sales/);
  assert.throws(() => inspectLegacyPayload({products:[],sales:[],expenses:{}}), /must be an array/);
});

test('Chart of Accounts has unique codes and all five account classes', () => {
  const codes = coa.map(a => a.code);
  assert.equal(new Set(codes).size, codes.length);
  for (const type of ['asset','liability','equity','income','expense']) assert.ok(coa.some(a => a.type === type), `missing ${type}`);
  assert.ok(coa.some(a => a.code === '1200' && a.name.includes('Inventory')));
  assert.ok(coa.some(a => a.code === '1100' && a.name.includes('Receivable')));
  assert.ok(coa.some(a => a.code === '2010' && a.name.includes('Payable')));
});

test('accounting configuration is UGX, January year start, weighted average', () => {
  const sql = fs.readFileSync(path.join(__dirname, '../db/migrations/001_accounting_foundation.sql'), 'utf8');
  assert.match(sql, /'UGX', 1, 'weighted_average'/);
  assert.match(sql, /fiscal_year_start_month BETWEEN 1 AND 12/);
  assert.match(sql, /DEFERRABLE INITIALLY DEFERRED/);
});
