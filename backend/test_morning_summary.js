// Unit Tests for ASHA Morning Summary Generator & Priority Engine
const assert = require('assert');
const { generateMorningSummary, scoreVisitPriority } = require('./summary/morning_summary_generator');

console.log('=== Running Morning Summary Generator Test Suite ===\n');

// ----------------------------------------------------------------------
// TEST 1: Exact Required Scenario
// Patient 1: Lakshmi - missed iron tablet 3 days in a row
// Patient 2: Ravi - toddler with vaccine due Thursday
// Expected: Spoken summary under 30 seconds prioritizing these two homes
// ----------------------------------------------------------------------
{
  console.log('Test 1: Lakshmi (3 misses) + Ravi (vaccine due Thursday)...');

  const mockReminders = [
    {
      patient_id: 'p_lakshmi',
      full_name: 'లక్ష్మి',
      alias_name: 'Lakshmi',
      category: 'PREGNANT_WOMAN',
      hamlet_street: 'స్కూల్ వీధి',
      phone: '9440112345',
      clinical_regimen_name: 'ఐరన్ మాత్ర (Iron Tablet)',
      schedule_type: 'MEDICINE',
      status: 'MISSED'
    },
    {
      patient_id: 'p_lakshmi',
      full_name: 'లక్ష్మి',
      status: 'MISSED'
    },
    {
      patient_id: 'p_lakshmi',
      full_name: 'లక్ష్మి',
      status: 'MISSED'
    },
    {
      patient_id: 'p_ravi_child',
      full_name: 'రవి',
      alias_name: 'Ravi',
      category: 'CHILD_UNDER_TWO',
      hamlet_street: 'గాంధీ నగర్',
      phone: '9848011223',
      clinical_regimen_name: 'పెంటావాలెంట్ టీకా',
      schedule_type: 'VACCINE',
      status: 'SCHEDULED'
    }
  ];

  const summary = generateMorningSummary(mockReminders, { name: 'లక్ష్మి అక్కా' });

  assert.strictEqual(summary.isUnder30Seconds, true, 'Spoken summary must be under 30 seconds');
  assert.ok(summary.estimatedSeconds <= 30, `Estimated duration ${summary.estimatedSeconds}s must be <= 30s`);
  assert.ok(summary.spokenTelugu.includes('లక్ష్మి'), 'Must mention Lakshmi');
  assert.ok(summary.spokenTelugu.includes('రవి'), 'Must mention Ravi');
  assert.ok(summary.spokenTelugu.includes('ముందుగా సందర్శించండి'), 'Must advise visiting these homes first');

  assert.ok(summary.englishTranscript.includes('Lakshmi missed'), 'English transcript must mention Lakshmi misses');
  assert.ok(summary.englishTranscript.includes("Ravi's vaccine is due"), 'English transcript must mention vaccine');

  console.log('✓ Test 1 Passed: Generated Spoken Telugu Summary:');
  console.log(`  "${summary.spokenTelugu}"`);
  console.log('  English Transcript:');
  console.log(`  "${summary.englishTranscript}"`);
  console.log(`  Estimated Duration: ${summary.estimatedSeconds} seconds (Under 30s: ${summary.isUnder30Seconds})\n`);
}

// ----------------------------------------------------------------------
// TEST 2: Strict Privacy Shield Test for Sensitive Case (TB / HIV)
// When a sensitive patient misses, summary MUST use "follow-up needed"
// and NEVER mention HIV, ART, TB, or AIDS.
// ----------------------------------------------------------------------
{
  console.log('Test 2: Verifying strict privacy shield for sensitive condition (HIV/TB)...');

  const mockReminders = [
    {
      patient_id: 'p_sensitive',
      full_name: 'కోమటి రవి',
      alias_name: 'Kommati Ravi',
      category: 'HIV_PATIENT',
      hamlet_street: 'టెంపుల్ రోడ్',
      phone: '9989033445',
      clinical_regimen_name: 'TLD Regimen (ART)',
      schedule_type: 'MEDICINE',
      status: 'MISSED'
    }
  ];

  const summary = generateMorningSummary(mockReminders);

  // Check that no forbidden diagnosis exists in the generated spoken audio
  const lowerTelugu = summary.spokenTelugu.toLowerCase();
  assert.ok(!lowerTelugu.includes('hiv'), 'Must not contain HIV');
  assert.ok(!lowerTelugu.includes('aids'), 'Must not contain AIDS');
  assert.ok(!lowerTelugu.includes('art'), 'Must not contain ART');
  assert.ok(!lowerTelugu.includes('tb'), 'Must not contain TB');

  // Verify safe phrasing was used
  assert.ok(summary.spokenTelugu.includes('ముఖ్యమైన ఆరోగ్య ఫాలో-అప్ అవసరం'), 'Must use neutral follow-up phrasing');
  assert.ok(summary.englishTranscript.includes('follow-up'), 'English transcript must use safe phrasing');

  console.log('✓ Test 2 Passed: Sensitive condition masked safely in spoken audio:');
  console.log(`  "${summary.spokenTelugu}"\n`);
}

console.log('=== All Morning Summary Tests Passed Successfully! ===');
