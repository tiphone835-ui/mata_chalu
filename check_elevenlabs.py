import urllib.request
import json
import os

key = os.environ.get("ELEVENLABS_API_KEY", "")

# 1. Subscription check
req_sub = urllib.request.Request("https://api.elevenlabs.io/v1/user/subscription", headers={"xi-api-key": key})
with urllib.request.urlopen(req_sub) as res:
    sub = json.loads(res.read().decode("utf-8"))
    print(f"Tier: {sub.get('tier')}, Used: {sub.get('character_count')} / {sub.get('character_limit')}")

# 2. Voice catalog
req_v = urllib.request.Request("https://api.elevenlabs.io/v1/voices", headers={"xi-api-key": key})
with urllib.request.urlopen(req_v) as res:
    voices = json.loads(res.read().decode("utf-8")).get("voices", [])
    print(f"Total available voices: {len(voices)}")
    indian_or_warm = []
    for v in voices:
        labels = v.get("labels", {})
        accent = str(labels.get("accent", "")).lower()
        desc = str(labels.get("description", "")).lower()
        use = str(labels.get("use_case", "")).lower()
        name = v.get("name", "")
        vid = v.get("voice_id", "")
        if "india" in accent or "warm" in desc or "narration" in use or "calm" in desc:
            indian_or_warm.append((name, vid, accent, labels.get("gender"), desc))
        print(f"Voice: {name:20s} ID: {vid:24s} Accent: {accent:15s} Gender: {labels.get('gender')}")

    print("\n--- Highly Recommended Voices for Clinical Narration ---")
    for item in indian_or_warm[:8]:
        print(item)
