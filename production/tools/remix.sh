# usage: remix.sh <video folder> <mp4 name> <total seconds> "s1:0 s2:6.4 ..."  -> replaces the sound, leaves the picture untouched
set -e; T=$(cd "$(dirname "$0")" && pwd); cd "$1"; A=""; for x in $4; do A="$A src/${x%%:*}.js:${x##*:}"; done; mkdir -p build
node "$T/sfx.mjs" build/sfx.wav $3 $A
ffmpeg -y -loglevel error -i out/$2 -i audio/narration.mp3 -i build/sfx.wav -filter_complex "[1:a]loudnorm=I=-15:TP=-1.5,aresample=48000,apad,asplit=2[n][k];[2:a]aresample=48000,volume=${SFX:--8}dB[b];[b][k]sidechaincompress=threshold=0.02:ratio=5:attack=8:release=250,asplit=2[bd][m];[m]anullsink;[n][bd]amix=inputs=2:duration=shortest:normalize=0,alimiter=limit=0.9:level=false[a]" -map 0:v -map "[a]" -t $3 -c:v copy -c:a aac -b:a 192k -movflags +faststart build/remix.mp4
mv out/$2 build/previous_$2; mv build/remix.mp4 out/$2
