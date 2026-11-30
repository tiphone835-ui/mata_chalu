const puppeteer = require('puppeteer-core');
const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const { execFileSync, execSync } = require('child_process');
const os = require('os');
const { createServer: createBackendServer } = require('./backend/server');

const ROOT_DIR = __dirname;
const FRAMES_DIR = path.join(ROOT_DIR, 'video_frames');
const AUDIO_DIR = path.join(FRAMES_DIR, 'audio');
const OUTPUT_VIDEO = path.join(ROOT_DIR, 'Maata_Chalu_Video_Preview.mp4');
const STORYBOARD_PNG = path.join(ROOT_DIR, 'storyboard_preview.png');
const TIMELINE_JSON = path.join(FRAMES_DIR, 'timeline.json');
const MASTER_WAV = path.join(FRAMES_DIR, 'master_audio.wav');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 3456;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg'
};

// Scene script & narration plan (aligned with SUBMISSION_SCALER_WISPRFLOW.md)
const SCENE_PLAN = [
  {
    id: '01_splash',
    badge: 'MAATA CHALU',
    title: 'One Word is Enough',
    caption: 'Maata Chalu (మాట చాలు) — Voice-first healthcare for rural Bharat, powered by Wispr Flow.',
    narration: 'Meet Maata Chalu, a voice-first clinical co-pilot built for rural Telangana families and frontline ASHA workers.',
    minDuration: 3.6,
    sfx: ['whoosh']
  },
  {
    id: '02_slide_problem',
    badge: '01 • THE DIVIDE',
    title: 'Problem & Opportunity',
    caption: '70%+ rural patients cannot read SMS alerts. 27,000+ ASHAs lose 3 to 4 hours daily to paper registers.',
    narration: 'Over seventy percent of rural patients cannot read text reminders, while ASHA workers spend hours every night filling five paper registers by hand.',
    minDuration: 5.5,
    sfx: ['click']
  },
  {
    id: '03_login_portal',
    badge: '02 • ZERO-FRICTION ACCESS',
    title: 'ASHA Authentication & NHM Portal',
    caption: '1-Click verified ASHA login with Telangana LGD jurisdiction mapping and 11 Indian languages.',
    narration: 'ASHAs sign in once to an official National Health Mission portal supporting eleven Indian languages.',
    minDuration: 4.5,
    sfx: ['click']
  },
  {
    id: '04_home_dashboard',
    badge: '02 • CLINICAL CO-PILOT',
    title: 'Unified Voice Dashboard',
    caption: '1,240 citizens across 310 households — Morning Briefings, Doorstep Capture, 5 Registers, 1-Word Calls.',
    narration: 'Every workflow lives in one clear screen, replacing paperwork with spoken Telugu interactions.',
    minDuration: 4.5,
    sfx: ['click']
  },
  {
    id: '05_morning_brief',
    badge: '03 • MORNING ROUTE',
    title: 'Under-30s Spoken Voice Briefing',
    caption: 'Prioritizes missed chronic doses, upcoming infant vaccines, and acute fever visits automatically.',
    narration: 'Each morning, Lakshmi Akka taps once to hear her prioritized home visit route in warm Telangana Telugu.',
    minDuration: 5.0,
    sfx: ['click']
  },
  {
    id: '06_morning_vachaa',
    badge: '03 • VOICE ATTENDANCE',
    title: '"వచ్చా" (Vachaa) Auto-Attendance',
    caption: 'Saying "వచ్చా" at the doorstep logs attendance and auto-schedules the next clinical milestone.',
    narration: 'At the doorstep, saying a single word, Vachaa, logs her visit and automatically schedules the next follow-up.',
    minDuration: 5.0,
    sfx: ['chime']
  },
  {
    id: '07_call_anasuya',
    badge: '04 • 1-WORD CALLS',
    title: 'Family Spoken Phone Reminder',
    caption: 'Phone speaks in natural Telugu: "నమస్కారం అనసూయ గారు, ఐరన్ మాత్ర తీసుకున్నారా?"',
    narration: 'At medication time, the patient receives a natural Telugu voice call asking if they took their tablet.',
    minDuration: 4.8,
    sfx: ['ring']
  },
  {
    id: '08_call_taken',
    badge: '04 • WISPR FLOW STT',
    title: '1-Word Reply: "తీసుకున్నా" (Taken)',
    caption: 'Wispr Flow recognizes "తీసుకున్నా" in real time and updates the ASHA register with a chime.',
    narration: 'Replying with just one word, Teesukunna, is transcribed by Wispr Flow and instantly updates the register.',
    minDuration: 5.0,
    sfx: ['chime']
  },
  {
    id: '09_call_privacy',
    badge: '04 • PRIVACY SHIELD',
    title: 'Illness Privacy Shield (HIV / TB)',
    caption: 'Hard Safety Rule: Disease names are never spoken aloud — protecting families from village stigma.',
    narration: 'For sensitive conditions like HIV or TB, the Illness Privacy Shield never voices the disease name aloud.',
    minDuration: 5.2,
    sfx: ['click']
  },
  {
    id: '10_call_inquiry',
    badge: '04 • FAMILY INQUIRY',
    title: 'Spoken Family Status Check',
    caption: 'Relatives can ask aloud: "అమ్మ మందు వేసుకుందా?" and hear an instant spoken registry update.',
    narration: 'Any family member can also ask aloud whether a parent took their medicine and hear an instant update.',
    minDuration: 4.8,
    sfx: ['click']
  },
  {
    id: '11_reg_pregnant',
    badge: '05 • 5 GOVT REGISTERS',
    title: 'Auto-Populated Maternal ANC Register',
    caption: 'Voice replies populate all 5 NHM registers with timestamps, custom campaign tabs, and CSV/PDF export.',
    narration: 'Every voice interaction auto-fills all five official government registers with instant CSV and PDF export.',
    minDuration: 4.8,
    sfx: ['click']
  },
  {
    id: '12_reg_hiv_unlocked',
    badge: '05 • CONSENT-GATED CARE',
    title: 'Consent-Verified Protected Register',
    caption: 'HIV/ART records stay locked behind explicit patient consent and cryptographic audit logging.',
    narration: 'Protected care tabs remain locked until explicit patient consent is verified and logged.',
    minDuration: 4.6,
    sfx: ['chime']
  },
  {
    id: '13_doorstep_parsed',
    badge: '06 • DOORSTEP CAPTURE',
    title: 'Wispr Flow 16kHz Beamforming',
    caption: 'Extracts acute fever visits from noisy village speech and schedules mandatory 48-hour follow-ups.',
    narration: 'During home visits, Wispr Flow filters background village noise and turns natural speech into structured follow-up schedules.',
    minDuration: 5.4,
    sfx: ['chime']
  },
  {
    id: '14_safety_audit',
    badge: '07 • SAFETY BY DESIGN',
    title: '4 Hard Rules & Immutable Audit Ledger',
    caption: 'Zero dosage invention • Illness Privacy Shield • Informed Consent • Emergency Doctor Escalation.',
    narration: 'Four non-negotiable safety guardrails ensure no dosage guessing and immediate emergency escalation.',
    minDuration: 5.0,
    sfx: ['click']
  },
  {
    id: '15_closing_slide',
    badge: 'SCALER × WISPR FLOW',
    title: 'Maata Chalu — మాట చాలు',
    caption: '85% paperwork reduction • Healthcare to every doorstep in Bharat, one spoken word at a time.',
    narration: 'Maata Chalu brings healthcare to every doorstep in Bharat, one spoken word at a time.',
    minDuration: 4.8,
    sfx: ['chime']
  }
];

