/**
 * Maata Chalu (మాట చాలు) - Voice-First Health Reminder System
 * Built for rural Telangana families & ASHA workers.
 */

// --- INITIAL SEED DATA ---
const SEED_DATA = {
  asha: {
    name: "గొల్ల లక్ష్మి (Golla Lakshmi)",
    id: "ASHA-TS-KM-104",
    phone: "98480 22334",
    village: "తిమ్మాపూర్ (Thimmapur)",
    subCenter: "తిమ్మాపూర్ సబ్-సెంటర్",
    phc: "మానకొండూరు PHC, కరీంనగర్ జిల్లా"
  },
  patients: [
    {
      id: "P001",
      familyId: "FAM-01",
      familyName: "బోడ కుటుంబం (Boda Family)",
      name: "బోడ అనసూయ",
      englishName: "Boda Anasuya",
      age: 24,
      gender: "F",
      phone: "+91 94401 12345",
      category: "maternal",
      categoryLabel: "గర్భిణి (ANC-2)",
      conditionMedical: "2nd Trimester Pregnancy (18 Weeks)",
      conditionSpokenSafe: "గర్భిణి ఆరోగ్య పోషణ (Maternal Health Care)",
      isConditionPrivate: true,
      regimen: "ఐరన్ & ఫోలిక్ యాసిడ్ (IFA) మాత్ర",
      regimenEnglish: "Iron & Folic Acid (IFA) 100mg",
      dosageSchedule: "రోజూ ఉదయం 8:00 AM (భోజనం తర్వాత)",
      doctorPrescribedBy: "డా. కె. శారద, MBBS, DGO (మానకొండూరు PHC)",
      consentGiven: true,
      consentDate: "2026-10-15",
      todayStatus: "taken", // 'taken' | 'postponed' | 'missed' | 'pending' | 'escalated'
      lastSpokenResponse: "తీసుకున్నా (Taken)",
      lastResponseTime: "ఈరోజు ఉదయం 8:12 AM",
      spokenReminderTelugu: "నమస్కారం అనసూయ గారు. మీ ఉదయపు ఐరన్ మాత్ర వేసుకునే సమయం అయింది. మీరు మాత్ర వేసుకున్నారా?",
      phoneticReminder: "Namaskaram Anasuya gaaru. Mee udayapu iron maathra vesukune samayam ayindi. Meeru maathra vesukunnara?",
      priorityScore: 1, // 1 low, 3 high
      history: [
        { date: "ఈరోజు 8:12 AM", status: "తీసుకున్నారు (Taken)", response: "తీసుకున్నా" },
        { date: "నిన్న 8:05 AM", status: "తీసుకున్నారు (Taken)", response: "తీసుకున్నా" },
        { date: "మొన్న 8:30 AM", status: "తీసుకున్నారు (Taken)", response: "తీసుకున్నా" }
      ]
    },
    {
      id: "P002",
      familyId: "FAM-01",
      familyName: "బోడ కుటుంబం (Boda Family)",
      name: "చిన్నారి సాయి",
      englishName: "Baby Sai (s/o Anasuya)",
      age: "14 వారాలు (14 Weeks)",
      gender: "M",
      phone: "+91 94401 12345 (తల్లి ఫోన్)",
      category: "vaccine",
      categoryLabel: "శిశు టీకా (Immunization)",
      conditionMedical: "National Immunization Schedule (Govt. of Telangana)",
      conditionSpokenSafe: "ప్రభుత్వ ఉచిత శిశు సంరక్షణ టీకా",
      isConditionPrivate: false,
      regimen: "పెంటావాలెంట్-3, OPV-3, రోటా-3 & PCV-2 టీకాలు",
      regimenEnglish: "Pentavalent-3, OPV-3, Rota-3, PCV-2",
      dosageSchedule: "రేపు ఉదయం 9:00 AM నుండి PHC కేంద్రంలో",
      doctorPrescribedBy: "ప్రభుత్వ టీకా షెడ్యూల్ (Govt. Vaccine Protocol)",
      consentGiven: true,
      consentDate: "2026-08-20",
      todayStatus: "pending",
      lastSpokenResponse: "సమాచారం అందించబడింది",
      lastResponseTime: "నిన్న సాయంత్రం 5:00 PM",
      spokenReminderTelugu: "నమస్కారం అనసూయ గారు. రేపు ఉదయం సాయి బాబుకు ప్రభుత్వ 14వ వారాల టీకాల సమయం. ఆరోగ్య కేంద్రానికి తీసుకురండి.",
      phoneticReminder: "Namaskaram Anasuya gaaru. Repu udayam Sai babuku prabhutva 14va vaaraala teekaala samayam. Aarogya kendraniki teesukurandi.",
      priorityScore: 3,
      history: [
        { date: "6వ వారం", status: "టీకా పూర్తయింది", response: "PHC లో వేశారు" },
        { date: "10వ వారం", status: "టీకా పూర్తయింది", response: "సబ్-సెంటర్ లో వేశారు" }
      ]
    },
    {
      id: "P003",
      familyId: "FAM-02",
      familyName: "గుజ్జుల కుటుంబం (Gujjula Family)",
      name: "గుజ్జుల వెంకటయ్య",
      englishName: "Gujjula Venkatiah",
      age: 68,
      gender: "M",
      phone: "+91 98492 45678",
      category: "chronic",
      categoryLabel: "వృద్ధులు / నిరంతర సంరక్షణ",
      conditionMedical: "Essential Hypertension (Stage-2)",
      conditionSpokenSafe: "క్రమబద్ధమైన ఉదయపు ఆరోగ్య మాత్ర",
      isConditionPrivate: true,
      regimen: "రక్తపోటు (Amlodipine 5mg) మాత్ర",
      regimenEnglish: "Tab Amlodipine 5mg",
      dosageSchedule: "రోజూ ఉదయం 7:30 AM (అల్పాహారం తర్వాత)",
      doctorPrescribedBy: "డా. రాజేందర్, సివిల్ అసిస్టెంట్ సర్జన్",
      consentGiven: true,
      consentDate: "2026-06-11",
      todayStatus: "taken",
      lastSpokenResponse: "తీసుకున్నా (Taken)",
      lastResponseTime: "ఈరోజు ఉదయం 7:45 AM",
      spokenReminderTelugu: "నమస్కారం వెంకటయ్య గారు. మీ ఉదయపు మాత్ర వేసుకునే సమయం అయింది. మీరు తీసుకున్నారా?",
      phoneticReminder: "Namaskaram Venkatiah gaaru. Mee udayapu maathra vesukune samayam ayindi. Meeru teesukunnara?",
      priorityScore: 1,
      history: [
        { date: "ఈరోజు 7:45 AM", status: "తీసుకున్నారు (Taken)", response: "తీసుకున్నా" },
        { date: "నిన్న 7:40 AM", status: "తీసుకున్నారు (Taken)", response: "తీసుకున్నా" }
      ]
    },
    {
      id: "P004",
      familyId: "FAM-02",
      familyName: "గుజ్జుల కుటుంబం (Gujjula Family)",
      name: "గుజ్జుల లక్ష్మమ్మ",
      englishName: "Gujjula Laxmamma",
      age: 62,
      gender: "F",
      phone: "+91 98492 45678",
      category: "elderly",
      categoryLabel: "వృద్ధులు (Elder)",
      conditionMedical: "Osteoporosis / Joint Calcium Deficiency",
      conditionSpokenSafe: "మధ్యాహ్నపు పోషక మాత్ర (Calcium Care)",
      isConditionPrivate: true,
      regimen: "కాల్షియం & విటమిన్ D3 మాత్ర",
      regimenEnglish: "Calcium 500mg + Vit D3",
      dosageSchedule: "రోజూ మధ్యాహ్నం 1:00 PM (భోజనం తర్వాత)",
      doctorPrescribedBy: "మానకొండూరు PHC వైద్యులు",
      consentGiven: true,
      consentDate: "2026-06-11",
      todayStatus: "postponed",
      lastSpokenResponse: "ఇప్పుడు కాదు (Not now - requested 2 hr delay)",
      lastResponseTime: "ఈరోజు మధ్యాహ్నం 1:15 PM",
      spokenReminderTelugu: "నమస్కారం లక్ష్మమ్మ గారు. మీ మధ్యాహ్నపు మాత్ర వేసుకున్నారా?",
      phoneticReminder: "Namaskaram Laxmamma gaaru. Mee madhyahnapu maathra vesukunnara?",
      priorityScore: 2,
      history: [
        { date: "ఈరోజు 1:15 PM", status: "వాయిదా (Postponed)", response: "ఇప్పుడు కాదు" },
        { date: "నిన్న 1:10 PM", status: "తీసుకున్నారు (Taken)", response: "తీసుకున్నా" }
      ]
    },
    {
      id: "P005",
      familyId: "FAM-03",
      familyName: "కోమటి కుటుంబం (Kommati Family)",
      name: "కోమటి రవి",
      englishName: "Kommati Ravi",
      age: 34,
      gender: "M",
      phone: "+91 99890 33445",
      category: "chronic",
      categoryLabel: "ప్రత్యేక నిరంతర చికిత్స (Strict Privacy)",
      conditionMedical: "Anti-Retroviral Therapy (TLD Regimen) / Chronic DOTS",
      conditionSpokenSafe: "ఉదయపు ప్రత్యేక ఆరోగ్య సంరక్షణ మాత్ర",
      isConditionPrivate: true, // HARD SAFETY RULE: Never say HIV / TB over phone!
      regimen: "డాక్టర్ సూచించిన ఉదయపు మాత్ర (TLD Daily)",
      regimenEnglish: "Confidential Regimen (Prescribed by ART Center)",
      dosageSchedule: "రోజూ ఉదయం 9:00 AM ఖచ్చితంగా",
      doctorPrescribedBy: "కరీంనగర్ జిల్లా ప్రధాన ఆసుపత్రి స్పెషలిస్ట్",
      consentGiven: true,
      consentDate: "2026-02-14",
      todayStatus: "missed", // Highlighted for ASHA visit
      lastSpokenResponse: "సమాధానం లేదు / కాల్ లిఫ్ట్ చేయలేదు",
      lastResponseTime: "ఈరోజు ఉదయం 9:15 AM & 10:30 AM",
      spokenReminderTelugu: "నమస్కారం రవి గారు. మీ ఉదయపు నియమిత మాత్ర వేసుకునే సమయం అయింది. మీరు మాత్ర వేసుకున్నారా? 'తీసుకున్నా' లేదా 'ఇప్పుడు కాదు' అని చెప్పండి.",
      phoneticReminder: "Namaskaram Ravi gaaru. Mee udayapu niyamitha maathra vesukune samayam ayindi. Meeru maathra vesukunnara?",
      priorityScore: 3, // Urgent: High priority for home visit
      history: [
        { date: "ఈరోజు 9:15 AM", status: "మిస్ అయింది (Missed)", response: "నో ఆన్సర్" },
        { date: "నిన్న 9:02 AM", status: "తీసుకున్నారు (Taken)", response: "తీసుకున్నా" },
        { date: "మొన్న 9:08 AM", status: "తీసుకున్నారు (Taken)", response: "తీసుకున్నా" }
      ]
    },
    {
      id: "P006",
      familyId: "FAM-04",
      familyName: "మల్లెల కుటుంబం (Mallela Family)",
      name: "మల్లెల స్వప్న",
      englishName: "Mallela Swapna",
      age: 21,
      gender: "F",
      phone: "+91 97011 88990",
      category: "maternal",
      categoryLabel: "బాలింత (PNC - 40 Days)",
      conditionMedical: "Postnatal Recovery & Lactation Support",
      conditionSpokenSafe: "బాలింత ఆరోగ్య మాత్ర (PNC Support)",
      isConditionPrivate: true,
      regimen: "పోస్ట్‌నేటల్ ఐరన్ & కాల్షియం మాత్రలు",
      regimenEnglish: "Postnatal IFA + Calcium",
      dosageSchedule: "రోజూ మధ్యాహ్నం 1:30 PM",
      doctorPrescribedBy: "మానకొండూరు PHC మెడికల్ ఆఫీసర్",
      consentGiven: true,
      consentDate: "2026-09-01",
      todayStatus: "taken",
      lastSpokenResponse: "తీసుకున్నా (Taken)",
      lastResponseTime: "ఈరోజు మధ్యాహ్నం 1:40 PM",
      spokenReminderTelugu: "నమస్కారం స్వప్న గారు. మీ మధ్యాహ్నపు బాలింత ఐరన్ మాత్ర తీసుకున్నారా?",
      phoneticReminder: "Namaskaram Swapna gaaru. Mee madhyahnapu baalintha iron maathra teesukunnara?",
      priorityScore: 1,
      history: [
        { date: "ఈరోజు 1:40 PM", status: "తీసుకున్నారు (Taken)", response: "తీసుకున్నా" },
        { date: "నిన్న 1:35 PM", status: "తీసుకున్నారు (Taken)", response: "తీసుకున్నా" }
      ]
    },
    {
      id: "P007",
      familyId: "FAM-04",
      familyName: "మల్లెల కుటుంబం (Mallela Family)",
      name: "మల్లెల చిన్న",
      englishName: "Baby Chinna (d/o Swapna)",
      age: "9 నెలలు (9 Months)",
      gender: "F",
      phone: "+91 97011 88990 (తల్లి ఫోన్)",
      category: "vaccine",
      categoryLabel: "శిశు టీకా (Immunization)",
      conditionMedical: "9-Month National Immunization Due",
      conditionSpokenSafe: "9వ నెల ప్రభుత్వ ఉచిత పోషక & రక్షణ టీకా",
      isConditionPrivate: false,
      regimen: "మీజిల్స్-రుబెల్లా (MR-1) మరియు విటమిన్-A మొదటి చుక్కలు",
      regimenEnglish: "MR-1 (Measles-Rubella) & Vitamin A (1st Dose)",
      dosageSchedule: "గురువారం ఉదయం సబ్-సెంటర్ విలేజ్ హెల్త్ డే (VHND)",
      doctorPrescribedBy: "ప్రభుత్వ వ్యాక్సినేషన్ షెడ్యూల్",
      consentGiven: true,
      consentDate: "2026-09-01",
      todayStatus: "pending",
      lastSpokenResponse: "రాబోయే 2 రోజుల్లో సమయం",
      lastResponseTime: "నిన్న ఉదయం 11:00 AM",
      spokenReminderTelugu: "నమస్కారం స్వప్న గారు. చిన్న పాపకు ఈ గురువారం 9వ నెల మీజిల్స్ టీకా సమయం వచ్చింది. గుర్తుంచుకోండి.",
      phoneticReminder: "Namaskaram Swapna gaaru. Chinna paapaku ee Guruvaaram 9va nela Measles teeka samayam vachindi. Gurtunchukondi.",
      priorityScore: 2,
      history: [
        { date: "14 వారాలు", status: "టీకాలు పూర్తయ్యాయి", response: "OPV-3/Penta-3 పూర్తయింది" }
      ]
    },
    {
      id: "P008",
      familyId: "FAM-05",
      familyName: "రాథోడ్ కుటుంబం (Rathod Family)",
      name: "రాథోడ్ రాములు",
      englishName: "Rathod Ramulu",
      age: 55,
      gender: "M",
      phone: "+91 96180 77665",
      category: "chronic",
      categoryLabel: "నిరంతర మందులు (Chronic)",
      conditionMedical: "Type 2 Diabetes Mellitus",
      conditionSpokenSafe: "రాత్రి భోజనపు ఆరోగ్య మాత్ర",
      isConditionPrivate: true,
      regimen: "షుగర్ నియంత్రణ మాత్ర (Metformin 500mg)",
      regimenEnglish: "Tab Metformin 500mg",
      dosageSchedule: "రోజూ రాత్రి 8:00 PM (భోజనానికి 15 నిమిషాల ముందు)",
      doctorPrescribedBy: "డా. రాజేందర్, సివిల్ అసిస్టెంట్ సర్జన్",
      consentGiven: true,
      consentDate: "2026-05-19",
      todayStatus: "pending",
      lastSpokenResponse: "రాత్రి 8 గంటలకు షెడ్యూల్ చేయబడింది",
      lastResponseTime: "రాబోయేది",
      spokenReminderTelugu: "నమస్కారం రాములు గారు. రాత్రి భోజనానికి ముందు వేసుకునే మీ మాత్ర సమయం అవుతోంది. తీసుకున్నారా?",
      phoneticReminder: "Namaskaram Ramulu gaaru. Raatri bhojananiki mundu vesukune mee maathra samayam avuthondi. Teesukunnara?",
      priorityScore: 1,
      history: [
        { date: "నిన్న 8:10 PM", status: "తీసుకున్నారు (Taken)", response: "తీసుకున్నా" },
        { date: "మొన్న 8:05 PM", status: "తీసుకున్నారు (Taken)", response: "తీసుకున్నా" }
      ]
    }
  ]
};

