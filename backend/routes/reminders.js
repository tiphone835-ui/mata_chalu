// Reminders and Replies Route Handlers
const db = require('../db/db');
const { checkForEmergencySymptoms } = require('../utils/guardrails');

/**
 * POST /reminder/:id/reply
 * Body: { reply: "taken" | "not_now" | "question", speech_transcript?: string, question_target_name?: string }
 * Updates reminder status, handles postponement rescheduling, and syncs RegisterEntry.
 */
function handleReminderReply(req, res) {
  const reminderId = req.params.id;
  const { reply, speech_transcript, question_target_name } = req.body;

  if (!reply) {
    return res.status(400).json({ error: "Missing 'reply' parameter. Must be 'taken', 'not_now', or 'question'." });
  }

  // Fetch reminder and associated patient
  const reminder = db.queryOne(`
    SELECT r.*, p.id as patient_id, p.full_name, p.household_id, p.category,
           s.clinical_regimen_name, s.voice_prompt_telugu, h.asha_worker_id
    FROM reminders r
    JOIN patients p ON r.patient_id = p.id
    JOIN households h ON p.household_id = h.id
    JOIN schedules s ON r.schedule_id = s.id
    WHERE r.id = ?
  `, [reminderId]);

  if (!reminder) {
    return res.status(404).json({ error: `Reminder with ID ${reminderId} not found.` });
  }

  const transcript = speech_transcript || reply;

  // EMERGENCY TRIAGE CHECK (Hard Safety Rule 4)
  if (checkForEmergencySymptoms(transcript)) {
    const asha = db.queryOne(`SELECT phone, name FROM asha_workers WHERE id = ?`, [reminder.asha_worker_id]);
    const emergencyMsg = `దయచేసి వెంటనే మీ పీహెచ్‌సీ డాక్టర్‌ని లేదా మీ ఆశా కార్యకర్త ${asha ? asha.name : 'లక్ష్మి'}ని (${asha ? asha.phone : '98480 22334'}) సంప్రదించండి.`;

    db.run(`UPDATE reminders SET status = 'ESCALATED', resolved_at = CURRENT_TIMESTAMP WHERE id = ?`, [reminderId]);
    db.run(`INSERT INTO replies (id, reminder_id, raw_speech_transcript, recognized_token) VALUES (?, ?, ?, ?)`,
      [`rep_${Date.now()}`, reminderId, transcript, 'SYMPTOM_ALERT']);

    return res.json({
      status: 'ESCALATED',
      emergency: true,
      spokenResponseTelugu: emergencyMsg,
      spokenResponseEnglish: 'Emergency symptom detected. Please see a doctor or call your ASHA immediately.'
    });
  }

  // 1. PATH: "TAKEN" (తీసుకున్నా)
  if (reply.toLowerCase() === 'taken' || reply.toLowerCase() === 'teesukunna') {
    db.run(`UPDATE reminders SET status = 'TAKEN', resolved_at = CURRENT_TIMESTAMP WHERE id = ?`, [reminderId]);

    db.run(`INSERT INTO replies (id, reminder_id, raw_speech_transcript, recognized_token) VALUES (?, ?, ?, ?)`,
      [`rep_${Date.now()}`, reminderId, transcript, 'TEESUKUNNA']);

    // Map to register type
    let regType = 'household';
    if (reminder.category === 'PREGNANT_WOMAN') regType = 'pregnant';
    else if (reminder.category === 'CHILD_UNDER_TWO') regType = 'child';
    else if (reminder.category === 'HIV_PATIENT') regType = 'hiv';

    // Insert or update RegisterEntry
    const today = new Date().toISOString().split('T')[0];
    db.run(`
      INSERT INTO register_entries (id, asha_worker_id, patient_id, register_type, entry_date, service_or_drug_delivered, compliance_status, source, source_reminder_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      `reg_${Date.now()}`,
      reminder.asha_worker_id,
      reminder.patient_id,
      regType,
      today,
      reminder.clinical_regimen_name,
      'taken',
      'voice reply',
      reminderId
    ]);

    return res.json({
      status: 'TAKEN',
      message: 'Medication recorded as taken. Register entry auto-created.',
      spokenResponseTelugu: 'ధన్యవాదాలు. మీ సమాధానం నమోదయింది. శుభదినం!',
      spokenResponseEnglish: 'Thank you. Recorded as taken. Have a good day!'
    });
  }

  // 2. PATH: "NOT_NOW" (ఇప్పుడు కాదు) - Reschedule later today
  if (reply.toLowerCase() === 'not_now' || reply.toLowerCase() === 'ippudu_kaadu') {
    db.run(`UPDATE reminders SET status = 'POSTPONED', resolved_at = CURRENT_TIMESTAMP WHERE id = ?`, [reminderId]);

    db.run(`INSERT INTO replies (id, reminder_id, raw_speech_transcript, recognized_token) VALUES (?, ?, ?, ?)`,
      [`rep_${Date.now()}`, reminderId, transcript, 'IPPUDU_KAADU']);

    // Schedule repeat reminder +2 hours later today
    const followUpId = `rem_postponed_${Date.now()}`;
    const today = new Date().toISOString().split('T')[0];
    const followUpTime = new Date(Date.now() + 2 * 3600000).toTimeString().split(' ')[0];

    db.run(`
      INSERT INTO reminders (id, patient_id, schedule_id, scheduled_date, scheduled_time, status)
      VALUES (?, ?, ?, ?, ?, 'SCHEDULED')
    `, [followUpId, reminder.patient_id, reminder.schedule_id, today, followUpTime]);

    return res.json({
      status: 'POSTPONED',
      followUpReminderId: followUpId,
      rescheduledFor: followUpTime,
      spokenResponseTelugu: 'సరే. 2 గంటల తర్వాత మళ్లీ గుర్తుచేస్తాము. మర్చిపోకండి.',
      spokenResponseEnglish: 'Okay. We will remind you again in 2 hours.'
    });
  }

  // 3. PATH: "QUESTION" - Family inquiry (e.g., "Did Amma take her BP tablet?")
  if (reply.toLowerCase() === 'question') {
    // Look up recent records in same household
    const searchTarget = question_target_name || 'వెంకటయ్య';
    const recentRecord = db.queryOne(`
      SELECT p.full_name, r.status, s.clinical_regimen_name, r.scheduled_date
      FROM patients p
      JOIN reminders r ON p.id = r.patient_id
      JOIN schedules s ON r.schedule_id = s.id
      WHERE p.household_id = ? AND (p.full_name LIKE ? OR p.alias_name LIKE ?)
      ORDER BY r.scheduled_date DESC, r.scheduled_time DESC
      LIMIT 1
    `, [reminder.household_id, `%${searchTarget}%`, `%${searchTarget}%`]);

    let answerTelugu = 'క్షమించండి, సమాచారం లభించలేదు.';
    let answerEnglish = 'Sorry, status information not found.';

    if (recentRecord) {
      if (recentRecord.status === 'TAKEN') {
        answerTelugu = `అవును, ${recentRecord.full_name} గారు వారి ${recentRecord.clinical_regimen_name} తీసుకున్నారు.`;
        answerEnglish = `Yes, ${recentRecord.full_name} took their medicine.`;
      } else if (recentRecord.status === 'POSTPONED') {
        answerTelugu = `ఇంకా తీసుకోలేదు, కాసేపటి తర్వాత తీసుకుంటానని చెప్పారు.`;
        answerEnglish = `Not yet, they asked to be reminded later.`;
      } else {
        answerTelugu = `ఇంకా తీసుకోలేదు, మిస్ అయింది. దయచేసి వారికి గుర్తుచేయండి.`;
        answerEnglish = `Not taken yet. Please remind them.`;
      }
    }

    return res.json({
      status: 'ANSWERED_INQUIRY',
      targetPatient: searchTarget,
      spokenResponseTelugu: answerTelugu,
      spokenResponseEnglish: answerEnglish
    });
  }

  res.status(400).json({ error: `Unrecognized reply type '${reply}'.` });
}

/**
 * GET /patient/:id/reminders
 * Returns upcoming and current reminders for the patient for demo simulator.
 */
function handleGetPatientReminders(req, res) {
  const patientId = req.params.id;

  const reminders = db.queryAll(`
    SELECT r.id, r.scheduled_date, r.scheduled_time, r.status,
           s.clinical_regimen_name, s.dosage_instructions,
           s.voice_prompt_telugu, s.voice_prompt_phonetic, s.prescribed_by_doctor,
           p.full_name, p.alias_name, p.phone, p.category
    FROM reminders r
    JOIN schedules s ON r.schedule_id = s.id
    JOIN patients p ON r.patient_id = p.id
    WHERE r.patient_id = ?
    ORDER BY r.scheduled_date DESC, r.scheduled_time DESC
  `, [patientId]);

  res.json({
    patientId,
    totalReminders: reminders.length,
    reminders
  });
}

module.exports = {
  handleReminderReply,
  handleGetPatientReminders
};
