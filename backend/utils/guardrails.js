// Maata Chalu Hard Safety & Privacy Guardrails
const db = require('../db/db');

const FORBIDDEN_DIAGNOSES = [
  'hiv', 'aids', 'art', 'positive', 'cd4', 
  'tb', 'tuberculosis', 'dots', 'nikshay',
  'cancer', 'leprosy', 'psychiatric', 'depression',
  'హెచ్ఐవి', 'ఎయిడ్స్', 'క్షయ', 'టిబి', 'క్యాన్సర్'
];

const EMERGENCY_SYMPTOMS = [
  'fever', 'bleeding', 'chest pain', 'severe pain', 'vomiting', 
  'breathless', 'dizziness', 'convulsions', 'unconscious',
  'జ్వరం', 'రక్తస్రావం', 'ఛాతీ నొప్పి', 'నొప్పి', 'వాంతులు', 'కళ్లు తిరగడం', 'ఆయాసం'
];

/**
 * 1. Content Filter:
 * Blocks any generated reminder from containing a diagnosis or unverified dose.
 */
function sanitizeReminderText(text) {
  if (!text) return '';
  const lower = text.toLowerCase();
  
  for (const term of FORBIDDEN_DIAGNOSES) {
    if (lower.includes(term)) {
      throw new Error(`SAFETY VIOLATION: Reminder text must not contain diagnosis (${term}).`);
    }
  }

  // Block hallucinated or invented dosage changes (e.g. "take 2 pills", "500mg extra")
  if (/\b(increase|decrease|double|extra|mg|dosage changed|మోతాదు మార్చండి)\b/i.test(lower)) {
    throw new Error('SAFETY VIOLATION: System cannot invent or alter medication doses.');
  }

  return text;
}

/**
 * 2. Reminder Template:
 * Enforces exact template: "[Name], it is time for your [stored schedule label]."
 */
function buildLockedReminderTemplate(patientName, storedScheduleLabel, isTelugu = true) {
  // Sanitize stored label
  sanitizeReminderText(storedScheduleLabel);

  if (isTelugu) {
    return `నమస్కారం ${patientName} గారు, మీ ${storedScheduleLabel} సమయం అయింది. తీసుకున్నారా? 'తీసుకున్నా' లేదా 'ఇప్పుడు కాదు' అని చెప్పండి.`;
  } else {
    return `${patientName}, it is time for your ${storedScheduleLabel}. Did you take it? Please reply 'taken' or 'not now'.`;
  }
}

/**
 * 3. Verify Patient Consent:
 * Checks if the patient has an active consent record for voice reminders.
 */
function verifyPatientConsent(patientId) {
  const consent = db.queryOne(`
    SELECT has_agreed_to_voice_reminders, consented_by_name, consent_recorded_at 
    FROM consents 
    WHERE patient_id = ? 
    ORDER BY consent_recorded_at DESC LIMIT 1
  `, [patientId]);

  return {
    isConsented: consent ? Boolean(consent.has_agreed_to_voice_reminders) : false,
    consentDetails: consent
  };
}

/**
 * 4. Emergency Symptom Escalation:
 * Detects alarming symptoms and returns the hardcoded medical safety directive.
 */
function checkForEmergencySymptoms(replyText) {
  if (!replyText) return false;
  const lower = replyText.toLowerCase();
  return EMERGENCY_SYMPTOMS.some(symptom => lower.includes(symptom));
}

function getEmergencyEscalationResponse(ashaName = 'లక్ష్మి అక్క', ashaPhone = '98480 22334') {
  return {
    spokenTelugu: `దయచేసి వెంటనే మీ పీహెచ్‌సీ డాక్టర్‌ని లేదా మీ ఆశా కార్యకర్త ${ashaName}ని (${ashaPhone}) సంప్రదించండి. సొంతంగా మందులు మార్చవద్దు.`,
    spokenEnglish: 'Please see a doctor or call your ASHA immediately. Do not alter medications on your own.',
    alertDoctor: true
  };
}

/**
 * 5. Audit Logger:
 * Records who accessed sensitive health records (e.g. HIV register).
 */
function logAuditView(actorId, action, resourceType, details) {
  const auditId = `aud_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  db.run(`
    INSERT INTO audit_logs (id, actor_id, action, resource_type, details)
    VALUES (?, ?, ?, ?, ?)
  `, [auditId, actorId, action, resourceType, details]);

  return auditId;
}

module.exports = {
  FORBIDDEN_DIAGNOSES,
  EMERGENCY_SYMPTOMS,
  sanitizeReminderText,
  buildLockedReminderTemplate,
  verifyPatientConsent,
  checkForEmergencySymptoms,
  getEmergencyEscalationResponse,
  logAuditView
};