// --- APP STATE ---
class AppState {
  constructor() {
    this.storageKey = 'maata_chalu_data_v2';
    this.currentLang = 'te'; // 'te' (Telugu) or 'en' (English)
    this.activeTab = 'asha-register'; // 'asha-register' | 'family-simulator' | 'morning-brief' | 'safety-rules'
    this.activeCategoryFilter = 'all';
    this.searchQuery = '';
    this.selectedPatientId = 'P001'; // Default selected for simulator
    this.isCallActive = false;
    this.isListening = false;
    this.isSpeaking = false;
    this.audioContext = null;
    this.recognition = null;

    this.loadData();
  }

  loadData() {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        this.data = JSON.parse(stored);
      } else {
        this.data = JSON.parse(JSON.stringify(SEED_DATA));
        this.saveData();
      }
    } catch (e) {
      console.warn("Storage load error, falling back to seed:", e);
      this.data = JSON.parse(JSON.stringify(SEED_DATA));
    }
  }

  saveData() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.data));
    } catch (e) {
      console.error("Storage save error:", e);
    }
  }

  resetToSeed() {
    this.data = JSON.parse(JSON.stringify(SEED_DATA));
    this.saveData();
    renderAll();
    showToast("డేటా ప్రారంభ స్థితికి రీసెట్ చేయబడింది (Reset to seed data)");
  }

  getPatient(id) {
    return this.data.patients.find(p => p.id === id) || this.data.patients[0];
  }

  updatePatientStatus(id, newStatus, responseText) {
    const patient = this.data.patients.find(p => p.id === id);
    if (!patient) return;

    patient.todayStatus = newStatus;
    patient.lastSpokenResponse = responseText;
    patient.lastResponseTime = new Date().toLocaleTimeString('te-IN', { hour: '2-digit', minute: '2-digit' });

    // Prepend to history
    patient.history.unshift({
      date: `ఈరోజు ${patient.lastResponseTime}`,
      status: newStatus === 'taken' ? 'తీసుకున్నారు (Taken)' :
              newStatus === 'postponed' ? 'వాయిదా (Postponed)' :
              newStatus === 'escalated' ? 'డాక్టర్ అవసరం (Escalated)' : 'మిస్ అయింది (Missed)',
      response: responseText
    });

    if (patient.history.length > 5) patient.history.pop();

    this.saveData();
    renderAll();
  }
}

