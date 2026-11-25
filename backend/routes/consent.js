// Consent Route Handler
const db = require('../db/db');

/**
 * POST /consent
 * Body: { patient_id, consented_by_name, relationship_to_patient, has_agreed }
 * Records consent audit trail for sharing voice reminder replies with ASHA.
 */
function handleRecordConsent(req, res) {
  const { patient_id, consented_by_name, relationship_to_patient, has_agreed } = req.body;

  if (!patient_id || !consented_by_name) {
    return res.status(400).json({ error: "Missing required fields: patient_id and consented_by_name are mandatory." });
  }

  const patient = db.queryOne(`SELECT id, full_name FROM patients WHERE id = ?`, [patient_id]);
  if (!patient) {
    return res.status(404).json({ error: `Patient with ID ${patient_id} not found.` });
  }

  const consentId = `c_${Date.now()}`;
  db.run(`
    INSERT INTO consents (id, patient_id, consented_by_name, relationship_to_patient, has_agreed_to_voice_reminders)
    VALUES (?, ?, ?, ?, ?)
  `, [consentId, patient_id, consented_by_name, relationship_to_patient || 'SELF', has_agreed ? 1 : 0]);

  // Log audit
  db.run(`
    INSERT INTO audit_logs (id, actor_id, action, resource_type, details)
    VALUES (?, ?, ?, ?, ?)
  `, [`aud_${Date.now()}`, consented_by_name, 'CONSENT_RECORDED', 'CONSENT', `Consent recorded for ${patient.full_name}: agreed=${has_agreed}`]);

  res.status(201).json({
    success: true,
    consentId,
    patientId: patient_id,
    hasAgreed: !!has_agreed,
    message: has_agreed 
      ? `Consent verified for ${patient.full_name}. Voice reminders active.` 
      : `Consent withheld. Voice reminders deactivated.`
  });
}

module.exports = {
  handleRecordConsent
};
