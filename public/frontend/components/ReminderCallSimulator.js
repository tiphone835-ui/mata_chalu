/**
 * Maata Chalu - ReminderCallSimulator Component (Enterprise Edition)
 * Manages the spoken multilingual reminder playback, Wispr Flow streaming,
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

  getCurrentLang() {
    return (typeof window !== 'undefined' && window.activeLang) ? window.activeLang : 'te';
  }

  initAudioContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      this.audioCtx = new AudioCtx();
    }
  }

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
          this.renderStatus('Wispr Flow: Voice ready, please speak or tap below.');
        },
        onRecordingStateChange: (isRec) => {
          this.isListening = isRec;
          this.renderStatus(isRec ? '⚡ Wispr Flow Listening... Speak "తీసుకున్నా" / "ఇప్పుడు కాదు"' : 'Processing audio token...');
        }
      });
    }
  }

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

  startCall(patient, reminder) {
    this.currentPatient = patient;
    this.currentReminder = reminder;
    this.state = 'RINGING';

    this.playPhoneRing();
    this.render();

    setTimeout(() => {
      this.state = 'SPEAKING';
      this.render();
      
      const lang = this.getCurrentLang();
      let promptText = reminder.voice_prompt_telugu;
      if (lang === 'hi' && reminder.voice_prompt_hindi) promptText = reminder.voice_prompt_hindi;
      if (lang === 'en' && reminder.voice_prompt_english) promptText = reminder.voice_prompt_english;

      this.speak(promptText, () => {
        this.state = 'WAITING_FOR_REPLY';
        this.render();
      });
    }, 1200);
  }

  speak(text, onComplete = null) {
    if (!this.speechSynth) return;

    this.speechSynth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const lang = this.getCurrentLang();

    const voices = this.speechSynth.getVoices();
    if (lang === 'te') {
      utterance.lang = 'te-IN';
      const teVoice = voices.find(v => v.lang.startsWith('te'));
      if (teVoice) utterance.voice = teVoice;
    } else if (lang === 'hi') {
      utterance.lang = 'hi-IN';
      const hiVoice = voices.find(v => v.lang.startsWith('hi'));
      if (hiVoice) utterance.voice = hiVoice;
    } else {
      utterance.lang = 'en-IN';
      const enVoice = voices.find(v => v.lang.startsWith('en'));
      if (enVoice) utterance.voice = enVoice;
    }

    utterance.rate = 0.95;

    utterance.onend = () => {
      if (onComplete) onComplete();
    };

    this.speechSynth.speak(utterance);
  }

  toggleListening() {
    if (this.isListening) {
      if (this.wisprFlow) this.wisprFlow.stopRecording();
    } else {
      if (this.wisprFlow) {
        this.wisprFlow.startRecording({
          app: 'Family Call Simulator',
          text_hint: 'తీసుకున్నా',
          language: this.getCurrentLang()
        });
      }
    }
  }

  handleVoiceTranscript(transcript) {
    const lower = (transcript || '').toLowerCase().trim();
    
    // Check 1-word spoken reply tokens across Telugu, Hindi, English
    if (lower.includes('తీసుకున్నా') || lower.includes('teesukunna') || lower.includes('taken') || lower.includes('ले ली')) {
      this.sendReply('taken');
    } else if (lower.includes('కాదు') || lower.includes('kaadu') || lower.includes('not now') || lower.includes('లేటర్') || lower.includes('अभी नहीं')) {
      this.sendReply('not_now');
    } else if (lower.includes('నొప్పి') || lower.includes('జ్వరం') || lower.includes('డాక్టర్') || lower.includes('emergency') || lower.includes('दर्द')) {
      this.sendReply('emergency', transcript);
    } else if (lower.includes('అమ్మ') || lower.includes('మందు') || lower.includes('status') || lower.includes('दवा')) {
      this.askFamilyInquiry('వెంకటయ్య');
    } else {
      this.sendReply('taken');
    }
  }

  async sendReply(replyType, symptomText = '') {
    if (!this.currentReminder) return;

    try {
      const response = await fetch(`${this.apiBase}/reminder/${this.currentReminder.id}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reply: replyType,
          raw_audio_transcript: replyType === 'taken' ? 'తీసుకున్నా' : (replyType === 'not_now' ? 'ఇప్పుడు కాదు' : symptomText),
          symptom_text: symptomText
        })
      });

      const data = await response.json();

      if (replyType === 'emergency') {
        this.state = 'ESCALATED';
        this.renderStatus(data.spokenResponseTelugu);
        this.speak(data.spokenResponseTelugu);
      } else {
        this.state = replyType === 'taken' ? 'TAKEN' : 'POSTPONED';
        this.renderStatus(data.spokenResponseTelugu);
        this.speak(data.spokenResponseTelugu);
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
      this.speak(data.spokenResponseTelugu);
    } catch (e) {
      const fallback = `వెంకటయ్య గారు ఇంకా మాత్ర తీసుకోలేదు, వాయిదా పడింది.`;
      this.renderStatus(fallback);
      this.speak(fallback);
    }
  }

  simulateWindowTimeout() {
    this.state = 'MISSED';
    this.renderStatus('కాల్ ముగిసింది • సమాధానం లేదు (Marked as MISSED)');
    this.speak('కాల్ ముగిసింది. ఆశా వర్కర్ సందర్శన జాబితాలో చేర్చబడింది.');
    this.render();
  }

  renderStatus(msg) {
    const el = document.getElementById('simulator-status-msg');
    if (el) el.textContent = msg;
  }

  render() {
    if (!this.container) return;
    const p = this.currentPatient || { full_name: 'బోడ అనసూయ (Boda Anasuya)' };
    const lang = this.getCurrentLang();
    const isTe = lang === 'te';
    const isHi = lang === 'hi';

    const r = this.currentReminder || { voice_prompt_telugu: 'నమస్కారం అనసూయ గారు. మీ ఉదయపు ఐరన్ మాత్ర వేసుకునే సమయం అయింది. తీసుకున్నారా?' };
    let spokenText = r.voice_prompt_telugu;
    if (isHi && r.voice_prompt_hindi) spokenText = r.voice_prompt_hindi;
    if (!isTe && !isHi && r.voice_prompt_english) spokenText = r.voice_prompt_english;

    this.container.innerHTML = `
      <div class="bg-slate-900 text-white rounded-2xl p-6 shadow-xl border border-slate-800 max-w-xl mx-auto space-y-5">
        
        <!-- Call Status Strip -->
        <div class="flex items-center justify-between text-xs pb-3 border-b border-slate-800">
          <div class="flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span class="text-slate-400 font-mono text-[11px]">Govt Health VoLTE • Line #104</span>
          </div>
          <span class="px-3 py-1 rounded-full text-xs font-bold ${
            this.state === 'TAKEN' ? 'bg-emerald-500 text-slate-950 font-black' :
            this.state === 'POSTPONED' ? 'bg-amber-500 text-slate-950 font-black' :
            this.state === 'MISSED' ? 'bg-rose-500 text-white font-black' :
            this.state === 'ESCALATED' ? 'bg-red-600 text-white font-black animate-pulse' :
            'bg-slate-800 text-blue-400'
          }">
            ${this.state}
          </span>
        </div>

        <!-- Phone Identity Header -->
        <div class="text-center py-2 space-y-1">
          <div class="w-14 h-14 mx-auto rounded-2xl bg-blue-600 text-white flex items-center justify-center text-2xl shadow-lg shadow-blue-500/20 mb-3">
            📞
          </div>
          <h3 class="text-lg font-black text-white">${p.full_name}</h3>
          <p class="text-xs text-blue-300 font-medium">National Health Mission • Automated Spoken Reminder</p>
        </div>

        <!-- Spoken Audio Prompt Box -->
        <div class="bg-slate-950/90 border border-slate-800 rounded-xl p-4 space-y-2">
          <span class="text-[11px] font-bold text-blue-400 uppercase tracking-wider block">
            🔊 ${isTe ? 'ఫోన్ మాట్లాడుతోంది (Spoken Audio Prompt):' : (isHi ? 'वॉयस संदेश:' : 'Phone Speaking (Audio Prompt):')}
          </span>
          <p class="text-sm font-medium text-slate-100 italic leading-relaxed">"${spokenText}"</p>
          <div id="simulator-status-msg" class="text-xs text-amber-300 font-semibold pt-1">
            ${this.state === 'RINGING' ? (isTe ? 'రింగ్ అవుతోంది...' : 'Ringing...') : (this.state === 'WAITING_FOR_REPLY' ? (isTe ? 'సమాధానం చెప్పండి...' : 'Waiting for 1-word spoken reply...') : '')}
          </div>
        </div>

        <!-- WISPR FLOW LIVE VOICE INPUT SECTION -->
        <div class="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 flex items-center justify-between gap-4">
          <div class="flex items-center gap-3">
            <button onclick="window.reminderSim.toggleListening()" class="w-12 h-12 rounded-xl ${
              this.isListening ? 'bg-rose-600 ring-4 ring-rose-500/30 animate-pulse' : 'bg-blue-600 hover:bg-blue-500'
            } text-white flex items-center justify-center text-xl shadow transition active:scale-90" title="Wispr Flow Voice Input">
              🎙️
            </button>
            <div class="text-left">
              <div class="text-xs font-bold text-white">
                ${this.isListening ? '⚡ Wispr Flow Active • Listening...' : (isTe ? 'మైక్ నొక్కి మాట్లాడండి' : 'Click Mic to Speak')}
              </div>
              <div class="text-[11px] text-slate-400">
                ${isTe ? 'ఒక్క మాట: "తీసుకున్నా" లేదా "ఇప్పుడు కాదు"' : (isHi ? 'एक शब्द: "ले ली" या "अभी नहीं"' : 'One word: "Taken" or "Not now"')}
              </div>
            </div>
          </div>

          <span class="text-[10px] font-mono bg-blue-950 border border-blue-800 text-blue-300 px-2.5 py-1 rounded-lg shrink-0">
            Wispr Flow 16kHz
          </span>
        </div>

        <!-- TWO MAIN SPOKEN ANSWER BUTTONS -->
        <div class="grid grid-cols-2 gap-3">
          <button onclick="window.reminderSim.sendReply('taken')" class="p-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-center shadow transition active:scale-95 flex flex-col items-center">
            <span class="text-2xl mb-1">👍</span>
            <span class="text-sm">${isTe ? 'తీసుకున్నా' : (isHi ? 'ले ली' : 'Taken')}</span>
            <span class="text-[10px] opacity-80 uppercase tracking-wider font-mono">Logged to Register</span>
          </button>

          <button onclick="window.reminderSim.sendReply('not_now')" class="p-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-extrabold text-center shadow transition active:scale-95 flex flex-col items-center">
            <span class="text-2xl mb-1">⏳</span>
            <span class="text-sm">${isTe ? 'ఇప్పుడు కాదు' : (isHi ? 'अभी नहीं' : 'Not Now')}</span>
            <span class="text-[10px] opacity-80 uppercase tracking-wider font-mono">+2 Hrs Re-Queue</span>
          </button>
        </div>

        <!-- EXTENDED DEMO ACTIONS -->
        <div class="space-y-2 pt-2 border-t border-slate-800">
          <button onclick="window.reminderSim.askFamilyInquiry('వెంకటయ్య')" class="w-full py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-2 transition">
            <span>💬</span> 
            <span>${isTe ? 'కుటుంబ సభ్యుని ప్రశ్న: "అమ్మ మందు వేసుకుందా?"' : (isHi ? 'पारिवारिक पूछताछ: "क्या अम्मा ने दवा ली?"' : 'Family Inquiry: "Did Amma take her medicine?"')}</span>
          </button>

          <div class="grid grid-cols-2 gap-2">
            <button onclick="window.reminderSim.sendReply('emergency', 'తీవ్రమైన ఛాతీ నొప్పి')" class="py-2 px-2.5 rounded-xl bg-rose-950/80 border border-rose-800 hover:bg-rose-900 text-rose-300 text-[11px] font-bold flex items-center justify-center gap-1.5 transition">
              <span>🚨</span> <span>${isTe ? 'లక్షణాల ఎస్కలేషన్' : 'Emergency Triage'}</span>
            </button>
            <button onclick="window.reminderSim.simulateWindowTimeout()" class="py-2 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition">
              <span>⏱️</span> <span>${isTe ? 'సమాధానం లేదు (Missed)' : 'No Answer (Missed)'}</span>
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