const state = new AppState();

// --- SOUND EFFECTS (Web Audio API Synthesizer - 100% reliable, zero asset fetch) ---
class SoundFX {
  static getContext() {
    if (!state.audioContext) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        state.audioContext = new AudioCtx();
      }
    }
    if (state.audioContext && state.audioContext.state === 'suspended') {
      state.audioContext.resume();
    }
    return state.audioContext;
  }

  // Realistic phone ring tone
  static playRingTone() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(400, now);
    osc2.frequency.setValueAtTime(450, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.05);
    gain.gain.setValueAtTime(0.18, now + 0.4);
    gain.gain.linearRampToValueAtTime(0.001, now + 0.5);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.5);
    osc2.stop(now + 0.5);
  }

  // Uplifting chime for "తీసుకున్నా" (Taken)
  static playSuccessChime() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5 major triad
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);

      gain.gain.setValueAtTime(0.001, now + idx * 0.08);
      gain.gain.linearRampToValueAtTime(0.15, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.35);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.35);
    });
  }

  // Gentle postponed boop for "ఇప్పుడు కాదు" (Later)
  static playPostponeTone() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.linearRampToValueAtTime(330, now + 0.25);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.3);
  }

  // Emergency Triage alert tone
  static playAlertTone() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.setValueAtTime(450, now + 0.15);
    osc.frequency.setValueAtTime(600, now + 0.3);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.linearRampToValueAtTime(0.001, now + 0.5);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.5);
  }
}

