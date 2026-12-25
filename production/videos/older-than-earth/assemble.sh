# usage: assemble.sh 1  -> out/part1.mp4 : joins the scenes of a part, lays the captions on top, mixes the voice (front) with one effects-only track (back, no music)
set -e; cd "$(dirname "$0")"; N=$1; mkdir -p out build; T=$PWD/../../tools
[ -s audio/narration.wav ] || ffmpeg -loglevel error -y -i audio/narration_Sadaltager.mp3 -ar 48000 -ac 1 audio/narration.wav
eval "$(node -e "const p=require('./scenes.json').parts['$N'],s=p.scenes,f=(x)=>Math.round(x*30);console.log('A='+p.start+'; B='+p.end+'; S=('+s.map(x=>x[0]).join(' ')+'); F=('+s.map((x,i)=>f(i+1<s.length?s[i+1][1]:p.end)-f(x[1])).join(' ')+'); C=\"'+s.map(x=>'src/'+x[0]+'.js:'+(x[1]-p.start)).join(' ')+'\"')")"
L=$(node -e "console.log($B-$A)"); I=""; G=""; H=""; k=0
for s in "${S[@]}"; do I="$I -i build/$s/film.mp4"; G="$G[$k:v]fps=30,trim=end_frame=${F[$k]},setpts=PTS-STARTPTS,format=yuv420p[v$k];"; H="$H[v$k]"; k=$((k+1)); done
[ -n "$KEEP_OVERLAY" ] && [ -s build/ov$N.mov ] || node overlay.js $A $B build/ov$N.mov
node $T/sfx.mjs build/sfx$N.wav $L $C
ffmpeg -y -loglevel error $I -i build/ov$N.mov -ss $A -t $L -i audio/narration.wav -i build/sfx$N.wav -filter_complex "$G${H}concat=n=$k:v=1:a=0[c];[c][$k:v]overlay=eof_action=pass,format=yuv420p[v];[$((k+1)):a]loudnorm=I=-15:TP=-1.5:LRA=9,aresample=48000,apad,asplit=2[n][q];[$((k+2)):a]aresample=48000,volume=${SFX:--7}dB[b];[b][q]sidechaincompress=threshold=0.02:ratio=5:attack=8:release=260[d];[n][d]amix=inputs=2:duration=shortest:normalize=0,alimiter=limit=0.9:level=false[a]" -map "[v]" -map "[a]" -t $L -r 30 -c:v libx264 -preset medium -crf 17 -maxrate 22M -bufsize 44M -c:a aac -b:a 256k -movflags +faststart out/part$N.mp4
ffprobe -v error -show_entries format=duration,size -of csv=p=0 out/part$N.mp4
