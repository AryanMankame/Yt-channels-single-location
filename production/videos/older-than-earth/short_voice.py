"""short_voice.py LIB CLIP NAME TEXTFILE : word times and an even, loud voice for a Short -> audio/NAME.json, audio/NAME.wav (natural speed)"""
import sys, re, json, subprocess
sys.path.insert(0, sys.argv[1]); from pocketsphinx import Decoder
f, n = sys.argv[2:4]; W = open(sys.argv[4]).read().split(); A = 'audio/' + n
X = {'thyroid': 'TH AY R OY D', 'iodine': 'AY AH D AY N', "there's": 'DH EH R Z'}
AF = 'highpass=f=75,equalizer=f=280:t=q:w=1:g=-1.5,equalizer=f=3200:t=q:w=1:g=2.5,acompressor=threshold=0.09:ratio=3:attack=6:release=140:knee=4,deesser=i=0.25'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f, '-af', 'loudnorm=I=-20:TP=-3:LRA=11,' + AF, '-ar', '48000', '-ac', '1', A + '.wav'], check=True)
r = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-ar', '16000', '-ac', '1', '-f', 's16le', '-'], capture_output=True, check=True).stdout
D = Decoder(samprate=16000, bestpath=False, loglevel='FATAL', beam=1e-80, wbeam=1e-60, pbeam=1e-80)
for w, p in X.items():
    if D.lookup_word(w) is None: D.add_word(w, p, True)
K = [re.sub(r"[^a-z']", '', w.lower()) for w in W]; D.set_align_text(' '.join(K)); D.start_utt(); D.process_raw(r, full_utt=True); D.end_utt()
g = [x for x in D.seg() if x.word[0] not in '<[(']; assert len(g) == len(W)
o = [{'w': w, 'a': x.start_frame / 100, 'b': (x.end_frame + 1) / 100, 'part': n} for w, x in zip(W, g)]
# tighten: start on the first word, no pause longer than GAP seconds (LONG after a question mark or before words in KEEP)
import numpy as np, wave
GAP, LONG = .40, .60; w = wave.open(A + '.wav'); x = np.frombuffer(w.readframes(w.getnframes()), 'i2').astype('f4'); R = 48000; e = 20 * np.log10(np.sqrt(np.convolve((x / 32768) ** 2, np.ones(960) / 960, 'same')) + 1e-6)
keep = []; s0 = max(0, o[0]['a'] - .06); shift = -s0; out = [dict(o[0], a=o[0]['a'] + shift)]
for i, q in enumerate(o):
    nx = o[i + 1] if i + 1 < len(o) else None
    if not nx: out[-1]['b'] = q['b'] + shift; keep.append((s0, min(len(x) / R, q['b'] + .35))); break
    a, b = int((q['a'] + q['b']) / 2 * R), int((nx['a'] + nx['b']) / 2 * R); z = np.flatnonzero(e[a:b] < -42); lim = LONG if q['w'][-1] == '?' or nx['w'] == 'So' else GAP; u, v = (a + z[0]) / R if len(z) else 0, (a + z[-1]) / R if len(z) else 0
    if v - u > .1: q['b'], nx['a'] = min(q['b'], u + .02) if q['b'] > u else q['b'], nx['a'] if nx['a'] < v + .1 else v
    out[-1]['b'] = q['b'] + shift
    if v - u > lim: keep.append((s0, u + lim * .6)); s0 = v - lim * .4; shift -= (v - u) - lim
    out.append(dict(nx, a=nx['a'] + shift))
y = [];
for a, b in keep: c = x[int(a * R):int(b * R)].copy(); f = min(480, len(c) // 4); c[:f] *= np.linspace(0, 1, f); c[-f:] *= np.linspace(1, 0, f); y.append(c)
y = np.concatenate(y); T = len(y) / R; h = wave.open(A + '.wav', 'wb'); h.setnchannels(1); h.setsampwidth(2); h.setframerate(R); h.writeframes(y.clip(-32767, 32767).astype('i2').tobytes()); h.close()
o = [dict(q, a=round(q['a'], 2), b=round(q['b'], 2)) for q in out]
json.dump({'parts': {'part' + n: [0, round(T, 2)]}, 'words': o}, open(A + '.json', 'w')); print(round(T, 2), ' '.join(f"{q['w']}@{q['a']:.2f}" for q in o))
