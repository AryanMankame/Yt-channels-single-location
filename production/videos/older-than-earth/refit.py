"""refit.py LIB MAP OUTDIR : times the words of a new voice (one clip per part), then lays it on the EXISTING picture, phrase by phrase, at natural speed.
The captions in the picture keep their times (audio/paced.json); a phrase starts when its caption starts, or right after the phrase before it."""
import sys, json, re, subprocess, os, wave
import numpy as np
sys.path.insert(0, sys.argv[1]); from pocketsphinx import Decoder
M = json.load(open(sys.argv[2])); O = sys.argv[3]; H = os.path.dirname(os.path.abspath(__file__)); R = 48000
old = json.load(open(H + '/audio/paced.json')); parts = old['parts']
SAY = {'dna': 'd n a', '2017': 'twenty seventeen'}; EXTRA = {'thyroid': 'TH AY R OY D', 'iodine': 'AY AH D AY N', 'neutron': 'N UW T R AA N', 'centres': 'S EH N T ER Z', "you'll": 'Y UW L'}
def pcm(f, r, af='anull'): return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-af', af, '-ar', str(r), '-ac', '1', '-f', 's16le', '-'], capture_output=True, check=True).stdout, 'i2')
D = Decoder(samprate=16000, bestpath=False, loglevel='FATAL', beam=1e-80, wbeam=1e-60, pbeam=1e-80)
for w, p in EXTRA.items():
    if D.lookup_word(w) is None: D.add_word(w, p, True)
def words(f, W):
    sh, sp = [], []
    for w in W:
        k = re.sub(r"[^a-z0-9'-]", '', w['w'].lower().replace('’', "'")).strip("'"); s = SAY.get(k, k.replace('-', ' ')).split(); sh.append(len(s)); sp += s
    D.set_align_text(' '.join(sp)); D.start_utt(); D.process_raw(pcm(f, 16000).tobytes(), full_utt=True); D.end_utt()
    g = [(x.start_frame / 100, (x.end_frame + 1) / 100) for x in D.seg() if not re.match(r'[<\[(]', x.word)]; assert len(g) == len(sp), (f, len(g), len(sp)); o, i = [], 0
    for n in sh: o.append([g[i][0], g[i + n - 1][1]]); i += n
    return o
T = parts['part9'][1] + 8; out = np.zeros(int(T * R), 'f4'); new = []; late = []
for p in range(1, 10):
    f = M[f'PART {p}']; W = [w for w in old['words'] if w['part'] == p]; N = words(f, W); x = pcm(f, R).astype('f4') / 32768; end = parts[f'part{p + 1}'][0] if p < 9 else T
    e = np.sqrt(np.convolve(x ** 2, np.ones(960) / 960, 'same')); th = max(np.percentile(e, 95) * .04, 1e-4)
    U = [[0, 0]]  # phrases: a new one after every pause of .16 s or more (.05 s after a comma or full stop)
    for i in range(1, len(W)):
        a, b = int((N[i - 1][0] + N[i - 1][1]) / 2 * R), int((N[i][0] + N[i][1]) / 2 * R); q = e[a:b] < (th * 2.5 if W[i - 1]['w'][-1] in '.?!' else th); best = run = pos = 0
        for j, v in enumerate(q[::48]):
            run = run + 1 if v else 0
            if run > best: best, pos = run, j - run / 2
        if best < 50 and W[i - 1]['w'][-1] in '.?!': best, pos = 50, int(np.argmin(e[a:b][::48]))  # no real pause: cut at the quietest point
        if best >= (50 if W[i - 1]['w'][-1] in '.?!,' else 160): U[-1][1] = i; U.append([i, 0]); N[i - 1][1] = min(N[i - 1][1], (a + (pos - best / 2) * 48) / R + .03); N[i][0] = max(N[i][0], (a + (pos + best / 2) * 48) / R - .02); U[-1].append(a / R + pos * 48 / R)
    U[-1][1] = len(W); cur = parts[f'part{p}'][0]
    for k, u in enumerate(U):
        i, j = u[0], u[1]; s = u[2] if len(u) > 2 else 0; t = U[k + 1][2] if k + 1 < len(U) else len(x) / R; s = max(s, N[i][0] - .30); t = min(t, N[j - 1][1] + .40)
        lag = np.median([W[q]['a'] - W[i]['a'] - N[q][0] + N[i][0] for q in range(i, j)]); room = (W[U[k + 1][0]]['a'] if k + 1 < len(U) else end) - W[i]['a'] - (N[j - 1][1] - N[i][0]) - .12
        want = W[i]['a'] + min(max(lag, 0), .45, max(room, 0)); at = max(want, cur + (.12 if k else 0)); late.append((round(at - want, 2), p, W[i]['w'], round(want, 1))); y = x[int(s * R):int(t * R)].copy(); n = min(len(y) // 2, 700); y[:n] *= np.linspace(0, 1, n); y[-n:] *= np.linspace(1, 0, n)
        z = int((at - (N[i][0] - s)) * R); z = max(z, 0); y = y[:len(out) - z]; out[z:z + len(y)] += y; d = z / R - s
        for q in range(i, j): new.append({'w': W[q]['w'], 'a': round(N[q][0] + d, 2), 'b': round(N[q][1] + d, 2), 'part': p})
        cur = N[j - 1][1] + d
    print(p, 'phrases', len(U), 'voice ends', round(cur, 1), 'part ends', round(end, 1))
wv = [a['a'] - b['a'] for a, b in zip(new, old['words'])]; print('word against caption: middle %.2f s, 90%% within %.2f s, worst %.2f s' % (np.median(np.abs(wv)), np.percentile(np.abs(wv), 90), np.abs(wv).max()))
print('worst words', sorted(((round(d, 2), a['w'], a['part'], a['a']) for d, a in zip(wv, new)), key=lambda q: -abs(q[0]))[:14]); print('latest phrases', sorted(late, reverse=True)[:12])
with wave.open(O + '/voice.wav', 'wb') as h: h.setnchannels(1); h.setsampwidth(2); h.setframerate(R); h.writeframes((out.clip(-1, 1) * 32767).astype('i2').tobytes())
json.dump({'parts': parts, 'words': new}, open(O + '/words.json', 'w'), ensure_ascii=False)