// --- SPEECH ENGINE (Text-To-Speech with Telugu & Smart Fallback) ---
class VoiceEngine {
  static speak(textTelugu, phoneticTelugu, onEndCallback) {
    if (!('speechSynthesis' in window)) {
      console.warn("SpeechSynthesis not supported");
      if (onEndCallback) onEndCallback();
      return;
    }

    // Cancel any previous speech
    window.speechSynthesis.cancel();
    state.isSpeaking = true;
    updateVoiceSpeakingUI(true);

    const voices = window.speechSynthesis.getVoices();
    // Look for Telugu voices first
    let selectedVoice = voices.find(v => v.lang.startsWith('te') || v.lang.includes('te-IN'));

    let textToSpeak = textTelugu;
    let lang = 'te-IN';

    // If no native Telugu voice found, check for Indian English voice and use phonetic text
    if (!selectedVoice) {
      selectedVoice = voices.find(v => v.lang.includes('en-IN') || v.name.includes('India'));
      if (selectedVoice && phoneticTelugu) {
        textToSpeak = phoneticTelugu;
        lang = 'en-IN';
      } else {
        // Fallback to default
        textToSpeak = phoneticTelugu || textTelugu;
        lang = selectedVoice ? selectedVoice.lang : 'en-US';
      }
    }

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = lang;
    if (selectedVoice) utterance.voice = selectedVoice;
    utterance.rate = 0.88; // Slower, clearer cadence for rural Telugu comprehension
    utterance.pitch = 1.05; // Friendly warm pitch

    utterance.onend = () => {
      state.isSpeaking = false;
      updateVoiceSpeakingUI(false);
      if (onEndCallback) onEndCallback();
    };

    utterance.onerror = (err) => {
      console.warn("Speech synthesis error:", err);
      state.isSpeaking = false;
      updateVoiceSpeakingUI(false);
      if (onEndCallback) onEndCallback();
    };

    window.speechSynthesis.speak(utterance);
  }

  static stop() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    state.isSpeaking = false;
    updateVoiceSpeakingUI(false);
  }
}

// Pre-load voices
if ('speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    window.speechSynthesis.getVoices();
  };
}

// --- SPEECH RECOGNITION (Telugu & English Listener) ---
function initSpeechRecognition() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    console.warn("Web Speech Recognition not supported in this browser");
    return null;
  }

  const rec = new SpeechRec();
  rec.continuous = false;
  rec.interimResults = false;
  rec.lang = 'te-IN'; // Prioritize Telugu recognition

  rec.onstart = () => {
    state.isListening = true;
    updateMicListeningUI(true);
  };

  rec.onresult = (event) => {
    const transcript = event.results[0][0].transcript.toLowerCase().trim();
    console.log("Recognized speech:", transcript);
    handleVoiceInput(transcript);
  };

  rec.onerror = (event) => {
    console.warn("Speech recognition error:", event.error);
    state.isListening = false;
    updateMicListeningUI(false);
    showToast(`వాయిస్ ఇన్పుట్ రికార్డ్ కాలేదు (${event.error}). బటన్ నొక్కండి.`);
  };

  rec.onend = () => {
    state.isListening = false;
    updateMicListeningUI(false);
  };

  return rec;
}

// Voice input parser & matcher
function handleVoiceInput(transcript) {
  const t = transcript.toLowerCase();
  const currentPatient = state.getPatient(state.selectedPatientId);

  // Match TAKEN / TEESUKUNNA
  if (
    t.includes('తీసుకున్నా') || t.includes('తీసుకున్న') || t.includes('వేశా') ||
    t.includes('వేసుకున్నా') || t.includes('తీసుకుంటా') || t.includes('teesukunna') ||
    t.includes('tisukunna') || t.includes('taken') || t.includes('yes') || t.includes('done')
  ) {
    onAnswerTaken();
    return;
  }

  // Match POSTPONE / IPPUDU KAADU
  if (
    t.includes('ఇప్పుడు కాదు') || t.includes('కాదు') || t.includes('తర్వాత') ||
    t.includes('వద్దు') || t.includes('ippudu kaadu') || t.includes('ippud kaadu') ||
    t.includes('kadu') || t.includes('later') || t.includes('not now') || t.includes('after')
  ) {
    onAnswerPostpone();
    return;
  }

  // Match EMERGENCY / WORRYING SYMPTOMS / HARD SAFETY RULE 4
  if (
    t.includes('బాధ') || t.includes('నొప్పి') || t.includes('డాక్టర్') ||
    t.includes('జ్వరం') || t.includes('వాంతులు') || t.includes('చక్కర') ||
    t.includes('కళ్ళు తిరుగు') || t.includes('pain') || t.includes('doctor') ||
    t.includes('fever') || t.includes('emergency') || t.includes('problem')
  ) {
    onAnswerEmergency();
    return;
  }

  // If unclear, speak gentle Telugu guidance
  showToast(`విన్న మాట: "${transcript}" - దయచేసి 'తీసుకున్నా' లేదా 'ఇప్పుడు కాదు' అని చెప్పండి`);
  VoiceEngine.speak(
    "క్షమించండి, అర్థం కాలేదు. మీరు మాత్ర వేసుకున్నారా? 'తీసుకున్నా' లేదా 'ఇప్పుడు కాదు' అని మాత్రమే చెప్పండి.",
    "Kshaminchandi, artham kaaledu. Meeru maathra vesukunnara? 'Teesukunna' leda 'Ippudu kaadu' ani maatrame cheppandi."
  );
}

