"""mixcheck.py LIB PROJECT film.mp4 part start: is every word still found at the same time in the finished mix, and does open listening hear the same words as in the clean voice?"""
import sys, json, re, subprocess, difflib
sys.path.insert(0, sys.argv[1]); from pocketsphinx import Decoder
P, film, part, start = sys.argv[2], sys.argv[3], int(sys.argv[4]), float(sys.argv[5])
W = [w for w in json.load(open(P + '/audio/words.json')) if w['part'] == part]; L = W[-1]['b'] - start + .5
pcm = lambda f, ss: subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', str(ss), '-t', str(L), '-i', f, '-vn', '-ar', '16000', '-ac', '1', '-f', 's16le', '-'], capture_output=True, check=True).stdout
mix, clean = pcm(film, 0), pcm(P + '/audio/narration.wav', start)
D = Decoder(samprate=16000, bestpath=False, loglevel='FATAL', beam=1e-80, wbeam=1e-60, pbeam=1e-80)
key = lambda w: re.sub(r"[^a-z0-9'-]", '', w.lower().replace('’', "'")).strip("'"); say = [key(w['w']) for w in W]
if '2017' in say: D.add_word('2017', 'T W EH N IY S EH V AH N T IY N')
if 'sixty-six' in say: D.add_word('sixty-six', 'S IH K S T IY S IH K S')
D.set_align_text(' '.join(say)); D.start_utt(); D.process_raw(mix, full_utt=True); D.end_utt()
seg = [(x.word, start + x.start_frame / 100) for x in D.seg() if not re.match(r'[<\[(]', x.word)]
off = [(abs(s[1] - w['a']), w['w'], w['a'], round(s[1], 2)) for s, w in zip(seg, W)]; print('words found in the mix:', len(seg), 'of', len(W)); off.sort(reverse=True); print('biggest time differences (s):', [(w, a, b) for _, w, a, b in off[:5]]); print('within 0.1 s:', sum(o[0] <= .1 for o in off), 'of', len(off))
def hear(raw):
    d = Decoder(samprate=16000, loglevel='FATAL'); out = []; n = 16000 * 2 * 8
    for i in range(0, len(raw), n): d.start_utt(); d.process_raw(raw[i:i + n], full_utt=True); d.end_utt(); out += (d.hyp().hypstr if d.hyp() else '').split()
    return out
a, b = hear(clean), hear(mix); print('open listening, same words clean vs mix: %.0f%%' % (100 * difflib.SequenceMatcher(None, a, b).ratio())); t = [w for w in say]
for n, h in (('clean voice', a), ('finished mix', b)): print(n, 'matches the script: %.0f%%' % (100 * difflib.SequenceMatcher(None, t, h).ratio()))
