/**
 * Maata Chalu - AshaRegisterScreen Component
 * 5 Tabs: Pregnant, Children under 2, Vaccinations, Household, HIV (Restricted).
 * Supports automatic auto-filling from voice replies, manual correction,
 * HIV consent gate, and CSV export.
 */

class AshaRegisterScreen {
  constructor(containerId, options = {}) {
    this.container = document.getElementById(containerId);
    this.apiBase = options.apiBase || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000');
    this.ashaId = options.ashaId || 'asha_1';

    this.activeTab = 'pregnant'; // 'pregnant' | 'child' | 'vaccine' | 'household' | 'hiv'
    this.isHivUnlocked = false;
    this.isLoading = false;
    this.errorMessage = null;
    this.entries = [];
    this.selectedEntryForEdit = null;

    this.loadRegister(this.activeTab);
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

    try {
      const headers = { 'Content-Type': 'application/json' };
      if (tabName === 'hiv') {
        headers['x-consent-view'] = 'true';
      }

      const res = await fetch(`${this.apiBase}/asha/${this.ashaId}/register?type=${tabName}`, { headers });
      
      if (res.status === 403) {
        this.isLoading = false;
        this.errorMessage = 'RESTRICTED_ACCESS: HIV register requires consent verification.';
        this.render();
        return;
      }

      const data = await res.json();
      this.entries = data.entries || [];
      this.isLoading = false;
      this.render();
    } catch (err) {
      console.warn("Register API load error, loading local seed fallback:", err);
      this.loadLocalFallback(tabName);
    }
  }

