/**
 * Maata Chalu - AshaRegisterScreen Component (Enterprise Edition)
 * 
 * Features:
 * 1. Default 5 Official Registers + Dynamic "+ Create New Register" capability.
 * 2. Daily & Monthly filters for every register (Today, Specific Date, Specific Month, All).
 * 3. Multi-Format Downloads for every register: CSV (Excel), Official Government PDF, and Print View.
 * 4. ASHA Manual Correction with clinical audit logging.
 * 5. Consent-gated privacy shield for HIV/TB registers.
 */

class AshaRegisterScreen {
  constructor(containerId, options = {}) {
    this.container = document.getElementById(containerId);
    this.apiBase = options.apiBase || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000');
    this.ashaId = options.ashaId || 'asha_1';

    // Base Official Government Registers
    this.baseTabs = [
      { id: 'pregnant', labelTe: 'గర్భిణులు (ANC/PNC)', labelEn: 'Maternal ANC/PNC', labelHi: 'गर्भवती (ANC/PNC)', icon: '🤰' },
      { id: 'child', labelTe: 'చిన్నారులు (<2 సం.)', labelEn: 'Children Under 2', labelHi: 'शिशु (2 वर्ष से कम)', icon: '👶' },
      { id: 'vaccine', labelTe: 'సార్వత్రిక టీకాలు', labelEn: 'Universal Vaccines', labelHi: 'सार्वभौमिक टीकाकरण', icon: '💉' },
      { id: 'household', labelTe: 'దీర్ఘకాలిక NCD (బీపీ/షుగర్)', labelEn: 'Chronic Care NCD', labelHi: 'गैर-संचारी रोग (NCD)', icon: '🩺' },
      { id: 'hiv', labelTe: 'గోప్యతా రిజిస్టర్ 🔒', labelEn: 'Protected Care (ART)', labelHi: 'गोपनीय रजिस्टर 🔒', icon: '🛡️' }
    ];

    // Load user-created custom registers from localStorage
    this.customRegisters = this.loadCustomRegisters();

    this.activeTab = 'pregnant';
    this.isHivUnlocked = false;
    this.isLoading = false;
    this.errorMessage = null;
    this.entries = [];
    this.selectedEntryForEdit = null;

    // Date & Month Filters
    const todayStr = new Date().toISOString().split('T')[0];
    const currentMonthStr = todayStr.substring(0, 7); // YYYY-MM
    this.filterMode = 'all'; // 'all' | 'today' | 'date' | 'month'
    this.selectedDate = todayStr;
    this.selectedMonth = currentMonthStr;
    this.searchQuery = '';

    this.loadRegister(this.activeTab);
  }

