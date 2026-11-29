"""Rename Edge TTS WAVs to match generate_app_video.js SCENE_PLAN scene IDs."""
import os

AUDIO_DIR = r"c:\Users\saiki\OneDrive\Desktop\Mata_chalu\video_frames\audio"

RENAMES = [
    ('01_splash.wav',        '01_splash.wav'),           # already correct
    ('02_slide_problem.wav', '02_slide_problem.wav'),    # already correct
    ('03_login.wav',         '03_login_portal.wav'),
    ('04_dashboard.wav',     '04_home_dashboard.wav'),
    ('05_visits.wav',        '05_morning_brief.wav'),
    ('06_vachaa.wav',        '06_morning_vachaa.wav'),
    ('07_med_call.wav',      '07_call_anasuya.wav'),
    ('08_teesukunna.wav',    '08_call_taken.wav'),
    ('09_privacy.wav',       '09_call_privacy.wav'),
    ('10_family.wav',        '10_call_inquiry.wav'),
    ('11_registers.wav',     '11_reg_pregnant.wav'),
    ('12_consent.wav',       '12_reg_hiv_unlocked.wav'),
    ('13_wispr.wav',         '13_doorstep_parsed.wav'),
    ('14_safety.wav',        '14_safety_audit.wav'),
    ('15_outro.wav',         '15_closing_slide.wav'),
]

for src, dst in RENAMES:
    src_path = os.path.join(AUDIO_DIR, src)
    dst_path = os.path.join(AUDIO_DIR, dst)
    if src == dst:
        print(f"  OK (unchanged): {src}")
        continue
    if os.path.exists(src_path):
        os.rename(src_path, dst_path)
        print(f"  Renamed: {src} -> {dst}")
    else:
        print(f"  SKIP (not found): {src}")

print("\nDone.")
