# 🌿 Maata Chalu (మాట చాలు) — "One Word is Enough"
> **Voice-First Health Reminder & Auto-Register System for Rural Telangana Families & ASHA Workers**

[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](LICENSE)
[![Hackathon MVP](https://img.shields.io/badge/Hackathon-Demo--Ready-brightgreen.svg)]()
[![Target OS](https://img.shields.io/badge/Platform-Mobile--First%20PWA-teal.svg)]()

---

## 🎯 The Problem & Human Insight

In rural Telangana:
1. **Families never read or type**: Pregnant women, elders, and chronic patients often cannot read English or complex Telugu scripts on small smartphone screens. Standard SMS or WhatsApp reminders are routinely ignored.
2. **ASHA workers drown in paper registers**: Field health activists (ASHAs) spend 3 to 4 hours every evening manually writing diary logs, cross-referencing immunization due-dates, and guessing who actually took their medicines.
3. **Stigma & Privacy risks**: Illnesses like HIV (ART regimen) or Tuberculosis (DOTS) carry severe rural social stigma. If an automated system blares out a disease name over a loudspeaker or shared phone, it can destroy a family's social standing.

### 💡 The Solution: Maata Chalu
**"రెండు మాటలే చాలు" (Just two words are enough).**
- The phone rings and speaks to the family in natural, colloquial **Telangana Telugu**.
- The family speaks just two words: **"తీసుకున్నా" (Teesukunna / Taken)** or **"ఇప్పుడు కాదు" (Ippudu kaadu / Not now)**.
- Every voice reply **instantly auto-fills into the ASHA worker's digital register**.
- Every morning, the ASHA wakes up to a **60-second spoken voice briefing**: who missed what, which child has a vaccine due, and which homes to visit first.

---

## 🛡️ The 4 Hard Safety Rules (Enforced by Design)

| # | Safety Rule | How Maata Chalu Enforces It |
|---|-------------|------------------------------|
| **1** | **NEVER chooses a medicine or dose** | Repeats **only** certified doctor prescriptions from the Primary Health Centre (PHC) or the National Immunization Schedule. The AI is strictly barred from altering regimens. |
| **2** | **NEVER names the illness in spoken reminders** | **Illness Privacy Shield**: Reminders for HIV/ART or TB patients say *"మీ ఉదయపు మాత్ర వేసుకునే సమయం అయింది"* (Your morning tablet is due). The condition is **never voiced**, protecting families from community stigma. |
| **3** | **Consent-First Architecture** | Registrations require explicit, logged informed consent from the patient or family before automated calls can be initiated. |
| **4** | **Zero-Diagnosis Escalation** | If a user expresses worrying symptoms (pain, fever, vomiting), the system **never suggests home remedies or diagnoses**. It immediately sounds an alert and instructs: *"దయచేసి వెంటనే మీ పీహెచ్‌సీ డాక్టర్‌ని లేదా ఆశా వర్కర్ లక్ష్మి అక్కని (98480 22334) సంప్రదించండి."* |

---

## 👥 Dual User Experience

### 1. The Family Experience
- **Spoken Prompt**: Incoming call rings in realistic cadence and speaks:
  > *"నమస్కారం అనసూయ గారు. మీ ఉదయపు ఐరన్ మాత్ర వేసుకునే సమయం అయింది. మీరు మాత్ర వేసుకున్నారా? 'తీసుకున్నా' లేదా 'ఇప్పుడు కాదు' అని చెప్పండి."*
- **Two Words Input**: 
  - Voice Recognition in Telugu (`SpeechRecognition` / `webkitSpeechRecognition`).
  - Tactile high-contrast touch buttons for accessibility / noisy village environments:
    - 🟢 **తీసుకున్నా (Taken)** -> Triggers celebratory affirmation chime + logs into ASHA register.
    - 🟡 **ఇప్పుడు కాదు (Not now)** -> Triggers reminder postponement (scheduled for 2 hours later).
    - 🔴 **సమస్య ఉంది / డాక్టర్ కావాలి (Emergency)** -> Immediately alerts ASHA & PHC doctor.

### 2. The ASHA Worker Experience
- **Morning Voice Briefing (ఉదయపు సారాంశం)**:
  - Hands-free audio briefing: summarizes compliance across her sub-center in 60 seconds.
  - Automatically arranges a **Priority Home Visit Route**:
    1. *Stop 1*: Kommati Ravi (Missed night dose -> Home visit first).
    2. *Stop 2*: Baby Sai (Pentavalent-3 & Polio vaccine due tomorrow -> Reminder to mother).
    3. *Stop 3*: Gujjula Laxmamma (Postponed afternoon dose -> Follow-up).
- **Auto-Filled Digital Register (ఆశా డిజిటల్ రిజిస్టర్)**:
  - Zero manual handwriting.
  - Live filter by: *Priority, Maternal (ANC/PNC), Vaccines, Chronic Care*.
  - Voice-enabled Onboarding with verified consent checkbox and illness privacy toggles.

---

## 📊 Seed Data (Included in Demo)

- **ASHA Worker**: గొల్ల లక్ష్మి (Golla Lakshmi), ASHA #104, తిమ్మాపూర్ ఉపకేంద్రం (Thimmapur Sub-center), మానకొండూరు PHC, కరీంనగర్ జిల్లా.
- **5 Families & 8 Representative Village Patients**:
  1. **బోడ అనసూయ (24y)**: Pregnant (ANC-2, 5th month). Daily Iron & Folic Acid tablet (Taken).
  2. **చిన్నారి సాయి (14w)**: Infant son of Anasuya. Pentavalent-3 & Polio (OPV-3) vaccine due tomorrow.
  3. **గుజ్జుల వెంకటయ్య (68y)**: Elder with Hypertension. Daily BP medicine (Taken).
  4. **గుజ్జుల లక్ష్మమ్మ (62y)**: Elder with Calcium deficiency. Afternoon tablet (Postponed).
  5. **కోమటి రవి (34y)**: Chronic ART/DOTS patient. **Illness strictly hidden** in voice calls. Flagged as Missed for immediate ASHA home visit.
  6. **మల్లెల స్వప్న (21y)**: Lactating mother (PNC 40 days). Postnatal IFA & nutrition.
  7. **మల్లెల చిన్న (9m)**: Infant. Measles-Rubella (MR-1) & Vitamin-A due this week.
  8. **రాథోడ్ రాములు (55y)**: Diabetes maintenance. Night dose before meals.

---

## 🚀 How to Run the Demo (Hackathon Evaluator Instructions)

### Method 1: Docker (One-Command Launch)
Starts the unified enterprise portal and backend API on port 3000 with zero external dependencies and zero API keys needed:
```bash
docker compose up
```
Open **`http://localhost:3000`** in your browser.

### Method 2: Native Node.js (Zero Dependencies)
```bash
node server.js
# Or: npm start
```
Open **`http://localhost:3000`** in your browser.

> **Note on Secret Keys:** The app starts and functions 100% out of the box with zero secret keys or `.env` files required. If a `WISPR_FLOW_API_KEY` is supplied, it connects live to `api.wisprflow.ai`; otherwise, it smoothly falls back to built-in regional phonetic simulation.

---

## 🎬 2-Minute Hackathon Demo Script for Judges

1. **Step 1: The ASHA Morning Briefing**
   - Click the **"సారాంశం (Morning Brief)"** tab.
   - Click **"▶️ వాయిస్ సారాంశం వినండి (Play Voice Summary)"**.
   - Hear the phone speak the daily plan in Telugu. Show the judges the generated **Priority Home Visit Route** (Kommati Ravi visited first because of missed dose).

2. **Step 2: The Family Reminder Call Simulator**
   - Click the **"వాయిస్ కాల్ (Call Sim)"** tab.
   - Select **బోడ అనసూయ (Boda Anasuya)** or **కోమటి రవి (Kommati Ravi)**.
   - Click **"📞 రిమైండర్ కాల్ సిమ్యులేట్"**.
   - Hear the phone ring and speak the Telugu reminder.
   - *Highlight Hard Safety Rule 2*: Point out that for Ravi, the condition is completely masked.
   - Either speak **"తీసుకున్నా"** into the mic or tap the large green **తీసుకున్నా** button.
   - Hear the success chime and watch the call status confirm.

3. **Step 3: The Auto-Filled Register**
   - Switch back to the **"రిజిస్టర్ (Register)"** tab.
   - Show how the response was updated with a real-time timestamp under Anasuya/Ravi's name without the ASHA touching a pen.
   - Filter by **"🚨 ప్రాధాన్యత (Priority)"** to see urgent follow-ups.

4. **Step 4: Hard Safety Rules Tab**
   - Click the **"🛡️ రక్షణ చట్టం (Safety Rules)"** tab to show judges the 4 non-negotiable architectural guardrails.

---

## 🛠️ Technology Stack
- **Architecture**: Mobile-First Progressive Web App (PWA) with Service Worker offline caching.
- **Speech Engine**: Web Speech API (`SpeechSynthesis` with Telugu `te-IN` and Indian English transliteration fallback).
- **Voice Recognition**: Web Speech API (`webkitSpeechRecognition` / `SpeechRecognition` tuned for Telugu affirmative/negative tokens).
- **Sound Design**: Pure Web Audio API procedural synthesis (Indian ring tone, success chime, postpone boop, emergency alarm). Zero external MP3 downloads required.
- **Styling**: Tailwind CSS + Google Noto Sans Telugu & Inter typography. High-contrast rural village accessibility standards.
- **Storage**: Browser `localStorage` with instant seed reset.

---

*"మాట చాలు — ఆరోగ్యం ప్రతి గడపకూ."*  
*Maata Chalu — Healthcare to every doorstep, one spoken word at a time.*
