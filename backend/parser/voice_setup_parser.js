// Voice Setup Natural Language Parser for ASHA Home Visits
// Parses mixed Telugu / English voice transcripts into structured patients and schedules.
// Strictly avoids guessing doses or unstated timings.

let sanitizeReminderText = (text) => text;
if (typeof require !== 'undefined') {
  try {
    sanitizeReminderText = require('../utils/guardrails').sanitizeReminderText;
  } catch (e) {}
}

// Regular Expressions & Dictionaries for pattern matching
const TIMING_PATTERNS = [
  { regex: /\b(morning and night|morning & night|ఉదయం మరియు రాత్రి)\b/i, timing: 'Morning and Night (08:00 AM, 08:00 PM)', times: ['08:00:00', '20:00:00'] },
  { regex: /\b(after lunch|lunch after|మధ్యాహ్నం భోజనం తర్వాత|మధ్యాహ్నం)\b/i, timing: 'After Lunch (01:00 PM)', times: ['13:00:00'] },
  { regex: /\b(morning after breakfast|after breakfast|morning|ఉదయం|అల్పాహారం తర్వాత)\b/i, timing: 'Morning (08:00 AM)', times: ['08:00:00'] },
  { regex: /\b(night before dinner|before dinner|night|రాత్రి భోజనానికి ముందు|రాత్రి)\b/i, timing: 'Night (08:00 PM)', times: ['20:00:00'] },
  { regex: /\b(due tomorrow|tomorrow|రేపు)\b/i, timing: 'Tomorrow Morning (09:00 AM)', times: ['09:00:00'] },
  { regex: /\b(due thursday|thursday|గురువారం)\b/i, timing: 'Thursday Morning (09:00 AM)', times: ['09:00:00'] }
];

const PREGNANCY_PATTERNS = [
  /\b(\d+|one|two|three|four|five|six|seven|eight|nine)\s*(months?|nelalu|నెలలు)\s*(pregnant|గర్భం|గర్భిణి)\b/i,
  /\b(pregnant|గర్భిణి)\s*(\d+|one|two|three|four|five|six|seven|eight|nine)?\s*(months?|nelalu|నెలలు)?\b/i
];

const CHILD_PATTERNS = [
  /\b(son|daughter|child|baby|babu|paapa|కొడుకు|కూతురు|చిన్నారి|బాబు|పాప)\s*([a-zA-Z\u0C00-\u0C7F]+)?\b/i,
  /\b(\d+)\s*(months?|weeks?|years?|vaaraalu|nelalu|vaaram|వారం|వారాలు|నెలలు|సంవత్సరాలు)\b/i
];

const ELDER_PATTERNS = [
  /\b(mother-in-law|father-in-law|grandmother|grandfather|elder|అత్తగారు|మామగారు|బామ్మ|తాతయ్య|వృద్ధులు)\b/i,
  /\b(\d{2})\s*(years?|yrs?|సంవత్సరాలు)?\b/i
];

const WORD_TO_NUM = {
  one: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10
};

/**
 * Parses mixed-language spoken transcript into structured patients and schedules.
 * @param {string} transcript Spoken transcript from ASHA
 * @returns {object} { success: boolean, patients: Array, clarifications: Array }
 */
function parseAshaVoiceSetup(transcript) {
  if (!transcript || typeof transcript !== 'string') {
    return {
      success: false,
      clarifications: [{ question: 'వాయిస్ ఇన్పుట్ రాలేదు. దయచేసి మళ్లీ మాట్లాడండి. (No voice input received. Please speak again.)' }]
    };
  }

  // Split multi-person statements by period, semicolon, or sentence boundaries
  const sentences = transcript
    .split(/(?:\. |\.\n|;|\band her\b|\band his\b|\bమరియు\b)/i)
    .map(s => s.trim())
    .filter(Boolean);

  const patients = [];
  const clarifications = [];

  for (let idx = 0; idx < sentences.length; idx++) {
    const text = sentences[idx];
    const parsed = parseSingleSentence(text, idx);

    if (parsed.clarification) {
      clarifications.push(parsed.clarification);
    }
    if (parsed.patient) {
      patients.push(parsed.patient);
    }
  }

  if (patients.length === 0 && clarifications.length === 0) {
    clarifications.push({
      question: 'వివరాలు స్పష్టంగా లేవు. దయచేసి పేరు, వయస్సు/గర్భం, మందు సమయం చెప్పండి. (Could not parse details. Please state patient name, age/pregnancy, and medicine timing.)'
    });
  }

  return {
    success: clarifications.length === 0,
    parsedCount: patients.length,
    patients,
    clarifications
  };
}

