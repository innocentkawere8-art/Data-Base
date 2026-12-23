'use strict';

const LEGACY_ARRAYS = ['products', 'customers', 'suppliers', 'sales', 'purchases', 'expenses', 'enquiries', 'quotes', 'gifts', 'staff'];

function inspectLegacyPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Backup must be a JSON object exported from NEXUS ERP.');
  }
  if (!Array.isArray(payload.products) || !Array.isArray(payload.sales)) {
    throw new Error('Backup is missing the required products or sales arrays.');
  }
  const counts = {};
  for (const key of LEGACY_ARRAYS) {
    if (payload[key] !== undefined && !Array.isArray(payload[key])) {
      throw new Error(`Backup field "${key}" must be an array when present.`);
    }
    counts[key] = Array.isArray(payload[key]) ? payload[key].length : 0;
  }
  return { sourceKey: 'nexusBlessed', counts, totalRecords: Object.values(counts).reduce((a, b) => a + b, 0) };
}

module.exports = { LEGACY_ARRAYS, inspectLegacyPayload };
