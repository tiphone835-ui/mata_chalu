// Embedded SQLite Schema for Maata Chalu
// Exported as native JS string to guarantee zero bundling failure on serverless platforms (Vercel)

const SCHEMA_SQL = `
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
    gender TEXT NOT NULL,
    phone TEXT NOT NULL,
    category TEXT NOT NULL,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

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
    schedule_type TEXT NOT NULL,
    prescribed_by_doctor TEXT NOT NULL,
    clinical_regimen_name TEXT NOT NULL,
    dosage_instructions TEXT NOT NULL,
    voice_prompt_telugu TEXT NOT NULL,
    voice_prompt_phonetic TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT,
    scheduled_time TEXT NOT NULL,
    recurrence_pattern TEXT DEFAULT 'DAILY',
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reminders (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES patients(id),
    schedule_id TEXT NOT NULL REFERENCES schedules(id),
    scheduled_date TEXT NOT NULL,
    scheduled_time TEXT NOT NULL,
    status TEXT DEFAULT 'SCHEDULED',
    dispatch_attempts INTEGER DEFAULT 0,
    dispatched_at DATETIME,
    resolved_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS replies (
    id TEXT PRIMARY KEY,
    reminder_id TEXT NOT NULL REFERENCES reminders(id),
    raw_speech_transcript TEXT NOT NULL,
    recognized_token TEXT NOT NULL,
    confidence_score REAL DEFAULT 1.0,
    captured_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS register_entries (
    id TEXT PRIMARY KEY,
    asha_worker_id TEXT NOT NULL REFERENCES asha_workers(id),
    patient_id TEXT NOT NULL REFERENCES patients(id),
    register_type TEXT NOT NULL,
    entry_date TEXT NOT NULL,
    service_or_drug_delivered TEXT NOT NULL,
    compliance_status TEXT NOT NULL,
    source TEXT NOT NULL,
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

CREATE TABLE IF NOT EXISTS states (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    state_code TEXT UNIQUE NOT NULL,
    lgd_code TEXT UNIQUE NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS districts (
    id TEXT PRIMARY KEY,
    state_id TEXT NOT NULL REFERENCES states(id),
    name TEXT NOT NULL,
    district_code TEXT UNIQUE NOT NULL,
    lgd_code TEXT UNIQUE NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sub_districts (
    id TEXT PRIMARY KEY,
    district_id TEXT NOT NULL REFERENCES districts(id),
    name TEXT NOT NULL,
    sub_district_type TEXT NOT NULL DEFAULT 'MANDAL',
    lgd_code TEXT UNIQUE NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS blocks (
    id TEXT PRIMARY KEY,
    district_id TEXT NOT NULL REFERENCES districts(id),
    name TEXT NOT NULL,
    lgd_code TEXT UNIQUE NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS villages (
    id TEXT PRIMARY KEY,
    sub_district_id TEXT NOT NULL REFERENCES sub_districts(id),
    name TEXT NOT NULL,
    lgd_code TEXT UNIQUE NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS health_facilities (
    id TEXT PRIMARY KEY,
    hfr_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    facility_type TEXT NOT NULL,
    district_id TEXT NOT NULL REFERENCES districts(id),
    sub_district_id TEXT REFERENCES sub_districts(id),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS village_phc_mapping (
    id TEXT PRIMARY KEY,
    village_id TEXT NOT NULL REFERENCES villages(id),
    health_facility_id TEXT NOT NULL REFERENCES health_facilities(id),
    is_primary_facility INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(village_id, health_facility_id)
);

CREATE TABLE IF NOT EXISTS user_roles (
    id TEXT PRIMARY KEY,
    role_key TEXT UNIQUE NOT NULL,
    role_name TEXT NOT NULL,
    description TEXT,
    permissions TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT NOT NULL,
    role_id TEXT NOT NULL REFERENCES user_roles(id),
    health_facility_id TEXT NOT NULL REFERENCES health_facilities(id),
    village_id TEXT REFERENCES villages(id),
    department TEXT,
    designation TEXT NOT NULL,
    council_registration_number TEXT,
    is_verified INTEGER DEFAULT 1,
    verification_status TEXT DEFAULT 'APPROVED',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
`;

module.exports = SCHEMA_SQL;
