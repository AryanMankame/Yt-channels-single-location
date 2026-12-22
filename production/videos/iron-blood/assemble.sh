# joins the scenes, lays captions on top, mixes narration (front) with the director sound (back)
cd "$(dirname "$0")/build"; for i in 1 2 3 4 5 6 7 8 9; do echo "file 's$i/film.mp4'"; done > list.txt
python3 -I - <<'P'
import wave,array
# scene start times on the narration clock; each scene's sound sits exactly at its picture
T=[('s1',0.00,6.40),('s2',6.40,14.38),('s3',14.38,21.59),('s4',21.59,30.38),('s5',30.38,39.56),('s6',39.56,44.12),('s7',44.12,47.18),('s8',47.18,55.14),('s9',55.14,62.44)]
w0=wave.open('s1/film.wav'); r,ch=w0.getframerate(),w0.getnchannels(); N=int(62.44*r); out=[0]*(N*ch)
for s,a,b in T:
    w=wave.open(f'{s}/film.wav'); d=array.array('h',w.readframes(w.getnframes())); o=int(a*r)*ch; n=min(len(d),int((b-a)*r)*ch,N*ch-o); f=int(.06*r)*ch
    for i in range(n):
        k=min(1,i/f,(n-i)/f); out[o+i]+=int(d[i]*k)
o=wave.open('bed.wav','w'); o.setnchannels(ch); o.setsampwidth(2); o.setframerate(r); o.writeframes(array.array('h',[max(-32767,min(32767,v)) for v in out]).tobytes()); o.close()
P
mkdir -p ../out; I=""; F=""; for i in 1 2 3 4 5 6 7 8 9; do I="$I -i s$i/film.mp4"; done
D=(6.4 7.98 7.21 8.79 9.18 4.56 3.06 7.96 7.3); for i in 0 1 2 3 4 5 6 7 8; do F="$F[$i:v]trim=0:${D[$i]},setpts=PTS-STARTPTS,fps=30[v$i];"; G="$G[v$i]"; done
ffmpeg -y -loglevel error $I -i overlay.mov -i ../audio/narration.mp3 -i bed.wav -filter_complex "$F${G}concat=n=9:v=1:a=0[c];[c][9:v]overlay=eof_action=pass,format=yuv420p[v];[10:a]loudnorm=I=-15:TP=-1.5,aresample=48000,apad,asplit=2[n][k];[11:a]aresample=48000,volume=0.42[b];[b][k]sidechaincompress=threshold=0.05:ratio=4:attack=20:release=350[bd];[n][bd]amix=inputs=2:duration=shortest:normalize=0,alimiter=limit=0.9[a]" -map "[v]" -map "[a]" -t 62.4 -c:v libx264 -preset medium -crf 18 -maxrate 14M -bufsize 28M -c:a aac -b:a 192k -movflags +faststart ../out/iron-blood.mp4 && ffprobe -v error -show_entries format=duration,size -of csv=p=0 ../out/iron-blood.mp4
