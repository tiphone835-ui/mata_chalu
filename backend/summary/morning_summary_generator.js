// ASHA Morning Spoken Summary Generator & Priority Scoring Engine
// Generates concise spoken Telugu summary under 30 seconds.
// Strictly guards against diagnosis acoustic leakage.

const { FORBIDDEN_DIAGNOSES } = require('../utils/guardrails');

/**
 * Calculates priority score and urgency rank for morning home visits.
 * Ranking rules:
 * 1. Consecutive misses (weight: 12 per miss)
 * 2. Sensitive condition adherence (weight: +15, label: "follow-up needed")
 * 3. Vaccine due date (weight: +10)
 * 4. Postponed medications (weight: +4)
 */
function scoreVisitPriority(patientRecord) {
  let score = 0;
  const isSensitive = patientRecord.category === 'HIV_PATIENT' || patientRecord.category === 'TB_PATIENT';
  const missCount = patientRecord.consecutiveMisses || (patientRecord.status === 'MISSED' ? 1 : 0);

  score += missCount * 12;

  if (isSensitive && missCount > 0) {
    score += 15;
  }

  if (patientRecord.isVaccineDue) {
    score += 10;
  }

  if (patientRecord.status === 'POSTPONED') {
    score += 4;
  }

  return {
    score,
    isSensitive,
    missCount
  };
}

/**
 * Generates spoken Telugu briefing and English transcript under 30 seconds.
 * @param {Array} reminders Today's and recent reminders with replies
 * @param {object} asha ASHA worker profile
 * @returns {object} { spokenTelugu, englishTranscript, priorityHomes, estimatedSeconds }
 */
function generateMorningSummary(reminders, asha = { name: 'లక్ష్మి అక్క' }) {
  // 1. Group by patient and aggregate compliance
  const patientMap = {};

  for (const r of reminders) {
    const pId = r.patient_id;
    if (!patientMap[pId]) {
      patientMap[pId] = {
        id: pId,
        name: r.full_name,
        aliasName: r.alias_name || r.full_name,
        category: r.category,
        hamlet: r.hamlet_street,
        phone: r.phone,
        consecutiveMisses: 0,
        isVaccineDue: false,
        vaccineName: null,
        regimenName: r.clinical_regimen_name,
        status: r.status
      };
    }

    if (r.status === 'MISSED') {
      patientMap[pId].consecutiveMisses += 1;
    }
    if (r.schedule_type === 'VACCINE' && (r.status === 'SCHEDULED' || r.status === 'DUE')) {
      patientMap[pId].isVaccineDue = true;
      patientMap[pId].vaccineName = r.clinical_regimen_name;
    }
  }

  // 2. Score and rank all patients
  const scoredPatients = Object.values(patientMap).map(p => {
    const { score, isSensitive, missCount } = scoreVisitPriority(p);
    return {
      ...p,
      priorityScore: score,
      isSensitive,
      missCount
    };
  });

  // Filter for patients needing attention and sort descending
  const priorityHomes = scoredPatients
    .filter(p => p.priorityScore > 0)
    .sort((a, b) => b.priorityScore - a.priorityScore);

  // 3. Generate Spoken Telugu Audio Text & English Transcript
  // Hard Safety Rule: Never name illness in summary if it could be overheard; use "follow-up needed"
  let teluguLines = [];
  let englishLines = [];

  const topHomes = priorityHomes.slice(0, 2); // Top 2 highest priority visits

  for (const home of topHomes) {
    if (home.missCount >= 1) {
      if (home.isSensitive) {
        // Safe phrasing for HIV/TB: strictly masks illness name
        teluguLines.push(`${home.name} గారికి ముఖ్యమైన ఆరోగ్య ఫాలో-అప్ అవసరం`);
        englishLines.push(`${home.aliasName} needs an important health follow-up`);
      } else {
        const missTextTe = home.missCount > 1 ? `వరుసగా ${home.missCount} రోజులు` : 'నిన్న';
        const missTextEn = home.missCount > 1 ? `${home.missCount} days in a row` : 'yesterday';
        teluguLines.push(`${home.name} గారు ${missTextTe} మాత్ర మిస్ అయ్యారు`);
        englishLines.push(`${home.aliasName} missed medication ${missTextEn}`);
      }
    } else if (home.isVaccineDue) {
      teluguLines.push(`${home.name} బాబుకు గురువారం టీకా ఉంది`);
      englishLines.push(`${home.aliasName}'s vaccine is due Thursday`);
    } else if (home.status === 'POSTPONED') {
      teluguLines.push(`${home.name} గారు మాత్ర వాయిదా వేశారు`);
      englishLines.push(`${home.aliasName} postponed their dose`);
    }
  }

  let spokenTelugu = `నమస్కారం ${asha.name || 'లక్ష్మి అక్కా'}. `;
  let englishTranscript = `Hello ${asha.name || 'Lakshmi Akka'}. `;

  if (teluguLines.length > 0) {
    spokenTelugu += teluguLines.join('. ') + '. ';
    englishTranscript += englishLines.join('. ') + '. ';
    spokenTelugu += 'ఈ రెండు ఇళ్లు ముందుగా సందర్శించండి. శుభదినం!';
    englishTranscript += 'Visit these two homes first. Have a good day!';
  } else {
    spokenTelugu += 'అందరూ మందులు తీసుకున్నారు. నేడు ప్రత్యేక పెండింగ్‌లు లేవు. శుభదినం!';
    englishTranscript += 'Everyone took their medications. No pending visits today. Have a good day!';
  }

  // 4. Verify no forbidden diagnosis was leaked in spoken text
  const lowerTelugu = spokenTelugu.toLowerCase();
  for (const term of FORBIDDEN_DIAGNOSES) {
    if (lowerTelugu.includes(term)) {
      throw new Error(`SAFETY VIOLATION: Spoken morning summary contained forbidden diagnosis: ${term}`);
    }
  }

  // Word count & time estimate (avg 2.5 words per second in spoken Telugu)
  const wordCount = spokenTelugu.split(/\s+/).length;
  const estimatedSeconds = Math.ceil(wordCount / 2.5);

  return {
    spokenTelugu,
    englishTranscript,
    priorityHomes,
    totalPriorities: priorityHomes.length,
    wordCount,
    estimatedSeconds,
    isUnder30Seconds: estimatedSeconds <= 30
  };
}

module.exports = {
  scoreVisitPriority,
  generateMorningSummary
};
