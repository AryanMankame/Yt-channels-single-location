#!/bin/bash
# full film: 4 chunks, 2 at a time, then voice + soft bed
set -e; cd "$(dirname "$0")"; R=/home/claude/render
python3 film2.py part 0 130 $R/c1.mp4 & python3 film2.py part 130 260 $R/c2.mp4 & wait
python3 film2.py part 260 387 $R/c3.mp4 & python3 film2.py part 387 514.5 $R/c4.mp4 & wait
for i in 1 2 3 4; do echo "file 'c$i.mp4'"; done > $R/l.txt
ffmpeg -loglevel error -y -f concat -i $R/l.txt -i audio/narration.wav -i $R/bed.wav -filter_complex "[1:a]aresample=48000,loudnorm=I=-15:TP=-2,aresample=48000[v];[2:a]volume=0.13[m];[v][m]amix=inputs=2:normalize=0:duration=longest,alimiter=limit=0.9:level=disabled[a]" -map 0:v -map "[a]" -c:v libx264 -crf 25 -preset veryfast -c:a aac -b:a 160k -t 514.5 -movflags +faststart $R/missile_film.mp4
echo DONE
