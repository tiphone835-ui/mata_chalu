// ASHA Route Handlers
const db = require('../db/db');
const { sanitizeReminderText } = require('../utils/guardrails');
const { parseAshaVoiceSetup } = require('../parser/voice_setup_parser');

/**
 * POST /asha/:id/setup-voice-parse
 * Parses raw voice transcript from ASHA into structured candidates for on-screen confirmation/edit.
 */
function handleParseVoiceSetup(req, res) {
  const { transcript } = req.body;
  if (!transcript) {
    return res.status(400).json({ error: 'Missing transcript in request body.' });
  }

  const result = parseAshaVoiceSetup(transcript);
  res.json({
    ashaId: req.params.id,
    rawTranscript: transcript,
    ...result
  });
}

/**
 * GET /asha/:id/morning-summary
 * Computes morning briefing: missed doses, due vaccines, prioritized homes.
 * Generates spoken Telugu text and English transcript under 30 seconds.
 */
function handleMorningSummary(req, res) {
  const ashaId = req.params.id;
  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  // 1. Fetch missed reminders in last 48 hours
  const missedReminders = db.queryAll(`
    SELECT r.id, r.scheduled_date, r.scheduled_time, p.id as patient_id, p.full_name, p.alias_name, 
           p.category, h.head_of_family, h.hamlet_street, h.primary_contact_phone,
           s.clinical_regimen_name, s.voice_prompt_telugu
    FROM reminders r
    JOIN patients p ON r.patient_id = p.id
    JOIN households h ON p.household_id = h.id
    JOIN schedules s ON r.schedule_id = s.id
    WHERE h.asha_worker_id = ? AND r.status = 'MISSED'
    ORDER BY r.scheduled_date DESC
  `, [ashaId]);

  // Group missed by patient to detect consecutive misses
  const patientMissMap = {};
  for (const item of missedReminders) {
    if (!patientMissMap[item.patient_id]) {
      patientMissMap[item.patient_id] = { ...item, missCount: 0 };
    }
    patientMissMap[item.patient_id].missCount += 1;
  }

  // 2. Fetch vaccines due today or tomorrow
  const dueVaccines = db.queryAll(`
    SELECT r.id, r.scheduled_date, p.id as patient_id, p.full_name, p.alias_name,
           h.head_of_family, h.hamlet_street, h.primary_contact_phone,
           s.clinical_regimen_name
    FROM reminders r
    JOIN patients p ON r.patient_id = p.id
    JOIN households h ON p.household_id = h.id
    JOIN schedules s ON r.schedule_id = s.id
    WHERE h.asha_worker_id = ? AND s.schedule_type = 'VACCINE' AND r.scheduled_date IN (?, ?)
  `, [ashaId, today, tomorrow]);

  // 3. Priority Scoring Algorithm
  // Score = (consecutive_misses * 10) + (is_confidential_chronic ? 15 : 0) + (vaccine_due_tomorrow ? 8 : 0)
  const priorityHomes = [];

  for (const pId in patientMissMap) {
    const p = patientMissMap[pId];
    const isSensitive = p.category === 'HIV_PATIENT' || p.category === 'TB_PATIENT';
    const score = (p.missCount * 10) + (isSensitive ? 15 : 5);

    priorityHomes.push({
      patientId: p.patient_id,
      patientName: p.full_name,
      englishName: p.alias_name,
      householdStreet: p.hamlet_street,
      phone: p.primary_contact_phone,
      score: score,
      urgencyReasonTelugu: isSensitive 
        ? 'ముఖ్యమైన ఆరోగ్య ఫాలో-అప్ అవసరం (రాత్రి మాత్ర మిస్)' 
        : `${p.missCount} రోజులు మాత్ర మిస్ అయ్యారు`,
      urgencyReasonEnglish: isSensitive
        ? 'Follow-up needed for critical adherence'
        : `Missed ${p.missCount} days of medication`,
      isSensitive: isSensitive
    });
  }

  for (const v of dueVaccines) {
    priorityHomes.push({
      patientId: v.patient_id,
      patientName: v.full_name,
      englishName: v.alias_name,
      householdStreet: v.hamlet_street,
      phone: v.primary_contact_phone,
      score: 8,
      urgencyReasonTelugu: 'రేపు ప్రభుత్వ శిశు టీకాల సమయం',
      urgencyReasonEnglish: 'Infant vaccine due tomorrow',
      isSensitive: false
    });
  }

  // Sort descending by priority score
  priorityHomes.sort((a, b) => b.score - a.score);

  // 4. Generate Spoken Briefing (Under 30 seconds spoken text)
  // Hard Safety Rule: Never speak diagnosis over audio!
  let spokenTelugu = 'నమస్కారం లక్ష్మి అక్కా. నేటి ఉదయపు నివేదిక. ';
  let transcriptEnglish = 'Hello Lakshmi Akka. Today\'s morning briefing. ';

  if (priorityHomes.length > 0) {
    const top = priorityHomes[0];
    spokenTelugu += `ముందుగా ${top.patientName} గారి ఇంటికి వెళ్లండి, ${top.urgencyReasonTelugu}. `;
    transcriptEnglish += `First visit ${top.englishName}, ${top.urgencyReasonEnglish}. `;
  }

  if (priorityHomes.length > 1) {
    const second = priorityHomes[1];
    spokenTelugu += `తర్వాత ${second.patientName} గారిని చూడండి, ${second.urgencyReasonTelugu}. `;
    transcriptEnglish += `Then check ${second.englishName}, ${second.urgencyReasonEnglish}. `;
  }

  spokenTelugu += 'ఈ రెండు ఇళ్లు ముందుగా సందర్శించండి. శుభదినం!';
  transcriptEnglish += 'Visit these homes first. Have a good day!';

  res.json({
    ashaId,
    date: today,
    spokenSummaryTelugu: spokenTelugu,
    transcriptEnglish: transcriptEnglish,
    totalPriorityCount: priorityHomes.length,
    priorityHomes: priorityHomes
  });
}

