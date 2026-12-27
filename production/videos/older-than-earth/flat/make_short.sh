# make_short.sh s1 -> out/s1.mp4 : renders a vertical Short in 3 pieces, then voice + effects (no music). SOUND=1 redoes only the sound.
set -e; cd "$(dirname "$0")"; N=$1; P=$PWD/../../..; mkdir -p build out
L=$(python3 -c "import json,re;t=float(re.search(r'tail: ([\d.]+)',open('part$N.js').read())[1]);print(round((json.load(open('../audio/$N.json'))['parts']['part$N'][1]+1+t)*30)/30)"); F=$(python3 -c "print(round($L*30))"); C=$(( (F+2)/3 ))
if [ -z "$SOUND" ]; then for k in 0 1 2; do e=$(( (k+1)*C<F ? (k+1)*C : F )); (cd $P && node tools/render.js videos/older-than-earth/flat --w 1080 --h 1920 --part $N --from $(python3 -c "print($k*$C/30)") --to $(python3 -c "print($e/30)") --name p${N}_$k.mp4 > videos/older-than-earth/flat/build/r$k.log 2>&1) & done; wait
for k in 0 1 2; do echo "file '$PWD/out/p${N}_$k.mp4'"; done > build/l$N.txt; ffmpeg -loglevel error -y -f concat -safe 0 -i build/l$N.txt -c copy build/v$N.mp4; fi
node sound.mjs $N build/sfx$N.wav $L
python3 -I - $N $L <<'P'
import sys, re, json, subprocess, numpy as np
N, L = sys.argv[1], float(sys.argv[2]); R = 48000; n = int(L * R)
def pcm(f): x = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-ar', '48000', '-ac', '1', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4').copy(); return np.pad(x, (0, max(0, n - len(x))))[:n]
lufs = lambda y: float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', '48000', '-ac', '1', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=y.tobytes(), capture_output=True).stderr.decode())[-1])
v, f = pcm(f'../audio/{N}.wav'), pcm(f'build/sfx{N}.wav'); v *= 10 ** ((-15.3 - lufs(v)) / 20); f *= 10 ** (-9 / 20)
W = json.load(open(f'../audio/{N}.json'))['words']; z = np.zeros(n // 480 + 1)
for w in W: z[max(0, int((w['a'] - .06) * 100)):int((w['b'] + .08) * 100)] = 1
z = np.convolve(z, np.hanning(17) / np.hanning(17).sum(), 'same'); f *= 10 ** (np.interp(np.arange(n), np.arange(len(z)) * 480, -11 * z) / 20)
lv = lambda x: 10 * np.log10((x ** 2).mean() + 1e-9); q = sorted((round(float(lv(v[int(w['a'] * R):int(w['b'] * R)]) - lv(f[int(w['a'] * R):int(w['b'] * R)])), 1), w['w']) for w in W); print('voice above effects, tightest', q[:5])
m = (v + f).astype('f4'); u = np.abs(np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', '48000', '-ac', '1', '-i', '-', '-af', 'aresample=192000', '-f', 'f32le', '-'], input=m.tobytes(), capture_output=True).stdout, 'f4')); nb = n // 48 + 1; u = np.pad(u, (0, max(0, nb * 192 - len(u))))[:nb * 192].reshape(nb, -1).max(1)
g = np.minimum(1, .74 / np.maximum(u, 1e-6)); w = 12; g = np.lib.stride_tricks.sliding_window_view(np.pad(g, w, 'edge'), 2 * w + 1).min(1); h = np.hanning(2 * w + 1)[1:-1]; g = np.convolve(np.pad(g, w - 1, 'edge'), h / h.sum(), 'valid'); print('limiter deepest %.1f dB' % (20 * np.log10(g.min()))); m *= np.interp(np.arange(n), np.arange(nb) * 48 + 24, g).astype('f4')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'build/v{N}.mp4', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', '-', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', f'out/{N}.mp4'], input=np.repeat(m[:, None], 2, 1).tobytes(), check=True)
P
ffprobe -v error -show_entries stream=codec_type,width,height,nb_frames,duration -of csv=p=0 out/$N.mp4
