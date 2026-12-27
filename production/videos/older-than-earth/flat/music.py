"""music.py FILM MUSICDIR OUT [VOICEDIR] : with VOICEDIR (from refit.py) the film gives only the picture; the sound is made new from VOICEDIR/voice.wav, build/sfxN.wav and the music.
 lays the four tracks (A calm, B tension, C awe, D warm) under the joined film.
Each line of CUE = film start, end, track, second inside the track, fade in, fade out, dB. The music is levelled, dips under every word (word times), and rises in the pauses."""
import json, re, subprocess, sys, wave, os
import numpy as np
film, M, out = sys.argv[1:4]; V = sys.argv[4] if len(sys.argv) > 4 else None; H = os.path.dirname(os.path.abspath(__file__)); R = 48000
P = json.load(open(V + '/words.json' if V else H + '/../audio/paced.json')); W = P['words']
HIT = 30.5  # second in B where the big hit comes, after a short silence
at = lambda hit, start: HIT - (hit - start)
CUE = [
 (0, 28.3, 'B', at(22.72, 0), .3, 3.2, 0),            # opening, hit = the stars explode
 (26.3, 85.5, 'A', .8, 1, 3.5, 0),                    # birth, food, dinosaurs
 (83.6, 127.4, 'B', 74.6, 1.5, .5, 0),                # the cold cloud, who?
 (128.4, 153.5, 'A', 16, 1.5, 3, 0),                  # your breath, the giant star
 (151.5, 170, 'B', at(163.35, 151.5), 2.5, 5, 0),     # trapped, collapse, hit = blasted
 (166.8, 214.5, 'A', 62, 3, 3, -1),                   # what it gave you, the quiet stars
 (213, 226.75, 'B', 104.6, 2, .3, 0),                 # the dead star wakes up, then silence
 (227.2, 233, 'B', HIT - .02, .01, 5, 0),             # twice
 (230.8, 248, 'A', 20, 3, 3, 0),                      # nearly a whole person
 (246, 258, 'B', 78, 2, 3, 0),                        # one ingredient is missing
 (255.5, 276, 'A', 36, 2, 3, 0),                      # your neck
 (274, 304, 'B', at(296.08, 274), 2.5, 6, 0),         # two neutron stars, hit = the crash
 (301, 323.2, 'A', 84, 3, 1.2, -1),                   # nobody knows
 (325.3, 355.5, 'C', 20, 2, 1.4, 0),                  # not any star; water; back in time
 (357.5, 401.5, 'C', 75.5 - (379.9 - 357.5), .6, 4, -2.5),  # only heat ... the peak = the answer
 (399.2, 9999, 'D', .9, 1.5, 4.5, 0),                 # yours to borrow, the question
]
BOOST = [(22.7, 26, 4), (163.3, 166.2, 5), (227.2, 229.8, 6), (296.05, 299, 5), (379.9, 380, 0), (439.2, 446, 2)]  # louder for a moment
def pcm(f, ss=0, t=None, af='anull', ch=2):
    r = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', str(ss)] + (['-t', str(t)] if t else []) + ['-i', f, '-vn', '-af', af, '-ar', str(R), '-ac', str(ch), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, 'f4').reshape(-1, ch).copy()