/**
 * GET /asha/:id/register?type=pregnant|child|vaccine|household|hiv
 * Returns auto-filled register entries mapped to ASHA's specific paper records.
 */
function handleGetRegister(req, res) {
  const ashaId = req.params.id;
  const registerType = (req.query.type || 'pregnant').toLowerCase();
  const validTypes = ['pregnant', 'child', 'vaccine', 'household', 'hiv'];

  if (!validTypes.includes(registerType)) {
    return res.status(400).json({ error: `Invalid register type. Choose from: ${validTypes.join(', ')}` });
  }

  // HIV TAB PRIVACY GATE: Requires explicit user consent & access audit
  if (registerType === 'hiv') {
    const consentHeader = req.headers['x-consent-view'] || req.query.consent;
    if (consentHeader !== 'true' && consentHeader !== '1') {
      return res.status(403).json({
        error: 'RESTRICTED_ACCESS: HIV register requires explicit consent verification and permission flag.',
        consentRequired: true
      });
    }

    // Log view audit
    db.run(`
      INSERT INTO audit_logs (id, actor_id, action, resource_type, details)
      VALUES (?, ?, ?, ?, ?)
    `, [`aud_${Date.now()}`, ashaId, 'VIEW_HIV_REGISTER', 'REGISTER_HIV', 'ASHA viewed restricted HIV/ART ledger']);
  }

  const entries = db.queryAll(`
    SELECT re.id, re.register_type, re.entry_date, re.service_or_drug_delivered,
           re.compliance_status, re.source, re.notes,
           p.id as patient_id, p.full_name, p.alias_name, p.age_years, p.gender, p.phone,
           h.household_code, h.head_of_family, h.hamlet_street,
           s.dosage_instructions
    FROM register_entries re
    JOIN patients p ON re.patient_id = p.id
    JOIN households h ON p.household_id = h.id
    LEFT JOIN reminders r ON re.source_reminder_id = r.id
    LEFT JOIN schedules s ON r.schedule_id = s.id
    WHERE re.asha_worker_id = ? AND re.register_type = ?
    ORDER BY re.entry_date DESC
  `, [ashaId, registerType]);

  res.json({
    ashaId,
    registerType,
    count: entries.length,
    entries
  });
}

/**
 * POST /asha/:id/setup-voice
 * Accepts parsed voice setup text or structured payload.
 * Creates household + patient + schedules safely.
 */
