"""
Use Whisper to transcribe and get exact sentence timestamps from the downloaded Srirama V MP3,
then slice into the 15 scene WAV files in video_frames/audio/<scene_id>.wav
"""
import os
import subprocess
import json
import whisper

SRC_AUDIO = r"c:\Users\saiki\OneDrive\Desktop\Mata_chalu\narration_srirama.mp3"
OUT_AUDIO_DIR = r"c:\Users\saiki\OneDrive\Desktop\Mata_chalu\video_frames\audio"
os.makedirs(OUT_AUDIO_DIR, exist_ok=True)

SCENE_IDS = [
    "01_splash",
    "02_slide_problem",
    "03_login_portal",
    "04_home_dashboard",
    "05_morning_brief",
    "06_morning_vachaa",
    "07_call_anasuya",
    "08_call_taken",
    "09_call_privacy",
    "10_call_inquiry",
    "11_reg_pregnant",
    "12_reg_hiv_unlocked",
    "13_doorstep_parsed",
    "14_safety_audit",
    "15_closing_slide"
]

print("Loading Whisper 'base' model...")
model = whisper.load_model("base")

print("Transcribing Srirama V audio with Whisper...")
result = model.transcribe(SRC_AUDIO, language="en")

segments = result.get("segments", [])
print(f"Total Whisper segments found: {len(segments)}")
for i, s in enumerate(segments):
    print(f"[{i+1:02d}] {s['start']:6.2f}s -> {s['end']:6.2f}s: {s['text'].strip()}")

# Save full transcript
with open(os.path.join(OUT_AUDIO_DIR, "whisper_segments.json"), "w") as f:
    json.dump(segments, f, indent=2)

print("\nWhisper transcription completed.")