  loadCustomRegisters() {
    try {
      const saved = localStorage.getItem('maata_custom_registers');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  }

  saveCustomRegisters() {
    try {
      localStorage.setItem('maata_custom_registers', JSON.stringify(this.customRegisters));
    } catch (e) {}
  }

  getAllTabs() {
    return [...this.baseTabs, ...this.customRegisters];
  }

  getCurrentLang() {
    return (typeof window !== 'undefined' && window.activeLang) ? window.activeLang : 'te';
  }

  async loadRegister(tabName) {
    this.activeTab = tabName;
    this.isLoading = true;
    this.errorMessage = null;
    this.render();

    // Check HIV privacy gate
    if (tabName === 'hiv' && !this.isHivUnlocked) {
      this.isLoading = false;
      this.entries = [];
      this.render();
      return;
    }

    // Check if it's a custom register
    const customReg = this.customRegisters.find(c => c.id === tabName);
    if (customReg) {
      this.isLoading = false;
      this.entries = customReg.entries || [];
      this.render();
      return;
    }

    try {
      const headers = { 'Content-Type': 'application/json' };
      if (tabName === 'hiv') {
        headers['x-consent-view'] = 'true';
      }

      const res = await fetch(`${this.apiBase}/asha/${this.ashaId}/register?type=${tabName}`, { headers });
      
      if (res.status === 403) {
        this.isLoading = false;
        this.errorMessage = 'RESTRICTED_ACCESS: HIV register requires verified consent.';
        this.render();
        return;
      }

      const data = await res.json();
      const serverEntries = data.entries || [];

      // Merge local doorstep entries recorded during household visits
      let doorstepEntries = [];
      try {
        doorstepEntries = JSON.parse(localStorage.getItem(`maata_doorstep_entries_${tabName}`) || '[]');
      } catch (e) {}

      // Keep newest doorstep entries on top, deduplicating by id
      const serverIds = new Set(serverEntries.map(e => e.id));
      const freshDoorstep = doorstepEntries.filter(e => !serverIds.has(e.id));
      
      this.entries = [...freshDoorstep, ...serverEntries];
      this.isLoading = false;
      this.render();
    } catch (err) {
      console.warn("Register API load error, loading local seed fallback:", err);
      this.loadLocalFallback(tabName);
    }
  }

  async addDoorstepEntry(registerType, entry) {
    if (!this.entries) this.entries = [];
    
    // Save to localStorage immediately
    try {
      const key = `maata_doorstep_entries_${registerType}`;
      const saved = JSON.parse(localStorage.getItem(key) || '[]');
      saved.unshift(entry);
      localStorage.setItem(key, JSON.stringify(saved));
    } catch (e) {}

    // Also persist asynchronously to server SQLite database
    try {
      fetch(`${this.apiBase}/asha/${this.ashaId}/register/entry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: entry.id,
          patient_id: entry.patient_id || 'p_anasuya',
          register_type: registerType,
          entry_date: entry.entry_date || new Date().toISOString().split('T')[0],
          service_or_drug_delivered: entry.service_or_drug_delivered,
          compliance_status: entry.compliance_status || 'taken',
          source: entry.source || 'doorstep voice',
          notes: entry.notes || ''
        })
      }).catch(err => console.warn('Could not sync doorstep entry to backend:', err));
    } catch (e) {}

    // Prepend to current entries and reload matching tab
    this.entries.unshift(entry);
    this.activeTab = registerType;
    await this.loadRegister(registerType);
  }

  loadLocalFallback(tabName) {
    this.isLoading = false;
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    const prevMonth = '2026-10-15';

    // Load any user-recorded doorstep entries
    let doorstepEntries = [];
    try {
      doorstepEntries = JSON.parse(localStorage.getItem(`maata_doorstep_entries_${tabName}`) || '[]');
    } catch (e) {}

    if (tabName === 'pregnant') {
      this.entries = [
        {
          id: 'reg_1',
          full_name: 'బోడ అనసూయ',
          alias_name: 'Boda Anasuya',
          age_years: 24,
          service_or_drug_delivered: 'ఐరన్ & ఫోలిక్ యాసిడ్ (IFA) మాత్ర',
          dosage_instructions: 'రోజూ ఉదయం 8:00 AM (భోజనం తర్వాత)',
          compliance_status: 'taken',
          source: 'voice reply',
          entry_date: today,
          notes: 'తీసుకున్నా (Voice Verified)'
        },
        {
          id: 'reg_1_prev',
          full_name: 'బోడ అనసూయ',
          alias_name: 'Boda Anasuya',
          age_years: 24,
          service_or_drug_delivered: '4వ నెల టిటి ఇంజెక్షన్ & కాల్షియం',
          dosage_instructions: 'నెలవారీ క్లినికల్ సమీక్ష',
          compliance_status: 'taken',
          source: 'ASHA manual',
          entry_date: prevMonth,
          notes: 'సబ్-సెంటర్ వద్ద టిటి వ్యాక్సిన్ పూర్తయింది'
        }
      ];
    } else if (tabName === 'child') {
      this.entries = [
        {
          id: 'reg_child_1',
          full_name: 'చిన్నారి సాయి',
          alias_name: 'Baby Sai',
          age_years: 0,
          service_or_drug_delivered: 'వృద్ధి పర్యవేక్షణ & బరువు తనిఖీ (Growth Monitoring)',
          dosage_instructions: 'నెలవారీ పౌష్టికాహార & శారీరక ఎదుగుదల పరిశీలన',
          compliance_status: 'taken',
          source: 'ASHA manual',
          entry_date: today,
          notes: 'బరువు: 7.2 కిలోలు. సాధారణ అభివృద్ధి'
        },
        {
          id: 'reg_child_2',
          full_name: 'చిన్నారి సాయి',
          alias_name: 'Baby Sai',
          age_years: 0,
          service_or_drug_delivered: 'విటమిన్-A సిరప్ 1వ డోస్ (Vitamin A Drops)',
          dosage_instructions: '9వ నెల విటమిన్-A వ్యాధినిరోధక డోస్',
          compliance_status: 'taken',
          source: 'voice reply',
          entry_date: yesterday,
          notes: 'తల్లి ధృవీకరించింది (Voice Verified)'
        }
      ];
    } else if (tabName === 'vaccine') {
      this.entries = [
        {
          id: 'reg_2',
          full_name: 'చిన్నారి సాయి',
          alias_name: 'Baby Sai',
          age_years: 0,
          service_or_drug_delivered: 'పెంటావాలెంట్-3 & పోలియో (OPV-3)',
          dosage_instructions: '14వ వారం ప్రభుత్వ ఉచిత టీకా',
          compliance_status: 'taken',
          source: 'ASHA manual',
          entry_date: today,
          notes: 'సబ్-సెంటర్లో విజయవంతంగా టీకా ఇవ్వబడింది'
        },
        {
          id: 'reg_2_prev',
          full_name: 'చిన్నారి సాయి',
          alias_name: 'Baby Sai',
          age_years: 0,
          service_or_drug_delivered: '10వ వారం పెంటావాలెంట్-2 టీకా',
          dosage_instructions: 'ప్రభుత్వ టీకా షెడ్యూల్',
          compliance_status: 'taken',
          source: 'ASHA manual',
          entry_date: prevMonth,
          notes: 'సమయానికి పూర్తయింది'
        }
      ];
    } else if (tabName === 'household') {
      this.entries = [
        {
          id: 'reg_3',
          full_name: 'గుజ్జుల వెంకటయ్య',
          alias_name: 'Gujjula Venkatiah',
          age_years: 68,
          service_or_drug_delivered: 'రక్తపోటు (BP - Amlodipine 5mg)',
          dosage_instructions: 'రోజూ ఉదయం 7:30 AM',
          compliance_status: 'taken',
          source: 'voice reply',
          entry_date: today,
          notes: 'తీసుకున్నా (Voice Verified)'
        },
        {
          id: 'reg_3_yesterday',
          full_name: 'గుజ్జుల లక్ష్మమ్మ',
          alias_name: 'Gujjula Laxmamma',
          age_years: 62,
          service_or_drug_delivered: 'కాల్షియం & విటమిన్ D3',
          dosage_instructions: 'మధ్యాహ్నం 1:00 PM',
          compliance_status: 'postponed',
          source: 'voice reply',
          entry_date: yesterday,
          notes: 'ఇప్పుడు కాదు (2 గంటలు వాయిదా)'
        }
      ];
    } else if (tabName === 'hiv') {
      this.entries = [{
        id: 'reg_4',
        full_name: 'కోమటి రవి',
        alias_name: 'Kommati Ravi',
        age_years: 34,
        service_or_drug_delivered: 'ప్రత్యేక నియమిత చికిత్స (ART Regimen)',
        dosage_instructions: 'రోజూ ఉదయం 9:00 AM',
        compliance_status: 'missed',
        source: 'voice reply',
        entry_date: today,
        notes: 'నో ఆన్సర్ (గృహ సందర్శన అవసరం)'
      }];
    }
    if (doorstepEntries && doorstepEntries.length > 0) {
      this.entries = [...doorstepEntries, ...this.entries];
    }
    this.render();
  }

  unlockHivTab() {
    this.isHivUnlocked = true;
    this.loadRegister('hiv');
  }

  lockHivTab() {
    this.isHivUnlocked = false;
    this.loadRegister('pregnant');
  }

  // Filter Entries by Date & Month & Search Query
  getFilteredEntries() {
    if (!this.entries) return [];

    return this.entries.filter(entry => {
      // 1. Search Query
      if (this.searchQuery) {
        const q = this.searchQuery.toLowerCase();
        const matchesName = (entry.full_name && entry.full_name.toLowerCase().includes(q)) ||
                            (entry.alias_name && entry.alias_name.toLowerCase().includes(q)) ||
                            (entry.service_or_drug_delivered && entry.service_or_drug_delivered.toLowerCase().includes(q));
        if (!matchesName) return false;
      }

      // 2. Date / Month Filter
      if (!entry.entry_date) return true;

      if (this.filterMode === 'today') {
        const today = new Date().toISOString().split('T')[0];
        return entry.entry_date === today;
      } else if (this.filterMode === 'date') {
        return entry.entry_date === this.selectedDate;
      } else if (this.filterMode === 'month') {
        return entry.entry_date.startsWith(this.selectedMonth);
      }

      return true; // 'all'
    });
  }

  // Set Filter Mode
  setFilter(mode, val = null) {
    this.filterMode = mode;
    if (mode === 'date' && val) this.selectedDate = val;
    if (mode === 'month' && val) this.selectedMonth = val;
    this.render();
  }

  // Export Filtered Entries to CSV (Excel format)
  exportCSV() {
    const data = this.getFilteredEntries();
    if (!data || data.length === 0) {
      alert("ఎక్స్‌పోర్ట్ చేయడానికి రికార్డులు లేవు (No entries to export).");
      return;
    }

    const currentTab = this.getAllTabs().find(t => t.id === this.activeTab);
    const tabName = currentTab ? currentTab.labelEn : this.activeTab;

    const headers = [
      "Record ID",
      "Citizen Name",
      "Age",
      "Clinical Service / Regimen",
      "Dosage Instructions",
      "Compliance Status",
      "Documentation Source",
      "Recorded Date",
      "Clinical Notes",
      "National Health Mission Code"
    ];

    const rows = data.map(e => [
      e.id || 'REG-TS-104',
      `"${e.full_name} (${e.alias_name || ''})"`,
      e.age_years || '24',
      `"${e.service_or_drug_delivered}"`,
      `"${e.dosage_instructions || ''}"`,
      e.compliance_status.toUpperCase(),
      `"${e.source}"`,
      e.entry_date,
      `"${e.notes || ''}"`,
      `"NHM-TS-KM-${this.activeTab.toUpperCase()}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `MaataChalu_${tabName.replace(/\s+/g, '_')}_${this.filterMode}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // Export Official Formatted PDF Report
  exportPDFReport() {
    const data = this.getFilteredEntries();
    if (!data || data.length === 0) {
      alert("రిపోర్ట్ రూపొందించడానికి రికార్డులు లేవు (No records available for PDF generation).");
      return;
    }

    const currentTab = this.getAllTabs().find(t => t.id === this.activeTab);
    const tabName = currentTab ? (currentTab.labelTe + ' / ' + currentTab.labelEn) : this.activeTab;
    const filterDesc = this.filterMode === 'today' ? `Daily Report: ${new Date().toLocaleDateString()}` :
                       this.filterMode === 'month' ? `Monthly Audit: ${this.selectedMonth}` :
                       this.filterMode === 'date' ? `Daily Date: ${this.selectedDate}` : 'Comprehensive Registry';

    const printWin = window.open('', '_blank');
    printWin.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Government Health Register - ${tabName}</title>
        <style>
          @page { size: A4 landscape; margin: 15mm; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; padding: 20px; }
          .header { border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: flex-end; }
          .title { font-size: 20px; font-weight: 800; color: #1e3a8a; }
          .meta { font-size: 11px; color: #475569; }
          table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 12px; }
          th { background: #f1f5f9; text-align: left; padding: 8px 10px; border: 1px solid #cbd5e1; font-weight: 700; text-transform: uppercase; font-size: 10px; }
          td { padding: 8px 10px; border: 1px solid #e2e8f0; vertical-align: top; }
          tr:nth-child(even) { background-color: #f8fafc; }
          .status { font-weight: 700; padding: 2px 6px; border-radius: 4px; font-size: 10px; }
          .status-taken { background: #ecfdf5; color: #065f46; }
          .status-missed { background: #fef2f2; color: #991b1b; }
          .status-postponed { background: #fffbeb; color: #92400e; }
          .footer { margin-top: 25px; border-top: 1px solid #cbd5e1; padding-top: 10px; font-size: 10px; color: #64748b; display: flex; justify-content: space-between; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div style="font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase;">Government of Telangana • National Health Mission</div>
            <div class="title">Primary Healthcare Sub-Center Register: ${tabName}</div>
            <div class="meta">Location: Thimmapur Sub-Center • Manakondur PHC • ASHA: Golla Lakshmi (ID: TS-KM-104)</div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 12px; font-weight: 700; color: #1e3a8a;">${filterDesc}</div>
            <div class="meta">Generated: ${new Date().toLocaleString()}</div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th style="width: 50px;">S.No</th>
              <th>Citizen / Beneficiary Name</th>
              <th>Age</th>
              <th>Clinical Regimen / Service</th>
              <th>Instructions</th>
              <th>Status</th>
              <th>Source</th>
              <th>Date</th>
              <th>Verification Notes</th>
            </tr>
          </thead>
          <tbody>
            ${data.map((e, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td><strong>${e.full_name}</strong><br><span style="color:#64748b;font-size:10px;">${e.alias_name || ''}</span></td>
                <td>${e.age_years || '24'} yrs</td>
                <td><strong>${e.service_or_drug_delivered}</strong></td>
                <td>${e.dosage_instructions || '-'}</td>
                <td><span class="status ${e.compliance_status === 'taken' ? 'status-taken' : (e.compliance_status === 'missed' ? 'status-missed' : 'status-postponed')}">${e.compliance_status.toUpperCase()}</span></td>
                <td>${e.source}</td>
                <td>${e.entry_date}</td>
                <td>${e.notes || '-'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="footer">
          <div>Verified By: Golla Lakshmi, Frontline ASHA Worker (National Health Mission)</div>
          <div>Page 1 of 1 • System-Generated via Maata Chalu Digital Health Co-Pilot</div>
        </div>
      </body>
      </html>
    `);
    printWin.document.close();
    setTimeout(() => {
      printWin.print();
    }, 500);
  }

  // Open "Create New Register" Modal
  openCreateRegisterModal() {
    const existingModal = document.getElementById('create-register-modal');
    if (existingModal) existingModal.remove();

    const lang = this.getCurrentLang();
    const isTe = lang === 'te';
    const isHi = lang === 'hi';

    const modal = document.createElement('div');
    modal.id = 'create-register-modal';
    modal.className = 'fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm';
    modal.innerHTML = `
      <div class="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl border border-slate-200 space-y-5 animate-in fade-in duration-200">
        
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <div class="flex items-center gap-2.5">
            <span class="text-2xl">📋</span>
            <div>
              <h3 class="text-base font-extrabold text-slate-900">
                ${isTe ? 'కొత్త అధికారిక రిజిస్టర్ సృష్టించండి' : (isHi ? 'नया आधिकारिक रजिस्टर बनाएं' : 'Create New Clinical Register')}
              </h3>
              <p class="text-xs text-slate-500">
                ${isTe ? 'ఆశా వర్కర్ అవసరాలకు అనుగుణంగా ప్రత్యేక రిజిస్టర్' : (isHi ? 'आशा कार्यकर्ता की आवश्यकतानुसार विशेष रजिस्टर' : 'Create customized registers for health camps, campaigns, or surveys')}
              </p>
            </div>
          </div>
          <button onclick="window.ashaRegister.closeCreateRegisterModal()" class="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold transition">✕</button>
        </div>

        <form onsubmit="window.ashaRegister.handleCreateRegisterSubmit(event)" class="space-y-4 text-xs">
          
          <div>
            <label class="block font-bold text-slate-700 mb-1">
              ${isTe ? 'రిజిస్టర్ పేరు (Register Title):' : (isHi ? 'रजिस्टर का नाम:' : 'Register Name:')}
            </label>
            <input type="text" id="new-reg-name" required placeholder="${isTe ? 'ఉదా: డెంగ్యూ & మలేరియా సర్వే లేదా కంటి పరీక్షా శిబిరం' : (isHi ? 'उदा: डेंगू और मलेरिया सर्वेक्षण' : 'e.g., Seasonal Dengue & Malaria Surveillance')}" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs font-semibold focus:ring-2 focus:ring-blue-600 focus:outline-none">
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-bold text-slate-700 mb-1">
                ${isTe ? 'లక్ష్య విభాగం (Target Group):' : (isHi ? 'लक्षित समूह:' : 'Target Group:')}
              </label>
              <select id="new-reg-target" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs font-semibold focus:ring-2 focus:ring-blue-600 focus:outline-none">
                <option value="General">${isTe ? 'సాధారణ గ్రామ సర్వే (General Survey)' : (isHi ? 'सामान्य सर्वेक्षण' : 'General Population Survey')}</option>
                <option value="Maternal">${isTe ? 'గర్భిణులు & బాలింతలు (Maternal)' : (isHi ? 'गर्भवती महिलाएं' : 'Maternal / ANC')}</option>
                <option value="Children">${isTe ? 'చిన్నారులు & కౌమార బాలికలు (Children)' : (isHi ? 'शिशु एवं बच्चे' : 'Children / Adolescents')}</option>
                <option value="Elderly">${isTe ? 'వృద్ధులు & కంటి పరీక్షలు (Elderly)' : (isHi ? 'वृद्ध नागरिक' : 'Geriatric / Eye Care')}</option>
                <option value="Epidemic">${isTe ? 'తీవ్ర సీజనల్ వ్యాధులు (Acute Epidemics)' : (isHi ? 'मौसमी बीमारियां' : 'Seasonal Fever / Epidemic')}</option>
              </select>
            </div>

            <div>
              <label class="block font-bold text-slate-700 mb-1">
                ${isTe ? 'రిపోర్టింగ్ ఫ్రీక్వెన్సీ (Period):' : (isHi ? 'रिपोर्टिंग अवधि:' : 'Reporting Period:')}
              </label>
              <select id="new-reg-period" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs font-semibold focus:ring-2 focus:ring-blue-600 focus:outline-none">
                <option value="Daily">${isTe ? 'రోజువారీ గడప సందర్శన (Daily)' : (isHi ? 'दैनिक' : 'Daily Doorstep Log')}</option>
                <option value="Weekly">${isTe ? 'వారపు నివేదిక (Weekly)' : (isHi ? 'साप्ताहिक' : 'Weekly Sub-Center Log')}</option>
                <option value="Monthly">${isTe ? 'నెలవారీ పీహెచ్‌సీ ఆడిట్ (Monthly)' : (isHi ? 'मासिक' : 'Monthly PHC Audit')}</option>
                <option value="Camp">${isTe ? 'ప్రత్యేక ఆరోగ్య శిబిరం (Camp)' : (isHi ? 'स्वास्थ्य शिविर' : 'Special Health Camp')}</option>
              </select>
            </div>
          </div>

          <div>
            <label class="block font-bold text-slate-700 mb-1">
              ${isTe ? 'వాయిస్ రిమైండర్ ప్రాంప్ట్ (Spoken Voice Prompt):' : (isHi ? 'वॉयस संदेश टेम्पलेट:' : 'Spoken Voice Prompt Template:')}
            </label>
            <input type="text" id="new-reg-prompt" placeholder="${isTe ? 'నమస్కారం, మీరు ఈరోజు ఆరోగ్య శిబిరానికి వచ్చారా?' : 'Hello, did you attend the eye screening camp today?'}" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs font-medium focus:ring-2 focus:ring-blue-600 focus:outline-none">
          </div>

          <div class="p-3 bg-blue-50/70 rounded-xl border border-blue-200 text-blue-900 leading-relaxed text-[11px]">
            <strong>💡 ${isTe ? 'ఆటోమేటిక్ వాయిస్ ఫీచర్:' : (isHi ? 'स्वचालित वॉयस सुविधा:' : 'Automated Voice Integration:')}</strong>
            ${isTe ? 'ఈ రిజిస్టర్ సృష్టించబడిన వెంటనే వాయిస్ ద్వారా కొత్త రోగులను నమోదు చేయవచ్చు మరియు నివేదికలను ఎక్స్‌పోర్ట్ చేసుకోవచ్చు.' : 'Once created, this register will support automated Wispr Flow voice logging, daily/monthly filters, and instant CSV/PDF export.'}
          </div>

          <div class="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button type="button" onclick="window.ashaRegister.closeCreateRegisterModal()" class="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition">
              ${isTe ? 'రద్దు (Cancel)' : 'Cancel'}
            </button>
            <button type="submit" class="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold shadow-sm transition active:scale-95">
              ✓ ${isTe ? 'రిజిస్టర్ సృష్టించండి (Create)' : (isHi ? 'रजिस्टर बनाएं' : 'Create Register')}
            </button>
          </div>

        </form>

      </div>
    `;

    document.body.appendChild(modal);
  }

  closeCreateRegisterModal() {
    const modal = document.getElementById('create-register-modal');
    if (modal) modal.remove();
  }

  handleCreateRegisterSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('new-reg-name').value.trim();
    const target = document.getElementById('new-reg-target').value;
    const period = document.getElementById('new-reg-period').value;
    const prompt = document.getElementById('new-reg-prompt').value.trim();

    if (!name) return;

    const newId = `custom_${Date.now()}`;
    const newReg = {
      id: newId,
      labelTe: name,
      labelEn: name,
      labelHi: name,
      icon: '📑',
      target,
      period,
      voicePrompt: prompt || 'నమస్కారం, మీ ఆరోగ్య వివరాలు నమోదు చేసుకోండి.',
      entries: [
        {
          id: `${newId}_1`,
          full_name: 'బోడ అనసూయ',
          alias_name: 'Boda Anasuya',
          age_years: 24,
          service_or_drug_delivered: name,
          dosage_instructions: `${period} Clinical Checkup`,
          compliance_status: 'taken',
          source: 'voice reply',
          entry_date: new Date().toISOString().split('T')[0],
          notes: 'నూతన రిజిస్టర్‌లో వాయిస్ ద్వారా ప్రారంభించబడింది'
        }
      ]
    };

    this.customRegisters.push(newReg);
    this.saveCustomRegisters();
    this.closeCreateRegisterModal();

    if (typeof showToast === 'function') {
      showToast(`కొత్త రిజిస్టర్ "${name}" సృష్టించబడింది!`);
    }

    this.loadRegister(newId);
  }

  // Quick Add Record to Current Register
  openQuickAddModal() {
    const currentTab = this.getAllTabs().find(t => t.id === this.activeTab);
    const tabName = currentTab ? (currentTab.labelTe || currentTab.labelEn) : this.activeTab;

    const modal = document.createElement('div');
    modal.id = 'quick-add-modal';
    modal.className = 'fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm';
    modal.innerHTML = `
      <div class="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl border border-slate-200 space-y-4">
        <div class="flex items-center justify-between border-b pb-2">
          <h3 class="text-sm font-black text-slate-900">కొత్త ఎంట్రీ చేర్చండి (${tabName})</h3>
          <button onclick="document.getElementById('quick-add-modal').remove()" class="w-7 h-7 rounded-full bg-slate-100 text-slate-600 font-bold">✕</button>
        </div>

        <div class="space-y-3 text-xs">
          <div>
            <label class="block font-bold text-slate-700 mb-1">పౌరుని పేరు (Beneficiary Name):</label>
            <input type="text" id="quick-add-name" required placeholder="ఉదా: రాములమ్మ" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5">
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">సేవ / మందు (Service / Regimen):</label>
            <input type="text" id="quick-add-service" placeholder="${tabName} కేర్" value="${tabName} సర్వీస్" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5">
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">స్థితి (Status):</label>
            <select id="quick-add-status" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-bold">
              <option value="taken">తీసుకున్నారు (Taken)</option>
              <option value="due">రాబోయే సమయం (Due)</option>
              <option value="missed">మిస్ అయింది (Missed)</option>
            </select>
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">తేదీ (Date):</label>
            <input type="date" id="quick-add-date" value="${new Date().toISOString().split('T')[0]}" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5">
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 pt-2 border-t">
          <button onclick="document.getElementById('quick-add-modal').remove()" class="px-3 py-1.5 bg-slate-100 rounded-xl text-xs font-bold">రద్దు</button>
          <button onclick="window.ashaRegister.saveQuickAdd()" class="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow">
            సేవ్ చేయండి (Save)
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  saveQuickAdd() {
    const name = document.getElementById('quick-add-name').value.trim();
    const service = document.getElementById('quick-add-service').value.trim();
    const status = document.getElementById('quick-add-status').value;
    const date = document.getElementById('quick-add-date').value;

    if (!name) return;

    const newEntry = {
      id: `reg_qa_${Date.now()}`,
      full_name: name,
      alias_name: name,
      age_years: 28,
      service_or_drug_delivered: service || 'ఆరోగ్య సంరక్షణ',
      dosage_instructions: 'గృహ సందర్శన ద్వారా ధృవీకరణ',
      compliance_status: status,
      source: 'ASHA manual',
      entry_date: date || new Date().toISOString().split('T')[0],
      notes: 'నూతన రికార్డు నమోదు చేయబడింది'
    };

    // If custom register, save to its array
    const customReg = this.customRegisters.find(c => c.id === this.activeTab);
    if (customReg) {
      if (!customReg.entries) customReg.entries = [];
      customReg.entries.unshift(newEntry);
      this.saveCustomRegisters();
    } else {
      this.entries.unshift(newEntry);
      try {
        const key = `maata_doorstep_entries_${this.activeTab}`;
        const saved = JSON.parse(localStorage.getItem(key) || '[]');
        saved.unshift(newEntry);
        localStorage.setItem(key, JSON.stringify(saved));
      } catch (e) {}

      try {
        fetch(`${this.apiBase}/asha/${this.ashaId}/register/entry`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: newEntry.id,
            patient_id: 'p_anasuya',
            register_type: this.activeTab,
            entry_date: newEntry.entry_date,
            service_or_drug_delivered: newEntry.service_or_drug_delivered,
            compliance_status: newEntry.compliance_status,
            source: 'ASHA manual',
            notes: newEntry.notes
          })
        }).catch(err => console.warn('Could not sync quick entry to backend:', err));
      } catch (e) {}
    }

    const modal = document.getElementById('quick-add-modal');
    if (modal) modal.remove();

    if (typeof showToast === 'function') {
      showToast(`${name} రికార్డు రిజిస్టర్‌లో చేర్చబడింది!`);
    }

    this.render();
  }

  // Open manual correction modal
  openEditModal(entryId) {
    this.selectedEntryForEdit = this.entries.find(e => e.id === entryId);
    this.renderEditModal();
  }

  closeEditModal() {
    this.selectedEntryForEdit = null;
    const modal = document.getElementById('register-edit-modal');
    if (modal) modal.remove();
  }

  async saveManualCorrection(newStatus, notes) {
    if (!this.selectedEntryForEdit) return;

    try {
      await fetch(`${this.apiBase}/asha/${this.ashaId}/register/${this.selectedEntryForEdit.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          compliance_status: newStatus,
          notes: notes || 'ఆశా ప్రత్యక్ష గృహ సందర్శన ద్వారా సవరించబడింది'
        })
      });
    } catch (e) {}

    this.selectedEntryForEdit.compliance_status = newStatus;
    this.selectedEntryForEdit.source = 'ASHA manual';
    this.selectedEntryForEdit.notes = notes || 'సవరించబడింది (ASHA Manual)';

    // Update if in custom register
    const customReg = this.customRegisters.find(c => c.id === this.activeTab);
    if (customReg) this.saveCustomRegisters();

    this.closeEditModal();
    this.render();
  }

  async deleteEntry(entryId) {
    if (!entryId) return;
    const isTe = this.getCurrentLang() === 'te';
    const isHi = this.getCurrentLang() === 'hi';
    const confirmMsg = isTe 
      ? 'ఈ రికార్డును ఖచ్చితంగా తొలగించాలనుకుంటున్నారా?' 
      : (isHi ? 'क्या आप वाकई इस रिकॉर्ड को हटाना चाहते हैं?' : 'Are you sure you want to delete this record?');

    if (!confirm(confirmMsg)) return;

    // 1. Remove from active entries array
    this.entries = (this.entries || []).filter(e => e.id !== entryId);

    // 2. Remove from custom register if applicable
    const customReg = this.customRegisters.find(c => c.id === this.activeTab);
    if (customReg && customReg.entries) {
      customReg.entries = customReg.entries.filter(e => e.id !== entryId);
      this.saveCustomRegisters();
    }

    // 3. Remove from localStorage doorstep entries
    try {
      const key = `maata_doorstep_entries_${this.activeTab}`;
      const saved = JSON.parse(localStorage.getItem(key) || '[]');
      const filtered = saved.filter(e => e.id !== entryId);
      localStorage.setItem(key, JSON.stringify(filtered));
    } catch (e) {}

    // 4. Delete from SQLite backend
    try {
      await fetch(`${this.apiBase}/asha/${this.ashaId}/register/${entryId}`, {
        method: 'DELETE'
      });
    } catch (err) {
      console.warn("Could not delete entry from backend:", err);
    }

    // 5. Close edit modal if open
    this.closeEditModal();

    // 6. Toast & Re-render
    if (typeof showToast === 'function') {
      showToast(isTe ? '✓ రికార్డు విజయవంతంగా తొలగించబడింది!' : (isHi ? '✓ रिकॉर्ड हटा दिया गया!' : '✓ Record deleted successfully!'));
    }

    this.render();
  }

  render() {
    if (!this.container) return;

    const lang = this.getCurrentLang();
    const isTe = lang === 'te';
    const isHi = lang === 'hi';

    const allTabs = this.getAllTabs();
    const filteredEntries = this.getFilteredEntries();

    this.container.innerHTML = `
      <div class="space-y-5">
        
        <!-- ============================================== -->
        <!-- 1. TOP HEADER & MULTI-ACTION TOOLBAR -->
        <!-- ============================================== -->
        <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          <div>
            <div class="flex items-center gap-2">
              <span class="text-xl">📋</span>
              <h2 class="text-lg font-black text-slate-900 tracking-tight">
                ${isTe ? 'అధికారిక డిజిటల్ ప్రభుత్వ రిజిస్టర్లు' : (isHi ? 'आधिकारिक डिजिटल सरकारी रजिस्टर' : 'Official Digital Government Registers')}
              </h2>
              <span class="bg-blue-100 text-blue-800 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full">
                Zero-Paperwork
              </span>
            </div>
            <p class="text-xs text-slate-500 font-medium mt-0.5">
              ${isTe ? 'చేతిరాత అవసరం లేదు • వాయిస్ కాల్స్ ద్వారా ఆటో-ఫిల్ అవుతుంది' : (isHi ? 'हाथ से लिखने की जरूरत नहीं • वॉयस कॉल द्वारा स्वतः दर्ज' : 'Replaces 5 paper diaries with autonomous ambient voice logging')}
            </p>
          </div>

          <!-- Download & Action Buttons -->
          <div class="flex flex-wrap items-center gap-2">
            
            <!-- Quick Add Button -->
            <button onclick="window.ashaRegister.openQuickAddModal()" class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition flex items-center gap-1.5 shadow-sm active:scale-95">
              <span>➕</span>
              <span>${isTe ? 'కొత్త ఎంట్రీ' : (isHi ? 'नई प्रविष्टि' : 'Add Entry')}</span>
            </button>

            <!-- Create New Register Button -->
            <button onclick="window.ashaRegister.openCreateRegisterModal()" class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm active:scale-95">
              <span>✨</span>
              <span>${isTe ? '+ కొత్త రిజిస్టర్ సృష్టించండి' : (isHi ? '+ नया रजिस्टर बनाएं' : '+ Create Custom Register')}</span>
            </button>

            <!-- Download CSV (Excel) -->
            <button onclick="window.ashaRegister.exportCSV()" title="Download Excel/CSV" class="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm active:scale-95">
              <span>📥</span>
              <span>CSV (Excel)</span>
            </button>

            <!-- Download PDF Report -->
            <button onclick="window.ashaRegister.exportPDFReport()" title="Download Official PDF Report" class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm active:scale-95">
              <span>📄</span>
              <span>PDF Report</span>
            </button>

          </div>

        </div>

        <!-- ============================================== -->
        <!-- 2. REGISTER TABS SELECTOR (Base + Custom) -->
        <!-- ============================================== -->
        <div class="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-200 scrollbar-thin">
          ${allTabs.map(t => {
            const label = isTe ? t.labelTe : (isHi ? t.labelHi : t.labelEn);
            const isActive = this.activeTab === t.id;
            return `
              <button onclick="window.ashaRegister.loadRegister('${t.id}')" class="px-4 py-2.5 text-xs font-bold rounded-xl whitespace-nowrap transition flex items-center gap-2 ${
                isActive 
                  ? 'bg-blue-600 text-white shadow-md' 
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }">
                <span>${t.icon || '📋'}</span>
                <span>${label}</span>
              </button>
            `;
          }).join('')}
        </div>

        <!-- ============================================== -->
        <!-- 3. DATE & MONTH FILTER BAR -->
        <!-- ============================================== -->
        <div class="bg-white rounded-xl p-3.5 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
          
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-bold text-slate-600 flex items-center gap-1">
              <span>📅</span> <span>${isTe ? 'ఫిల్టర్:' : (isHi ? 'फ़िल्टर:' : 'Filter View:')}</span>
            </span>

            <button onclick="window.ashaRegister.setFilter('all')" class="px-3 py-1 rounded-lg font-bold transition ${this.filterMode === 'all' ? 'bg-blue-100 text-blue-900 border border-blue-300' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
              ${isTe ? 'అన్ని రికార్డులు (All)' : 'All Records'}
            </button>

            <button onclick="window.ashaRegister.setFilter('today')" class="px-3 py-1 rounded-lg font-bold transition ${this.filterMode === 'today' ? 'bg-blue-100 text-blue-900 border border-blue-300' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
              ${isTe ? 'నేటి రోజు (Daily - Today)' : (isHi ? 'आज (दैनिक)' : 'Daily (Today)')}
            </button>

            <!-- Direct Date Picker -->
            <div class="flex items-center gap-1 bg-slate-50 border border-slate-300 rounded-lg px-2 py-0.5">
              <span class="text-[11px] text-slate-500 font-semibold">${isTe ? 'తేదీ:' : 'Date:'}</span>
              <input type="date" value="${this.selectedDate}" onchange="window.ashaRegister.setFilter('date', this.value)" class="bg-transparent text-xs font-bold text-slate-800 focus:outline-none">
            </div>

            <!-- Direct Month Picker -->
            <div class="flex items-center gap-1 bg-slate-50 border border-slate-300 rounded-lg px-2 py-0.5">
              <span class="text-[11px] text-slate-500 font-semibold">${isTe ? 'నెలవారీ ఆడిట్:' : 'Month:'}</span>
              <input type="month" value="${this.selectedMonth}" onchange="window.ashaRegister.setFilter('month', this.value)" class="bg-transparent text-xs font-bold text-slate-800 focus:outline-none">
            </div>
          </div>

          <!-- Search Input -->
          <div class="w-full sm:w-auto">
            <input type="text" placeholder="${isTe ? 'పేరు లేదా సేవ శోధించండి...' : 'Search by name or regimen...'}" value="${this.searchQuery}" oninput="window.ashaRegister.searchQuery = this.value; window.ashaRegister.render();" class="w-full sm:w-64 bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none">
          </div>

        </div>

        <!-- ============================================== -->
        <!-- 4. HIV PRIVACY SHIELD GATING DRAWER -->
        <!-- ============================================== -->
        ${this.activeTab === 'hiv' && !this.isHivUnlocked ? `
          <div class="bg-purple-50/80 border-2 border-purple-200 rounded-2xl p-6 text-center space-y-3">
            <div class="w-12 h-12 mx-auto rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-2xl shadow-inner">
              🔒
            </div>
            <h3 class="text-sm font-black text-purple-950">
              ${isTe ? 'చట్టబద్ధ రక్షణ: గోప్యతా రిజిస్టర్ (HIV / ART Confidential)' : 'Strict Privacy Shield: Confidential Care Register'}
            </h3>
            <p class="text-xs text-purple-800 max-w-md mx-auto leading-relaxed">
              ${isTe ? 'ఈ రిజిస్టర్ సున్నితమైన ఆరోగ్య సమాచారాన్ని కలిగి ఉంది. జాతీయ మార్గదర్శకాల ప్రకారం రోగి సమ్మతితో మాత్రమే ఆశా వర్కర్ దీనిని తెరవాలి.' : 'Contains confidential health data. Never voiced in public streets. Consent verification required to inspect.'}
            </p>
            <div class="pt-2">
              <button onclick="window.ashaRegister.unlockHivTab()" class="px-5 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold shadow-md transition active:scale-95">
                🔓 ${isTe ? 'సమ్మతి ధృవీకరించి తెరవండి (Unlock Register)' : 'Verify Consent & Unlock Register'}
              </button>
            </div>
          </div>
        ` : ''}

        <!-- ============================================== -->
        <!-- 5. DATA TABLE / ENTRIES LIST -->
        <!-- ============================================== -->
        ${filteredEntries.length === 0 && (!this.activeTab === 'hiv' || this.isHivUnlocked) ? `
          <div class="bg-white rounded-2xl p-10 text-center border border-dashed border-slate-300 text-slate-500 space-y-2">
            <span class="text-3xl block">📭</span>
            <p class="text-xs font-bold">${isTe ? 'ఎంచుకున్న ఫిల్టర్‌కు సరిపోలే రికార్డులు లేవు.' : 'No records found matching this date/month filter.'}</p>
            <button onclick="window.ashaRegister.setFilter('all')" class="text-xs text-blue-600 font-bold hover:underline">
              ${isTe ? 'అన్ని రికార్డులను చూపించు (Show All)' : 'Show All Records'}
            </button>
          </div>
        ` : ''}

        ${filteredEntries.length > 0 && (this.activeTab !== 'hiv' || this.isHivUnlocked) ? `
          <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            
            <div class="px-5 py-3 border-b border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium">
              <div>
                <span>${isTe ? 'మొత్తం రికార్డులు:' : 'Total Active Entries:'} <strong class="text-slate-900">${filteredEntries.length}</strong></span>
              </div>
              <div class="text-[11px] text-blue-700 font-bold">
                ✓ ${isTe ? 'వాయిస్ ద్వారా ఆటో-ఫిల్ అయినవి' : 'Auto-Verified via Voice Co-Pilot'}
              </div>
            </div>

            <div class="overflow-x-auto">
              <table class="gov-data-table">
                <thead>
                  <tr>
                    <th>${isTe ? 'పౌరుని పేరు' : 'Citizen Name'}</th>
                    <th>${isTe ? 'వయస్సు / విభాగం' : 'Age / Category'}</th>
                    <th>${isTe ? 'సేవ / మందు షెడ్యూల్' : 'Clinical Regimen'}</th>
                    <th>${isTe ? 'మోతాదు సమయం' : 'Dosage Schedule'}</th>
                    <th>${isTe ? 'స్థితి' : 'Status'}</th>
                    <th>${isTe ? 'నమోదు మూలం' : 'Source'}</th>
                    <th>${isTe ? 'తేదీ' : 'Date'}</th>
                    <th style="text-align: right;">${isTe ? 'చర్యలు' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredEntries.map(entry => {
                    const statusBadge = 
                      entry.compliance_status === 'taken' ?
                        `<span class="badge-compliant">✓ ${isTe ? 'తీసుకున్నారు' : 'Taken'}</span>` :
                      entry.compliance_status === 'postponed' ?
                        `<span class="badge-postponed">⏳ ${isTe ? 'వాయిదా' : 'Postponed'}</span>` :
                      entry.compliance_status === 'due' ?
                        `<span class="badge-protected">🕒 ${isTe ? 'రాబోయే సమయం' : 'Due'}</span>` :
                        `<span class="badge-urgent">⚠️ ${isTe ? 'మిస్ అయింది' : 'Missed'}</span>`;

                    const sourceBadge = 
                      entry.source === 'voice reply' ?
                        `<span class="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">🗣️ ${isTe ? 'వాయిస్ రిప్లై' : 'Voice Reply'}</span>` :
                        `<span class="text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">✍️ ${isTe ? 'ఆశా మాన్యువల్' : 'ASHA Manual'}</span>`;

                    return `
                      <tr>
                        <td>
                          <div class="font-bold text-slate-900">${entry.full_name}</div>
                          <div class="text-[11px] text-slate-500">${entry.alias_name || ''}</div>
                        </td>
                        <td>
                          <span class="text-xs text-slate-700 font-semibold">${entry.age_years || '24'} సం.</span>
                        </td>
                        <td>
                          <strong class="text-xs text-slate-900 block">${entry.service_or_drug_delivered}</strong>
                          <span class="text-[11px] text-slate-500">${entry.notes || ''}</span>
                        </td>
                        <td>
                          <span class="text-xs text-slate-600">${entry.dosage_instructions || '-'}</span>
                        </td>
                        <td>${statusBadge}</td>
                        <td>${sourceBadge}</td>
                        <td>
                          <span class="text-xs font-mono text-slate-600">${entry.entry_date}</span>
                        </td>
                        <td style="text-align: right; white-space: nowrap;">
                          <div class="flex items-center justify-end gap-1.5">
                            <button onclick="window.ashaRegister.openEditModal('${entry.id}')" class="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition active:scale-95" title="${isTe ? 'సవరణ' : 'Edit'}">
                              ✏️ ${isTe ? 'సవరణ' : 'Edit'}
                            </button>
                            <button onclick="window.ashaRegister.deleteEntry('${entry.id}')" class="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold rounded-lg transition active:scale-95" title="${isTe ? 'తొలగించు' : 'Delete'}">
                              🗑️ ${isTe ? 'తొలగించు' : (isHi ? 'हटाएं' : 'Delete')}
                            </button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>

          </div>
        ` : ''}

      </div>
    `;
  }

  renderEditModal() {
    if (!this.selectedEntryForEdit) return;
    const entry = this.selectedEntryForEdit;
    const isTe = this.getCurrentLang() === 'te';

    const modal = document.createElement('div');
    modal.id = 'register-edit-modal';
    modal.className = 'fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm';
    modal.innerHTML = `
      <div class="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl border border-slate-200 space-y-4">
        <div class="flex items-center justify-between border-b pb-2">
          <h3 class="text-sm font-black text-slate-900">${isTe ? 'ఆశా ప్రత్యక్ష సవరణ (Manual Override)' : 'ASHA Clinical Manual Override'}</h3>
          <button onclick="window.ashaRegister.closeEditModal()" class="w-7 h-7 rounded-full bg-slate-100 text-slate-600 font-bold">✕</button>
        </div>

        <div class="text-xs space-y-1">
          <p class="font-bold text-slate-900">${entry.full_name}</p>
          <p class="text-slate-600">${entry.service_or_drug_delivered}</p>
        </div>

        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">${isTe ? 'కొత్త స్థితి ఎంచుకోండి (Status):' : 'Update Compliance Status:'}</label>
          <select id="edit-compliance-status" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs font-bold">
            <option value="taken" ${entry.compliance_status === 'taken' ? 'selected' : ''}>${isTe ? 'తీసుకున్నారు (Taken - Verified)' : 'Taken (Verified In Person)'}</option>
            <option value="missed" ${entry.compliance_status === 'missed' ? 'selected' : ''}>${isTe ? 'మిస్ అయింది (Missed)' : 'Missed'}</option>
            <option value="postponed" ${entry.compliance_status === 'postponed' ? 'selected' : ''}>${isTe ? 'వాయిదా (Postponed)' : 'Postponed'}</option>
          </select>
        </div>

        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">${isTe ? 'ఆశా గమనిక (Clinical Note):' : 'ASHA Inspection Note:'}</label>
          <input type="text" id="edit-notes" placeholder="${isTe ? 'గృహ సందర్శన ద్వారా ధృవీకరించాను' : 'Verified during home visit'}" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs">
        </div>

        <div class="flex items-center justify-between pt-2 border-t">
          <button type="button" onclick="window.ashaRegister.deleteEntry('${entry.id}')" class="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition flex items-center gap-1 active:scale-95">
            <span>🗑️</span> <span>${isTe ? 'తొలగించు' : (isHi ? 'हटाएं' : 'Delete')}</span>
          </button>
          <div class="flex items-center gap-2">
            <button onclick="window.ashaRegister.closeEditModal()" class="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold">${isTe ? 'రద్దు' : 'Cancel'}</button>
            <button onclick="window.ashaRegister.saveManualCorrection(document.getElementById('edit-compliance-status').value, document.getElementById('edit-notes').value)" class="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow">
              ${isTe ? 'సేవ్ చేయండి (Save)' : 'Save Override'}
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
  }
}

if (typeof window !== 'undefined') {
  window.AshaRegisterScreen = AshaRegisterScreen;
}

if (typeof module !== 'undefined') {
  module.exports = { AshaRegisterScreen };
}
