// Seed script with 1 ASHA, 2 households, 4 patients, schedules, and 3 days of reply history
const db = require('./db');

function seedDatabase() {
  const rawDb = db.getRawDb();
  if (!rawDb) {
    console.warn('Database not available for seeding');
    return;
  }
  
  // Clean existing data safely
  try {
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
      DELETE FROM users;
      DELETE FROM user_roles;
      DELETE FROM village_phc_mapping;
      DELETE FROM health_facilities;
      DELETE FROM villages;
      DELETE FROM blocks;
      DELETE FROM sub_districts;
      DELETE FROM districts;
      DELETE FROM states;
    `);
  } catch (e) {
    console.warn('Seed clean note:', e.message);
  }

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
  // 8. INITIAL REGISTER ENTRIES (5 Government Registers)
  // Pregnant register (ANC / Maternal)
  db.run(`
    INSERT INTO register_entries (id, asha_worker_id, patient_id, register_type, entry_date, service_or_drug_delivered, compliance_status, source, source_reminder_id, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ['reg_1', 'asha_1', 'p_anasuya', 'pregnant', today, 'ఐరన్ & ఫోలిక్ యాసిడ్ (IFA) మాత్ర', 'taken', 'voice reply', 'rem_ana_3', 'తీసుకున్నా (Voice Verified)']);

  db.run(`
    INSERT INTO register_entries (id, asha_worker_id, patient_id, register_type, entry_date, service_or_drug_delivered, compliance_status, source, source_reminder_id, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ['reg_1_pnc', 'asha_1', 'p_anasuya', 'pregnant', yesterday, '4వ నెల టిటి ఇంజెక్షన్ & కాల్షియం మాత్రలు', 'taken', 'ASHA manual', null, 'సబ్-సెంటర్ వద్ద టిటి వ్యాక్సిన్ పూర్తయింది']);

  // Child register (<2 Years Growth & Nutrition)
  db.run(`
    INSERT INTO register_entries (id, asha_worker_id, patient_id, register_type, entry_date, service_or_drug_delivered, compliance_status, source, source_reminder_id, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ['reg_child_1', 'asha_1', 'p_sai', 'child', today, 'వృద్ధి పర్యవేక్షణ & బరువు తనిఖీ (Growth Monitoring)', 'taken', 'ASHA manual', null, 'బరువు: 7.2 కిలోలు. సాధారణ శారీరక ఎదుగుదల']);

  db.run(`
    INSERT INTO register_entries (id, asha_worker_id, patient_id, register_type, entry_date, service_or_drug_delivered, compliance_status, source, source_reminder_id, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ['reg_child_2', 'asha_1', 'p_sai', 'child', yesterday, 'విటమిన్-A సిరప్ 1వ డోస్ (Vitamin A Drops)', 'taken', 'voice reply', null, 'తల్లి ధృవీకరించింది (Voice Verified)']);

  // Universal Vaccine register (Immunization)
  db.run(`
    INSERT INTO register_entries (id, asha_worker_id, patient_id, register_type, entry_date, service_or_drug_delivered, compliance_status, source, source_reminder_id, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ['reg_2', 'asha_1', 'p_sai', 'vaccine', today, 'పెంటావాలెంట్-3 & పోలియో (OPV-3)', 'taken', 'ASHA manual', 'rem_sai_1', 'సబ్-సెంటర్లో విజయవంతంగా టీకా ఇవ్వబడింది']);

  db.run(`
    INSERT INTO register_entries (id, asha_worker_id, patient_id, register_type, entry_date, service_or_drug_delivered, compliance_status, source, source_reminder_id, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ['reg_2_prev', 'asha_1', 'p_sai', 'vaccine', yesterday, 'పెంటావాలెంట్-2 & రోటావైరస్ 2వ డోస్', 'taken', 'ASHA manual', null, '10వ వారం షెడ్యూల్ ప్రకారం సమయానికి పూర్తయింది']);

  // Household / NCD register (Hypertension & Diabetes)
  db.run(`
    INSERT INTO register_entries (id, asha_worker_id, patient_id, register_type, entry_date, service_or_drug_delivered, compliance_status, source, source_reminder_id, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ['reg_3', 'asha_1', 'p_venkatiah', 'household', today, 'రక్తపోటు (BP) నియంత్రణ మాత్ర (Amlodipine 5mg)', 'taken', 'voice reply', 'rem_venk_3', 'తీసుకున్నా (Voice Verified) • BP 130/85']);

  db.run(`
    INSERT INTO register_entries (id, asha_worker_id, patient_id, register_type, entry_date, service_or_drug_delivered, compliance_status, source, source_reminder_id, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ['reg_3_sugar', 'asha_1', 'p_venkatiah', 'household', yesterday, 'ఫాస్టింగ్ గ్లూకోజ్ షుగర్ తనిఖీ (132 mg/dL)', 'taken', 'ASHA manual', null, 'నెలవారీ మధుమేహ పర్యవేక్షణ']);

  // HIV/Confidential register (Requires consent & auth)
  db.run(`
    INSERT INTO register_entries (id, asha_worker_id, patient_id, register_type, entry_date, service_or_drug_delivered, compliance_status, source, source_reminder_id, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ['reg_4', 'asha_1', 'p_ravi', 'hiv', today, 'ప్రత్యేక నియమిత చికిత్స (ART Regimen)', 'missed', 'voice reply', 'rem_ravi_3', 'వరుసగా రెండు రోజులు మిస్ అయ్యారు. గృహ సందర్శన అవసరం.']);

  // ========================================================
  // 9. DeFRID / LGD ADMINISTRATIVE HIERARCHY & ROLES SEEDING
  // ========================================================
  
  // States (LGD Code mapped)
  db.run(`
    INSERT INTO states (id, name, state_code, lgd_code) VALUES
    ('st_telangana', 'Telangana', 'TS', '36'),
    ('st_andhra', 'Andhra Pradesh', 'AP', '28'),
    ('st_karnataka', 'Karnataka', 'KA', '29'),
    ('st_tamilnadu', 'Tamil Nadu', 'TN', '33'),
    ('st_maharashtra', 'Maharashtra', 'MH', '27'),
    ('st_uttarpradesh', 'Uttar Pradesh', 'UP', '09')
  `);

  // Districts
  db.run(`
    INSERT INTO districts (id, state_id, name, district_code, lgd_code) VALUES
    ('dist_karimnagar', 'st_telangana', 'Karimnagar', 'TS-KM', '506'),
    ('dist_siddipet', 'st_telangana', 'Siddipet', 'TS-SD', '684'),
    ('dist_hyderabad', 'st_telangana', 'Hyderabad', 'TS-HYD', '505')
  `);

  // Sub-Districts (Mandals / Taluks)
  db.run(`
    INSERT INTO sub_districts (id, district_id, name, sub_district_type, lgd_code) VALUES
    ('sub_manakondur', 'dist_karimnagar', 'Manakondur', 'MANDAL', '04618'),
    ('sub_chigurumamidi', 'dist_karimnagar', 'Chigurumamidi', 'MANDAL', '04619'),
    ('sub_thimmapur', 'dist_karimnagar', 'Thimmapur', 'MANDAL', '04620')
  `);

  // Blocks
  db.run(`
    INSERT INTO blocks (id, district_id, name, lgd_code) VALUES
    ('blk_manakondur', 'dist_karimnagar', 'Manakondur CD Block', 'B04618')
  `);

  // Villages (with official LGD codes)
  db.run(`
    INSERT INTO villages (id, sub_district_id, name, lgd_code) VALUES
    ('vil_thimmapur', 'sub_manakondur', 'Thimmapur', '572450'),
    ('vil_kothapalli', 'sub_manakondur', 'Kothapalli', '572451'),
    ('vil_chenjarla', 'sub_manakondur', 'Chenjarla', '572452'),
    ('vil_sundaragiri', 'sub_chigurumamidi', 'Sundaragiri', '572453'),
    ('vil_mulkanoor', 'sub_chigurumamidi', 'Mulkanoor', '572454')
  `);

  // Health Facilities (HFR - Health Facility Registry ABDM standard)
  db.run(`
    INSERT INTO health_facilities (id, hfr_id, name, facility_type, district_id, sub_district_id) VALUES
    ('fac_thimmapur_sub', 'IN360400891', 'Thimmapur Ayushman Arogya Mandir (Sub-Center)', 'SUB_CENTER', 'dist_karimnagar', 'sub_manakondur'),
    ('fac_manakondur_phc', 'IN360400123', 'Manakondur Primary Health Centre (PHC)', 'PHC', 'dist_karimnagar', 'sub_manakondur'),
    ('fac_chigurumamidi_chc', 'IN360400455', 'Chigurumamidi Community Health Centre (CHC)', 'CHC', 'dist_karimnagar', 'sub_chigurumamidi'),
    ('fac_karimnagar_dh', 'IN360400010', 'Karimnagar District Headquarters Hospital', 'AREA_HOSPITAL', 'dist_karimnagar', NULL)
  `);

  // Village-to-Health-Facility Mapping (Crucial: 1 village maps to multiple facilities)
  db.run(`
    INSERT INTO village_phc_mapping (id, village_id, health_facility_id, is_primary_facility) VALUES
    ('vpm_1', 'vil_thimmapur', 'fac_thimmapur_sub', 1),
    ('vpm_2', 'vil_thimmapur', 'fac_manakondur_phc', 0),
    ('vpm_3', 'vil_thimmapur', 'fac_karimnagar_dh', 0),
    ('vpm_4', 'vil_kothapalli', 'fac_manakondur_phc', 1),
    ('vpm_5', 'vil_sundaragiri', 'fac_chigurumamidi_chc', 1)
  `);

  // User Roles
  db.run(`
    INSERT INTO user_roles (id, role_key, role_name, description, permissions) VALUES
    ('role_asha', 'ASHA', 'Accredited Social Health Activist (ASHA)', 'Doorstep health visit logging, family reminders, registers', '["REGISTERS_WRITE", "REMINDERS_CALL", "VOICE_INPUT"]'),
    ('role_anm', 'ANM', 'Auxiliary Nurse Midwife (ANM)', 'Sub-center immunization oversight, clinical referral escalation', '["REGISTERS_VERIFY", "IMMUNIZATION_APPROVE", "REFERRAL_TRIAGE"]'),
    ('role_mo', 'DOCTOR', 'Medical Officer / Doctor (MBBS)', 'Clinical diagnostic verification, prescription management', '["CLINICAL_DIAGNOSIS", "PRESCRIPTION_AUTHORIZE", "HIGH_RISK_AUDIT"]'),
    ('role_nurse', 'NURSE', 'Staff Nurse', 'Ward admission, ANC clinic support, medication administration', '["ANC_CLINIC_ENTRY", "MEDICATION_ADMIN"]'),
    ('role_pharmacist', 'PHARMACIST', 'Facility Pharmacist', 'Drug inventory, IFA/ORS distribution, medicine refill alerts', '["DRUG_DISPENSE", "STOCK_VERIFY"]'),
    ('role_admin', 'ADMIN', 'District Health Administration Officer', 'User verification, facility jurisdiction mapping, system audit', '["ALL_PERMISSIONS", "USER_VERIFY"]')
  `);

  // Registered Users (LGD & HFR Linked)
  db.run(`
    INSERT INTO users (id, full_name, email, phone, role_id, health_facility_id, village_id, department, designation, council_registration_number, is_verified, verification_status) VALUES
    ('usr_lakshmi', 'Golla Lakshmi', 'lakshmi.asha@telangana.gov.in', '9848022334', 'role_asha', 'fac_thimmapur_sub', 'vil_thimmapur', 'Maternal & Child Health', 'ASHA Worker', 'ASHA-TS-KM-104', 1, 'APPROVED'),
    ('usr_dr_rajesh', 'Dr. Rajesh Varma, MBBS', 'dr.rajesh.varma@telangana.gov.in', '9440198765', 'role_mo', 'fac_manakondur_phc', 'vil_thimmapur', 'Primary Healthcare & Epidemics', 'Medical Officer', 'TSMC/2018/44120', 1, 'APPROVED'),
    ('usr_swapna_anm', 'Swapna Kumari', 'swapna.anm@telangana.gov.in', '9849011223', 'role_anm', 'fac_thimmapur_sub', 'vil_thimmapur', 'Immunization & ANC', 'Auxiliary Nurse Midwife', 'TNMNC/ANM/2019/3321', 1, 'APPROVED'),
    ('usr_venkat_pharma', 'P. Venkat Ramana', 'venkat.pharma@telangana.gov.in', '9989055443', 'role_pharmacist', 'fac_manakondur_phc', NULL, 'Pharmacy & Essential Drugs', 'Pharmacist Gr-II', 'TSPC/PH/2017/1298', 1, 'APPROVED')
  `);

  console.log('✓ Maata Chalu SQLite database seeded successfully with LGD & ABDM HFR data!');
}

if (require.main === module) {
  seedDatabase();
}

module.exports = seedDatabase;