function startLocalServer(port) {
  const backendHandler = createBackendServer();
  const server = http.createServer((req, res) => {
    const parsedUrl = url.parse(req.url, true);
    const pathname = parsedUrl.pathname;

    const isApiRoute =
      pathname.startsWith('/asha/') ||
      pathname.startsWith('/reminder/') ||
      pathname.startsWith('/patient/') ||
      pathname.startsWith('/consent') ||
      pathname.startsWith('/api/') ||
      pathname === '/health' ||
      pathname === '/reset-demo';

    if (isApiRoute) {
      return backendHandler.emit('request', req, res);
    }

    let reqPath = pathname === '/' || pathname === '' ? '/index.html' : pathname;
    const filePath = path.join(ROOT_DIR, reqPath);
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(filePath, (err, content) => {
      if (err) {
        res.writeHead(err.code === 'ENOENT' ? 404 : 500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(err.code === 'ENOENT' ? '404 Not Found' : `Server Error: ${err.code}`);
      } else {
        res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-cache' });
        res.end(content);
      }
    });
  });

  return new Promise((resolve) => {
    server.listen(port, () => resolve(server));
  });
}

async function injectCaptionOverlay(page, scene, index, total) {
  await page.evaluate(({ scene, index, total }) => {
    let bar = document.getElementById('__video_caption_bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = '__video_caption_bar';
      document.body.appendChild(bar);
    }
    const progressPct = Math.round(((index + 1) / total) * 100);
    bar.setAttribute(
      'style',
      [
        'position: fixed',
        'bottom: 20px',
        'left: 50%',
        'transform: translateX(-50%)',
        'z-index: 999999',
        'width: min(1420px, calc(100vw - 80px))',
        'background: rgba(15, 23, 42, 0.92)',
        'backdrop-filter: blur(12px)',
        'border: 1px solid rgba(59, 130, 246, 0.45)',
        'border-radius: 16px',
        'padding: 14px 22px 16px 22px',
        'box-shadow: 0 20px 45px rgba(0, 0, 0, 0.45)',
        'color: #f8fafc',
        'font-family: "Segoe UI", Inter, "Noto Sans Telugu", system-ui, sans-serif',
        'pointer-events: none',
        'overflow: hidden'
      ].join(';')
    );

    bar.innerHTML = `
      <div style="display:flex;align-items:center;gap:16px;">
        <div style="background:linear-gradient(135deg,#2563eb,#059669);color:#ffffff;font-weight:800;font-size:13px;letter-spacing:0.06em;padding:6px 12px;border-radius:999px;white-space:nowrap;text-transform:uppercase;">
          ${scene.badge}
        </div>
        <div style="display:flex;flex-direction:column;gap:2px;flex:1;min-width:0;">
          <div style="font-size:17px;font-weight:800;color:#93c5fd;line-height:1.25;">${scene.title}</div>
          <div style="font-size:16px;font-weight:500;color:#f1f5f9;line-height:1.35;">${scene.caption}</div>
        </div>
        <div style="font-size:12px;font-weight:700;color:#94a3b8;font-family:monospace;white-space:nowrap;">
          ${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}
        </div>
      </div>
      <div style="position:absolute;left:0;bottom:0;height:3px;width:${progressPct}%;background:linear-gradient(90deg,#3b82f6,#10b981);"></div>
    `;
  }, { scene, index, total });
}

async function renderPitchSlide(page, baseUrl, slideIndex, outPath, scene, index, total) {
  await page.goto(`${baseUrl}/pitch_deck.html`, { waitUntil: 'networkidle0' });
  await page.addStyleTag({
    content: `
      body {
        padding: 0 !important;
        margin: 0 !important;
        width: 1920px !important;
        height: 1080px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        background: radial-gradient(circle at 50% 25%, #1e293b 0%, #0f172a 100%) !important;
        overflow: hidden !important;
      }
      .slide {
        display: none !important;
        margin: 0 !important;
        transform: scale(1.16) translateY(-22px);
        transform-origin: center center;
        box-shadow: 0 30px 80px rgba(0, 0, 0, 0.55) !important;
      }
      .slide[data-active="true"] {
        display: flex !important;
      }
    `
  });
  await page.evaluate((idx) => {
    const slides = document.querySelectorAll('.slide');
    slides.forEach((el, i) => {
      el.setAttribute('data-active', i === idx ? 'true' : 'false');
    });
  }, slideIndex);
  await new Promise((r) => setTimeout(r, 350));
  await injectCaptionOverlay(page, scene, index, total);
  await page.screenshot({ path: outPath });
}

function trySynthesizeVoiceover(text, outWavPath) {
  const psScript = [
    'Add-Type -AssemblyName System.Speech;',
    '$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer;',
    '$voices = $synth.GetInstalledVoices() | Where-Object { $_.Enabled };',
    '$pref = $voices | Where-Object { $_.VoiceInfo.Culture.Name -like "en-*" } | Select-Object -First 1;',
    'if ($pref) { $synth.SelectVoice($pref.VoiceInfo.Name); }',
    '$synth.Rate = 1;',
    '$synth.Volume = 100;',
    `$synth.SetOutputToWaveFile('${outWavPath.replace(/'/g, "''")}');`,
    `$synth.Speak('${text.replace(/'/g, "''")}');`,
    '$synth.Dispose();'
  ].join(' ');

  try {
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', psScript], {
      stdio: 'pipe',
      timeout: 15000
    });
    if (fs.existsSync(outWavPath) && fs.statSync(outWavPath).size > 200) {
      return true;
    }
  } catch (e) {
    // Fallback gracefully if System.Speech is blocked or unavailable
  }
  return false;
}

