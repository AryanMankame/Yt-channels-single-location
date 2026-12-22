# waits for the first renders, renders the rest, joins, removes music, checks
cd "$(dirname "$0")"; node overlay.js; while pgrep -f "render.sh s" >/dev/null; do sleep 4; done
(bash render.sh "s1:1 s2:1" & bash render.sh "s5:1 s3:1 s7:1" & wait)
for i in 1 2 3 4 5 6 7 8; do [ -s build/s$i/film.mp4 ] || echo "MISSING s$i"; done; grep -h "FIX\|flash" build/s*/render.log
bash assemble.sh && bash ../../tools/remix.sh "$PWD" quantum-lock.mp4 59.5 "s1:0 s2:9.15 s3:17 s4:23.1 s5:27.4 s6:37.3 s7:43.75 s8:50.85"
F=out/quantum-lock.mp4; ffmpeg -hide_banner -nostats -i $F -vf "scale=270:-1,freezedetect=n=0.002:d=1.5" -af ebur128 -f null - 2>&1 | grep -E "freeze_(start|dur)|    I:" | tail -5
ffmpeg -loglevel error -y -i $F -vf "fps=1/2.98,scale=216:-1,tile=10x2" -frames:v 1 build/final.jpg; python3 -I ../../tools/voice_gap.py "$PWD"; echo finished
