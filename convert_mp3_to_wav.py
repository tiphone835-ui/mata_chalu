"""Convert all MP3 voiceover clips to WAV for ffmpeg mixing."""
import os, subprocess

AUDIO_DIR = r"c:\Users\saiki\OneDrive\Desktop\Mata_chalu\video_frames\audio"

for fname in sorted(os.listdir(AUDIO_DIR)):
    if not fname.endswith('.mp3'):
        continue
    mp3_path = os.path.join(AUDIO_DIR, fname)
    wav_path = os.path.splitext(mp3_path)[0] + '.wav'
    print(f"Converting: {fname} -> {os.path.basename(wav_path)}", flush=True)
    result = subprocess.run([
        'ffmpeg', '-y', '-i', mp3_path,
        '-ar', '44100', '-ac', '1', '-sample_fmt', 's16',
        wav_path
    ], capture_output=True, text=True)
    if result.returncode == 0:
        size = os.path.getsize(wav_path)
        print(f"  OK: {size:,} bytes", flush=True)
    else:
        print(f"  ERROR: {result.stderr[-200:]}", flush=True)

print("\nAll conversions done.")