function readWavAsFloatMono(wavPath) {
  const buf = fs.readFileSync(wavPath);
  if (buf.toString('ascii', 0, 4) !== 'RIFF') return null;

  let offset = 12;
  let audioFormat = 1;
  let numChannels = 1;
  let sampleRate = 22050;
  let bitsPerSample = 16;
  let dataOffset = -1;
  let dataSize = 0;

  while (offset + 8 <= buf.length) {
    const chunkId = buf.toString('ascii', offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    if (chunkId === 'fmt ') {
      audioFormat = buf.readUInt16LE(offset + 8);
      numChannels = buf.readUInt16LE(offset + 10);
      sampleRate = buf.readUInt32LE(offset + 12);
      bitsPerSample = buf.readUInt16LE(offset + 22);
    } else if (chunkId === 'data') {
      dataOffset = offset + 8;
      dataSize = chunkSize;
      break;
    }
    offset += 8 + chunkSize + (chunkSize % 2);
  }

  if (dataOffset < 0 || audioFormat !== 1 || bitsPerSample !== 16) return null;
  const frameCount = Math.floor(dataSize / (numChannels * 2));
  const mono = new Float32Array(frameCount);
  for (let i = 0; i < frameCount; i++) {
    let sum = 0;
    for (let ch = 0; ch < numChannels; ch++) {
      sum += buf.readInt16LE(dataOffset + (i * numChannels + ch) * 2) / 32768;
    }
    mono[i] = sum / numChannels;
  }

  // Resample linearly to 44100 Hz
  const targetRate = 44100;
  if (sampleRate === targetRate) {
    return { samples: mono, sampleRate: targetRate, durationSec: mono.length / targetRate };
  }
  const outLen = Math.floor((mono.length * targetRate) / sampleRate);
  const resampled = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const srcIdx = (i * sampleRate) / targetRate;
    const i0 = Math.floor(srcIdx);
    const i1 = Math.min(mono.length - 1, i0 + 1);
    const frac = srcIdx - i0;
    resampled[i] = mono[i0] * (1 - frac) + mono[i1] * frac;
  }
  return { samples: resampled, sampleRate: targetRate, durationSec: resampled.length / targetRate };
}

