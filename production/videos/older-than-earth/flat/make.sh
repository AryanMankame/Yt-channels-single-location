# usage: make.sh 1 -> out/part1.mp4 : renders a part in 3 pieces at once, adds the voice (front) and effects (back, no music). SOUND=1 redoes only the sound.
set -e; cd "$(dirname "$0")"; N=$1; mkdir -p out build; P=$PWD/../../..
[ -s ../audio/paced.wav ] || python3 ../pace.py
read A L <<< "$(node -e "const p=require('../audio/paced.json').parts,a=p['part$N'][0],n=p['part$((N+1))'];console.log(a,((n?n[0]:p['part$N'][1]+1)-a).toFixed(3))")"
[ "$N" = 9 ] && L=$(node -e "console.log(($L+6).toFixed(3))") # quiet tail for the end screen
F=$(node -e "console.log(Math.round($L*30))"); C=$(( (F+2)/3 ))
if [ -z "$SOUND" ]; then for k in 0 1 2; do e=$(( (k+1)*C<F ? (k+1)*C : F )); (cd $P && node tools/render.js videos/older-than-earth/flat --w 1920 --h 1080 --part $N --from $(node -e "console.log($k*$C/30)") --to $(node -e "console.log($e/30)") --name p${N}_$k.mp4 > videos/older-than-earth/flat/build/r$k.log 2>&1) & done; wait
for k in 0 1 2; do echo "file '$PWD/out/p${N}_$k.mp4'"; done > build/l.txt; ffmpeg -loglevel error -y -f concat -safe 0 -i build/l.txt -c copy build/v$N.mp4; fi
node sound.mjs $N build/sfx$N.wav $L
ffmpeg -y -loglevel error -i build/v$N.mp4 -ss $A -t $L -i ../audio/paced.wav -i build/sfx$N.wav -filter_complex "[1:a]loudnorm=I=-15:TP=-1.5:LRA=9,aresample=48000,apad,asplit=2[n][q];[2:a]aresample=48000,volume=${SFX:--7}dB[b];[b][q]sidechaincompress=threshold=0.02:ratio=5:attack=8:release=260[d];[n][d]amix=inputs=2:duration=shortest:normalize=0,alimiter=limit=0.9:level=false[a]" -map 0:v -map "[a]" -t $L -c:v copy -c:a aac -b:a 256k -movflags +faststart out/part$N.mp4
ffprobe -v error -show_entries stream=codec_type,width,height,nb_frames,duration:format=size -of csv=p=0 out/part$N.mp4
