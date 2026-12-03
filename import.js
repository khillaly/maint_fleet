// import.js
const fs = require('fs');
const path = require('path');

// Explicitly load firebase-admin and verify it loaded
let admin;
try {
  admin = require('firebase-admin');
  if (!admin || typeof admin.initializeApp !== 'function') {
    throw new Error('firebase-admin did not load correctly');
  }
} catch (e) {
  console.error('❌ Could not load firebase-admin:', e.message);
  console.error('   Run:  npm install firebase-admin csv-parse');
  process.exit(1);
}

const { parse } = require('csv-parse/sync');

// ============ EDIT THESE 5 LINES ============
const DEFAULT_OWNER  = 'Hillaly KUBWIMANA';
const DEFAULT_DEPT   = 'Laboratory';
const EQUIPMENT_TYPE = 'fridge';   // 'fridge' | 'generator' | 'ups' | 'ac'
const CSV_FILE       = './Ref_Inventory.csv';
const KEY_FILE       = './serviceAccountKey.json';
// ============================================

// Verify both files exist before doing anything
if (!fs.existsSync(CSV_FILE)) {
  console.error('❌ CSV file not found:', path.resolve(CSV_FILE));
  process.exit(1);
}
if (!fs.existsSync(KEY_FILE)) {
  console.error('❌ Service account key not found:', path.resolve(KEY_FILE));
  console.error('   Download it from Firebase Console → Project settings → Service accounts.');
  process.exit(1);
}

// Load the service account key manually (avoids credential API issues)
const serviceAccount = JSON.parse(fs.readFileSync(KEY_FILE, 'utf-8'));
console.log('🔑 Loaded service account for:', serviceAccount.client_email);
console.log('📦 Project:', serviceAccount.project_id);

// Handle both v11/v12 (admin.credential.cert) and v14 (admin.cert)
const certFn = (admin.credential && admin.credential.cert) || admin.cert;
admin.initializeApp({
  credential: certFn(serviceAccount)
});

const db = admin.firestore();

function readCSV(p) {
  const content = fs.readFileSync(p, 'utf-8');
  return parse(content, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true
  });
}

function pick(row, ...keys) {
  for (const k of keys) {
    if (row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== '') {
      return String(row[k]).trim();
    }
  }
  return '';
}

async function importEquipment() {
  const rows = readCSV(CSV_FILE);
  console.log(`📄 Read ${rows.length} rows from ${CSV_FILE}`);
  if (rows.length > 0) {
    console.log('🔍 Detected columns:', Object.keys(rows[0]).join(', '));
  }

  let count = 0, skipped = 0;
  let batch = db.batch();

  for (const row of rows) {
    const tag    = pick(row, 'tag', 'Tag Number', 'tag_number', 'Tag');
    const loc    = pick(row, 'loc', 'Location', 'location');
    const serial = pick(row, 'serial', 'Serial Number', 'serial_number');
    const model  = pick(row, 'model', 'Model');
    const brand  = pick(row, 'brand', 'Brand', 'Manufacturer');
    const dept   = pick(row, 'dept', 'Department') || DEFAULT_DEPT;
    const type   = pick(row, 'type', 'Type', 'Equip Name', 'Equipment Name');
    const status = pick(row, 'workingStatus', 'Working Status', 'Equip Status', 'Status') || 'Working';
    const owner  = pick(row, 'owner', 'technician', 'Technician') || DEFAULT_OWNER;

    if (!tag && !serial && !loc && !model) { skipped++; continue; }

    const rawId = [tag, loc, serial, model].filter(Boolean).join('_');
    const id = rawId.replace(/[^a-zA-Z0-9_-]/g, '_').substring(0, 120) || `row_${count}`;

    batch.set(db.collection('equipment').doc(id), {
      type: EQUIPMENT_TYPE,
      tag, dept, loc,
      equipType: type || 'Fridge',
      brand: brand || '(unspecified)',
      model,
      serial: serial || 'N/A',
      workingStatus: status,
      owner,
      lastPmDate: pick(row, 'lastPmDate', 'Last PM') || '',
      nextPmDate: pick(row, 'nextPmDate', 'Next PM') || '',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    count++;
    if (count % 400 === 0) {
      await batch.commit();
      console.log(`   ✅ Committed ${count} so far...`);
      batch = db.batch();
    }
  }

  await batch.commit();
  console.log(`✅ Imported ${count} equipment records. Skipped ${skipped} empty rows.`);
}

importEquipment()
  .then(() => process.exit(0))
  .catch(err => {
    console.error('❌ Import failed:', err.message);
    console.error(err.stack);
    process.exit(1);
  });