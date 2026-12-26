#!/usr/bin/env python3
"""Make a video's voiceover with Google's Gemini TTS, one clip per part, then join them.

The key is read ONLY from the GEMINI_API_KEY environment variable. Never paste it in chat, never commit it.

  python3 production/tools/gemini_voice.py <video folder> --try-voices Charon,Sadaltager,Rasalgethi   # part 1 in each voice
  python3 production/tools/gemini_voice.py <video folder> --voice Charon                              # all parts + narration.wav
  python3 production/tools/gemini_voice.py <video folder> --voice Charon --only 4,7                   # redo some parts, then re-join
  python3 production/tools/gemini_voice.py <video folder> --dry-run                                   # check the script, no key needed
"""
import argparse, base64, io, json, os, re, sys, time, urllib.error, urllib.request, wave

MODEL = 'gemini-3.8-flash-tts'  # not flash-lite: users report it stops early at long pauses
URL = f'https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent'
RATE, GAP = 24000, 0.6

def parts(folder):
    s = open(os.path.join(folder, 'SCRIPT-gemini-tts.txt'), encoding='utf-8').read()
    pat = r'PART (\d+) .*?\n=+\n\nSTYLE[^\n]*\n(.*?)\n\nTEXT[^\n]*\n(.*?)(?=\n\n\n=+\nPART|\s*\Z)'
    return [(int(n), st.strip(), t.strip()) for n, st, t in re.findall(pat, s, re.S)]

def words(t): return len(re.sub(r'<[^>]*>', '', t).split())

def speak(text, style, voice, key):
    body = {'contents': [{'role': 'user', 'parts': [{'text': text, 'speech_metadata': {'style': style}}]}],
            'generationConfig': {'responseModalities': ['AUDIO'], 'speechConfig': {'voiceConfig': {'voice': voice}}}}
    for attempt in range(4):
        req = urllib.request.Request(URL, json.dumps(body).encode(), {'x-goog-api-key': key, 'Content-Type': 'application/json'})
        try:
            d = json.load(urllib.request.urlopen(req, timeout=300))
            raw = base64.b64decode(d['candidates'][0]['content']['parts'][0]['inlineData']['data'])
            with wave.open(io.BytesIO(raw)) as w:
                if (w.getframerate(), w.getnchannels(), w.getsampwidth()) != (RATE, 1, 2): sys.exit('Unexpected audio format')
                return w.readframes(w.getnframes())
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors='replace')[:400].replace(key, '***')
            if e.code in (429, 500, 503) and attempt < 3: time.sleep(20 * (attempt + 1)); continue
            sys.exit(f'Google answered {e.code}: {msg}')
        except (KeyError, IndexError):
            if attempt < 3: time.sleep(5); continue
            sys.exit('Google returned no audio')

def save(path, pcm):
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE); w.writeframes(pcm)

def main():
    a = argparse.ArgumentParser(); a.add_argument('folder'); a.add_argument('--voice'); a.add_argument('--try-voices')
    a.add_argument('--only'); a.add_argument('--style', help='delivery put before every part\'s own style'); a.add_argument('--tag', default='', help='added to test file names'); a.add_argument('--dry-run', action='store_true'); a = a.parse_args()
    P = parts(a.folder)
    if a.style: P = [(n, f'{a.style} Mood of this part: {st}', t) for n, st, t in P]
    if not P or [n for n, _, _ in P] != list(range(1, len(P) + 1)): sys.exit('Could not read the parts from SCRIPT-gemini-tts.txt')
    if a.dry_run:
        for n, st, t in P: print(f'part{n}: {words(t)} words, about {words(t) / 2.6:.0f}s | {st}')
        return
    key = os.environ.get('GEMINI_API_KEY') or sys.exit('GEMINI_API_KEY is not set. Add it to the cloud environment settings, not to the chat.')
    out = os.path.join(a.folder, 'audio'); os.makedirs(out, exist_ok=True)
    if a.try_voices:
        for v in a.try_voices.split(','):
            save(os.path.join(out, f'test_{v}{a.tag}.wav'), speak(P[0][2], P[0][1], v, key)); print('made', f'test_{v}{a.tag}.wav')
        return
    if not a.voice: sys.exit('Choose a voice with --voice')
    only = {int(x) for x in a.only.split(',')} if a.only else None
    for n, st, t in P:
        if only and n not in only: continue
        pcm = speak(t, st, a.voice, key); sec = len(pcm) / 2 / RATE; exp = words(t) / 2.6
        save(os.path.join(out, f'part{n}.wav'), pcm)
        print(f'part{n}: {sec:.1f}s' + ('  <-- CHECK: much shorter than expected, may be cut off' if sec < exp * .65 else ''))
    joined, start = b'', 0
    for n, _, _ in P:
        p = os.path.join(out, f'part{n}.wav')
        if not os.path.exists(p): sys.exit(f'part{n}.wav is missing, not joined')
        with wave.open(p) as w: pcm = w.readframes(w.getnframes())
        print(f'part{n} starts at {len(joined) / 2 / RATE:.2f}s'); joined += pcm + b'\0\0' * int(GAP * RATE)
    save(os.path.join(out, 'narration.wav'), joined); print(f'narration.wav: {len(joined) / 2 / RATE:.1f}s')

main()