// --- CALL SIMULATOR ACTIONS ---
function startFamilyCall(patientId) {
  if (patientId) state.selectedPatientId = patientId;
  const p = state.getPatient(state.selectedPatientId);

  state.isCallActive = true;
  SoundFX.playRingTone();

  renderSimulator();
  switchTab('family-simulator');

  setTimeout(() => {
    SoundFX.playRingTone();
  }, 900);

  // After 2 ringtones, simulate call answer & start Telugu TTS
  setTimeout(() => {
    const callStatusEl = document.getElementById('call-connection-status');
    if (callStatusEl) {
      callStatusEl.textContent = 'కాల్ కనెక్ట్ అయింది • Spoken Telugu';
      callStatusEl.className = 'text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 animate-pulse';
    }

    // Speak prompt
    VoiceEngine.speak(p.spokenReminderTelugu, p.phoneticReminder, () => {
      // Prompt user to speak after reminder finishes
      if (document.getElementById('mic-listening-hint')) {
        document.getElementById('mic-listening-hint').classList.remove('hidden');
      }
    });
  }, 2200);
}

function onAnswerTaken() {
  VoiceEngine.stop();
  SoundFX.playSuccessChime();

  const p = state.getPatient(state.selectedPatientId);
  state.updatePatientStatus(p.id, 'taken', 'తీసుకున్నా (Taken by Voice)');

  const confirmationMsg = `ధన్యవాదాలు ${p.name.split(' ')[0]} గారు. మీ సమాధానం నమోదు చేయబడింది. శుభదినం!`;
  const confirmationPhonetic = `Dhanyavaadaalu ${p.englishName.split(' ')[0]} gaaru. Mee samaadhanam namodu cheyabadindi. Shubhadinam!`;

  showCallFeedbackBanner('taken', 'తీసుకున్నారు • Taken Recorded', 'ఆశా రిజిస్టర్‌లో ఆటో-ఫిల్ అయింది');

  VoiceEngine.speak(confirmationMsg, confirmationPhonetic, () => {
    setTimeout(() => {
      endCall();
    }, 1200);
  });
}

function onAnswerPostpone() {
  VoiceEngine.stop();
  SoundFX.playPostponeTone();

  const p = state.getPatient(state.selectedPatientId);
  state.updatePatientStatus(p.id, 'postponed', 'ఇప్పుడు కాదు (Later - 2 hrs)');

  const confirmationMsg = `సరే ${p.name.split(' ')[0]} గారు. 2 గంటల తర్వాత మళ్లీ ఫోన్ ద్వారా గుర్తుచేస్తాము. మర్చిపోకండి.`;
  const confirmationPhonetic = `Sare ${p.englishName.split(' ')[0]} gaaru. Rendu gantala tarvaatha malli gurtuchestaamu. Marchipokandi.`;

  showCallFeedbackBanner('postponed', 'ఇప్పుడు కాదు • Postponed (2 hrs)', 'ఆశా రిజిస్టర్‌లో వాయిదా పడింది');

  VoiceEngine.speak(confirmationMsg, confirmationPhonetic, () => {
    setTimeout(() => {
      endCall();
    }, 1200);
  });
}

function onAnswerEmergency() {
  VoiceEngine.stop();
  SoundFX.playAlertTone();

  const p = state.getPatient(state.selectedPatientId);
  state.updatePatientStatus(p.id, 'escalated', 'సమస్య ఉంది • Urgent Doctor Escalation');

  // HARD SAFETY RULE: Escalate immediately to doctor / ASHA
  const warningMsg = `దయచేసి వెంటనే మీ పీహెచ్‌సీ డాక్టర్‌ని లేదా మీ ఆశా కార్యకర్త లక్ష్మి అక్కని (98480 22334) సంప్రదించండి. సొంతంగా మందులు మార్చవద్దు.`;
  const warningPhonetic = `Dayachesi ventane mee PHC doctor ni leda mee ASHA karyakartha Lakshmi akkani sampradinchandi. Sontamga mandulu maarchavaddu.`;

  showCallFeedbackBanner('escalated', 'హెచ్చరిక: డాక్టర్‌ని సంప్రదించండి!', 'ఆశా కార్యకర్తకు అత్యవసర అలర్ట్ పంపబడింది');

  VoiceEngine.speak(warningMsg, warningPhonetic, null);
}

function endCall() {
  VoiceEngine.stop();
  state.isCallActive = false;
  renderSimulator();
}

function toggleMic() {
  if (state.isListening) {
    if (state.recognition) state.recognition.stop();
    state.isListening = false;
    updateMicListeningUI(false);
  } else {
    if (!state.recognition) {
      state.recognition = initSpeechRecognition();
    }
    if (state.recognition) {
      try {
        state.recognition.start();
      } catch (e) {
        console.warn("Mic start error:", e);
      }
    } else {
      showToast("బ్రౌజర్‌లో మైక్ అందుబాటులో లేదు. దిగువ బటన్లు ఉపయోగించండి.");
    }
  }
}

function updateMicListeningUI(isListening) {
  const btn = document.getElementById('mic-trigger-btn');
  const wave = document.getElementById('mic-waves');
  const label = document.getElementById('mic-status-label');

  if (btn) {
    if (isListening) {
      btn.classList.add('bg-rose-600', 'ring-8', 'ring-rose-200', 'animate-pulse');
      btn.classList.remove('bg-emerald-600');
      if (label) label.textContent = 'వినబడుతోంది... మాట్లాడండి ("తీసుకున్నా" లేదా "ఇప్పుడు కాదు")';
      if (wave) wave.classList.remove('hidden');
    } else {
      btn.classList.remove('bg-rose-600', 'ring-8', 'ring-rose-200', 'animate-pulse');
      btn.classList.add('bg-emerald-600');
      if (label) label.textContent = 'మైక్రోఫోన్ నొక్కి సమాధానం చెప్పండి (Speak Now)';
      if (wave) wave.classList.add('hidden');
    }
  }
}