function addTone(left, right, sampleRate, startSec, durSec, freqHz, amp, envType = 'sine') {
  const startIdx = Math.max(0, Math.floor(startSec * sampleRate));
  const len = Math.floor(durSec * sampleRate);
  for (let i = 0; i < len; i++) {
    const idx = startIdx + i;
    if (idx >= left.length) break;
    const t = i / sampleRate;
    const progress = i / len;
    let env = Math.sin(Math.PI * progress);
    if (envType === 'pluck') {
      env = Math.min(1, t / 0.01) * Math.exp(-t * 7.5);
    } else if (envType === 'ring') {
      env = Math.min(1, t / 0.02) * Math.min(1, (durSec - t) / 0.02);
    }
    const sample = Math.sin(2 * Math.PI * freqHz * t) * amp * env;
    left[idx] += sample;
    right[idx] += sample;
  }
}

function buildMasterAudio(timeline, outWavPath) {
  const sampleRate = 44100;
  const totalSec = timeline.reduce((acc, s) => acc + s.duration, 0);
  const totalSamples = Math.ceil(totalSec * sampleRate);
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  // Subtle warm ambient pad chord (C-G-D-E soft harmonic bed)
  const padFreqs = [130.81, 196.0, 261.63, 329.63];
  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const fadeIn = Math.min(1, t / 1.5);
    const fadeOut = Math.min(1, (totalSec - t) / 1.8);
    let sum = 0;
    for (let f = 0; f < padFreqs.length; f++) {
      sum += Math.sin(2 * Math.PI * padFreqs[f] * t + f * 0.7) * (0.012 / (f * 0.4 + 1));
    }
    const swell = 0.75 + 0.25 * Math.sin(2 * Math.PI * 0.12 * t);
    const v = sum * fadeIn * fadeOut * swell;
    left[i] += v;
    right[i] += v;
  }

  let cursor = 0;
  for (const item of timeline) {
    // Tactile SFX at scene onset
    if (item.sfx && item.sfx.includes('click')) {
      addTone(left, right, sampleRate, cursor, 0.06, 920, 0.07, 'pluck');
    }
    if (item.sfx && item.sfx.includes('whoosh')) {
      addTone(left, right, sampleRate, cursor + 0.1, 0.45, 220, 0.06, 'sine');
      addTone(left, right, sampleRate, cursor + 0.15, 0.45, 440, 0.04, 'sine');
    }
    if (item.sfx && item.sfx.includes('ring')) {
      addTone(left, right, sampleRate, cursor + 0.15, 0.42, 400, 0.1, 'ring');
      addTone(left, right, sampleRate, cursor + 0.15, 0.42, 450, 0.1, 'ring');
      addTone(left, right, sampleRate, cursor + 0.72, 0.42, 400, 0.09, 'ring');
      addTone(left, right, sampleRate, cursor + 0.72, 0.42, 450, 0.09, 'ring');
    }
    if (item.sfx && item.sfx.includes('chime')) {
      addTone(left, right, sampleRate, cursor + 0.12, 0.4, 523.25, 0.12, 'pluck');
      addTone(left, right, sampleRate, cursor + 0.24, 0.45, 659.25, 0.12, 'pluck');
      addTone(left, right, sampleRate, cursor + 0.36, 0.65, 783.99, 0.13, 'pluck');
    }

    // Mix voiceover WAV if synthesized
    if (item.voPath && fs.existsSync(item.voPath)) {
      const vo = readWavAsFloatMono(item.voPath);
      if (vo) {
        const voStart = Math.floor((cursor + 0.35) * sampleRate);
        // Duck ambient bed during narration
        const duckEnd = Math.min(totalSamples, voStart + vo.samples.length + Math.floor(0.2 * sampleRate));
        for (let idx = Math.max(0, voStart - 4000); idx < duckEnd; idx++) {
          left[idx] *= 0.45;
          right[idx] *= 0.45;
        }
        for (let j = 0; j < vo.samples.length; j++) {
          const idx = voStart + j;
          if (idx >= totalSamples) break;
          const s = vo.samples[j] * 0.92;
          left[idx] += s;
          right[idx] += s;
        }
      }
    }
    cursor += item.duration;
  }

  // Write stereo 16-bit PCM WAV
  const dataBytes = totalSamples * 4;
  const wav = Buffer.alloc(44 + dataBytes);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + dataBytes, 4);
  wav.write('WAVE', 8);
  wav.write('fmt ', 12);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(2, 22);
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 4, 28);
  wav.writeUInt16LE(4, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(dataBytes, 40);

  for (let i = 0; i < totalSamples; i++) {
    const l = Math.max(-0.98, Math.min(0.98, left[i]));
    const r = Math.max(-0.98, Math.min(0.98, right[i]));
    wav.writeInt16LE(Math.round(l * 32767), 44 + i * 4);
    wav.writeInt16LE(Math.round(r * 32767), 44 + i * 4 + 2);
  }
  fs.writeFileSync(outWavPath, wav);
}

