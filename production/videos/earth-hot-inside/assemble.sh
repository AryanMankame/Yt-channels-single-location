# joins the scenes, lays captions on top, mixes narration (front) with the director sound (back)
cd "$(dirname "$0")/build"; for i in 1 2 3 4 5 6 7 8; do echo "file 's$i/film.mp4'"; done > list.txt
python3 -I - <<'P'
import wave,array
# scene start times on the narration clock; each scene's sound sits exactly at its picture
T=[('s1',0,6.3),('s2',6.3,9.34),('s3',9.34,13.16),('s4',13.16,20.13),('s5',20.13,32.19),('s6',32.19,42.83),('s7',42.83,51.30),('s8',51.30,55.25)]
w0=wave.open('s1/film.wav'); r,ch=w0.getframerate(),w0.getnchannels(); N=int(55.25*r); out=[0]*(N*ch)
for s,a,b in T:
    w=wave.open(f'{s}/film.wav'); d=array.array('h',w.readframes(w.getnframes())); o=int(a*r)*ch; n=min(len(d),int((b-a)*r)*ch,N*ch-o); f=int(.06*r)*ch
    for i in range(n):
        k=min(1,i/f,(n-i)/f); out[o+i]+=int(d[i]*k)
o=wave.open('bed.wav','w'); o.setnchannels(ch); o.setsampwidth(2); o.setframerate(r); o.writeframes(array.array('h',[max(-32767,min(32767,v)) for v in out]).tobytes()); o.close()
P
mkdir -p ../out; I=""; F=""; for i in 1 2 3 4 5 6 7 8; do I="$I -i s$i/film.mp4"; done
D=(6.3 3.04 3.82 6.97 12.06 10.64 8.47 3.95); for i in 0 1 2 3 4 5 6 7; do F="$F[$i:v]trim=0:${D[$i]},setpts=PTS-STARTPTS,fps=30[v$i];"; G="$G[v$i]"; done
ffmpeg -y -loglevel error $I -i overlay.mov -i ../audio/narration.mp3 -i bed.wav -filter_complex "$F${G}concat=n=8:v=1:a=0[c];[c][8:v]overlay=eof_action=pass,format=yuv420p[v];[9:a]loudnorm=I=-15:TP=-1.5,aresample=48000,apad,asplit=2[n][k];[10:a]aresample=48000,volume=0.42[b];[b][k]sidechaincompress=threshold=0.05:ratio=4:attack=20:release=350[bd];[n][bd]amix=inputs=2:duration=shortest:normalize=0,alimiter=limit=0.9[a]" -map "[v]" -map "[a]" -t 55.2 -c:v libx264 -preset medium -crf 18 -maxrate 14M -bufsize 28M -c:a aac -b:a 192k -movflags +faststart ../out/earth-hot-inside.mp4 && ffprobe -v error -show_entries format=duration,size -of csv=p=0 ../out/earth-hot-inside.mp4
