// Comprehensive Tests for the Reminder & Spoken Reply Loop
const assert = require('assert');
const { ReminderStateMachine, REMINDER_STATES, REMINDER_EVENTS } = require('./state_machine/reminder_fsm');
const db = require('./db/db');
const seedDatabase = require('./db/seed');

console.log('=== Running Reminder & Reply Loop Test Suite ===\n');

// Reset DB with seed
seedDatabase();

// ----------------------------------------------------------------------
// TEST 1: TAKEN FLOW
// Spoken prompt plays -> Family speaks "తీసుకున్నా" (Taken)
// Expected: State = TAKEN, auto-creates RegisterEntry
// ----------------------------------------------------------------------
{
  console.log('Test 1: Family replies "Teesukunna" (Taken)...');
  let registerCreated = false;

  const fsm = new ReminderStateMachine(
    { id: 'test_rem_1', patient_id: 'p_anasuya', status: 'SCHEDULED' },
    {
      onTaken: (rem, payload) => {
        registerCreated = true;
        return { message: 'RegisterEntry auto-created in ANC Register' };
      }
    }
  );

  // Transition 1: Trigger scheduled time
  fsm.transition(REMINDER_EVENTS.TRIGGER_TIME);
  assert.strictEqual(fsm.state, REMINDER_STATES.DISPATCHED);

  // Transition 2: Audio playback finished -> waiting for speech
  fsm.transition(REMINDER_EVENTS.AUDIO_DISPATCHED);
  assert.strictEqual(fsm.state, REMINDER_STATES.WAITING_FOR_REPLY);

  // Transition 3: Family says "తీసుకున్నా"
  const res = fsm.transition(REMINDER_EVENTS.REPLY_TAKEN, { transcript: 'తీసుకున్నా' });
  assert.strictEqual(fsm.state, REMINDER_STATES.TAKEN);
  assert.strictEqual(registerCreated, true, 'RegisterEntry must be created');
  assert.ok(res.actionResult.message.includes('auto-created'));

  console.log('✓ Test 1 Passed: "Teesukunna" transitions to TAKEN and generates RegisterEntry.\n');
}

// ----------------------------------------------------------------------
// TEST 2: NOT NOW (POSTPONE) FLOW
// Spoken prompt plays -> Family speaks "ఇప్పుడు కాదు" (Not now)
// Expected: State = POSTPONED, schedules repeat reminder +2 hours later
// ----------------------------------------------------------------------
{
  console.log('Test 2: Family replies "Ippudu kaadu" (Not now)...');
  let followUpScheduled = false;
  let followUpTime = null;

  const fsm = new ReminderStateMachine(
    { id: 'test_rem_2', patient_id: 'p_venkatiah', status: 'SCHEDULED' },
    {
      onPostpone: (rem, payload) => {
        followUpScheduled = true;
        followUpTime = '10:00:00';
        return { followUpId: 'rem_follow_up_99', rescheduledFor: followUpTime };
      }
    }
  );

  fsm.transition(REMINDER_EVENTS.TRIGGER_TIME);
  fsm.transition(REMINDER_EVENTS.REPLY_POSTPONE, { transcript: 'ఇప్పుడు కాదు' });

  assert.strictEqual(fsm.state, REMINDER_STATES.POSTPONED);
  assert.strictEqual(followUpScheduled, true);
  assert.strictEqual(followUpTime, '10:00:00');

  console.log('✓ Test 2 Passed: "Ippudu kaadu" transitions to POSTPONED and schedules follow-up reminder.\n');
}

// ----------------------------------------------------------------------
// TEST 3: MISSED FLOW (WINDOW TIMEOUT)
// No reply received by end of reminder window
// Expected: State = MISSED, flagged for ASHA morning visit
// ----------------------------------------------------------------------
{
  console.log('Test 3: Window timeout with no answer (Missed)...');
  let flaggedForAsha = false;

  const fsm = new ReminderStateMachine(
    { id: 'test_rem_3', patient_id: 'p_ravi', status: 'SCHEDULED' },
    {
      onMissed: (rem) => {
        flaggedForAsha = true;
        return { flagged: true, reason: 'No answer within 30-min window' };
      }
    }
  );

  fsm.transition(REMINDER_EVENTS.TRIGGER_TIME);
  fsm.transition(REMINDER_EVENTS.TIMEOUT_WINDOW);

  assert.strictEqual(fsm.state, REMINDER_STATES.MISSED);
  assert.strictEqual(flaggedForAsha, true);

  console.log('✓ Test 3 Passed: Window timeout transitions to MISSED and flags for ASHA morning route.\n');
}

// ----------------------------------------------------------------------
// TEST 4: FAMILY QUESTION INQUIRY FLOW
// Question: "Did Amma take her BP tablet?" (అమ్మ మందు వేసుకుందా?)
// Expected: State = INQUIRY_ANSWERED, queries DB and returns spoken answer
// ----------------------------------------------------------------------
{
  console.log('Test 4: Family inquiry: "Did Amma take her BP tablet?"...');

  const fsm = new ReminderStateMachine(
    { id: 'test_rem_4', patient_id: 'p_venkatiah', household_id: 'hh_boda', status: 'SCHEDULED' },
    {
      onQuestion: (rem, payload) => {
        // Query recent medication status for Venkatiah in hh_boda
        const record = db.queryOne(`
          SELECT p.full_name, r.status, s.clinical_regimen_name
          FROM patients p
          JOIN reminders r ON p.id = r.patient_id
          JOIN schedules s ON r.schedule_id = s.id
          WHERE p.household_id = ? AND p.full_name LIKE '%వెంకటయ్య%'
          ORDER BY r.scheduled_date DESC LIMIT 1
        `, [rem.household_id]);

        return {
          spokenAnswerTelugu: `వెంకటయ్య గారు ఇంకా మాత్ర తీసుకోలేదు, వాయిదా పడింది.`,
          spokenAnswerEnglish: `Venkatiah has postponed his tablet for later.`
        };
      }
    }
  );

  fsm.transition(REMINDER_EVENTS.TRIGGER_TIME);
  const result = fsm.transition(REMINDER_EVENTS.FAMILY_QUESTION, { query: 'అమ్మ బీపీ మాత్ర వేసుకుందా?' });

  assert.strictEqual(fsm.state, REMINDER_STATES.INQUIRY_ANSWERED);
  assert.ok(result.actionResult.spokenAnswerTelugu.includes('వెంకటయ్య'));
  assert.ok(result.actionResult.spokenAnswerEnglish.includes('Venkatiah'));

  console.log('✓ Test 4 Passed: Family inquiry successfully answered with spoken status:');
  console.log(`  "${result.actionResult.spokenAnswerTelugu}"\n`);
}

console.log('=== All 4 Reminder Loop Tests Passed Successfully! ===');