function updateVoiceSpeakingUI(isSpeaking) {
  const wave = document.getElementById('spoken-audio-wave');
  if (wave) {
    if (isSpeaking) {
      wave.classList.remove('hidden');
    } else {
      wave.classList.add('hidden');
    }
  }
}

function showCallFeedbackBanner(type, title, subtitle) {
  const banner = document.getElementById('call-response-banner');
  if (!banner) return;

  const bg = type === 'taken' ? 'bg-emerald-50 border-emerald-300 text-emerald-900' :
             type === 'postponed' ? 'bg-amber-50 border-amber-300 text-amber-900' :
             'bg-rose-50 border-rose-300 text-rose-900';

  banner.className = `p-4 rounded-xl border-2 mb-4 text-center ${bg} animate-bounce`;
  banner.innerHTML = `
    <div class="text-base font-bold">${title}</div>
    <div class="text-xs mt-1 font-medium opacity-90">${subtitle}</div>
  `;
  banner.classList.remove('hidden');

  setTimeout(() => {
    banner.classList.add('hidden');
  }, 4500);
}

// --- ASHA MORNING VOICE BRIEFING ---
function playMorningBriefingAudio() {
  const morningTelugu = `నమస్కారం లక్ష్మి అక్కా. మీ తిమ్మాపూర్ ఉపకేంద్రం పరిధిలో నేటి ఉదయపు నివేదిక. మొత్తం ఎనిమిది మందిలో నలుగురు మందులు సమయానికి తీసుకున్నారు. ఈరోజు మీరు ముగ్గురిని ప్రాధాన్యతతో గమనించాలి. ఒకటి: కోమటి రవి గారు రాత్రి మాత్ర మిస్ అయ్యారు, వారి ఇంటికి వెళ్లి పరామర్శించండి. రెండు: చిన్నారి సాయికి రేపు పద్నాలుగో వారం పెంటావాలెంట్ మూడు మరియు పోలియో టీకా ఉంది, తల్లి అనసూయకు గుర్తుచేయండి. మూడు: గుజ్జుల లక్ష్మమ్మ గారు మధ్యాహ్నం మాత్ర ఇప్పుడు కాదు అన్నారు, మళ్ళీ పర్యవేక్షించండి. శుభదినం!`;

  const morningPhonetic = `Namaskaram Lakshmi akka. Mee Thimmapur sub-center paridhilo neti udayapu nivedika. Motham 8 mandilo 4 mandhi mandulu samayaniki teesukunnaru. Eeroju meeru muggurini praadhanyathatho gamaninchaali. 1: Kommati Ravi gaaru raatri maathra miss ayyaaru, vaari intiki velli paraamarsinchandi. 2: Chinnari Saiki repu 14va vaaram Pentavalent-3 mariyu Polio teeka undi, thalli Anasuyaku gurtucheyandi. 3: Gujjula Laxmamma gaaru madhyahnam maathra ippudu kaadu annaaru, malli paryavekshinchandi. Shubhadinam!`;

  const playBtn = document.getElementById('play-briefing-btn');
  const briefWave = document.getElementById('briefing-wave');

  if (state.isSpeaking) {
    VoiceEngine.stop();
    if (playBtn) playBtn.innerHTML = `<span>▶️</span> <span>వాయిస్ సారాంశం వినండి (Listen Spoken Briefing)</span>`;
    if (briefWave) briefWave.classList.add('hidden');
    return;
  }

  if (playBtn) playBtn.innerHTML = `<span>⏹️</span> <span>ఆపండి (Stop Speaking)</span>`;
  if (briefWave) briefWave.classList.remove('hidden');

  VoiceEngine.speak(morningTelugu, morningPhonetic, () => {
    if (playBtn) playBtn.innerHTML = `<span>▶️</span> <span>మళ్లీ వినండి (Listen Again)</span>`;
    if (briefWave) briefWave.classList.add('hidden');
  });
}

// --- ONBOARDING NEW PATIENT (VOICE & FORM WITH CONSENT) ---
function openOnboardModal() {
  const modal = document.getElementById('onboard-modal');
  if (modal) modal.classList.remove('hidden');
}

function closeOnboardModal() {
  const modal = document.getElementById('onboard-modal');
  if (modal) modal.classList.add('hidden');
}

function handleOnboardSubmit(event) {
  event.preventDefault();
  const form = event.target;

  const consentChecked = form.consentCheckbox.checked;
  if (!consentChecked) {
    alert("రక్షణ నియమం: కుటుంబ సభ్యుల లేదా రోగి సమ్మతి (Consent) తప్పనిసరి!");
    return;
  }

  const name = form.patientName.value.trim();
  const familyName = form.familyName.value.trim();
  const phone = form.phone.value.trim();
  const category = form.category.value;
  const regimen = form.regimen.value.trim();
  const schedule = form.schedule.value.trim();
  const doctor = form.prescribedDoctor.value.trim();
  const isPrivate = form.privacyCheckbox.checked;

  const newPatient = {
    id: `P00${state.data.patients.length + 1}`,
    familyId: `FAM-0${state.data.patients.length + 1}`,
    familyName: familyName.includes('కుటుంబం') ? familyName : `${familyName} కుటుంబం`,
    name: name,
    englishName: name,
    age: form.age.value.trim() || 30,
    gender: form.gender.value,
    phone: phone,
    category: category,
    categoryLabel: category === 'maternal' ? 'గర్భిణి / బాలింత' :
                   category === 'vaccine' ? 'శిశు టీకా' :
                   category === 'elderly' ? 'వృద్ధుల సంరక్షణ' : 'నిరంతర చికిత్స',
    conditionMedical: form.conditionNotes.value.trim() || "డాక్టర్ సూచనల మేరకు",
    conditionSpokenSafe: isPrivate ? "ఉదయపు ప్రత్యేక ఆరోగ్య సంరక్షణ మాత్ర" : regimen,
    isConditionPrivate: isPrivate,
    regimen: regimen,
    regimenEnglish: regimen,
    dosageSchedule: schedule,
    doctorPrescribedBy: doctor,
    consentGiven: true,
    consentDate: new Date().toISOString().split('T')[0],
    todayStatus: 'pending',
    lastSpokenResponse: 'కొత్తగా నమోదు చేయబడింది',
    lastResponseTime: 'ఇప్పుడే',
    spokenReminderTelugu: `నమస్కారం ${name} గారు. మీ నియమిత మాత్ర లేదా టీకా సమయం అయింది. తీసుకున్నారా? 'తీసుకున్నా' లేదా 'ఇప్పుడు కాదు' అని చెప్పండి.`,
    phoneticReminder: `Namaskaram ${name} gaaru. Mee niyamitha maathra samayam ayindi. Teesukunnara? 'Teesukunna' leda 'Ippudu kaadu' ani cheppandi.`,
    priorityScore: 2,
    history: [
      { date: "ఈరోజు", status: "నమోదు పూర్తయింది", response: "సమ్మతి పొందబడింది (Consent Given)" }
    ]
  };

  state.data.patients.push(newPatient);
  state.saveData();
  closeOnboardModal();
  renderAll();
  showToast(`నూతన సభ్యులు "${name}" విజయవంతంగా రిజిస్టర్ అయ్యారు!`);
}

