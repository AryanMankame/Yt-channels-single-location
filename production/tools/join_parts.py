# Trims, loudness-matches and joins part1..9.flac into narration.wav: join_parts.py <audio folder> <temp folder>
import subprocess,re,wave,sys
A,S=sys.argv[1:3];pcm=b'';t=0
for n in range(1,10):
    src=f'{A}/part{n}.flac'
    trim='silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.12,areverse'
    r=subprocess.run(['ffmpeg','-i',src,'-af',trim+',ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr
    L=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',r)[-1]);g=-18-L
    o=f'{S}/n{n}.wav'
    subprocess.run(['ffmpeg','-y','-v','error','-i',src,'-af',f'{trim},volume={g}dB,alimiter=limit=0.84:level=false','-ar','24000','-ac','1','-c:a','pcm_s16le',o],check=True)
    w=wave.open(o);d=w.readframes(w.getnframes());print(f'part{n} start {t:.2f} len {len(d)/48000:.2f} was {L} LUFS')
    pcm+=d
    if n<9: pcm+=b'\0\0'*14400
    t=len(pcm)/48000
w=wave.open(f'{A}/narration.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(24000);w.writeframes(pcm);w.close();print('total',t)
