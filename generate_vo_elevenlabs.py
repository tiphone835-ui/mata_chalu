"""
Generate all 15 Maata Chalu narration clips using ElevenLabs Studio Multilingual Voice.
Voice: Sarah (EXAVITQu4vr4xnSDxMaL) - warm, empathetic, clinical narrative
Model: eleven_multilingual_v2 (handles Indian / Telugu terms naturally)
Output: video_frames/audio/<scene_id>.wav (converted to 44.1kHz s16 mono)
"""
import urllib.request
import json
import os
import subprocess
import time

API_KEY = os.environ.get("ELEVENLABS_API_KEY", "")
VOICE_ID = "EXAVITQu4vr4xnSDxMaL"  # Sarah
MODEL_ID = "eleven_multilingual_v2"

AUDIO_DIR = r"c:\Users\saiki\OneDrive\Desktop\Mata_chalu\video_frames\audio"
os.makedirs(AUDIO_DIR, exist_ok=True)

SCENES = [
    ("01_splash",           "Meet Maata Chalu, a voice-first clinical co-pilot built for rural Telangana families and frontline ASHA workers."),
    ("02_slide_problem",    "Over seventy percent of rural patients cannot read text reminders, while ASHA workers spend hours every night filling five paper registers by hand."),
    ("03_login_portal",     "ASHAs sign in once to an official National Health Mission portal supporting eleven Indian languages."),
    ("04_home_dashboard",   "Every workflow lives in one clear screen, replacing paperwork with spoken Telugu interactions."),
    ("05_morning_brief",    "Each morning, Lakshmi Akka taps once to hear her prioritized home visit route in warm Telangana Telugu."),
    ("06_morning_vachaa",   "At the doorstep, saying a single word, Vachaa, logs her visit and automatically schedules the next follow-up."),
    ("07_call_anasuya",     "At medication time, the patient receives a natural Telugu voice call asking if they took their tablet."),
    ("08_call_taken",       "Replying with just one word, Teesukunna, is transcribed by Wispr Flow and instantly updates the register."),
    ("09_call_privacy",     "For sensitive conditions like HIV or TB, the Illness Privacy Shield never voices the disease name aloud."),
    ("10_call_inquiry",     "Any family member can also ask aloud whether a parent took their medicine and hear an instant update."),
    ("11_reg_pregnant",     "Every voice interaction auto-fills all five official government registers with instant CSV and PDF export."),
    ("12_reg_hiv_unlocked", "Protected care tabs remain locked until explicit patient consent is verified and logged."),
    ("13_doorstep_parsed",  "During home visits, Wispr Flow filters background village noise and turns natural speech into structured follow-up schedules."),
    ("14_safety_audit",     "Four non-negotiable safety guardrails ensure no dosage guessing and immediate emergency escalation."),
    ("15_closing_slide",    "Maata Chalu brings healthcare to every doorstep in Bharat, one spoken word at a time."),
]

def synthesize_clip(scene_id, text, idx, total):
    mp3_path = os.path.join(AUDIO_DIR, f"{scene_id}_el.mp3")
    wav_path = os.path.join(AUDIO_DIR, f"{scene_id}.wav")
    
    print(f"[{idx}/{total}] ElevenLabs TTS: {scene_id} ({len(text)} chars)...", flush=True)
    payload = {
        "text": text,
        "model_id": MODEL_ID,
        "voice_settings": {
            "stability": 0.55,
            "similarity_boost": 0.80,
            "style": 0.05,
            "use_speaker_boost": True
        }
    }
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE_ID}",
        data=body,
        headers={"xi-api-key": API_KEY, "Content-Type": "application/json"}
    )
    
    with urllib.request.urlopen(req, timeout=30) as res:
        audio_data = res.read()
    
    with open(mp3_path, "wb") as f:
        f.write(audio_data)
        
    # Convert to 44.1kHz mono WAV for ffmpeg & custom master mixer
    subprocess.run([
        "ffmpeg", "-y", "-i", mp3_path,
        "-ar", "44100", "-ac", "1", "-sample_fmt", "s16",
        wav_path
    ], capture_output=True, check=True)
    
    # Get exact duration
    probe = subprocess.run([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", wav_path
    ], capture_output=True, text=True)
    duration = float(probe.stdout.strip())
    print(f"       -> Saved {wav_path} ({duration:.2f}s, {len(audio_data):,} bytes)", flush=True)
    return wav_path, duration

def main():
    total = len(SCENES)
    total_chars = sum(len(text) for _, text in SCENES)
    print(f"Starting ElevenLabs synthesis for {total} scenes ({total_chars} chars total)...")
    results = []
    for idx, (scene_id, text) in enumerate(SCENES, 1):
        path, dur = synthesize_clip(scene_id, text, idx, total)
        results.append((scene_id, dur))
        time.sleep(0.3) # friendly delay
    
    total_audio_sec = sum(dur for _, dur in results)
    print(f"\nAll 15 ElevenLabs clips generated successfully!")
    print(f"Total audio narration runtime: {total_audio_sec:.1f}s")

if __name__ == "__main__":
    main()
