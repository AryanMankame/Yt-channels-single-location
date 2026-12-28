# whole film: voice timing -> sound -> picture (2 halves at once) -> out/light-switch_FILM.mp4. Needs build/*.u8 from sim/all.sh
set -e; cd "$(dirname "$0")"; python3 timing.py | tail -1; python3 mix.py
F=$(python3 film.py info | cut -d' ' -f2); M=$((F/120*60))
python3 film.py render 0 $M build/v0.mp4 & A=$!; python3 film.py render $M $F build/v1.mp4 & Z=$!; wait $A; wait $Z
printf "file 'v0.mp4'\nfile 'v1.mp4'\n" > build/l.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i build/l.txt -i build/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart ../../../out/light-switch_FILM.mp4; echo FILMDONE
