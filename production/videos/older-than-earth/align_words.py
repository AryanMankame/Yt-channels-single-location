"""Exact word timings for captions and picture cues: lines the script up with the voice (PocketSphinx, offline).
   pip install pocketsphinx, then:  python3 align_words.py   -> audio/words.json  [{w, a, b, part}] on the narration clock"""
import json, os, re, subprocess, wave
from pocketsphinx import Decoder, get_model_path
os.chdir(os.path.dirname(os.path.abspath(__file__)))
parts = json.load(open('audio/parts.json')); s = open('SCRIPT.md', encoding='utf-8').read()
text = {int(n): t.strip() for n, t in re.findall(r'\n\[(\d+)\][^\n]*\n(.*?)(?=\n\[\d+\]|\s*\Z)', s, re.S)}
if not os.path.exists('audio/narration.wav'): subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', 'audio/narration_Sadaltager.mp3', '-ar', '48000', '-ac', '1', 'audio/narration.wav'], check=True)
SAY = {'dna': 'd n a', '2017': 'twenty seventeen'}
EXTRA = {'thyroid': 'TH AY R OY D', 'iodine': 'AY AH D AY N', 'neutron': 'N UW T R AA N', 'centres': 'S EH N T ER Z', "you'll": 'Y UW L', 'kilos': 'K IY L OW Z'}
D = Decoder(samprate=16000, bestpath=False, loglevel='FATAL', beam=1e-80, wbeam=1e-60, pbeam=1e-80)
for w, p in EXTRA.items():
    if D.lookup_word(w) is None: D.add_word(w, p, True)
out = []
for n in range(1, 10):
    a, b = parts[f'part{n}']
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', str(a), '-t', str(b - a + .3), '-i', 'audio/narration.wav', '-ar', '16000', '-ac', '1', '-f', 's16le', '-'], capture_output=True, check=True).stdout
    shown, spoken = [], []
    for w in text[n].split():
        k = re.sub(r"[^a-z0-9'-]", '', w.lower().replace('’', "'")).strip("'")
        if not k: continue
        say = SAY.get(k, k.replace('-', ' ')).split(); shown.append((w, len(say))); spoken += say
    miss = [w for w in spoken if D.lookup_word(w) is None]
    if miss: print('part', n, 'not in dictionary:', miss)
    D.set_align_text(' '.join(spoken)); D.start_utt(); D.process_raw(raw, full_utt=True); D.end_utt()
    seg = [(x.word, x.start_frame / 100, (x.end_frame + 1) / 100) for x in D.seg() if not re.match(r'[<\[(]', x.word)]
    if len(seg) != len(spoken): print('part', n, 'ALIGN PROBLEM', len(seg), 'of', len(spoken)); continue
    i = 0
    for w, k in shown: out.append({'w': w, 'a': round(a + seg[i][1], 2), 'b': round(a + seg[i + k - 1][2], 2), 'part': n}); i += k
json.dump(out, open('audio/words.json', 'w'), ensure_ascii=False); print(len(out), 'words timed')
