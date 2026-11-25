-- Maata Chalu SQLite Schema
-- Strictly complies with Hard Safety Rules & Privacy Separation

CREATE TABLE IF NOT EXISTS asha_workers (
    id TEXT PRIMARY KEY,
    worker_code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    village_name TEXT NOT NULL,
    sub_center TEXT NOT NULL,
    phc_name TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS households (
    id TEXT PRIMARY KEY,
    asha_worker_id TEXT NOT NULL REFERENCES asha_workers(id),
    household_code TEXT UNIQUE NOT NULL,
    head_of_family TEXT NOT NULL,
    hamlet_street TEXT NOT NULL,
    primary_contact_phone TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS patients (
    id TEXT PRIMARY KEY,
    household_id TEXT NOT NULL REFERENCES households(id),
    full_name TEXT NOT NULL,
    alias_name TEXT,
    age_years INTEGER,
    gender TEXT NOT NULL, -- 'FEMALE', 'MALE', 'OTHER'
    phone TEXT NOT NULL,
    category TEXT NOT NULL, -- 'PREGNANT_WOMAN', 'CHILD_UNDER_TWO', 'CHRONIC_ELDERLY', 'TB_PATIENT', 'HIV_PATIENT', 'GENERAL'
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- STRICT PRIVACY ISOLATION FOR SENSITIVE HEALTH CONDITIONS (HIV / TB)
-- Stored separately from reminders; reminder voice engines NEVER read this table.
CREATE TABLE IF NOT EXISTS confidential_health_profiles (
    id TEXT PRIMARY KEY,
    patient_id TEXT UNIQUE NOT NULL REFERENCES patients(id),
    is_hiv_positive INTEGER DEFAULT 0,
    art_registration_number TEXT,
    is_tb_diagnosed INTEGER DEFAULT 0,
    nikshay_id TEXT,
    treating_facility TEXT NOT NULL,
    strict_voice_privacy_flag INTEGER DEFAULT 1,
    clinical_notes TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS consents (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES patients(id),
    consented_by_name TEXT NOT NULL,
    relationship_to_patient TEXT NOT NULL,
    has_agreed_to_voice_reminders INTEGER NOT NULL DEFAULT 0,
    consent_recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    consent_method TEXT DEFAULT 'IN_PERSON_ASHA_VISIT'
);

CREATE TABLE IF NOT EXISTS schedules (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES patients(id),
    schedule_type TEXT NOT NULL, -- 'MEDICINE', 'VACCINE'
    prescribed_by_doctor TEXT NOT NULL,
    clinical_regimen_name TEXT NOT NULL,
    dosage_instructions TEXT NOT NULL,
    voice_prompt_telugu TEXT NOT NULL,   -- Must NOT contain diagnosis
    voice_prompt_phonetic TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT,
    scheduled_time TEXT NOT NULL,        -- '08:00:00'
    recurrence_pattern TEXT DEFAULT 'DAILY',
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reminders (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES patients(id),
    schedule_id TEXT NOT NULL REFERENCES schedules(id),
    scheduled_date TEXT NOT NULL,        -- 'YYYY-MM-DD'
    scheduled_time TEXT NOT NULL,        -- 'HH:MM:SS'
    status TEXT DEFAULT 'SCHEDULED',     -- 'SCHEDULED', 'DISPATCHED', 'TAKEN', 'POSTPONED', 'MISSED', 'ESCALATED'
    dispatch_attempts INTEGER DEFAULT 0,
    dispatched_at DATETIME,
    resolved_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS replies (
    id TEXT PRIMARY KEY,
    reminder_id TEXT NOT NULL REFERENCES reminders(id),
    raw_speech_transcript TEXT NOT NULL,
    recognized_token TEXT NOT NULL,      -- 'TEESUKUNNA', 'IPPUDU_KAADU', 'SYMPTOM_ALERT', 'QUESTION', 'NO_ANSWER'
    confidence_score REAL DEFAULT 1.0,
    captured_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS register_entries (
    id TEXT PRIMARY KEY,
    asha_worker_id TEXT NOT NULL REFERENCES asha_workers(id),
    patient_id TEXT NOT NULL REFERENCES patients(id),
    register_type TEXT NOT NULL,         -- 'pregnant', 'child', 'vaccine', 'household', 'hiv'
    entry_date TEXT NOT NULL,
    service_or_drug_delivered TEXT NOT NULL,
    compliance_status TEXT NOT NULL,     -- 'taken', 'postponed', 'missed', 'due', 'escalated'
    source TEXT NOT NULL,                -- 'voice reply', 'ASHA manual'
    source_reminder_id TEXT REFERENCES reminders(id),
    notes TEXT,
    synced_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    actor_id TEXT NOT NULL,
    action TEXT NOT NULL,
    resource_type TEXT NOT NULL,
    details TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);
