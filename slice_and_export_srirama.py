"""
Slice the complete Srirama V MP3 into 15 scene WAV clips
using the exact paragraph silence midpoints detected from ElevenLabs generation.
"""
import os
import subprocess

SRC_AUDIO = r"c:\Users\saiki\OneDrive\Desktop\Mata_chalu\narration_srirama.mp3"
OUT_AUDIO_DIR = r"c:\Users\saiki\OneDrive\Desktop\Mata_chalu\video_frames\audio"
os.makedirs(OUT_AUDIO_DIR, exist_ok=True)

# 15 scene boundaries based on detected silence midpoints:
# (scene_id, start_sec, end_sec)
CUTS = [
    ("01_splash",           0.00,  6.95),
    ("02_slide_problem",    6.95, 15.88),
    ("03_login_portal",    15.88, 21.51),
    ("04_home_dashboard",   21.51, 27.47),
    ("05_morning_brief",    27.47, 33.78),
    ("06_morning_vachaa",   33.78, 40.58),
    ("07_call_anasuya",     40.58, 46.15),
    ("08_call_taken",       46.15, 52.81),
    ("09_call_privacy",     52.81, 59.60),
    ("10_call_inquiry",     59.60, 65.04),
    ("11_reg_pregnant",     65.04, 72.11),
    ("12_reg_hiv_unlocked", 72.11, 77.33),
    ("13_doorstep_parsed",  77.33, 84.36),
    ("14_safety_audit",     84.36, 90.59),
    ("15_closing_slide",    90.59, 96.44)
]

print(f"Slicing {len(CUTS)} scenes from Srirama V audio...")
for idx, (scene_id, start_t, end_t) in enumerate(CUTS, 1):
    dur = end_t - start_t
    wav_path = os.path.join(OUT_AUDIO_DIR, f"{scene_id}.wav")
    print(f"[{idx:02d}/15] Slicing {scene_id}: {start_t:5.2f}s -> {end_t:5.2f}s (dur: {dur:4.2f}s)...", flush=True)
    
    # Slice and convert to 44.1kHz s16 mono PCM WAV
    cmd = [
        "ffmpeg", "-y",
        "-ss", str(start_t),
        "-to", str(end_t),
        "-i", SRC_AUDIO,
        "-ar", "44100",
        "-ac", "1",
        "-sample_fmt", "s16",
        wav_path
    ]
    subprocess.run(cmd, capture_output=True, check=True)
    size = os.path.getsize(wav_path)
    print(f"       -> Saved {wav_path} ({size:,} bytes)")

print("\nAll 15 scene audio clips sliced successfully with Srirama V voice!")