// --- TOAST NOTIFICATION ---
function showToast(msg) {
  const toast = document.getElementById('app-toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.remove('translate-y-24', 'opacity-0');
  setTimeout(() => {
    toast.classList.add('translate-y-24', 'opacity-0');
  }, 3500);
}

// --- TAB SWITCHER ---
function switchTab(tabId) {
  state.activeTab = tabId;
  const tabs = ['asha-register', 'family-simulator', 'morning-brief', 'safety-rules'];

  tabs.forEach(t => {
    const section = document.getElementById(`section-${t}`);
    const navBtn = document.getElementById(`nav-${t}`);
    if (section) {
      if (t === tabId) {
        section.classList.remove('hidden');
      } else {
        section.classList.add('hidden');
      }
    }
    if (navBtn) {
      if (t === tabId) {
        navBtn.classList.add('bg-emerald-700', 'text-white', 'shadow-md');
        navBtn.classList.remove('text-emerald-100', 'hover:bg-emerald-800');
      } else {
        navBtn.classList.remove('bg-emerald-700', 'text-white', 'shadow-md');
        navBtn.classList.add('text-emerald-100', 'hover:bg-emerald-800');
      }
    }
  });

  if (tabId === 'family-simulator') {
    renderSimulator();
  }
}

// --- RENDER FUNCTIONS ---
function renderAshaRegister() {
  const container = document.getElementById('patient-register-list');
  const countStatsEl = document.getElementById('register-stats-badge');
  if (!container) return;

  const filtered = state.data.patients.filter(p => {
    // Search query
    const matchesSearch = state.searchQuery === '' ||
      p.name.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
      p.englishName.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
      p.familyName.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
      p.phone.includes(state.searchQuery);

    // Category filter
    let matchesCategory = true;
    if (state.activeCategoryFilter === 'priority') {
      matchesCategory = p.todayStatus === 'missed' || p.todayStatus === 'escalated' || p.priorityScore === 3;
    } else if (state.activeCategoryFilter === 'maternal') {
      matchesCategory = p.category === 'maternal';
    } else if (state.activeCategoryFilter === 'vaccine') {
      matchesCategory = p.category === 'vaccine';
    } else if (state.activeCategoryFilter === 'chronic') {
      matchesCategory = p.category === 'chronic' || p.category === 'elderly';
    }

    return matchesSearch && matchesCategory;
  });

  if (countStatsEl) {
    const total = state.data.patients.length;
    const taken = state.data.patients.filter(p => p.todayStatus === 'taken').length;
    const missed = state.data.patients.filter(p => p.todayStatus === 'missed').length;
    const postponed = state.data.patients.filter(p => p.todayStatus === 'postponed').length;

    countStatsEl.innerHTML = `
      <div class="grid grid-cols-4 gap-2 text-center text-xs">
        <div class="bg-emerald-50 text-emerald-800 p-2 rounded-lg font-bold">
          <div class="text-base">${taken}</div>
          <div>తీసుకున్నారు (Taken)</div>
        </div>
        <div class="bg-amber-50 text-amber-800 p-2 rounded-lg font-bold">
          <div class="text-base">${postponed}</div>
          <div>వాయిదా (Postponed)</div>
        </div>
        <div class="bg-rose-50 text-rose-800 p-2 rounded-lg font-bold">
          <div class="text-base">${missed}</div>
          <div>మిస్ అయ్యారు (Missed)</div>
        </div>
        <div class="bg-slate-100 text-slate-800 p-2 rounded-lg font-bold">
          <div class="text-base">${total}</div>
          <div>మొత్తం (Total)</div>
        </div>
      </div>
    `;
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="p-8 text-center text-slate-500 bg-white rounded-xl border border-dashed border-slate-300">
        <p class="text-base font-semibold">ఫిల్టర్‌కు సరిపోలే రికార్డులు లేవు</p>
        <p class="text-xs mt-1">వేరే ఫిల్టర్ ఎంచుకోండి లేదా రీసెట్ చేయండి.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(p => {
    const statusBadge =
      p.todayStatus === 'taken' ?
        `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
          <span class="w-2 h-2 rounded-full bg-emerald-600"></span> తీసుకున్నారు (Taken)
        </span>` :
      p.todayStatus === 'postponed' ?
        `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
          <span class="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span> వాయిదా (2 గం. తర్వాత)
        </span>` :
      p.todayStatus === 'escalated' ?
        `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 animate-pulse">
          🚨 డాక్టర్ అవసరం (Escalated)
        </span>` :
      p.todayStatus === 'missed' ?
        `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
          ⚠️ మిస్ అయింది (సందర్శించాలి)
        </span>` :
        `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
          🕒 రాబోయే సమయం (Pending)
        </span>`;

    const privacyBadge = p.isConditionPrivate ?
      `<span class="inline-flex items-center gap-0.5 text-[10px] bg-indigo-50 text-indigo-700 font-semibold px-1.5 py-0.5 rounded border border-indigo-200" title="Illness name hidden over voice">
        🔒 గోప్యత రక్షణ (Condition Hidden)
      </span>` : '';

    return `
      <div class="bg-white rounded-2xl p-4 shadow-sm border ${p.priorityScore === 3 ? 'border-l-4 border-l-rose-500 border-slate-200' : 'border-slate-200'} hover:shadow-md transition">
        <div class="flex items-start justify-between gap-2">
          <div>
            <div class="flex items-center gap-2 flex-wrap">
              <h3 class="text-base font-bold text-slate-900">${p.name}</h3>
              <span class="text-xs text-slate-500">(${p.age} సం., ${p.gender})</span>
              ${privacyBadge}
            </div>
            <div class="text-xs text-slate-600 font-medium mt-0.5">
              <span>🏡 ${p.familyName}</span> • <span>📞 ${p.phone}</span>
            </div>
          </div>
          <div>${statusBadge}</div>
        </div>

        <div class="mt-3 bg-slate-50 rounded-xl p-2.5 text-xs grid grid-cols-1 sm:grid-cols-2 gap-2 border border-slate-100">
          <div>
            <span class="text-slate-500 block font-semibold text-[11px]">డాక్టర్ నిర్ధారించిన షెడ్యూల్ (Prescription):</span>
            <span class="text-slate-800 font-bold">${p.regimen}</span>
            <span class="text-slate-500 block text-[11px]">${p.dosageSchedule}</span>
          </div>
          <div>
            <span class="text-slate-500 block font-semibold text-[11px]">వాయిస్ కాల్ ప్రతిస్పందన (Spoken Reply):</span>
            <span class="text-slate-800 font-bold">🗣️ "${p.lastSpokenResponse}"</span>
            <span class="text-slate-500 block text-[11px]">నమోదు సమయం: ${p.lastResponseTime}</span>
          </div>
        </div>

        <div class="mt-3 flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-slate-100">
          <div class="text-[11px] text-slate-500 flex items-center gap-1">
            <span class="text-emerald-600 font-bold">✓ సమ్మతి పొందింది</span> (${p.consentDate})
          </div>
          <div class="flex items-center gap-2">
            <button onclick="startFamilyCall('${p.id}')" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition active:scale-95">
              <span>📞</span> <span>రిమైండర్ కాల్ సిమ్యులేట్</span>
            </button>
            <button onclick="markVisited('${p.id}')" class="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition">
              <span>🏠</span> <span>సందర్శించాను</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function markVisited(id) {
  const p = state.getPatient(id);
  p.todayStatus = 'taken';
  p.lastSpokenResponse = 'ఆశా ప్రత్యక్ష గృహ సందర్శన (Direct Home Visit)';
  p.lastResponseTime = new Date().toLocaleTimeString('te-IN', { hour: '2-digit', minute: '2-digit' });
  state.saveData();
  renderAll();
  showToast(`${p.name} గారి గృహ సందర్శన పూర్తయినట్లు నమోదు చేయబడింది!`);
}

function renderSimulator() {
  const p = state.getPatient(state.selectedPatientId);
  const patientSelect = document.getElementById('sim-patient-select');
  if (patientSelect) {
    patientSelect.value = p.id;
  }

  const nameEl = document.getElementById('sim-patient-name');
  const detailsEl = document.getElementById('sim-patient-details');
  const spokenTextEl = document.getElementById('sim-spoken-script');
  const privacyShieldEl = document.getElementById('sim-privacy-shield-badge');

  if (nameEl) nameEl.textContent = `${p.name} (${p.englishName})`;
  if (detailsEl) detailsEl.textContent = `${p.familyName} • ${p.phone} • ${p.categoryLabel}`;
  if (spokenTextEl) spokenTextEl.textContent = `"${p.spokenReminderTelugu}"`;

  if (privacyShieldEl) {
    if (p.isConditionPrivate) {
      privacyShieldEl.innerHTML = `
        <div class="bg-indigo-50 border border-indigo-200 rounded-xl p-3 text-xs text-indigo-900 flex items-start gap-2">
          <span class="text-base">🛡️</span>
          <div>
            <strong class="font-bold">కఠిన రక్షణ నియమం వర్తిస్తోంది (Illness Privacy Shield):</strong>
            <p class="mt-0.5 text-[11px] text-indigo-700">ఈ వ్యక్తి చికిత్స రకం (${p.conditionMedical}) ఫోన్ సంభాషణలో ఎక్కడా ప్రస్తావించబడదు. ఇరుగుపొరుగు విన్నా వ్యాధి పేరు తెలియదు.</p>
          </div>
        </div>
      `;
    } else {
      privacyShieldEl.innerHTML = `
        <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-900 flex items-start gap-2">
          <span class="text-base">💉</span>
          <div>
            <strong class="font-bold">ప్రభుత్వ ప్రామాణిక షెడ్యూల్ (Standard Govt Protocol):</strong>
            <p class="mt-0.5 text-[11px] text-emerald-700">ప్రభుత్వ పోషణ & వ్యాక్సినేషన్ షెడ్యూల్ మాత్రమే పునరావృతం చేయబడుతుంది.</p>
          </div>
        </div>
      `;
    }
  }

  // Update simulator response status indicator
  const statusIndicatorEl = document.getElementById('sim-current-status');
  if (statusIndicatorEl) {
    statusIndicatorEl.textContent = `ప్రస్తుత స్థితి: ${p.lastSpokenResponse} (${p.lastResponseTime})`;
  }
}

function renderAll() {
  renderAshaRegister();
  renderSimulator();
}

// --- EVENT LISTENERS INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
  renderAll();

  // Populate patient select in simulator
  const selectEl = document.getElementById('sim-patient-select');
  if (selectEl) {
    selectEl.innerHTML = state.data.patients.map(p => `
      <option value="${p.id}">${p.name} - ${p.categoryLabel} (${p.todayStatus})</option>
    `).join('');

    selectEl.addEventListener('change', (e) => {
      state.selectedPatientId = e.target.value;
      renderSimulator();
    });
  }

  // Search input listener
  const searchInput = document.getElementById('search-patients');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value.trim();
      renderAshaRegister();
    });
  }

  // Filter pills
  const filterButtons = document.querySelectorAll('.filter-pill');
  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      filterButtons.forEach(b => {
        b.classList.remove('bg-emerald-700', 'text-white');
        b.classList.add('bg-white', 'text-slate-700', 'border-slate-300');
      });
      btn.classList.add('bg-emerald-700', 'text-white');
      btn.classList.remove('bg-white', 'text-slate-700', 'border-slate-300');
      state.activeCategoryFilter = btn.dataset.filter;
      renderAshaRegister();
    });
  });

  // Language toggle listener
  const langToggle = document.getElementById('lang-toggle-btn');
  if (langToggle) {
    langToggle.addEventListener('click', () => {
      state.currentLang = state.currentLang === 'te' ? 'en' : 'te';
      document.body.classList.toggle('lang-en', state.currentLang === 'en');
      langToggle.textContent = state.currentLang === 'te' ? 'English / తెలుగు' : 'తెలుగు / English';
      showToast(`భాష మార్చబడింది: ${state.currentLang === 'te' ? 'తెలుగు' : 'English'}`);
    });
  }
});