async function runCapture() {
  // Preserve audio/ subdirectory (Edge TTS / pre-generated voiceovers)
  // Only remove PNG frames from the previous run, NOT the audio folder
  try {
    if (fs.existsSync(FRAMES_DIR)) {
      for (const entry of fs.readdirSync(FRAMES_DIR)) {
        if (entry === 'audio') continue; // keep pre-generated voiceovers
        const entryPath = path.join(FRAMES_DIR, entry);
        fs.rmSync(entryPath, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
      }
    }
  } catch (e) {}
  fs.mkdirSync(AUDIO_DIR, { recursive: true });

  const server = await startLocalServer(PORT);
  const baseUrl = `http://localhost:${PORT}`;
  let browser;
  const userDataDir = path.join(os.tmpdir(), `maata_chalu_chrome_${Date.now()}`);

  try {
    // Reset demo DB cleanly before capture
    await fetch(`${baseUrl}/reset-demo`).catch(() => {});

    browser = await puppeteer.launch({
      executablePath: CHROME_PATH,
      headless: 'new',
      userDataDir,
      defaultViewport: { width: 1920, height: 1080, deviceScaleFactor: 1 },
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--hide-scrollbars',
        '--disable-gpu'
      ]
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
    page.on('dialog', async (dialog) => {
      await dialog.accept();
    });

    const timeline = [];
    const total = SCENE_PLAN.length;

    const recordScene = async (idx, captureFn) => {
      const scene = SCENE_PLAN[idx];
      const imgFile = `${scene.id}.png`;
      const imgPath = path.join(FRAMES_DIR, imgFile);
      console.log(`Capturing [${idx + 1}/${total}] ${scene.id}...`);
      await captureFn(imgPath, scene, idx);

      // Use pre-generated Edge TTS WAV if available; skip SAPI synthesis
      const voPath = path.join(AUDIO_DIR, `${scene.id}.wav`);
      const hasVo = fs.existsSync(voPath);
      if (!hasVo) {
        // Fallback: try SAPI only if Edge TTS WAV missing
        trySynthesizeVoiceover(scene.narration, voPath);
      }
      let voDur = 0;
      if (fs.existsSync(voPath)) {
        const parsed = readWavAsFloatMono(voPath);
        if (parsed) voDur = parsed.durationSec;
      }
      const duration = Math.max(scene.minDuration, voDur > 0 ? voDur + 0.9 : scene.minDuration);
      timeline.push({
        id: scene.id,
        badge: scene.badge,
        title: scene.title,
        caption: scene.caption,
        narration: scene.narration,
        image: imgFile,
        voPath: fs.existsSync(voPath) ? voPath : null,
        voDuration: Number(voDur.toFixed(2)),
        duration: Number(duration.toFixed(2)),
        sfx: scene.sfx
      });
    };

    // Scene 01: Splash Screen Animation
    await recordScene(0, async (imgPath, scene, idx) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle0' });
      await new Promise((r) => setTimeout(r, 900));
      await injectCaptionOverlay(page, scene, idx, total);
      await page.screenshot({ path: imgPath });
    });

    // Scene 02: Pitch Deck Slide 2 (Problem & Solution)
    await recordScene(1, async (imgPath, scene, idx) => {
      await renderPitchSlide(page, baseUrl, 1, imgPath, scene, idx, total);
    });

    // Scene 03: App Login Screen
    await recordScene(2, async (imgPath, scene, idx) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle0' });
      await page.evaluate(() => {
        if (typeof dismissSplashScreen === 'function') dismissSplashScreen();
      });
      await new Promise((r) => setTimeout(r, 900));
      await injectCaptionOverlay(page, scene, idx, total);
      await page.screenshot({ path: imgPath });
    });

    // Scene 04: 1-Click Login -> Home Dashboard (Bilingual English view for clarity)
    await recordScene(3, async (imgPath, scene, idx) => {
      await page.evaluate(() => {
        if (typeof quickLoginDemo === 'function') quickLoginDemo();
        const sel = document.getElementById('global-lang-select');
        if (sel) {
          sel.value = 'en';
          if (typeof changeLanguage === 'function') changeLanguage('en');
        }
      });
      await new Promise((r) => setTimeout(r, 900));
      await injectCaptionOverlay(page, scene, idx, total);
      await page.screenshot({ path: imgPath });
    });

    // Scene 05: Morning Briefing & Priority Route (Telugu mode for authentic vernacular cards)
    await recordScene(4, async (imgPath, scene, idx) => {
      await page.evaluate(() => {
        const sel = document.getElementById('global-lang-select');
        if (sel) {
          sel.value = 'te';
          if (typeof changeLanguage === 'function') changeLanguage('te');
        }
        if (typeof switchMainTab === 'function') switchMainTab('morning-brief');
        const wave = document.getElementById('morning-audio-wave');
        if (wave) wave.classList.add('visualizer-active');
      });
      await new Promise((r) => setTimeout(r, 900));
      await injectCaptionOverlay(page, scene, idx, total);
      await page.screenshot({ path: imgPath });
    });

    // Scene 06: Voice Attendance ("వచ్చా") & Auto-Scheduled Follow-Up
    await recordScene(5, async (imgPath, scene, idx) => {
      await page.evaluate(() => {
        if (window.morningSummary) window.morningSummary.simulateVoiceAttendance(0);
      });
      await new Promise((r) => setTimeout(r, 900));
      await injectCaptionOverlay(page, scene, idx, total);
      await page.screenshot({ path: imgPath });
    });

    // Scene 07: Family Call Simulator - Boda Anasuya Spoken Reminder
    await recordScene(6, async (imgPath, scene, idx) => {
      await page.evaluate(() => {
        if (typeof switchMainTab === 'function') switchMainTab('family-simulator');
        if (typeof onSelectDemoPatient === 'function') onSelectDemoPatient('p_anasuya');
      });
      await new Promise((r) => setTimeout(r, 1500));
      await injectCaptionOverlay(page, scene, idx, total);
      await page.screenshot({ path: imgPath });
    });

    // Scene 08: Family Call Reply "తీసుకున్నా" (Taken)
    await recordScene(7, async (imgPath, scene, idx) => {
      await page.evaluate(() => {
        const toast = document.getElementById('app-toast');
        if (toast) toast.style.bottom = '104px';
        if (window.reminderSim) window.reminderSim.sendReply('taken');
      });
      await new Promise((r) => setTimeout(r, 1000));
      await injectCaptionOverlay(page, scene, idx, total);
      await page.screenshot({ path: imgPath });
    });

    // Scene 09: Illness Privacy Shield - Kommati Ravi (HIV ART Masked)
    await recordScene(8, async (imgPath, scene, idx) => {
      await page.evaluate(() => {
        const sel = document.getElementById('demo-patient-select');
        if (sel) sel.value = 'p_ravi';
        if (typeof onSelectDemoPatient === 'function') onSelectDemoPatient('p_ravi');
      });
      await new Promise((r) => setTimeout(r, 1500));
      await page.evaluate(() => {
        window.scrollTo(0, 240);
      });
      await new Promise((r) => setTimeout(r, 300));
      await injectCaptionOverlay(page, scene, idx, total);
      await page.screenshot({ path: imgPath });
    });

    // Scene 10: Family Status Inquiry ("అమ్మ మందు వేసుకుందా?") in same Boda household
    await recordScene(9, async (imgPath, scene, idx) => {
      await page.evaluate(() => {
        const sel = document.getElementById('demo-patient-select');
        if (sel) sel.value = 'p_anasuya';
        if (typeof onSelectDemoPatient === 'function') onSelectDemoPatient('p_anasuya');
      });
      await new Promise((r) => setTimeout(r, 1400));
      await page.evaluate(() => {
        window.scrollTo(0, 180);
        if (window.reminderSim) window.reminderSim.askFamilyInquiry('వెంకటయ్య');
      });
      await new Promise((r) => setTimeout(r, 1000));
      await injectCaptionOverlay(page, scene, idx, total);
      await page.screenshot({ path: imgPath });
    });

    // Scene 11: 5 Government Registers (Maternal ANC)
    await recordScene(10, async (imgPath, scene, idx) => {
      await page.evaluate(() => {
        const sel = document.getElementById('global-lang-select');
        if (sel) {
          sel.value = 'en';
          if (typeof changeLanguage === 'function') changeLanguage('en');
        }
        if (typeof switchMainTab === 'function') switchMainTab('asha-register');
        if (window.ashaRegister) window.ashaRegister.loadRegister('pregnant');
      });
      await new Promise((r) => setTimeout(r, 1000));
      await injectCaptionOverlay(page, scene, idx, total);
      await page.screenshot({ path: imgPath });
    });

    // Scene 12: Consent-Gated Protected HIV Register Unlocked
    await recordScene(11, async (imgPath, scene, idx) => {
      await page.evaluate(() => {
        if (window.ashaRegister) window.ashaRegister.unlockHivTab();
      });
      await new Promise((r) => setTimeout(r, 1000));
      await injectCaptionOverlay(page, scene, idx, total);
      await page.screenshot({ path: imgPath });
    });

    // Scene 13: Ambient Doorstep Voice Console + Parsed 48-Hr Surveillance Schedule
    await recordScene(12, async (imgPath, scene, idx) => {
      await page.evaluate(() => {
        if (typeof switchMainTab === 'function') switchMainTab('voice-setup');
        if (typeof selectDoorstepCondition === 'function') selectDoorstepCondition('fever');
        if (typeof parseSpokenSetup === 'function') parseSpokenSetup();
      });
      await new Promise((r) => setTimeout(r, 800));
      await page.evaluate(() => {
        const res = document.getElementById('parsed-setup-results');
        if (res) res.scrollIntoView({ behavior: 'instant', block: 'center' });
      });
      await new Promise((r) => setTimeout(r, 500));
      await injectCaptionOverlay(page, scene, idx, total);
      await page.screenshot({ path: imgPath });
    });

    // Scene 14: 4 Hard Clinical Safety Rules & Immutable Audit Ledger
    await recordScene(13, async (imgPath, scene, idx) => {
      await page.evaluate(() => {
        if (typeof switchMainTab === 'function') switchMainTab('safety-audit');
      });
      await new Promise((r) => setTimeout(r, 600));
      await page.evaluate(() => window.scrollTo(0, 440));
      await new Promise((r) => setTimeout(r, 500));
      await injectCaptionOverlay(page, scene, idx, total);
      await page.screenshot({ path: imgPath });
    });

    // Scene 15: Closing Slide (Roadmap & Impact)
    await recordScene(14, async (imgPath, scene, idx) => {
      await renderPitchSlide(page, baseUrl, 4, imgPath, scene, idx, total);
    });

    fs.writeFileSync(TIMELINE_JSON, JSON.stringify(timeline, null, 2));
    console.log(`Captured ${timeline.length} scenes cleanly.`);
  } finally {
    if (browser) await browser.close().catch(() => {});
    try {
      if (fs.existsSync(userDataDir)) fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch (e) {}
    server.close();
  }
}

function runEncode() {
  if (!fs.existsSync(TIMELINE_JSON)) {
    throw new Error('timeline.json not found. Run capture first.');
  }
  const timeline = JSON.parse(fs.readFileSync(TIMELINE_JSON, 'utf8'));

  // Build master audio mix (ambient pad + SFX + voiceover clips)
  buildMasterAudio(timeline, MASTER_WAV);

  // Write ffmpeg concat file for scene slides
  const concatLines = [];
  for (const item of timeline) {
    const p = path.join(FRAMES_DIR, item.image).replace(/\\/g, '/');
    concatLines.push(`file '${p}'`);
    concatLines.push(`duration ${item.duration}`);
  }
  const lastP = path.join(FRAMES_DIR, timeline[timeline.length - 1].image).replace(/\\/g, '/');
  concatLines.push(`file '${lastP}'`);

  const concatPath = path.join(FRAMES_DIR, 'concat.txt');
  fs.writeFileSync(concatPath, concatLines.join('\n'));

  console.log('Encoding 1080p MP4 preview video with ffmpeg...');
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-f', 'concat',
      '-safe', '0',
      '-i', concatPath,
      '-i', MASTER_WAV,
      '-vf', 'fps=30,format=yuv420p',
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', '19',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-shortest',
      '-movflags', '+faststart',
      OUTPUT_VIDEO
    ],
    { stdio: 'inherit' }
  );

  // Build 4x4 storyboard contact sheet for instant inspection
  const tileCmdArgs = ['-y'];
  for (let i = 0; i < Math.min(15, timeline.length); i++) {
    tileCmdArgs.push('-i', path.join(FRAMES_DIR, timeline[i].image));
  }
  const inputsFilter = timeline
    .slice(0, 15)
    .map((_, idx) => `[${idx}:v]scale=480:270[v${idx}]`)
    .join(';');
  const stackInputs = timeline
    .slice(0, 15)
    .map((_, idx) => `[v${idx}]`)
    .join('');
  tileCmdArgs.push(
    '-filter_complex',
    `${inputsFilter};${stackInputs}xstack=inputs=15:layout=0_0|480_0|960_0|1440_0|0_270|480_270|960_270|1440_270|0_540|480_540|960_540|1440_540|0_810|480_810|960_810:fill=0x0f172a[out]`,
    '-map', '[out]',
    '-frames:v', '1',
    STORYBOARD_PNG
  );
  execFileSync('ffmpeg', tileCmdArgs, { stdio: 'inherit' });

  const totalDur = timeline.reduce((a, b) => a + b.duration, 0);
  const mb = (fs.statSync(OUTPUT_VIDEO).size / (1024 * 1024)).toFixed(2);
  console.log(`VIDEO_READY: ${OUTPUT_VIDEO} (${mb} MB, ~${totalDur.toFixed(1)}s)`);
}

(async () => {
  const args = process.argv.slice(2);
  const captureOnly = args.includes('--capture');
  const encodeOnly = args.includes('--encode');

  if (!encodeOnly) {
    await runCapture();
  }
  if (!captureOnly) {
    runEncode();
  }
})().catch((err) => {
  console.error('Video generation error:', err);
  process.exit(1);
});