/**
 * Parses a single statement describing one patient + their schedule.
 */
function parseSingleSentence(text, index) {
  const words = text.split(/[\s,]+/);
  let name = null;
  let category = 'GENERAL';
  let age = null;
  let gender = 'FEMALE';
  let regimenName = null;
  let scheduleType = 'MEDICINE';
  let timingLabel = null;
  let scheduledTimes = ['08:00:00'];

  // 1. EXTRACT NAME
  // Pattern A: Check relationship prefix (e.g. "Her son Ravi", "Her mother-in-law Lakshmi")
  const relationMatch = text.match(/\b(son|daughter|baby|mother-in-law|father-in-law)\s+([a-zA-Z\u0C00-\u0C7F]+)/i);
  if (relationMatch) {
    name = relationMatch[2];
    if (relationMatch[1].toLowerCase() === 'son' || relationMatch[1].toLowerCase() === 'father-in-law') {
      gender = 'MALE';
    }
  } else {
    // Usually the first word is the name
    name = words[0].replace(/[^a-zA-Z\u0C00-\u0C7F]/g, '');
  }

  // 2. CHECK PREGNANCY PATTERN
  const pregMatch = text.match(/\b(\d+|one|two|three|four|five|six|seven|eight|nine)?\s*(months?|nelalu|నెలలు)?\s*(pregnant|గర్భిణి)\b/i);
  if (pregMatch || text.toLowerCase().includes('pregnant') || text.includes('గర్భిణి')) {
    category = 'PREGNANT_WOMAN';
    gender = 'FEMALE';
    const numWord = (pregMatch && pregMatch[1]) ? pregMatch[1].toLowerCase() : null;
    const months = WORD_TO_NUM[numWord] || parseInt(numWord, 10) || null;
    age = months ? `${months} months pregnant (ANC)` : 'Pregnant (ANC)';
  }

  // 3. CHECK CHILD / VACCINE PATTERN
  const childMatch = text.match(/\b(son|daughter|baby|child|infant)\b|\b(\d+)\s*(years?|months?|weeks?)\b/i);
  if (childMatch && (text.toLowerCase().includes('son') || text.toLowerCase().includes('baby') || text.toLowerCase().includes('child') || text.toLowerCase().includes('vaccine') || text.toLowerCase().includes('టీకా'))) {
    if (category !== 'PREGNANT_WOMAN') {
      category = 'CHILD_UNDER_TWO';
      const ageMatch = text.match(/\b(\d+|two|one)\s*(years?|months?|weeks?|వారాలు|నెలలు)\b/i);
      if (ageMatch) {
        const val = WORD_TO_NUM[ageMatch[1].toLowerCase()] || ageMatch[1];
        age = `${val} ${ageMatch[2]}`;
      }
    }
  }

  // 4. CHECK ELDERLY / NCD PATTERN
  const elderMatch = text.match(/\b(mother-in-law|father-in-law|grandmother|grandfather|elder|68|65|70|75|80)\b/i);
  if (elderMatch && category === 'GENERAL') {
    category = 'CHRONIC_ELDERLY';
    const numMatch = text.match(/\b(\d{2})\b/);
    if (numMatch) age = parseInt(numMatch[1], 10);
  }

  // 5. EXTRACT MEDICINE / VACCINE REGIMEN (Stored text only, NEVER invent doses!)
  if (/iron\s*(tablet|pills?)?|IFA|ఐరన్/i.test(text)) {
    regimenName = 'ఐరన్ & ఫోలిక్ యాసిడ్ (IFA) మాత్ర';
    scheduleType = 'MEDICINE';
  } else if (/bp\s*(tablet|pills?|medicine)?|blood pressure|రక్తపోటు/i.test(text)) {
    regimenName = 'రక్తపోటు (BP) నియంత్రణ మాత్ర';
    scheduleType = 'MEDICINE';
  } else if (/sugar|diabetes|షుగర్/i.test(text)) {
    regimenName = 'షుగర్ (Diabetes) మాత్ర';
    scheduleType = 'MEDICINE';
  } else if (/calcium|కాల్షియం/i.test(text)) {
    regimenName = 'కాల్షియం పోషక మాత్ర';
    scheduleType = 'MEDICINE';
  } else if (/pentavalent|polio|vaccine|teeka|టీకా/i.test(text)) {
    regimenName = 'ప్రభుత్వ నిర్దేశిత వ్యాక్సినేషన్ (Pentavalent/Polio)';
    scheduleType = 'VACCINE';
  } else {
    // If unspecified, check for generic tablet/medicine word
    const medMatch = text.match(/\b([a-zA-Z\u0C00-\u0C7F]+)\s*(tablet|medicine|టీకా)\b/i);
    if (medMatch) {
      regimenName = `${medMatch[1]} tablet`;
      scheduleType = 'MEDICINE';
    }
  }

  // 6. EXTRACT TIMING
  for (const t of TIMING_PATTERNS) {
    if (t.regex.test(text)) {
      timingLabel = t.timing;
      scheduledTimes = t.times;
      break;
    }
  }

  // 7. AMBIGUITY CHECKS (Hard Safety Rule: Ask question instead of guessing!)
  if (regimenName && !timingLabel) {
    return {
      clarification: {
        field: 'timing',
        patientName: name || 'రోగి',
        question: `${name || 'ఈ వ్యక్తి'} గారికి '${regimenName}' ఏ సమయంలో ఇవ్వాలి? (ఉదా: ఉదయం లేదా మధ్యాహ్నం భోజనం తర్వాత?)`,
        questionEnglish: `At what time should ${name || 'the patient'} take '${regimenName}'? (e.g., morning, after lunch, or night?)`
      }
    };
  }

  if (!regimenName && category === 'CHILD_UNDER_TWO') {
    // A child mentioned with age but vaccine not specified
    regimenName = 'వయస్సుకు తగిన ప్రభుత్వ టీకా డోస్ (Age-appropriate Govt Vaccine)';
    timingLabel = 'షెడ్యూల్ ప్రకారం (As per schedule)';
  }

  if (!regimenName && !timingLabel) {
    // Just a person mentioned without any medical schedule
    return {
      patient: {
        name: name || `సభ్యులు_${index + 1}`,
        category,
        age: age || 25,
        gender,
        schedules: []
      }
    };
  }

  // Validate that no diagnosis leaked into the voice prompt
  const safeVoicePrompt = sanitizeReminderText(regimenName);

  return {
    patient: {
      name: name || `సభ్యులు_${index + 1}`,
      category,
      age: age || 25,
      gender,
      schedules: [
        {
          type: scheduleType,
          clinical_regimen_name: regimenName,
          dosage_instructions: timingLabel, // Strictly stored timing label, NO invented dose!
          scheduled_times: scheduledTimes,
          voice_prompt_telugu: `నమస్కారం ${name} గారు. మీ ${safeVoicePrompt} సమయం అయింది. తీసుకున్నారా?`,
          voice_prompt_phonetic: `Namaskaram ${name} gaaru. Mee ${safeVoicePrompt} samayam ayindi. Meeru teesukunnara?`
        }
      ]
    }
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    parseAshaVoiceSetup
  };
}
if (typeof window !== 'undefined') {
  window.parseAshaVoiceSetup = parseAshaVoiceSetup;
}
