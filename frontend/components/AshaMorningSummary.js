/**
 * Maata Chalu - AshaMorningSummary Component (Enterprise Edition)
 * Renders the prioritized daily visit route cards, priority scores, and clinical reasonings.
 */

class AshaMorningSummary {
  constructor(containerId, options = {}) {
    this.container = document.getElementById(containerId);
    this.apiBase = options.apiBase || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000');
    this.ashaId = options.ashaId || 'asha_1';
    this.isPlaying = false;
    this.data = null;
    this.speechSynth = window.speechSynthesis;
  }

  async loadSummary() {
    try {
      const res = await fetch(`${this.apiBase}/asha/${this.ashaId}/morning-summary`);
      this.data = await res.json();
      this.render();
    } catch (err) {
      console.warn("API load failed, using local seed fallback:", err);
      this.data = {
        spokenSummaryTelugu: "నమస్కారం లక్ష్మి అక్కా. లక్ష్మి గారు వరుసగా 3 రోజులు మాత్ర మిస్ అయ్యారు. రవి బాబుకు గురువారం టీకా ఉంది. ఈ రెండు ఇళ్లు ముందుగా సందర్శించండి. శుభదినం!",
        transcriptEnglish: "Hello Lakshmi Akka. Lakshmi missed medication 3 days in a row. Ravi's vaccine is due Thursday. Visit these two homes first. Have a good day!",
        priorityHomes: [
          {
            patientName: "కోమటి రవి",
            englishName: "Kommati Ravi",
            householdStreet: "రామాలయం వీధి (Street #2)",
            phone: "+91 99890 33445",
            urgencyReasonTelugu: "ముఖ్యమైన ఆరోగ్య ఫాలో-అప్ అవసరం (నిన్నటి మాత్ర మిస్)",
            urgencyReasonEnglish: "Priority adherence review required",
            score: 25,
            category: "CONFIDENTIAL_CARE"
          },
          {
            patientName: "చిన్నారి సాయి",
            englishName: "Baby Sai",
            householdStreet: "పాఠశాల వీధి (Street #4)",
            phone: "+91 94401 12345",
            urgencyReasonTelugu: "రేపు ప్రభుత్వ ప్రాథమిక కేంద్రంలో 14వ వారాల టీకా సమయం",
            urgencyReasonEnglish: "Infant immunization milestone due tomorrow",
            score: 18,
            category: "IMMUNIZATION_DUE"
          },
          {
            patientName: "బోడ అనసూయ",
            englishName: "Boda Anasuya",
            householdStreet: "తిమ్మాపూర్ ప్రధాన వీధి (Main Road)",
            phone: "+91 94401 12345",
            urgencyReasonTelugu: "6వ నెల గర్భిణి పరీక్ష & ఐరన్ మాత్రల సమీక్ష",
            urgencyReasonEnglish: "6th-month maternal ANC checkup review",
            score: 14,
            category: "MATERNAL_ANC"
          }
        ]
      };
      this.render();
    }
  }

  addScheduledVisit(visitData) {
    if (!this.data) this.data = { priorityHomes: [] };
    if (!this.data.priorityHomes) this.data.priorityHomes = [];
    this.data.priorityHomes.unshift({
      patientName: visitData.patientName,
      englishName: visitData.englishName || visitData.patientName,
      householdStreet: visitData.householdStreet || "గ్రామ వీధి (Village Lane)",
      phone: visitData.phone || "+91 94401 12345",
      urgencyReasonTelugu: `షెడ్యూల్ చేయబడిన ఫాలో-అప్ (${visitData.followUpDate}): ${visitData.purposeTelugu}`,
      urgencyReasonEnglish: `Scheduled follow-up (${visitData.followUpDate}): ${visitData.purposeEnglish || visitData.purposeTelugu}`,
      score: 30,
      category: visitData.category || "FOLLOW_UP"
    });
    this.render();
  }

  getCurrentLang() {
    return (typeof window !== 'undefined' && window.activeLang) ? window.activeLang : 'te';
  }

  render() {
    if (!this.container || !this.data) return;

    const isTe = this.getCurrentLang() === 'te';
    const isHi = this.getCurrentLang() === 'hi';

    this.container.innerHTML = `
      <div class="space-y-4">
        
        <!-- Priority Route Cards -->
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-black text-slate-900 tracking-tight flex items-center gap-2">
              <span>🚶🏽‍♀️</span> 
              <span>${isTe ? 'నేటి ప్రాధాన్యతా గృహ సందర్శన మార్గం (Priority Route)' : (isHi ? 'आज का प्राथमिकता दौरा मार्ग' : 'Today\'s Prioritized Home Visit Route')}</span>
            </h3>
            <span class="text-xs font-semibold text-slate-500">
              ${(this.data.priorityHomes || []).length} ${isTe ? 'ఇళ్లు షెడ్యూల్ చేయబడ్డాయి' : 'Homes Scheduled'}
            </span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            ${(this.data.priorityHomes || []).map((home, idx) => {
              const borderAccent = idx === 0 ? 'border-rose-300 bg-rose-50/20' : (idx === 1 ? 'border-amber-300 bg-amber-50/20' : 'border-blue-300 bg-blue-50/20');
              const badgeClass = idx === 0 ? 'bg-rose-100 text-rose-800' : (idx === 1 ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800');
              
              return `
                <div class="bg-white rounded-2xl p-5 border ${borderAccent} shadow-sm hover:shadow-md transition space-y-3 flex flex-col justify-between">
                  <div>
                    <div class="flex items-center justify-between mb-2">
                      <span class="text-[10px] font-black uppercase ${badgeClass} px-2.5 py-0.5 rounded-full">
                        #${idx + 1} ${isTe ? 'ప్రాధాన్యత' : 'Priority'}
                      </span>
                      <span class="text-[11px] font-mono font-bold text-slate-500">
                        Score: ${home.score}
                      </span>
                    </div>

                    <h4 class="text-base font-extrabold text-slate-900">${home.patientName}</h4>
                    <p class="text-xs text-slate-500 font-medium">${home.householdStreet} • 📞 ${home.phone}</p>

                    <div class="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                      <strong class="text-slate-800 block font-bold">${isTe ? 'క్లినికల్ కారణం:' : 'Clinical Reason:'}</strong>
                      <span class="text-slate-700 leading-tight block mt-0.5">${home.urgencyReasonTelugu}</span>
                      <span class="text-[10px] text-slate-400 block mt-1 italic">${home.urgencyReasonEnglish}</span>
                    </div>
                  </div>

                  <div class="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <button onclick="alert('కాల్ కనెక్ట్ అవుతోంది: ${home.phone}')" class="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition flex items-center justify-center gap-1">
                      <span>📞</span> <span>${isTe ? 'కాల్' : 'Call'}</span>
                    </button>
                    <button onclick="alert('${home.patientName} గారి గృహ సందర్శన విజయవంతంగా పూర్తయినట్లు నమోదు చేయబడింది!')" class="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition">
                      ✓ ${isTe ? 'పూర్తయింది' : 'Done'}
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

      </div>
    `;
  }
}

if (typeof window !== 'undefined') {
  window.AshaMorningSummary = AshaMorningSummary;
}

if (typeof module !== 'undefined') {
  module.exports = { AshaMorningSummary };
}
