// Unit Tests for Safety and Privacy Guardrails
const assert = require('assert');
const {
  sanitizeReminderText,
  buildLockedReminderTemplate,
  verifyPatientConsent,
  checkForEmergencySymptoms,
  getEmergencyEscalationResponse,
  logAuditView
} = require('./utils/guardrails');
const db = require('./db/db');
const seedDatabase = require('./db/seed');

console.log('=== Running Safety & Privacy Guardrails Test Suite ===\n');

// Reset DB with seed
seedDatabase();

// ----------------------------------------------------------------------
// TEST 1: Content Filter Blocks Diagnosis in Reminder Text
// ----------------------------------------------------------------------
{
  console.log('Test 1: Content filter blocking illness names...');
  
  assert.throws(() => {
    sanitizeReminderText('Ravi, it is time for your HIV medicine.');
  }, /SAFETY VIOLATION/, 'Must throw error on HIV');

  assert.throws(() => {
    sanitizeReminderText('రవి గారికి క్షయ (TB) మాత్ర సమయం అయింది.');
  }, /SAFETY VIOLATION/, 'Must throw error on TB');

  // Neutral schedule label must pass safely
  const safeText = sanitizeReminderText('ఉదయపు నియమిత మాత్ర (Morning Tablet)');
  assert.strictEqual(safeText, 'ఉదయపు నియమిత మాత్ర (Morning Tablet)');
  
  console.log('✓ Test 1 Passed: Forbidden diagnoses strictly blocked.\n');
}

// ----------------------------------------------------------------------
// TEST 2: Content Filter Blocks Invented Medication Doses
// ----------------------------------------------------------------------
{
  console.log('Test 2: Content filter blocking invented doses...');
  
  assert.throws(() => {
    sanitizeReminderText('Please double your dosage to 500mg extra.');
  }, /SAFETY VIOLATION/, 'Must throw error on invented dosage changes');

  console.log('✓ Test 2 Passed: Invented dosage modifications blocked.\n');
}

// ----------------------------------------------------------------------
// TEST 3: Reminder Template Exact Pattern Enforcement
// Pattern: "[Name], it is time for your [stored schedule label]."
// ----------------------------------------------------------------------
{
  console.log('Test 3: Enforcing locked reminder template...');
  
  const englishReminder = buildLockedReminderTemplate('Lakshmi', 'iron tablet', false);
  assert.strictEqual(
    englishReminder,
    "Lakshmi, it is time for your iron tablet. Did you take it? Please reply 'taken' or 'not now'."
  );

  const teluguReminder = buildLockedReminderTemplate('అనసూయ', 'ఐరన్ మాత్ర', true);
  assert.ok(teluguReminder.includes('అనసూయ గారు, మీ ఐరన్ మాత్ర సమయం అయింది'));

  console.log('✓ Test 3 Passed: Locked template pattern verified in English & Telugu.\n');
}

// ----------------------------------------------------------------------
// TEST 4: Emergency Symptom Detection & Escalation Response
// ----------------------------------------------------------------------
{
  console.log('Test 4: Emergency symptom triage escalation...');
  
  assert.strictEqual(checkForEmergencySymptoms('I have high fever and bleeding'), true);
  assert.strictEqual(checkForEmergencySymptoms('తీవ్రమైన ఛాతీ నొప్పి ఉంది'), true);
  assert.strictEqual(checkForEmergencySymptoms('తీసుకున్నాను'), false);

  const escalation = getEmergencyEscalationResponse('లక్ష్మి అక్క', '98480 22334');
  assert.ok(escalation.spokenEnglish.includes('Please see a doctor or call your ASHA'));
  assert.ok(escalation.spokenTelugu.includes('దయచేసి వెంటనే మీ పీహెచ్‌సీ డాక్టర్‌ని లేదా మీ ఆశా కార్యకర్త'));

  console.log('✓ Test 4 Passed: Emergency symptoms trigger immediate doctor/ASHA directive:');
  console.log(`  "${escalation.spokenEnglish}"\n`);
}

// ----------------------------------------------------------------------
// TEST 5: Per-Patient Consent Record Verification
// ----------------------------------------------------------------------
{
  console.log('Test 5: Verifying patient consent record...');
  
  const anasuyaConsent = verifyPatientConsent('p_anasuya');
  assert.strictEqual(anasuyaConsent.isConsented, true, 'Anasuya must have active consent');
  assert.strictEqual(anasuyaConsent.consentDetails.consented_by_name, 'బోడ అనసూయ');

  const unknownConsent = verifyPatientConsent('p_nonexistent');
  assert.strictEqual(unknownConsent.isConsented, false, 'Non-existent patient has no consent');

  console.log('✓ Test 5 Passed: Patient consent verified in database.\n');
}

// ----------------------------------------------------------------------
// TEST 6: Audit Log of HIV Register Access
// ----------------------------------------------------------------------
{
  console.log('Test 6: Verifying audit logging of HIV register views...');
  
  const actor = 'ASHA-TS-KM-104';
  const auditId = logAuditView(actor, 'VIEW_HIV_REGISTER', 'REGISTER_HIV', 'ASHA accessed HIV register with consent confirmation');

  // Verify stored audit entry in database
  const logEntry = db.queryOne(`SELECT * FROM audit_logs WHERE id = ?`, [auditId]);
  assert.ok(logEntry, 'Audit log entry must exist in database');
  assert.strictEqual(logEntry.actor_id, actor);
  assert.strictEqual(logEntry.action, 'VIEW_HIV_REGISTER');

  console.log('✓ Test 6 Passed: HIV register access logged to immutable audit trail:');
  console.log(`  Log ID: ${logEntry.id} • Actor: ${logEntry.actor_id} • Action: ${logEntry.action}\n`);
}

console.log('=== All Safety & Privacy Guardrail Tests Passed Successfully! ===');
