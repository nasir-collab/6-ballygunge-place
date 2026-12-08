const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'db.json');
let memoryDb = null;

function readDB() {
  if (memoryDb) return memoryDb;
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    memoryDb = JSON.parse(raw);
    return memoryDb;
  } catch (err) {
    console.error('Error reading db.json, returning empty structure', err);
    memoryDb = {
      stats: { sales: 0, conversion: 0, sessions: 0, orderCount: 0 },
      products: [],
      customers: {},
      orders: [],
      outlets: [],
      dailyCollections: []
    };
    return memoryDb;
  }
}

function writeDB(data) {
  memoryDb = data;
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.warn('Read-only filesystem detected (Vercel). Persistent write skipped, using memory cache.', err.message);
  }
}

function appendAudit(db, { actor = 'Joydeep Sen', role = 'Head Office', action, entity, entityId, outletId = 'all', before = null, after = null, reason = '' }) {
  if (!Array.isArray(db.auditTrail)) db.auditTrail = [];
  const entry = {
    id: `AUD-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 89)}`,
    timestamp: new Date().toISOString(),
    actor,
    role,
    action,
    entity,
    entityId,
    outletId,
    before,
    after,
    reason
  };
  db.auditTrail.unshift(entry);
  if (db.auditTrail.length > 200) db.auditTrail = db.auditTrail.slice(0, 200);
  return entry;
}

module.exports = {
  readDB,
  writeDB,
  appendAudit,
  DB_PATH
};
