/**
 * Maata Chalu - AshaMorningSummary Component
 * Renders the ASHA Morning Spoken Briefing player, English transcript,
 * and prioritized home visit route cards.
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
            householdStreet: "రామాలయం వెనుక వీధి",
            phone: "9989033445",
            urgencyReasonTelugu: "ముఖ్యమైన ఆరోగ్య ఫాలో-అప్ అవసరం (రాత్రి మాత్ర మిస్)",
            urgencyReasonEnglish: "Follow-up needed for critical adherence",
            score: 25
          },
          {
            patientName: "చిన్నారి సాయి",
            englishName: "Baby Sai",
            householdStreet: "పాఠశాల వీధి",
            phone: "9440112345",
            urgencyReasonTelugu: "రేపు ప్రభుత్వ శిశు టీకాల సమయం",
            urgencyReasonEnglish: "Infant vaccine due tomorrow",
            score: 8
          }
        ]
      };
      this.render();
    }
  }

  togglePlay() {
    if (this.isPlaying) {
      this.stop();
    } else {
      this.play();
    }
  }

  play() {
    if (!this.data || !this.speechSynth) return;
    this.speechSynth.cancel();

    this.isPlaying = true;
    this.render();

    const voices = this.speechSynth.getVoices();
    let voice = voices.find(v => v.lang.startsWith('te'));
    let text = this.data.spokenSummaryTelugu;
    let lang = 'te-IN';

    if (!voice) {
      voice = voices.find(v => v.lang.includes('en-IN'));
      if (voice) {
        text = this.data.transcriptEnglish;
        lang = 'en-IN';
      }
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    if (voice) utterance.voice = voice;
    utterance.rate = 0.90; // Slower cadence for clarity

    utterance.onend = () => {
      this.isPlaying = false;
      this.render();
    };

    utterance.onerror = () => {
      this.isPlaying = false;
      this.render();
    };

    this.speechSynth.speak(utterance);
  }

  stop() {
    if (this.speechSynth) {
      this.speechSynth.cancel();
    }
    this.isPlaying = false;
    this.render();
  }

  render() {
    if (!this.container || !this.data) return;

    this.container.innerHTML = `
      <div class="space-y-4">
        
        <!-- Spoken Audio Player Card -->
        <div class="bg-gradient-to-r from-emerald-800 to-teal-800 text-white rounded-3xl p-5 shadow-xl">
          <div class="flex items-center justify-between mb-3">
            <div class="flex items-center gap-2.5">
              <span class="text-3xl">🌅</span>
              <div>
                <h2 class="text-base font-extrabold text-white">ఉదయపు వాయిస్ సారాంశం</h2>
                <p class="text-xs text-emerald-200">Morning Spoken Briefing (Under 30s)</p>
              </div>
            </div>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/30 text-emerald-100 border border-emerald-400/30">
              60 సెకన్ల బ్రీఫింగ్
            </span>
          </div>

          <button onclick="window.morningSummary.togglePlay()" class="w-full py-3 px-4 rounded-2xl ${
            this.isPlaying ? 'bg-rose-500 text-white' : 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
          } font-black text-xs flex items-center justify-center gap-2 shadow-lg transition active:scale-95">
            <span>${this.isPlaying ? '⏹️' : '▶️'}</span>
            <span>${this.isPlaying ? 'ఆపండి (Stop Speaking)' : 'వాయిస్ సారాంశం వినండి (Play Summary)'}</span>
          </button>

          ${this.isPlaying ? `
            <div class="flex items-center justify-center gap-1.5 h-6 mt-3">
              <span class="w-1.5 bg-emerald-300 rounded-full animate-bounce h-4"></span>
              <span class="w-1.5 bg-emerald-300 rounded-full animate-bounce h-6"></span>
              <span class="w-1.5 bg-emerald-300 rounded-full animate-bounce h-3"></span>
              <span class="w-1.5 bg-emerald-300 rounded-full animate-bounce h-5"></span>
            </div>
          ` : ''}
        </div>

        <!-- Bilingual Transcript Card -->
        <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-bold text-slate-500 uppercase tracking-wider">టెక్స్ట్ ట్రాన్స్‌క్రిప్ట్ (Transcript):</span>
            <span class="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-bold">తెలుగు & English</span>
          </div>

          <div class="bg-slate-50 rounded-xl p-3 border border-slate-200 text-xs text-slate-800 leading-relaxed space-y-2">
            <p class="font-bold text-slate-900">🗣️ "${this.data.spokenSummaryTelugu}"</p>
            <p class="text-slate-600 text-[11px] italic">📝 "${this.data.transcriptEnglish}"</p>
          </div>
        </div>

        <!-- Priority Route: Who to Visit First -->
        <div class="space-y-2.5">
          <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
            <span>🚶🏽‍♀️</span> <span>ఈరోజు మొదటి సందర్శనల జాబితా (Priority Visit Route):</span>
          </h3>

          ${(this.data.priorityHomes || []).map((home, idx) => `
            <div class="bg-white rounded-2xl p-3.5 border-l-4 ${idx === 0 ? 'border-l-rose-500' : 'border-l-amber-500'} border-slate-200 shadow-sm">
              <div class="flex items-start justify-between">
                <div>
                  <span class="text-[10px] font-black uppercase ${idx === 0 ? 'text-rose-600 bg-rose-50' : 'text-amber-700 bg-amber-50'} px-2 py-0.5 rounded">
                    ${idx + 1}వ ప్రాధాన్యత • Priority ${idx + 1}
                  </span>
                  <h4 class="text-sm font-bold text-slate-900 mt-1">${home.patientName} (${home.englishName || ''})</h4>
                  <p class="text-xs text-slate-600">${home.householdStreet} • 📞 ${home.phone}</p>
                </div>
                <span class="text-xs font-bold px-2 py-0.5 rounded-full ${idx === 0 ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'}">
                  స్కోర్: ${home.score}
                </span>
              </div>

              <div class="mt-2 text-xs bg-slate-50 p-2 rounded-lg text-slate-800">
                <strong>కారణం:</strong> ${home.urgencyReasonTelugu}
                <div class="text-[10px] text-slate-500 mt-0.5">${home.urgencyReasonEnglish}</div>
              </div>

              <div class="mt-2.5 flex items-center justify-end gap-2">
                <button onclick="alert('కాల్ కనెక్ట్ అవుతోంది...')" class="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm">
                  📞 కాల్ చేయండి
                </button>
                <button onclick="alert('${home.patientName} గారి గృహ సందర్శన పూర్తయినట్లు నమోదు చేయబడింది!')" class="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold">
                  ✓ పూర్తయింది
                </button>
              </div>
            </div>
          `).join('')}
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