if V:
    n = len(pcm(film)); q = P['parts']; x = pcm(V + '/voice.wav', ch=1)[:, 0]; x = np.pad(x, (0, max(0, n - len(x))))[:n]
    lufs = lambda y: float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=y.astype('f4').tobytes(), capture_output=True).stderr.decode())[-1])
    run = lambda y, af, c=1: np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(R), '-ac', str(c), '-i', '-', '-af', af, '-f', 'f32le', '-'], input=y.astype('f4').tobytes(), capture_output=True, check=True).stdout, 'f4').copy()
    fx = np.zeros((n, 2), 'f4')
    for k in range(1, 10):  # every part equally loud
        i, j = int(q[f'part{k}'][0] * R), int(q[f'part{k + 1}'][0] * R) if k < 9 else n; x[i:j] *= 10 ** ((-20 - lufs(x[i:j])) / 20); e = pcm(f'{H}/build/sfx{k}.wav')[:j - i]; fx[i:i + len(e)] += e * 10 ** (-9 / 20)
    x = run(x, 'highpass=f=75,equalizer=f=280:t=q:w=1:g=-1.5,equalizer=f=3200:t=q:w=1:g=2.5,acompressor=threshold=0.09:ratio=3:attack=6:release=140:knee=4,deesser=i=0.25')[:n]
    x = np.pad(x, (0, n - len(x))); x *= 10 ** ((-13.5 - lufs(x)) / 20); x = run(x, 'alimiter=limit=0.8:attack=3:release=50:level=false'); x = np.pad(x, (0, max(0, n - len(x))))[:n]
    v = np.repeat(x[:, None], 2, 1)
    talk0 = np.zeros(n // 480 + 1)
    for w in W: talk0[int((w['a'] - .08) * 100):int((w['b'] + .12) * 100)] = 1
    z = np.convolve(talk0, np.hanning(17) / np.hanning(17).sum(), 'same'); fx *= (10 ** (np.interp(np.arange(n), np.arange(len(z)) * 480, -9 * z) / 20))[:, None]
    MUS = -2.5
else: v = pcm(film) * 10 ** (3 / 20); fx = 0; MUS = 0  # +3 dB: the user wanted the narration louder
n = len(v); T = n / R; mus = np.zeros_like(v); K = 480; m = n // K + 1  # control rate: 100 per second
EQ = 'highpass=f=36,lowshelf=g=-5:f=110,equalizer=f=2600:t=q:w=.8:g=-3.5'
smooth = lambda x, w: np.convolve(np.pad(x, (w, w), 'edge'), np.hanning(w * 2 + 1) / np.hanning(w * 2 + 1).sum(), 'same')[w:-w]
for a, b, tr, s, fi, fo, db in CUE:
    b = min(b, T); x = pcm(f'{M}/{tr}.mp3', s, b - a, EQ); L = len(x); k = L // K
    d = pcm(f'{M}/{tr}.mp3', s, b - a, EQ + ',highpass=f=110', 1)[:k * K, 0].reshape(k, K); e = 10 * np.log10(smooth((d ** 2).mean(1), 150) + 1e-7)
    g = np.clip((-27 - e) * .62, -16, 13) + db  # evens out most of a track's own ups and downs, keeps some
    env = 10 ** (np.interp(np.arange(L), np.arange(k) * K + K / 2, g) / 20); f1, f2 = int(fi * R), int(fo * R); env[:f1] *= np.sin(np.linspace(0, np.pi / 2, f1)); env[-f2:] *= np.cos(np.linspace(0, np.pi / 2, f2)) ** 1.5
    i = int(a * R); L = min(L, n - i); mus[i:i + L] += x[:L] * env[:L, None]
talk = np.zeros(m)  # 1 while words are spoken; gaps under .9 s stay down so the music doesn't pump
q = sorted((w['a'], w['b']) for w in W); seg = [list(q[0])]
for a, b in q[1:]: seg[-1].__setitem__(1, b) if a - seg[-1][1] < .9 else seg.append([a, b])
for a, b in seg: talk[int((a - .22) * 100) if a > .3 else 0:int((b + .22) * 100)] = 1
duck = -10.5 * smooth(talk, 22); up = np.zeros(m)
for a, b, d in BOOST: up[int(a * 100):int(b * 100)] = d
ctl = duck + smooth(up * (1 - .8 * talk), 12); mus *= (10 ** ((np.interp(np.arange(n), np.arange(m) * K, ctl) + MUS) / 20))[:, None]
lv = lambda x: 10 * np.log10((x ** 2).mean() + 1e-9)
hp = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', '-', '-af', 'highpass=f=110', '-f', 'f32le', '-'], input=mus.tobytes(), capture_output=True).stdout; hp = np.frombuffer(hp, 'f4').reshape(-1, 2)
c = sorted((round(lv(v[int(a * R):int(b * R)]) - lv(hp[int(a * R):int(b * R)]), 1), round(a, 1)) for a, b in q if b - a > .15 and lv(v[int(a * R):int(b * R)]) > -40)
print('voice above music, per word: middle %.0f dB, quietest 5%% %.0f dB; tightest' % (c[len(c) // 2][0], c[len(c) // 20][0]), c[:8])
if V:
    f = fx.mean(1); c = sorted((round(lv(v[int(a * R):int(b * R)]) - lv(f[int(a * R):int(b * R)]), 1), round(a, 1)) for a, b in q if b - a > .15); print('voice above effects: quietest 5%% %.0f dB; tightest' % c[len(c) // 20][0], c[:6])
print('music level every 10 s', [round(lv(hp[i:i + R * 10])) for i in range(0, n - R, R * 10)])
mix = (v + mus + fx).astype('f4'); up4 = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', '-', '-af', 'aresample=192000', '-f', 'f32le', '-'], input=mix.tobytes(), capture_output=True, check=True).stdout
pk = np.abs(np.frombuffer(up4, 'f4')); pk = np.pad(pk, (0, max(0, n * 8 - len(pk))))[:n * 8]; b = 48; nb = n // b + 1; pk = np.pad(pk, (0, nb * b * 8 - len(pk))).reshape(nb, -1).max(1)  # true peak of every millisecond
g = np.minimum(1, .74 / np.maximum(pk, 1e-6)); w = 12; g = np.lib.stride_tricks.sliding_window_view(np.pad(g, w, 'edge'), 2 * w + 1).min(1); h = np.hanning(2 * w + 1)[1:-1]; g = np.convolve(np.pad(g, w - 1, 'edge'), h / h.sum(), 'valid')
print('limiter: works %.0f%% of the time, deepest %.1f dB' % (100 * (g < .98).mean(), 20 * np.log10(g.min()))); mix *= np.interp(np.arange(n), np.arange(nb) * b + b / 2, g).astype('f4')[:, None]
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', '-', '-i', film, '-map', '1:v', '-map', '0:a', '-af', 'anull', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', out], input=mix.tobytes(), check=True)
