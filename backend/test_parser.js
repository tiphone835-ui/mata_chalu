// Unit Tests for ASHA Voice Setup NLP Parser
const assert = require('assert');
const { parseAshaVoiceSetup } = require('./parser/voice_setup_parser');

console.log('=== Running ASHA Voice Setup Parser Unit Tests ===\n');

// ----------------------------------------------------------------------
// TEST CASE 1: Multi-person mixed household setup
// Input: "Lakshmi, five months pregnant, iron tablet after lunch. Her son Ravi, two years. Her mother-in-law, 68, BP tablet morning and night."
// ----------------------------------------------------------------------
{
  console.log('Test 1: Parsing multi-person household input...');
  const input = "Lakshmi, five months pregnant, iron tablet after lunch. Her son Ravi, two years. Her mother-in-law, 68, BP tablet morning and night.";
  const result = parseAshaVoiceSetup(input);

  assert.strictEqual(result.success, true, 'Parsing should succeed without ambiguity');
  assert.strictEqual(result.patients.length, 3, 'Should parse 3 patients');

  // 1. Lakshmi (Pregnant)
  const lakshmi = result.patients.find(p => p.name.toLowerCase().includes('lakshmi'));
  assert.ok(lakshmi, 'Lakshmi must be parsed');
  assert.strictEqual(lakshmi.category, 'PREGNANT_WOMAN');
  assert.strictEqual(lakshmi.schedules.length, 1);
  assert.ok(lakshmi.schedules[0].clinical_regimen_name.includes('ఐరన్'));
  assert.ok(lakshmi.schedules[0].dosage_instructions.includes('After Lunch'));
  assert.strictEqual(lakshmi.schedules[0].scheduled_times[0], '13:00:00');

  // 2. Ravi (Child)
  const ravi = result.patients.find(p => p.name.toLowerCase().includes('ravi'));
  assert.ok(ravi, 'Ravi must be parsed');
  assert.strictEqual(ravi.category, 'CHILD_UNDER_TWO');

  // 3. Mother-in-law (Elderly, BP)
  const elder = result.patients.find(p => p.category === 'CHRONIC_ELDERLY');
  assert.ok(elder, 'Mother-in-law must be parsed as elder');
  assert.strictEqual(elder.age, 68);
  assert.strictEqual(elder.schedules.length, 1);
  assert.ok(elder.schedules[0].clinical_regimen_name.includes('BP'));
  assert.strictEqual(elder.schedules[0].scheduled_times.length, 2, 'Morning and night must yield 2 scheduled times');

  console.log('✓ Test 1 Passed: Successfully parsed pregnant woman, child, and elder.\n');
}

// ----------------------------------------------------------------------
// TEST CASE 2: Child with vaccine due tomorrow
// Input: "Baby Sai, 14 weeks, Pentavalent-3 and Polio vaccine due tomorrow."
// ----------------------------------------------------------------------
{
  console.log('Test 2: Parsing child with vaccine due tomorrow...');
  const input = "Baby Sai, 14 weeks, Pentavalent-3 and Polio vaccine due tomorrow.";
  const result = parseAshaVoiceSetup(input);

  assert.strictEqual(result.success, true);
  assert.strictEqual(result.patients.length, 1);

  const sai = result.patients[0];
  assert.ok(sai.name.includes('Sai'));
  assert.strictEqual(sai.category, 'CHILD_UNDER_TWO');
  assert.strictEqual(sai.schedules.length, 1);
  assert.strictEqual(sai.schedules[0].type, 'VACCINE');
  assert.ok(sai.schedules[0].dosage_instructions.includes('Tomorrow Morning'));

  console.log('✓ Test 2 Passed: Successfully parsed child vaccine schedule with due date.\n');
}

// ----------------------------------------------------------------------
// TEST CASE 3: Ambiguous input (missing timing)
// Input: "Kavitha, pregnant, calcium tablet."
// Requirement: Must NOT invent a dose or guess timing; return clarification question!
// ----------------------------------------------------------------------
{
  console.log('Test 3: Handling ambiguous input (missing timing)...');
  const input = "Kavitha, pregnant, calcium tablet.";
  const result = parseAshaVoiceSetup(input);

  assert.strictEqual(result.success, false, 'Should flag clarification requirement instead of guessing');
  assert.ok(result.clarifications.length >= 1, 'Must return at least 1 clarification question');
  
  const clarification = result.clarifications[0];
  assert.strictEqual(clarification.field, 'timing');
  assert.ok(clarification.questionEnglish.includes('At what time'));
  console.log('✓ Test 3 Passed: System avoided guessing and returned clarification question:');
  console.log(`  "${clarification.question}"\n`);
}

console.log('=== All 3 ASHA Voice Setup Parser Tests Passed! ===');