  loadLocalFallback(tabName) {
    this.isLoading = false;
    // Local seed fallback for offline demo
    if (tabName === 'pregnant') {
      this.entries = [{
        id: 'reg_1',
        full_name: 'బోడ అనసూయ',
        alias_name: 'Boda Anasuya',
        age_years: 24,
        service_or_drug_delivered: 'ఐరన్ & ఫోలిక్ యాసిడ్ (IFA) మాత్ర',
        dosage_instructions: 'రోజూ ఉదయం 8:00 AM (భోజనం తర్వాత)',
        compliance_status: 'taken',
        source: 'voice reply',
        entry_date: new Date().toISOString().split('T')[0],
        notes: 'తీసుకున్నా (Taken by Voice)'
      }];
    } else if (tabName === 'child' || tabName === 'vaccine') {
      this.entries = [{
        id: 'reg_2',
        full_name: 'చిన్నారి సాయి',
        alias_name: 'Baby Sai',
        age_years: 0,
        service_or_drug_delivered: 'పెంటావాలెంట్-3 & పోలియో (OPV-3)',
        dosage_instructions: '14వ వారం ప్రభుత్వ ఉచిత టీకా',
        compliance_status: 'due',
        source: 'ASHA manual',
        entry_date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
        notes: 'రేపు టీకా సమయం'
      }];
    } else if (tabName === 'household') {
      this.entries = [{
        id: 'reg_3',
        full_name: 'గుజ్జుల వెంకటయ్య',
        alias_name: 'Gujjula Venkatiah',
        age_years: 68,
        service_or_drug_delivered: 'రక్తపోటు (BP) నియంత్రణ మాత్ర',
        dosage_instructions: 'రోజూ ఉదయం 7:30 AM',
        compliance_status: 'taken',
        source: 'voice reply',
        entry_date: new Date().toISOString().split('T')[0],
        notes: 'తీసుకున్నా'
      }];
    } else if (tabName === 'hiv') {
      this.entries = [{
        id: 'reg_4',
        full_name: 'కోమటి రవి',
        alias_name: 'Kommati Ravi',
        age_years: 34,
        service_or_drug_delivered: 'ప్రత్యేక నియమిత చికిత్స (ART)',
        dosage_instructions: 'రోజూ ఉదయం 9:00 AM',
        compliance_status: 'missed',
        source: 'voice reply',
        entry_date: new Date().toISOString().split('T')[0],
        notes: 'నో ఆన్సర్ (ASHA గృహ సందర్శన అవసరం)'
      }];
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
          notes: notes || 'ఆశా ప్రత్యక్ష గృహ సందర్శన ద్వారా సవరించబడింది (ASHA manual check)'
        })
      });
    } catch (e) {
      console.warn("Manual correction API error, applying locally:", e);
    }

    // Update local state
    this.selectedEntryForEdit.compliance_status = newStatus;
    this.selectedEntryForEdit.source = 'ASHA manual';
    this.selectedEntryForEdit.notes = notes || 'సవరించబడింది (ASHA Manual)';

    this.closeEditModal();
    this.render();
  }

  // Demo CSV Export
  exportCSV() {
    if (!this.entries || this.entries.length === 0) {
      alert("ఎక్స్‌పోర్ట్ చేయడానికి రికార్డులు లేవు (No entries to export).");
      return;
    }

    const headers = ["Patient ID", "Name", "Schedule", "Dosage Instructions", "Compliance Status", "Source", "Date", "Notes"];
    const rows = this.entries.map(e => [
      e.patient_id || e.id,
      `"${e.full_name} (${e.alias_name || ''})"`,
      `"${e.service_or_drug_delivered}"`,
      `"${e.dosage_instructions || ''}"`,
      e.compliance_status,
      `"${e.source}"`,
      e.entry_date,
      `"${e.notes || ''}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `MaataChalu_Register_${this.activeTab}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  render() {
    if (!this.container) return;

    const tabs = [
      { id: 'pregnant', labelTe: 'గర్భిణులు', labelEn: 'Pregnant' },
      { id: 'child', labelTe: 'చిన్నారులు', labelEn: 'Children <2' },
      { id: 'vaccine', labelTe: 'టీకాలు', labelEn: 'Vaccinations' },
      { id: 'household', labelTe: 'ఇంటి సభ్యులు', labelEn: 'Household' },
      { id: 'hiv', labelTe: 'గోప్యతా రిజిస్టర్ 🔒', labelEn: 'HIV (Restricted)' }
    ];

    this.container.innerHTML = `
      <div class="space-y-4">
        
        <!-- Header & CSV Export Bar -->
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 class="text-base font-extrabold text-slate-900 flex items-center gap-1.5">
              <span>📋 ఆశా డిజిటల్ రిజిస్టర్</span>
              <span class="text-xs font-semibold text-slate-500">Auto-Filled</span>
            </h2>
            <p class="text-xs text-slate-600">చేతిరాత అవసరం లేదు • వాయిస్ కాల్స్ ద్వారా నమోదవుతుంది</p>
          </div>

          <button onclick="window.ashaRegister.exportCSV()" class="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition active:scale-95">
            <span>📥</span> <span>ఎక్స్‌పోర్ట్ CSV</span>
          </button>
        </div>

        <!-- 5 Register Navigation Tabs -->
        <div class="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none border-b border-slate-200">
          ${tabs.map(t => `
            <button onclick="window.ashaRegister.loadRegister('${t.id}')" class="px-3 py-2 text-xs font-bold rounded-xl whitespace-nowrap transition flex items-center gap-1 ${
              this.activeTab === t.id 
                ? 'bg-emerald-700 text-white shadow-sm' 
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }">
              <span>${t.labelTe}</span>
              <span class="text-[10px] opacity-80">(${t.labelEn})</span>
            </button>
          `).join('')}
        </div>

        <!-- HIV Consent Gating Drawer (Hidden by default) -->
        ${this.activeTab === 'hiv' && !this.isHivUnlocked ? `
          <div class="bg-indigo-50 border-2 border-indigo-200 rounded-3xl p-5 text-center space-y-3">
            <div class="w-12 h-12 mx-auto rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-2xl">
              🔒
            </div>
            <h3 class="text-sm font-black text-indigo-950">కఠిన రక్షణ: గోప్యతా రిజిస్టర్ (HIV / ART)</h3>
            <p class="text-xs text-indigo-800 max-w-sm mx-auto leading-relaxed">
              ఈ రిజిస్టర్ గోప్యమైన ఆరోగ్య డేటాను కలిగి ఉంటుంది. చట్టప్రకారం రోగి సమ్మతి ఉన్నప్పుడు మాత్రమే ఆశా వర్కర్ దీనిని తెరవాలి.
            </p>
            <div class="pt-2">
              <button onclick="window.ashaRegister.unlockHivTab()" class="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md transition active:scale-95">
                🔓 సమ్మతి ధృవీకరించి తెరవండి (Unlock Register)
              </button>
            </div>
          </div>
        ` : ''}

        <!-- Loading State -->
        ${this.isLoading ? `
          <div class="p-8 text-center text-slate-500 space-y-2">
            <div class="inline-block animate-spin text-2xl">⏳</div>
            <div class="text-xs font-bold">రిజిస్టర్ వివరాలు లోడ్ అవుతున్నాయి...</div>
          </div>
        ` : ''}

        <!-- Error State -->
        ${this.errorMessage ? `
          <div class="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-xs font-bold text-center">
            ⚠️ ${this.errorMessage}
          </div>
        ` : ''}

        <!-- Empty State -->
        ${!this.isLoading && !this.errorMessage && (this.activeTab !== 'hiv' || this.isHivUnlocked) && this.entries.length === 0 ? `
          <div class="p-8 text-center bg-white rounded-2xl border border-dashed border-slate-300 text-slate-500">
            <p class="text-xs font-bold">ఈ రిజిస్టర్‌లో ఎటువంటి రికార్డులు లేవు.</p>
          </div>
        ` : ''}

        <!-- Register Entries List -->
        ${!this.isLoading && (!this.errorMessage || this.isHivUnlocked) && this.entries.length > 0 ? `
          <div class="space-y-3">
            ${this.entries.map(entry => {
              const statusBadge = 
                entry.compliance_status === 'taken' ?
                  `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-800 flex items-center gap-1">
                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-600"></span> తీసుకున్నారు (Taken)
                  </span>` :
                entry.compliance_status === 'postponed' ?
                  `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-100 text-amber-800 flex items-center gap-1">
                    <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span> వాయిదా (Postponed)
                  </span>` :
                entry.compliance_status === 'due' ?
                  `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-blue-100 text-blue-800 flex items-center gap-1">
                    🕒 రాబోయే సమయం (Due)
                  </span>` :
                  `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-rose-100 text-rose-800 flex items-center gap-1">
                    ⚠️ మిస్ అయింది (Missed)
                  </span>`;

              const sourceBadge = 
                entry.source === 'voice reply' ?
                  `<span class="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    🗣️ వాయిస్ రిప్లై (Voice Reply)
                  </span>` :
                  `<span class="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                    ✍️ ఆశా మాన్యువల్ (ASHA Manual)
                  </span>`;

              return `
                <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm hover:shadow-md transition space-y-2.5">
                  <div class="flex items-start justify-between gap-2">
                    <div>
                      <h3 class="text-sm font-black text-slate-900">${entry.full_name} (${entry.alias_name || ''})</h3>
                      <div class="text-[11px] text-slate-500 font-medium">
                        తేదీ: ${entry.entry_date} • వయస్సు: ${entry.age_years || '24'} సం.
                      </div>
                    </div>
                    <div>${statusBadge}</div>
                  </div>

                  <div class="bg-slate-50 rounded-xl p-2.5 text-xs grid grid-cols-1 sm:grid-cols-2 gap-2 border border-slate-100">
                    <div>
                      <span class="text-[10px] font-bold text-slate-400 block uppercase">సేవ / మందు షెడ్యూల్:</span>
                      <strong class="text-slate-800">${entry.service_or_drug_delivered}</strong>
                      <span class="text-[11px] text-slate-500 block">${entry.dosage_instructions || ''}</span>
                    </div>
                    <div>
                      <span class="text-[10px] font-bold text-slate-400 block uppercase">నమోదు మూలం & గమనికలు:</span>
                      <div class="mt-0.5 mb-1">${sourceBadge}</div>
                      <span class="text-[11px] text-slate-600 block">గమనిక: ${entry.notes || 'సాధారణ రికార్డు'}</span>
                    </div>
                  </div>

                  <div class="flex items-center justify-end gap-2 pt-1 border-t border-slate-100">
                    <button onclick="window.ashaRegister.openEditModal('${entry.id}')" class="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition active:scale-95 flex items-center gap-1">
                      <span>✏️</span> <span>సవరించండి (Edit Manual)</span>
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}

      </div>
    `;
  }

  renderEditModal() {
    if (!this.selectedEntryForEdit) return;
    const entry = this.selectedEntryForEdit;

    const modal = document.createElement('div');
    modal.id = 'register-edit-modal';
    modal.className = 'fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm';
    modal.innerHTML = `
      <div class="bg-white rounded-3xl p-5 w-full max-w-sm shadow-2xl space-y-4">
        <div class="flex items-center justify-between border-b pb-2">
          <h3 class="text-sm font-black text-slate-900">ఆశా మాన్యువల్ సవరణ (Edit Entry)</h3>
          <button onclick="window.ashaRegister.closeEditModal()" class="w-7 h-7 rounded-full bg-slate-100 text-slate-600 font-bold">✕</button>
        </div>

        <div class="text-xs space-y-1">
          <p class="font-bold text-slate-800">వ్యక్తి: ${entry.full_name}</p>
          <p class="text-slate-500">మందు: ${entry.service_or_drug_delivered}</p>
        </div>

        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">కొత్త స్థితి ఎంచుకోండి (Status):</label>
          <select id="edit-compliance-status" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs font-bold">
            <option value="taken" ${entry.compliance_status === 'taken' ? 'selected' : ''}>తీసుకున్నారు (Taken - Verified)</option>
            <option value="missed" ${entry.compliance_status === 'missed' ? 'selected' : ''}>మిస్ అయింది (Missed)</option>
            <option value="postponed" ${entry.compliance_status === 'postponed' ? 'selected' : ''}>వాయిదా (Postponed)</option>
          </select>
        </div>

        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">గమనిక (ASHA Note):</label>
          <input type="text" id="edit-notes" placeholder="గృహ సందర్శన ద్వారా ధృవీకరించాను" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs">
        </div>

        <div class="flex items-center justify-end gap-2 pt-2">
          <button onclick="window.ashaRegister.closeEditModal()" class="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold">రద్దు</button>
          <button onclick="window.ashaRegister.saveManualCorrection(document.getElementById('edit-compliance-status').value, document.getElementById('edit-notes').value)" class="px-4 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow">
            సేవ్ చేయండి (Save)
          </button>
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
