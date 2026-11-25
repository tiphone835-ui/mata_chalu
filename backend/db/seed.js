// Seed script with 1 ASHA, 2 households, 4 patients, schedules, and 3 days of reply history
const db = require('./db');

function seedDatabase() {
  const rawDb = db.getRawDb();
  
  // Clean existing data
  rawDb.exec(`
    DELETE FROM audit_logs;
    DELETE FROM register_entries;
    DELETE FROM replies;
    DELETE FROM reminders;
    DELETE FROM schedules;
    DELETE FROM consents;
    DELETE FROM confidential_health_profiles;
    DELETE FROM patients;
    DELETE FROM households;
    DELETE FROM asha_workers;
  `);

  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  const dayBefore = new Date(Date.now() - 172800000).toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  // 1. ASHA WORKER
  db.run(`
    INSERT INTO asha_workers (id, worker_code, name, phone, village_name, sub_center, phc_name)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `, [
    'asha_1',
    'ASHA-TS-KM-104',
    'గొల్ల లక్ష్మి (Golla Lakshmi)',
    '9848022334',
    'తిమ్మాపూర్ (Thimmapur)',
    'తిమ్మాపూర్ సబ్-సెంటర్',
    'మానకొండూరు PHC, కరీంనగర్ జిల్లా'
  ]);

  // 2. TWO HOUSEHOLDS
  db.run(`
    INSERT INTO households (id, asha_worker_id, household_code, head_of_family, hamlet_street, primary_contact_phone)
    VALUES (?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?)
  `, [
    'hh_boda', 'asha_1', 'HH-THM-01', 'బోడ వెంకటయ్య', 'పాఠశాల వీధి (School Street)', '9440112345',
    'hh_kommati', 'asha_1', 'HH-THM-02', 'కోమటి రవి', 'రామాలయం వెనుక వీధి (Temple Lane)', '9989033445'
  ]);

  // 3. FOUR PATIENTS
  // P1: Boda Anasuya (Pregnant woman)
  db.run(`
    INSERT INTO patients (id, household_id, full_name, alias_name, age_years, gender, phone, category)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, ['p_anasuya', 'hh_boda', 'బోడ అనసూయ', 'Boda Anasuya', 24, 'FEMALE', '9440112345', 'PREGNANT_WOMAN']);

  // P2: Baby Sai (Toddler, 14 weeks)
  db.run(`
    INSERT INTO patients (id, household_id, full_name, alias_name, age_years, gender, phone, category)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, ['p_sai', 'hh_boda', 'చిన్నారి సాయి', 'Baby Sai', 0, 'MALE', '9440112345', 'CHILD_UNDER_TWO']);

  // P3: Boda Venkatiah (Elder with BP)
  db.run(`
    INSERT INTO patients (id, household_id, full_name, alias_name, age_years, gender, phone, category)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, ['p_venkatiah', 'hh_boda', 'బోడ వెంకటయ్య', 'Boda Venkatiah', 68, 'MALE', '9849245678', 'CHRONIC_ELDERLY']);

  // P4: Kommati Ravi (TB/HIV Patient - strictly confidential)
  db.run(`
    INSERT INTO patients (id, household_id, full_name, alias_name, age_years, gender, phone, category)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, ['p_ravi', 'hh_kommati', 'కోమటి రవి', 'Kommati Ravi', 34, 'MALE', '9989033445', 'HIV_PATIENT']);

  // 4. CONFIDENTIAL HEALTH PROFILE FOR RAVI (Isolated table)
  db.run(`
    INSERT INTO confidential_health_profiles (id, patient_id, is_hiv_positive, art_registration_number, is_tb_diagnosed, nikshay_id, treating_facility, clinical_notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    'chp_ravi', 'p_ravi', 1, 'ART-KM-2024-889', 1, 'NIK-TS-4412', 'కరీంనగర్ జిల్లా ప్రధాన ఆసుపత్రి ART సెంటర్',
    'First-line TLD regimen + Isoniazid preventive therapy.'
  ]);

  // 5. CONSENTS FOR ALL 4 PATIENTS
  const consentStmt = `INSERT INTO consents (id, patient_id, consented_by_name, relationship_to_patient, has_agreed_to_voice_reminders) VALUES (?, ?, ?, ?, ?)`;
  db.run(consentStmt, ['c_1', 'p_anasuya', 'బోడ అనసూయ', 'SELF', 1]);
  db.run(consentStmt, ['c_2', 'p_sai', 'బోడ అనసూయ', 'MOTHER', 1]);
  db.run(consentStmt, ['c_3', 'p_venkatiah', 'బోడ వెంకటయ్య', 'SELF', 1]);
  db.run(consentStmt, ['c_4', 'p_ravi', 'కోమటి రవి', 'SELF', 1]);

  // 6. SCHEDULES
  // Anasuya: Iron & Folic Acid after lunch
  db.run(`
    INSERT INTO schedules (id, patient_id, schedule_type, prescribed_by_doctor, clinical_regimen_name, dosage_instructions, voice_prompt_telugu, voice_prompt_phonetic, start_date, scheduled_time)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    'sch_anasuya_ifa', 'p_anasuya', 'MEDICINE', 'డా. శారద (మానకొండూరు PHC)', 'ఐరన్ & ఫోలిక్ యాసిడ్ (IFA) మాత్ర',
    'రోజూ మధ్యాహ్నం భోజనం తర్వాత 1 మాత్ర',
    'నమస్కారం అనసూయ గారు. మీ మధ్యాహ్నపు ఐరన్ మాత్ర వేసుకునే సమయం అయింది. తీసుకున్నారా?',
    'Namaskaram Anasuya gaaru. Mee madhyahnapu iron maathra vesukune samayam ayindi. Meeru teesukunnara?',
    dayBefore, '13:00:00'
  ]);

  // Baby Sai: Pentavalent-3 & Polio vaccine due
  db.run(`
    INSERT INTO schedules (id, patient_id, schedule_type, prescribed_by_doctor, clinical_regimen_name, dosage_instructions, voice_prompt_telugu, voice_prompt_phonetic, start_date, scheduled_time, recurrence_pattern)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    'sch_sai_vaccine', 'p_sai', 'VACCINE', 'ప్రభుత్వ వ్యాక్సినేషన్ షెడ్యూల్', 'పెంటావాలెంట్-3 & పోలియో (OPV-3) టీకాలు',
    '14వ వారం ప్రభుత్వ ఉచిత టీకా మోతాదు',
    'నమస్కారం అనసూయ గారు. రేపు ఉదయం సాయి బాబుకు ప్రభుత్వ 14వ వారాల టీకాల సమయం. ఆరోగ్య కేంద్రానికి తీసుకురండి.',
    'Namaskaram Anasuya gaaru. Repu udayam Sai babuku prabhutva 14va vaaraala teekaala samayam. Aarogya kendraniki teesukurandi.',
    tomorrow, '09:00:00', 'ONCE'
  ]);

  // Venkatiah: BP tablet morning and night
  db.run(`
    INSERT INTO schedules (id, patient_id, schedule_type, prescribed_by_doctor, clinical_regimen_name, dosage_instructions, voice_prompt_telugu, voice_prompt_phonetic, start_date, scheduled_time)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    'sch_venkatiah_bp', 'p_venkatiah', 'MEDICINE', 'డా. రాజేందర్, సివిల్ అసిస్టెంట్ సర్జన్', 'రక్తపోటు (BP) మాత్ర',
    'రోజూ ఉదయం 7:30 AM అల్పాహారం తర్వాత',
    'నమస్కారం వెంకటయ్య గారు. మీ ఉదయపు బీపీ మాత్ర వేసుకునే సమయం అయింది. తీసుకున్నారా?',
    'Namaskaram Venkatiah gaaru. Mee udayapu BP maathra vesukune samayam ayindi. Meeru teesukunnara?',
    dayBefore, '07:30:00'
  ]);

  // Ravi: Chronic regimen (Illness strictly hidden in voice prompt!)
  db.run(`
    INSERT INTO schedules (id, patient_id, schedule_type, prescribed_by_doctor, clinical_regimen_name, dosage_instructions, voice_prompt_telugu, voice_prompt_phonetic, start_date, scheduled_time)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    'sch_ravi_chronic', 'p_ravi', 'MEDICINE', 'కరీంనగర్ జిల్లా ప్రధాన ఆసుపత్రి స్పెషలిస్ట్', 'ఉదయపు నియమిత మాత్ర (TLD Daily)',
    'రోజూ ఉదయం 9:00 AM ఖచ్చితంగా',
    'నమస్కారం రవి గారు. మీ ఉదయపు నియమిత మాత్ర వేసుకునే సమయం అయింది. తీసుకున్నారా?',
    'Namaskaram Ravi gaaru. Mee udayapu niyamitha maathra vesukune samayam ayindi. Meeru maathra vesukunnara?',
    dayBefore, '09:00:00'
  ]);

  // 7. REMINDERS & 3 DAYS OF REPLIES
  // Day Before Yesterday
  db.run(`INSERT INTO reminders (id, patient_id, schedule_id, scheduled_date, scheduled_time, status) VALUES (?, ?, ?, ?, ?, ?)`,
    ['rem_ana_1', 'p_anasuya', 'sch_anasuya_ifa', dayBefore, '13:00:00', 'TAKEN']);
  db.run(`INSERT INTO replies (id, reminder_id, raw_speech_transcript, recognized_token) VALUES (?, ?, ?, ?)`,
    ['rep_ana_1', 'rem_ana_1', 'తీసుకున్నా', 'TEESUKUNNA']);

  db.run(`INSERT INTO reminders (id, patient_id, schedule_id, scheduled_date, scheduled_time, status) VALUES (?, ?, ?, ?, ?, ?)`,
    ['rem_venk_1', 'p_venkatiah', 'sch_venkatiah_bp', dayBefore, '07:30:00', 'TAKEN']);
  db.run(`INSERT INTO replies (id, reminder_id, raw_speech_transcript, recognized_token) VALUES (?, ?, ?, ?)`,
    ['rep_venk_1', 'rem_venk_1', 'వేశాను', 'TEESUKUNNA']);

  db.run(`INSERT INTO reminders (id, patient_id, schedule_id, scheduled_date, scheduled_time, status) VALUES (?, ?, ?, ?, ?, ?)`,
    ['rem_ravi_1', 'p_ravi', 'sch_ravi_chronic', dayBefore, '09:00:00', 'TAKEN']);
  db.run(`INSERT INTO replies (id, reminder_id, raw_speech_transcript, recognized_token) VALUES (?, ?, ?, ?)`,
    ['rep_ravi_1', 'rem_ravi_1', 'తీసుకున్నాను', 'TEESUKUNNA']);

  // Yesterday
  db.run(`INSERT INTO reminders (id, patient_id, schedule_id, scheduled_date, scheduled_time, status) VALUES (?, ?, ?, ?, ?, ?)`,
    ['rem_ana_2', 'p_anasuya', 'sch_anasuya_ifa', yesterday, '13:00:00', 'TAKEN']);
  db.run(`INSERT INTO replies (id, reminder_id, raw_speech_transcript, recognized_token) VALUES (?, ?, ?, ?)`,
    ['rep_ana_2', 'rem_ana_2', 'తీసుకున్నా', 'TEESUKUNNA']);

  db.run(`INSERT INTO reminders (id, patient_id, schedule_id, scheduled_date, scheduled_time, status) VALUES (?, ?, ?, ?, ?, ?)`,
    ['rem_venk_2', 'p_venkatiah', 'sch_venkatiah_bp', yesterday, '07:30:00', 'TAKEN']);
  db.run(`INSERT INTO replies (id, reminder_id, raw_speech_transcript, recognized_token) VALUES (?, ?, ?, ?)`,
    ['rep_venk_2', 'rem_venk_2', 'తీసుకున్నా', 'TEESUKUNNA']);

  // Ravi MISSED yesterday
  db.run(`INSERT INTO reminders (id, patient_id, schedule_id, scheduled_date, scheduled_time, status) VALUES (?, ?, ?, ?, ?, ?)`,
    ['rem_ravi_2', 'p_ravi', 'sch_ravi_chronic', yesterday, '09:00:00', 'MISSED']);
  db.run(`INSERT INTO replies (id, reminder_id, raw_speech_transcript, recognized_token) VALUES (?, ?, ?, ?)`,
    ['rep_ravi_2', 'rem_ravi_2', 'NO_ANSWER_TIMEOUT', 'NO_ANSWER']);

  // Today
  // Anasuya TAKEN
  db.run(`INSERT INTO reminders (id, patient_id, schedule_id, scheduled_date, scheduled_time, status) VALUES (?, ?, ?, ?, ?, ?)`,
    ['rem_ana_3', 'p_anasuya', 'sch_anasuya_ifa', today, '13:00:00', 'TAKEN']);
  db.run(`INSERT INTO replies (id, reminder_id, raw_speech_transcript, recognized_token) VALUES (?, ?, ?, ?)`,
    ['rep_ana_3', 'rem_ana_3', 'తీసుకున్నా', 'TEESUKUNNA']);

  // Venkatiah POSTPONED ("ఇప్పుడు కాదు")
  db.run(`INSERT INTO reminders (id, patient_id, schedule_id, scheduled_date, scheduled_time, status) VALUES (?, ?, ?, ?, ?, ?)`,
    ['rem_venk_3', 'p_venkatiah', 'sch_venkatiah_bp', today, '07:30:00', 'POSTPONED']);
  db.run(`INSERT INTO replies (id, reminder_id, raw_speech_transcript, recognized_token) VALUES (?, ?, ?, ?)`,
    ['rep_venk_3', 'rem_venk_3', 'ఇప్పుడు కాదు', 'IPPUDU_KAADU']);

  // Ravi MISSED again today (triggers top priority in morning summary!)
  db.run(`INSERT INTO reminders (id, patient_id, schedule_id, scheduled_date, scheduled_time, status) VALUES (?, ?, ?, ?, ?, ?)`,
    ['rem_ravi_3', 'p_ravi', 'sch_ravi_chronic', today, '09:00:00', 'MISSED']);
  db.run(`INSERT INTO replies (id, reminder_id, raw_speech_transcript, recognized_token) VALUES (?, ?, ?, ?)`,
    ['rep_ravi_3', 'rem_ravi_3', 'NO_ANSWER_TIMEOUT', 'NO_ANSWER']);

  // Baby Sai: Vaccine scheduled for tomorrow
  db.run(`INSERT INTO reminders (id, patient_id, schedule_id, scheduled_date, scheduled_time, status) VALUES (?, ?, ?, ?, ?, ?)`,
    ['rem_sai_1', 'p_sai', 'sch_sai_vaccine', tomorrow, '09:00:00', 'SCHEDULED']);

  // 8. AUTO-FILLED REGISTER ENTRIES
  // Pregnant register
  db.run(`
    INSERT INTO register_entries (id, asha_worker_id, patient_id, register_type, entry_date, service_or_drug_delivered, compliance_status, source, source_reminder_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ['reg_1', 'asha_1', 'p_anasuya', 'pregnant', today, 'ఐరన్ & ఫోలిక్ యాసిడ్ (IFA) మాత్ర', 'taken', 'voice reply', 'rem_ana_3']);

  // Child/Vaccine register
  db.run(`
    INSERT INTO register_entries (id, asha_worker_id, patient_id, register_type, entry_date, service_or_drug_delivered, compliance_status, source, source_reminder_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ['reg_2', 'asha_1', 'p_sai', 'vaccine', tomorrow, 'పెంటావాలెంట్-3 & పోలియో (OPV-3)', 'due', 'ASHA manual', 'rem_sai_1']);

  // Household / NCD register
  db.run(`
    INSERT INTO register_entries (id, asha_worker_id, patient_id, register_type, entry_date, service_or_drug_delivered, compliance_status, source, source_reminder_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ['reg_3', 'asha_1', 'p_venkatiah', 'household', today, 'రక్తపోటు (BP) నియంత్రణ మాత్ర', 'postponed', 'voice reply', 'rem_venk_3']);

  // HIV/Confidential register (Requires consent & auth)
  db.run(`
    INSERT INTO register_entries (id, asha_worker_id, patient_id, register_type, entry_date, service_or_drug_delivered, compliance_status, source, source_reminder_id, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ['reg_4', 'asha_1', 'p_ravi', 'hiv', today, 'ప్రత్యేక నియమిత చికిత్స (ART)', 'missed', 'voice reply', 'rem_ravi_3', 'వరుసగా రెండు రోజులు మిస్ అయ్యారు. గృహ సందర్శన అవసరం.']);

  console.log('✓ Maata Chalu SQLite database seeded successfully!');
}

if (require.main === module) {
  seedDatabase();
}

module.exports = seedDatabase;
