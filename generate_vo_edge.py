"""
Generate all 15 Maata Chalu narration clips using Microsoft Edge Neural TTS.
Voice: en-IN-NeerjaNeural (warm Indian-English female - completely FREE)
Output: video_frames/audio/<scene_id>.wav
"""
import asyncio
import os
import sys
import edge_tts

# Ensure output directory exists
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "video_frames", "audio")
os.makedirs(OUTPUT_DIR, exist_ok=True)

VOICE = "en-IN-NeerjaNeural"
RATE = "-5%"   # Slightly slower for clarity (clinical context)
PITCH = "+0Hz"

SCENES = [
    ("01_splash",           "Meet Maata Chalu, a voice-first clinical co-pilot built for rural Telangana families and frontline ASHA workers."),
    ("02_slide_problem",    "Over seventy percent of rural patients cannot read text reminders, while ASHA workers spend hours every night filling five paper registers by hand."),
    ("03_login",            "ASHAs sign in once to an official National Health Mission portal supporting eleven Indian languages."),
    ("04_dashboard",        "Every workflow lives in one clear screen, replacing paperwork with spoken Telugu interactions."),
    ("05_visits",           "Each morning, Lakshmi Akka taps once to hear her prioritized home visit route in warm Telangana Telugu."),
    ("06_vachaa",           "At the doorstep, saying a single word, Vachaa, logs her visit and automatically schedules the next follow-up."),
    ("07_med_call",         "At medication time, the patient receives a natural Telugu voice call asking if they took their tablet."),
    ("08_teesukunna",       "Replying with just one word, Teesukunna, is transcribed by Wispr Flow and instantly updates the register."),
    ("09_privacy",          "For sensitive conditions like HIV or TB, the Illness Privacy Shield never voices the disease name aloud."),
    ("10_family",           "Any family member can also ask aloud whether a parent took their medicine and hear an instant update."),
    ("11_registers",        "Every voice interaction auto-fills all five official government registers with instant CSV and PDF export."),
    ("12_consent",          "Protected care tabs remain locked until explicit patient consent is verified and logged."),
    ("13_wispr",            "During home visits, Wispr Flow filters background village noise and turns natural speech into structured follow-up schedules."),
    ("14_safety",           "Four non-negotiable safety guardrails ensure no dosage guessing and immediate emergency escalation."),
    ("15_outro",            "Maata Chalu brings healthcare to every doorstep in Bharat, one spoken word at a time."),
]

async def generate_clip(scene_id: str, text: str, index: int, total: int) -> str:
    out_path = os.path.join(OUTPUT_DIR, f"{scene_id}.mp3")
    print(f"[{index}/{total}] Generating: {scene_id}  ({len(text)} chars)", flush=True)
    communicate = edge_tts.Communicate(text, VOICE, rate=RATE, pitch=PITCH)
    await communicate.save(out_path)
    size = os.path.getsize(out_path)
    print(f"         -> Saved {out_path}  ({size:,} bytes)", flush=True)
    return out_path

async def main():
    total = len(SCENES)
    tasks = []
    for i, (scene_id, text) in enumerate(SCENES, 1):
        tasks.append(generate_clip(scene_id, text, i, total))
    # Generate sequentially to avoid rate-limit issues
    results = []
    for t in tasks:
        results.append(await t)
    print("\n✅ All clips generated:")
    for path in results:
        print(f"   {path}")

if __name__ == "__main__":
    asyncio.run(main())
