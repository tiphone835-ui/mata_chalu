/**
 * Maata Chalu - ReminderCallSimulator Component
 * Manages the spoken Telugu reminder playback, Web Speech recognition,
 * state machine transitions, and family inquiry responses.
 */

class ReminderCallSimulator {
  constructor(containerId, options = {}) {
    this.container = document.getElementById(containerId);
    this.apiBase = options.apiBase || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000');
    this.onStatusChange = options.onStatusChange || (() => {});
    
    this.state = 'IDLE'; // 'IDLE' | 'RINGING' | 'SPEAKING' | 'WAITING_FOR_REPLY' | 'TAKEN' | 'POSTPONED' | 'MISSED' | 'ESCALATED'
    this.currentPatient = null;
    this.currentReminder = null;
    this.isListening = false;
    this.speechSynth = window.speechSynthesis;

    this.initAudioContext();
    this.initWisprFlowEngine();
  }

  initAudioContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      this.audioCtx = new AudioCtx();
    }
  }

  // Strictly use Wispr Flow for Voice Recognition
  initWisprFlowEngine() {
    if (typeof WisprFlowVoiceEngine !== 'undefined') {
      this.wisprFlow = new WisprFlowVoiceEngine({
        apiBase: this.apiBase,
        onTranscript: (transcript, data) => {
          this.isListening = false;
          this.handleVoiceTranscript(transcript);
        },
        onError: (err) => {
          this.isListening = false;
          this.renderStatus('Wispr Flow: వాయిస్ కోసం బటన్ నొక్కండి లేదా మైక్ అనుమతించండి.');
        },
        onRecordingStateChange: (isRec) => {
          this.isListening = isRec;
          this.renderStatus(isRec ? '⚡ Wispr Flow వింటోంది... మాట్లాడండి ("తీసుకున్నా" / "ఇప్పుడు కాదు")' : 'వాయిస్ ప్రాసెస్ అవుతోంది...');
        }
      });
    }
  }

  // Procedural audio ringtone
  playPhoneRing() {
    if (!this.audioCtx) return;
    const now = this.audioCtx.currentTime;
    const osc1 = this.audioCtx.createOscillator();
    const osc2 = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();

    osc1.frequency.setValueAtTime(400, now);
    osc2.frequency.setValueAtTime(450, now);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.linearRampToValueAtTime(0.001, now + 0.5);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.audioCtx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.5);
    osc2.stop(now + 0.5);
  }

  // Load a patient & start the spoken reminder loop
  startCall(patient, reminder) {
    this.currentPatient = patient;
    this.currentReminder = reminder;
    this.state = 'RINGING';

    this.playPhoneRing();
    setTimeout(() => this.playPhoneRing(), 800);

    setTimeout(() => {
      this.state = 'SPEAKING';
      this.render();

      const promptTelugu = reminder.voice_prompt_telugu || `నమస్కారం ${patient.full_name} గారు. మీ మందు వేసుకునే సమయం అయింది. తీసుకున్నారా?`;
      const promptPhonetic = reminder.voice_prompt_phonetic || `Namaskaram ${patient.alias_name || patient.full_name} gaaru. Mee maathra samayam ayindi.`;

      this.speak(promptTelugu, promptPhonetic, () => {
        this.state = 'WAITING_FOR_REPLY';
        this.render();
        this.startListening();
      });
    }, 1800);

    this.render();
  }

  speak(textTelugu, textPhonetic, onEnd) {
    if (!this.speechSynth) {
      if (onEnd) onEnd();
      return;
    }

    this.speechSynth.cancel();
    const voices = this.speechSynth.getVoices();
    let voice = voices.find(v => v.lang.startsWith('te'));
    let textToSpeak = textTelugu;
    let lang = 'te-IN';

    if (!voice) {
      voice = voices.find(v => v.lang.includes('en-IN'));
      if (voice && textPhonetic) {
        textToSpeak = textPhonetic;
        lang = 'en-IN';
      }
    }

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = lang;
    if (voice) utterance.voice = voice;
    utterance.rate = 0.88; // Slow cadence for rural comprehension

    utterance.onend = () => { if (onEnd) onEnd(); };
    utterance.onerror = () => { if (onEnd) onEnd(); };
    this.speechSynth.speak(utterance);
  }

  startListening() {
    if (this.wisprFlow && !this.isListening) {
      this.wisprFlow.startRecording({
        patient_name: this.currentPatient ? this.currentPatient.full_name : ''
      });
    }
  }

  toggleListening() {
    if (this.wisprFlow) {
      if (this.isListening) {
        this.wisprFlow.stopRecording();
      } else {
        this.startListening();
      }
    }
  }

  handleVoiceTranscript(transcript) {
    const t = transcript.toLowerCase();

    // 1. Taken match
    if (t.includes('తీసుకున్నా') || t.includes('వేశా') || t.includes('teesukunna') || t.includes('taken') || t.includes('yes')) {
      this.sendReply('taken', transcript);
      return;
    }

    // 2. Postpone match
    if (t.includes('ఇప్పుడు కాదు') || t.includes('కాదు') || t.includes('ippudu kaadu') || t.includes('not now') || t.includes('later')) {
      this.sendReply('not_now', transcript);
      return;
    }

    // 3. Family question match (e.g., "అమ్మ మందు వేసుకుందా?")
    if (t.includes('అమ్మ') || t.includes('వేసుకుందా') || t.includes('take') || t.includes('did')) {
      this.askFamilyInquiry('వెంకటయ్య');
      return;
    }

    // 4. Emergency symptoms match
    if (t.includes('నొప్పి') || t.includes('జ్వరం') || t.includes('రక్తం') || t.includes('pain') || t.includes('fever') || t.includes('bleeding')) {
      this.sendReply('emergency', transcript);
      return;
    }

    this.renderStatus(`విన్న మాట: "${transcript}". దయచేసి 'తీసుకున్నా' లేదా 'ఇప్పుడు కాదు' అని చెప్పండి.`);
  }

  async sendReply(replyType, transcript = '') {
    if (!this.currentReminder) return;

    try {
      const response = await fetch(`${this.apiBase}/reminder/${this.currentReminder.id}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reply: replyType,
          speech_transcript: transcript || replyType
        })
      });
      const data = await response.json();

      if (replyType === 'taken') {
        this.state = 'TAKEN';
        this.speak(data.spokenResponseTelugu, data.spokenResponseEnglish);
      } else if (replyType === 'not_now') {
        this.state = 'POSTPONED';
        this.speak(data.spokenResponseTelugu, data.spokenResponseEnglish);
      } else if (data.emergency) {
        this.state = 'ESCALATED';
        this.speak(data.spokenResponseTelugu, data.spokenResponseEnglish);
      }

      this.onStatusChange(this.currentReminder.id, this.state, data);
      this.render();
    } catch (err) {
      console.warn("API call failed, running in self-contained simulation mode:", err);
      this.state = replyType.toUpperCase();
      this.render();
    }
  }

  async askFamilyInquiry(targetName = 'వెంకటయ్య') {
    if (!this.currentReminder) return;

    try {
      const response = await fetch(`${this.apiBase}/reminder/${this.currentReminder.id}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reply: 'question',
          question_target_name: targetName
        })
      });
      const data = await response.json();
      this.renderStatus(data.spokenResponseTelugu);
      this.speak(data.spokenResponseTelugu, data.spokenResponseEnglish);
    } catch (e) {
      const fallback = `వెంకటయ్య గారు ఇంకా మాత్ర తీసుకోలేదు, వాయిదా పడింది.`;
      this.renderStatus(fallback);
      this.speak(fallback);
    }
  }

  simulateWindowTimeout() {
    this.state = 'MISSED';
    this.renderStatus('సమయం ముగిసింది • సమాధానం లేదు (Marked as MISSED)');
    this.speak('కాల్ ముగిసింది. ఆశా వర్కర్ సందర్శన జాబితాలో చేర్చబడింది.');
    this.render();
  }

  renderStatus(msg) {
    const el = document.getElementById('simulator-status-msg');
    if (el) el.textContent = msg;
  }

  render() {
    if (!this.container) return;
    const p = this.currentPatient || { full_name: 'బోడ అనసూయ', alias_name: 'Boda Anasuya' };
    const r = this.currentReminder || { voice_prompt_telugu: 'నమస్కారం అనసూయ గారు. మీ ఉదయపు ఐరన్ మాత్ర సమయం అయింది. తీసుకున్నారా?' };

    this.container.innerHTML = `
      <div class="bg-gradient-to-b from-slate-900 to-slate-950 text-white rounded-3xl p-5 shadow-2xl border-4 border-slate-700">
        
        <!-- Call Status Strip -->
        <div class="flex items-center justify-between text-xs mb-3">
          <span class="text-slate-400 font-mono">4G VoLTE • Telangana Health</span>
          <span class="px-2.5 py-0.5 rounded-full text-xs font-bold ${
            this.state === 'TAKEN' ? 'bg-emerald-500 text-slate-950' :
            this.state === 'POSTPONED' ? 'bg-amber-500 text-slate-950' :
            this.state === 'MISSED' ? 'bg-rose-500 text-white' :
            this.state === 'ESCALATED' ? 'bg-red-600 text-white animate-pulse' :
            'bg-slate-800 text-emerald-400'
          }">
            ${this.state}
          </span>
        </div>

        <!-- Phone Header -->
        <div class="text-center my-2">
          <div class="w-14 h-14 mx-auto rounded-full bg-emerald-600 flex items-center justify-center text-2xl shadow-lg ring-4 ring-emerald-500/20 mb-2">
            📞
          </div>
          <h3 class="text-base font-extrabold">${p.full_name} (${p.alias_name || ''})</h3>
          <p class="text-xs text-emerald-300">ఆరోగ్య రిమైండర్ కాల్ • Telangana ASHA Network</p>
        </div>

        <!-- Spoken Reminder Card -->
        <div class="bg-slate-800/90 border border-slate-700 rounded-2xl p-3 my-3">
          <span class="text-[11px] font-bold text-emerald-400 block mb-1">🔊 ఫోన్ మాట్లాడుతోంది (Spoken Reminder):</span>
          <p class="text-xs font-medium text-slate-100 italic">"${r.voice_prompt_telugu}"</p>
          <div id="simulator-status-msg" class="text-[11px] text-amber-300 font-semibold mt-2">
            ${this.state === 'RINGING' ? 'రింగ్ అవుతోంది...' : this.state === 'WAITING_FOR_REPLY' ? 'సమాధానం చెప్పండి...' : ''}
          </div>
        </div>

        <!-- WISPR FLOW LIVE VOICE INPUT SECTION -->
        <div class="bg-slate-950/80 border border-slate-700/80 rounded-2xl p-3 my-2 text-center">
          <div class="flex items-center justify-between mb-2">
            <span class="text-[10px] font-black uppercase text-emerald-400 flex items-center gap-1">
              <span>⚡</span> <span>Powered by Wispr Flow</span>
            </span>
            <span class="text-[9px] bg-emerald-950 border border-emerald-700/60 text-emerald-300 px-2 py-0.5 rounded-full font-mono">
              16kHz WAV • api.wisprflow.ai
            </span>
          </div>

          <div class="flex items-center justify-center gap-3">
            <button onclick="window.reminderSim.toggleListening()" class="w-12 h-12 rounded-full ${
              this.isListening ? 'bg-rose-600 ring-8 ring-rose-500/30 animate-pulse' : 'bg-emerald-600 hover:bg-emerald-500'
            } text-white flex items-center justify-center text-xl shadow-lg transition active:scale-90" title="Wispr Flow Voice Input">
              🎙️
            </button>
            <div class="text-left">
              <div class="text-xs font-bold text-slate-100">
                ${this.isListening ? '⚡ Wispr Flow వింటోంది... మాట్లాడండి' : 'మైక్ నొక్కి మాట్లాడండి (Wispr Flow Voice)'}
              </div>
              <div class="text-[10px] text-slate-400">రెండు మాటలు: "తీసుకున్నా" లేదా "ఇప్పుడు కాదు"</div>
            </div>
          </div>
        </div>

        <!-- TWO BIG HIGH-CONTRAST TOUCH BUTTONS -->
        <div class="grid grid-cols-2 gap-2.5 my-3">
          <button onclick="window.reminderSim.sendReply('taken')" class="p-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-center shadow transition active:scale-95 flex flex-col items-center">
            <span class="text-2xl mb-1">👍</span>
            <span class="text-base">తీసుకున్నా</span>
            <span class="text-[10px] opacity-80">Taken</span>
          </button>

          <button onclick="window.reminderSim.sendReply('not_now')" class="p-3.5 rounded-2xl bg-amber-600 hover:bg-amber-500 text-white font-black text-center shadow transition active:scale-95 flex flex-col items-center">
            <span class="text-2xl mb-1">⏳</span>
            <span class="text-base">ఇప్పుడు కాదు</span>
            <span class="text-[10px] opacity-80">Not Now (+2 hrs)</span>
          </button>
        </div>

        <!-- EXTENDED DEMO ACTIONS -->
        <div class="space-y-2 pt-1 border-t border-slate-800">
          <button onclick="window.reminderSim.askFamilyInquiry('వెంకటయ్య')" class="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition">
            <span>💬</span> <span>అడగండి: "అమ్మ మందు వేసుకుందా?" (Family Query)</span>
          </button>

          <div class="grid grid-cols-2 gap-2">
            <button onclick="window.reminderSim.sendReply('emergency', 'తీవ్రమైన ఛాతీ నొప్పి')" class="py-1.5 px-2 rounded-xl bg-rose-950/80 border border-rose-800 hover:bg-rose-900 text-rose-300 text-[11px] font-bold flex items-center justify-center gap-1">
              <span>🚨</span> <span>ఎమర్జెన్సీ (Doctor)</span>
            </button>
            <button onclick="window.reminderSim.simulateWindowTimeout()" class="py-1.5 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 text-[11px] font-semibold flex items-center justify-center gap-1">
              <span>⏱️</span> <span>నో ఆన్సర్ (Missed)</span>
            </button>
          </div>
        </div>

      </div>
    `;
  }
}

if (typeof window !== 'undefined') {
  window.ReminderCallSimulator = ReminderCallSimulator;
}

if (typeof module !== 'undefined') {
  module.exports = { ReminderCallSimulator };
}
