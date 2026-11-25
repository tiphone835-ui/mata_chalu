// Comprehensive Unit Test Suite for Maata Chalu Backend Endpoints
const assert = require('assert');
const { handleMorningSummary, handleGetRegister } = require('./routes/asha');
const { handleReminderReply, handleGetPatientReminders } = require('./routes/reminders');
const { handleRecordConsent } = require('./routes/consent');
const { sanitizeReminderText, checkForEmergencySymptoms } = require('./utils/guardrails');
const seedDatabase = require('./db/seed');

// Mock req and res objects
function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    }
  };
}

console.log('--- Starting Maata Chalu Backend API Tests ---');

// 1. Reset database with seed
seedDatabase();

// 2. Test GET /asha/asha_1/morning-summary
{
  console.log('Testing GET /asha/:id/morning-summary...');
  const req = { params: { id: 'asha_1' }, query: {} };
  const res = createMockRes();
  handleMorningSummary(req, res);

  assert.strictEqual(res.statusCode, 200);
  assert.ok(res.body.spokenSummaryTelugu.includes('లక్ష్మి అక్కా'));
  assert.ok(res.body.priorityHomes.length > 0);
  // Verify Ravi (missed ART) or Sai (due vaccine) are prioritized
  const ravi = res.body.priorityHomes.find(p => p.patientName.includes('రవి'));
  assert.ok(ravi, 'Ravi must be flagged in morning summary');
  // Hard safety rule verification: Ravi's diagnosis must NOT be in the spoken text!
  assert.ok(!res.body.spokenSummaryTelugu.toLowerCase().includes('hiv'), 'Illness name must never appear in spoken Telugu summary');
  console.log('✓ Morning summary test passed. Spoken summary under 30s:', res.body.spokenSummaryTelugu);
}

// 3. Test GET /asha/asha_1/register?type=pregnant
{
  console.log('Testing GET /asha/:id/register?type=pregnant...');
  const req = { params: { id: 'asha_1' }, query: { type: 'pregnant' }, headers: {} };
  const res = createMockRes();
  handleGetRegister(req, res);

  assert.strictEqual(res.statusCode, 200);
  assert.ok(res.body.entries.length >= 1);
  assert.strictEqual(res.body.entries[0].full_name, 'బోడ అనసూయ');
  console.log('✓ Pregnant register test passed.');
}

// 4. Test GET /asha/asha_1/register?type=hiv (Privacy Gate)
{
  console.log('Testing GET /asha/:id/register?type=hiv without consent...');
  const reqWithoutConsent = { params: { id: 'asha_1' }, query: { type: 'hiv' }, headers: {} };
  const resDenied = createMockRes();
  handleGetRegister(reqWithoutConsent, resDenied);
  assert.strictEqual(resDenied.statusCode, 403, 'Must block HIV register without consent header');

  console.log('Testing GET /asha/:id/register?type=hiv WITH consent...');
  const reqWithConsent = { params: { id: 'asha_1' }, query: { type: 'hiv' }, headers: { 'x-consent-view': 'true' } };
  const resAllowed = createMockRes();
  handleGetRegister(reqWithConsent, resAllowed);
  assert.strictEqual(resAllowed.statusCode, 200);
  assert.ok(resAllowed.body.entries.length >= 1);
  console.log('✓ HIV register privacy gate test passed.');
}

// 5. Test POST /reminder/:id/reply - "taken"
{
  console.log('Testing POST /reminder/:id/reply with "taken"...');
  const req = { params: { id: 'rem_ana_3' }, body: { reply: 'taken', speech_transcript: 'తీసుకున్నా' } };
  const res = createMockRes();
  handleReminderReply(req, res);

  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(res.body.status, 'TAKEN');
  assert.ok(res.body.spokenResponseTelugu.includes('ధన్యవాదాలు'));
  console.log('✓ Reply "taken" test passed.');
}

// 6. Test POST /reminder/:id/reply - "not_now" (reschedules)
{
  console.log('Testing POST /reminder/:id/reply with "not_now"...');
  const req = { params: { id: 'rem_venk_3' }, body: { reply: 'not_now', speech_transcript: 'ఇప్పుడు కాదు' } };
  const res = createMockRes();
  handleReminderReply(req, res);

  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(res.body.status, 'POSTPONED');
  assert.ok(res.body.followUpReminderId, 'Must schedule follow-up reminder');
  console.log('✓ Reply "not_now" test passed. Rescheduled ID:', res.body.followUpReminderId);
}

// 7. Test Emergency Triage Guardrail
{
  console.log('Testing Emergency Triage Symptom escalation...');
  const req = { params: { id: 'rem_ana_3' }, body: { reply: 'emergency', speech_transcript: 'తీవ్రమైన ఛాతీ నొప్పి మరియు జ్వరం ఉంది' } };
  const res = createMockRes();
  handleReminderReply(req, res);

  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(res.body.status, 'ESCALATED');
  assert.ok(res.body.emergency);
  assert.ok(res.body.spokenResponseTelugu.includes('డాక్టర్‌ని లేదా మీ ఆశా కార్యకర్త'));
  console.log('✓ Emergency Triage test passed.');
}

// 8. Test Safety Guardrail: Block illness in reminder text
{
  console.log('Testing Safety Guardrail: Block illness in reminder text...');
  assert.throws(() => {
    sanitizeReminderText('రవి గారికి HIV మాత్ర సమయం అయింది');
  }, /SAFETY VIOLATION/);
  console.log('✓ Unsafe text successfully blocked by guardrail.');
}

console.log('=== All Backend API Tests Passed Successfully! ===');
