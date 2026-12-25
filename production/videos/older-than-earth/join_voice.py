"""Trims, levels and joins part1..part9 into audio/narration.wav (48 kHz) and prints when each part starts.  python3 join_voice.py"""
import subprocess, re, json, wave, os
os.chdir(os.path.dirname(os.path.abspath(__file__))); GAP, TARGET = .6, -16
def ff(*a): return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-y', *a], capture_output=True, text=True, check=True).stderr
T = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05'
os.makedirs('build', exist_ok=True); pcm, starts, t = b'', {}, 0.
for n in range(1, 10):
    cut = f'{T},areverse,{T.replace("0.05", "0.12")},areverse'
    I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', ff('-i', f'audio/part{n}.wav', '-af', cut + ',ebur128', '-f', 'null', '-'))[-1])
    ff('-i', f'audio/part{n}.wav', '-af', f'{cut},volume={TARGET - I:.2f}dB,aresample=192000,alimiter=limit=0.84:level=false:attack=3:release=60,aresample=48000', '-ac', '1', '-c:a', 'pcm_s16le', f'build/p{n}.wav')
    with wave.open(f'build/p{n}.wav') as w: d = w.readframes(w.getnframes())
    starts[f'part{n}'] = [round(t, 3), round(t + len(d) / 96000, 3)]; d += b'\0\0' * int(GAP * 48000) if n < 9 else b''; pcm += d; t += len(d) / 96000
with wave.open('audio/narration.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(48000); w.writeframes(pcm)
json.dump(starts, open('audio/parts.json', 'w')); print(round(t, 2), starts)
print(ff('-i', 'audio/narration.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-')[-420:])
ff('-i', 'audio/narration.wav', '-b:a', '160k', 'audio/narration_Sadaltager.mp3')
