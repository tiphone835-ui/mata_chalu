# Maata Chalu (మాట చాలు) Prototype Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and polish the mobile-first, voice-first prototype "Maata Chalu" (మాట చాలు — "One Word is Enough") powered by Wispr Flow for rural ASHA workers and low-literacy families in Telangana, eliminating paperwork across 5 government registers.

**Architecture:** Client-server hybrid architecture with a native Node.js unified server (port 3000) and vanilla JS mobile-first PWA. Real-time audio is captured at 16kHz and streamed to Wispr Flow with contextual medical dictionaries; parsed speech auto-populates SQLite relational registers and triggers daily spoken Telugu morning route summaries and 1-word phone reminders.

**Tech Stack:** Native Node.js HTTP & SQLite (`node:sqlite`), Wispr Flow Voice API (`api.wisprflow.ai`), Web Audio API / MediaRecorder, Vanilla CSS3 / HTML5 Mobile PWA, Docker & Docker Compose.

**Spec:** Scaler × Wispr Flow "India Runs on Voice" Hackathon Brief & Activities 1-3.

## Global Constraints

- Must run with zero external npm dependencies using native Node.js 22 built-ins.
- Must launch on port 3000 via `docker compose up` or `node server.js` without requiring any API keys.
- If Wispr Flow key is not set, must gracefully fall back to local phonetic transcription without crashing or blocking.
- Must maintain 4 safety guardrails: no dosage invention, no disease acoustic leakage (HIV/TB), non-diagnostic emergency symptom escalation, and consent audit trails.
- Spoken morning briefing must complete in under 30 seconds in warm Telangana Telugu.

## Review Focus

1. **Ambient Noise & Accents:** Village doorsteps with cattle/chatter noise must be handled cleanly via 16kHz audio capture and phonetic dictionary hints.
2. **Offline Resilience:** If network drops or Wispr Flow API is unreachable, local mock fallback triggers smoothly and user is alerted.
3. **5 Register Auto-Population:** Speaking one visit entry must correctly parse and route into Maternal, Child, Acute, Chronic, or Survey registers.
4. **1-Word Phone Replies:** "తీసుకున్నా" (Taken) must log timestamp; "ఇప్పుడు కాదు" (Not now) must auto-reschedule for 2 hours later.
5. **Privacy Shield:** HIV/TB conditions must never speak disease names aloud in public streets.

---

### Task 1: Refine Wispr Flow Voice Service with Real-Time Audio Streaming & Graceful Fallback
- [x] Create `backend/services/wisprflow.js` with streaming 16kHz WAV transcription.
- [x] Integrate dictionary contexts with regional Telugu medical vocabulary (`['తీసుకున్నా', 'ఇప్పుడు కాదు', 'అనసూయ', 'రాము', 'సాయి', 'లక్ష్మి', 'ఐరన్ మాత్ర', 'బీపీ మాత్ర', 'టీకా']`).
- [x] Implement robust offline phonetic simulation fallback when API key is missing or network is unreachable.
- [x] Expose `/api/voice/transcribe-wisprflow` and `/api/voice/set-wisprflow-key` endpoints.

### Task 2: Mixed Telugu/English Conversational Register Parser
- [x] Implement `backend/parser/voice_setup_parser.js` supporting continuous mixed-language speech.
- [x] Extract patient names, gestation months (ANC), child age/vaccine milestones, acute fever durations, and chronic regimens.
- [x] Compute automated longitudinal schedules:
  - Maternal ANC: Monthly intervals.
  - Infant: 6, 10, 14 weeks, 9 months.
  - Acute Illness: Mandatory 48-hour recovery check-in.
  - Chronic Care: Monthly medication adherence review.

### Task 3: Spoken Telugu Morning Briefing Generator (<30s)
- [x] Implement `backend/routes/asha.js:handleMorningSummary`.
- [x] Prioritize daily visit route based on urgency: 3 consecutive misses, acute fever checks, and upcoming vaccines.
- [x] Mask sensitive conditions (HIV/TB) with safe generic terms ("ముఖ్యమైన ఆరోగ్య ఫాలో-అప్").
- [x] Output concise Telugu audio script under 30 seconds.

### Task 4: 1-Word Phone Reminder Call Simulator & Family Status Inquiry
- [x] Implement `backend/routes/reminders.js`.
- [x] Support spoken reminder calls in Telugu.
- [x] Handle 1-word responses: "తీసుకున్నా" (timestamp log) vs "ఇప్పుడు కాదు" (2-hour postponement).
- [x] Support family voice query: "అమ్మ మందు వేసుకుందా?" with real-time status reply.

### Task 5: Safety Guardrails, Consent, and Audit Logs
- [x] Implement `backend/routes/consent.js` and content filtering rules.
- [x] Enforce zero-diagnosis emergency escalation for chest pain, convulsions, severe bleeding.
- [x] Log all access to sensitive registers in immutable audit table.

### Task 6: Mobile-First Frontend PWA UI & Polish
- [x] Unified single-page responsive mobile interface on port 3000.
- [x] Audio waveform recorder & Telugu speech synthesizer with Web Audio API.
- [x] Tabbed views for the 5 registers with real-time badges and ASHA manual edit overrides.
- [x] Morning briefing audio player with live transcript highlighting.
- [x] Reminder call simulation phone interface with mic button.

### Task 7: Dockerization & Submission Packaging
- [x] Multi-stage `Dockerfile` and `docker-compose.yml` exposing port 3000.
- [x] `.env.example` with placeholder values.
- [x] Unified `server.js` serving both frontend and REST API.
- [x] Verified end-to-end test suites.