function handleSetupVoice(req, res) {
  const ashaId = req.params.id;
  const body = req.body;

  if (!body.household || !body.patient || !body.schedule) {
    return res.status(400).json({
      error: 'Missing required payload fields: household, patient, and schedule objects are mandatory.'
    });
  }

  try {
    // Validate that schedule voice prompt contains NO diagnosis
    const safePrompt = sanitizeReminderText(body.schedule.voice_prompt_telugu || body.schedule.clinical_regimen_name);

    const householdId = body.household.id || `hh_${Date.now()}`;
    const patientId = body.patient.id || `p_${Date.now()}`;
    const scheduleId = body.schedule.id || `sch_${Date.now()}`;
    const consentId = `c_${Date.now()}`;

    // 1. Create or ensure Household
    const existingHh = db.queryOne(`SELECT id FROM households WHERE id = ?`, [householdId]);
    if (!existingHh) {
      db.run(`
        INSERT INTO households (id, asha_worker_id, household_code, head_of_family, hamlet_street, primary_contact_phone)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [
        householdId, ashaId, 
        body.household.code || `HH-${Date.now().toString().slice(-4)}`,
        body.household.head_of_family || body.patient.name,
        body.household.hamlet_street || 'గ్రామం (Village)',
        body.household.phone || body.patient.phone
      ]);
    }

    // 2. Create Patient
    db.run(`
      INSERT INTO patients (id, household_id, full_name, alias_name, age_years, gender, phone, category)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      patientId, householdId, body.patient.name, body.patient.alias_name || body.patient.name,
      body.patient.age || 25, body.patient.gender || 'FEMALE', body.patient.phone,
      body.patient.category || 'GENERAL'
    ]);

    // 3. Create Consent
    db.run(`
      INSERT INTO consents (id, patient_id, consented_by_name, relationship_to_patient, has_agreed_to_voice_reminders)
      VALUES (?, ?, ?, ?, 1)
    `, [consentId, patientId, body.patient.name, 'SELF']);

    // 4. Create Schedule (Strictly stores prescribed regimen text)
    db.run(`
      INSERT INTO schedules (id, patient_id, schedule_type, prescribed_by_doctor, clinical_regimen_name, dosage_instructions, voice_prompt_telugu, voice_prompt_phonetic, start_date, scheduled_time)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      scheduleId, patientId,
      body.schedule.type || 'MEDICINE',
      body.schedule.doctor || 'PHC Medical Officer',
      body.schedule.clinical_regimen_name,
      body.schedule.dosage_instructions || 'As prescribed by doctor',
      safePrompt,
      body.schedule.voice_prompt_phonetic || 'Mee maathra samayam ayindi.',
      body.schedule.start_date || new Date().toISOString().split('T')[0],
      body.schedule.scheduled_time || '08:00:00'
    ]);

    // 5. Create initial Reminder for today
    const reminderId = `rem_${Date.now()}`;
    const today = new Date().toISOString().split('T')[0];
    db.run(`
      INSERT INTO reminders (id, patient_id, schedule_id, scheduled_date, scheduled_time, status)
      VALUES (?, ?, ?, ?, ?, 'SCHEDULED')
    `, [reminderId, patientId, scheduleId, today, body.schedule.scheduled_time || '08:00:00']);

    res.status(201).json({
      success: true,
      message: 'Household, patient, consent, and schedule created successfully.',
      created: {
        householdId,
        patientId,
        scheduleId,
        reminderId,
        patientName: body.patient.name
      }
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

/**
 * PUT /asha/:id/register/:entryId
 * Allows an ASHA to manually correct or verify a register entry.
 * Sets source to 'ASHA manual' and records manual audit note.
 */
function handleUpdateRegisterEntry(req, res) {
  const { entryId } = req.params;
  const { compliance_status, notes } = req.body;

  if (!compliance_status) {
    return res.status(400).json({ error: 'Missing compliance_status.' });
  }

  const existing = db.queryOne(`SELECT * FROM register_entries WHERE id = ?`, [entryId]);
  if (!existing) {
    return res.status(404).json({ error: `Register entry ${entryId} not found.` });
  }

  db.run(`
    UPDATE register_entries
    SET compliance_status = ?,
        source = 'ASHA manual',
        notes = ?,
        synced_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `, [compliance_status, notes || 'ASHA manual home verification', entryId]);

  res.json({
    success: true,
    message: 'Register entry updated manually by ASHA.',
    entryId,
    compliance_status,
    source: 'ASHA manual'
  });
}

/**
 * DELETE /asha/:id/register/:entryId
 * Deletes a register entry from SQLite register_entries table
 */
function handleDeleteRegisterEntry(req, res) {
  const { entryId } = req.params;
  try {
    db.run(`DELETE FROM register_entries WHERE id = ?`, [entryId]);
    res.json({
      success: true,
      message: 'Register entry deleted successfully.',
      entryId
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * POST /asha/:id/register/entry
 * Adds a new register entry directly into SQLite register_entries table
 */
function handleAddRegisterEntry(req, res) {
  const ashaId = req.params.id;
  const {
    patient_id = 'p_anasuya',
    register_type = 'pregnant',
    entry_date = new Date().toISOString().split('T')[0],
    service_or_drug_delivered = '',
    compliance_status = 'taken',
    source = 'doorstep voice',
    notes = '',
    dosage_instructions = ''
  } = req.body || {};

  const entryId = req.body && req.body.id ? req.body.id : `reg_${Date.now()}`;
  try {
    db.run(`
      INSERT INTO register_entries (id, asha_worker_id, patient_id, register_type, entry_date, service_or_drug_delivered, compliance_status, source, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [entryId, ashaId, patient_id, register_type, entry_date, service_or_drug_delivered, compliance_status, source, notes]);

    res.json({
      success: true,
      entryId,
      message: 'Entry successfully added to official register.'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  handleMorningSummary,
  handleGetRegister,
  handleSetupVoice,
  handleParseVoiceSetup,
  handleUpdateRegisterEntry,
  handleDeleteRegisterEntry,
  handleAddRegisterEntry
};
