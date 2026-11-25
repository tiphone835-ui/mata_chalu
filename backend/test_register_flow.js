// Unit Tests for ASHA Register Features
const assert = require('assert');
const { handleGetRegister, handleUpdateRegisterEntry } = require('./routes/asha');
const seedDatabase = require('./db/seed');

console.log('=== Running ASHA Register Flow Tests ===\n');

// Reset DB
seedDatabase();

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; }
  };
}

// 1. Auto-filled register check
{
  console.log('Test 1: Auto-filled Pregnant register...');
  const req = { params: { id: 'asha_1' }, query: { type: 'pregnant' }, headers: {} };
  const res = createMockRes();
  handleGetRegister(req, res);

  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(res.body.count, 1);
  assert.strictEqual(res.body.entries[0].full_name, 'బోడ అనసూయ');
  assert.strictEqual(res.body.entries[0].source, 'voice reply', 'Source must be voice reply');
  console.log('✓ Test 1 Passed: Register contains auto-filled voice reply.\n');
}

// 2. HIV tab consent gating
{
  console.log('Test 2: HIV tab privacy gate...');
  // Without consent
  const reqDenied = { params: { id: 'asha_1' }, query: { type: 'hiv' }, headers: {} };
  const resDenied = createMockRes();
  handleGetRegister(reqDenied, resDenied);
  assert.strictEqual(resDenied.statusCode, 403, 'Must be 403 Forbidden without consent header');

  // With consent
  const reqAllowed = { params: { id: 'asha_1' }, query: { type: 'hiv' }, headers: { 'x-consent-view': 'true' } };
  const resAllowed = createMockRes();
  handleGetRegister(reqAllowed, resAllowed);
  assert.strictEqual(resAllowed.statusCode, 200);
  assert.strictEqual(resAllowed.body.entries[0].full_name, 'కోమటి రవి');
  console.log('✓ Test 2 Passed: HIV tab strictly consent-gated.\n');
}

// 3. ASHA manual correction
{
  console.log('Test 3: ASHA manual correction of register entry...');
  const reqUpdate = {
    params: { entryId: 'reg_4' },
    body: { compliance_status: 'taken', notes: 'Visited home in person and verified' }
  };
  const resUpdate = createMockRes();
  handleUpdateRegisterEntry(reqUpdate, resUpdate);

  assert.strictEqual(resUpdate.statusCode, 200);
  assert.strictEqual(resUpdate.body.source, 'ASHA manual');
  assert.strictEqual(resUpdate.body.compliance_status, 'taken');

  // Verify updated record in DB
  const reqVerify = { params: { id: 'asha_1' }, query: { type: 'hiv' }, headers: { 'x-consent-view': 'true' } };
  const resVerify = createMockRes();
  handleGetRegister(reqVerify, resVerify);
  assert.strictEqual(resVerify.body.entries[0].source, 'ASHA manual', 'Source must now be ASHA manual');
  assert.strictEqual(resVerify.body.entries[0].compliance_status, 'taken');

  console.log('✓ Test 3 Passed: Manual correction overrides compliance and attributes source to "ASHA manual".\n');
}

console.log('=== All ASHA Register Flow Tests Passed Successfully! ===');
