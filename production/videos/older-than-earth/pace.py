"""Calmer pacing, same voice: slows the narration a little and lengthens the pauses between sentences.
   python3 pace.py [speed 0.93]  -> audio/paced.wav, audio/paced.json {speed, parts, words}. Run after align_words.py; words.json stays on the original clock."""
import json, re, subprocess, sys, os, wave
import numpy as np
os.chdir(os.path.dirname(os.path.abspath(__file__))); SP = float(sys.argv[1]) if len(sys.argv) > 1 else .93
W = json.load(open('audio/words.json')); parts = json.load(open('audio/parts.json')); s = open('SCRIPT.md', encoding='utf-8').read()
if not os.path.exists('audio/narration.wav'): subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', 'audio/narration.mp3', '-ar', '48000', '-ac', '1', 'audio/narration.wav'], check=True)
x = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', 'audio/narration.wav', '-af', f'rubberband=tempo={SP}:formant=preserved' if 'rubberband' in subprocess.run(['ffmpeg', '-hide_banner', '-filters'], capture_output=True, text=True).stdout else f'atempo={SP}', '-ar', '48000', '-ac', '1', '-f', 's16le', '-'], capture_output=True, check=True).stdout, 'i2').astype('f4')
R = 48000; last = set(); i = 0  # last word of every paragraph
for n, t in re.findall(r'\n\[(\d+)\][^\n]*\n(.*?)(?=\n\[\d+\]|\s*\Z)', s, re.S):
    for p in re.split(r'\n\s*\n', t.strip()):
        i += len([w for w in p.split() if re.sub(r"[^a-z0-9'-]", '', w.lower().replace('’', "'")).strip("'")]); last.add(i - 1)
assert i == len(W), (i, len(W))
for w in W: w['a'] /= SP; w['b'] /= SP
out, cut, add, new = [], 0, 0., []
for k, w in enumerate(W):
    new.append({**w, 'a': round(w['a'] + add, 2), 'b': round(w['b'] + add, 2)})
    if k + 1 == len(W): break
    n = W[k + 1]; end = w['part'] != n['part']; want = 1.7 if end else 1.35 if k in last else .80 if re.search(r'[?!]$|\.\.\.$|(?<!\.)\.$', w['w']) else 0
    if w['part'] == 1 and not end: want = {'out.': 1.0, 'you?': 1.0}.get(w['w'], want and .62)  # the opening moves faster
    if not want: continue
    a, b = int((w['a'] + w['b']) / 2 * R), int((n['a'] + n['b']) / 2 * R); e = np.sqrt(np.convolve(x[a:b] ** 2, np.ones(1920) / 1920, 'same')); quiet = e < max(e.min() * 3, 60)
    m = a + int(e.argmin()); lo = hi = m - a
    while lo > 0 and quiet[lo - 1]: lo -= 1
    while hi < len(quiet) - 1 and quiet[hi + 1]: hi += 1
    m = a + (lo + hi) // 2; more = want - (hi - lo) / R
    if more <= .02: continue
    y = x[cut:m].copy(); f = 480; y[-f:] *= np.linspace(1, 0, f); (y.__setitem__(slice(0, f), y[:f] * np.linspace(0, 1, f)) if cut else None); out += [y, np.zeros(int(more * R), 'f4')]; cut = m; add += int(more * R) / R
y = x[cut:].copy(); y[:480] *= np.linspace(0, 1, 480); out.append(y); z = np.concatenate(out)
with wave.open('audio/paced.wav', 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(R); f.writeframes(z.clip(-32768, 32767).astype('i2').tobytes())
P = {}
for p in range(1, 10):
    q = [w for w in new if w['part'] == p]; P[f'part{p}'] = [0. if p == 1 else round(q[0]['a'] - .35, 2), q[-1]['b']]
json.dump({'speed': SP, 'parts': P, 'words': new}, open('audio/paced.json', 'w'), ensure_ascii=False); print(P, 'total %.1f s' % (len(z) / R))
