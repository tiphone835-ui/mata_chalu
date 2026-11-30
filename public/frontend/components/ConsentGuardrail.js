/**
 * Maata Chalu - ConsentGuardrail Component
 * Reusable UI widgets for:
 * 1. Patient Consent Checkbox during onboarding
 * 2. Privacy Shield badge indicating hidden diagnosis
 * 3. Emergency Triage symptom escalation banner
 */

class ConsentGuardrail {
  /**
   * Renders the mandatory Informed Consent Checkbox for onboarding
   */
  static renderConsentCheckbox(containerId, options = {}) {
    const el = document.getElementById(containerId);
    if (!el) return;

    el.innerHTML = `
      <div class="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 space-y-2">
        <div class="flex items-start gap-3">
          <input type="checkbox" id="guardrail-consent-checkbox" required class="w-5 h-5 mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer">
          <label for="guardrail-consent-checkbox" class="text-xs font-bold text-amber-950 cursor-pointer leading-relaxed">
            <span>స్పష్టమైన సమ్మతి (Mandatory Informed Consent)*</span>
            <p class="text-[11px] font-normal text-amber-900 mt-1">
              కుటుంబ సభ్యులకు తెలుగులో వివరించి, ఆటోమేటిక్ వాయిస్ రిమైండర్ కాల్స్ చేయడానికి మరియు సమాధానాన్ని ఆశా రిజిస్టర్‌లో నమోదు చేయడానికి పూర్తి అంగీకారం పొందింది.
            </p>
            <p class="text-[10px] text-amber-800 font-mono mt-0.5">
              Verified opt-in consent for automated phone reminders & ASHA register sharing.
            </p>
          </label>
        </div>
      </div>
    `;
  }

  /**
   * Renders the Illness Privacy Shield notification badge
   */
  static renderPrivacyShieldBadge(containerId, isSensitive = true, conditionName = '') {
    const el = document.getElementById(containerId);
    if (!el) return;

    if (isSensitive) {
      el.innerHTML = `
        <div class="bg-indigo-50 border border-indigo-200 rounded-2xl p-3 text-xs text-indigo-900 flex items-start gap-2.5">
          <span class="text-xl">🛡️</span>
          <div>
            <strong class="font-bold text-indigo-950 block">కఠిన రక్షణ: వ్యాధి పేరు గోప్యత (Illness Privacy Shield Active)</strong>
            <p class="text-[11px] text-indigo-800 mt-0.5">
              ఈ వ్యక్తి వైద్య పరిస్థితి (${conditionName || 'ప్రత్యేక చికిత్స'}) ఫోన్ వాయిస్‌లో ఎక్కడా ఉచ్చరించబడదు. ఇరుగుపొరుగు విన్నా వ్యాధి పేరు బయటపడదు.
            </p>
          </div>
        </div>
      `;
    } else {
      el.innerHTML = `
        <div class="bg-emerald-50 border border-emerald-200 rounded-2xl p-2.5 text-xs text-emerald-900 flex items-center gap-2">
          <span>✓</span>
          <span class="text-[11px] font-semibold text-emerald-800">ప్రిస్క్రిప్షన్ & ప్రభుత్వ ప్రామాణిక షెడ్యూల్ మాత్రమే పునరావృతం అవుతుంది.</span>
        </div>
      `;
    }
  }

  /**
   * Renders the Emergency Escalation Directive banner when alarming symptoms occur
   */
  static renderEmergencyEscalationBanner(containerId, ashaName = 'లక్ష్మి అక్క', ashaPhone = '98480 22334') {
    const el = document.getElementById(containerId);
    if (!el) return;

    el.innerHTML = `
      <div class="bg-red-50 border-2 border-red-500 rounded-2xl p-4 text-red-950 shadow-lg space-y-2 animate-bounce">
        <div class="flex items-center gap-2">
          <span class="text-2xl">🚨</span>
          <h4 class="text-sm font-black text-red-900">అత్యవసర హెచ్చరిక: డాక్టర్‌ని సంప్రదించండి!</h4>
        </div>
        <p class="text-xs font-semibold leading-relaxed">
          దయచేసి వెంటనే మీ పీహెచ్‌సీ డాక్టర్‌ని లేదా మీ ఆశా కార్యకర్త <strong>${ashaName}ని (📞 ${ashaPhone})</strong> సంప్రదించండి.
        </p>
        <div class="bg-white/80 p-2 rounded-xl text-[11px] font-mono text-red-800 border border-red-200">
          Hard Safety Rule: Zero medical diagnosis. Urgent in-person escalation required.
        </div>
      </div>
    `;
  }
}

if (typeof window !== 'undefined') {
  window.ConsentGuardrail = ConsentGuardrail;
}

if (typeof module !== 'undefined') {
  module.exports = { ConsentGuardrail };
}
