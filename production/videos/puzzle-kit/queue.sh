#!/bin/bash
# usage: queue.sh <video-folder>...   renders film.mp4 one after another (about 35 min each). The cloud browser sometimes
# loses its picture for no reason, so every render is checked for dark frames and tried up to 3 times.
cd "$(dirname "$0")/.." || exit 1; DIR=../../../.claude/skills/director/scripts/direct.mjs
for v in "$@"; do for try in 1 2 3; do
  (cd "$v" && rm -f film.mp4 && node $DIR all film.js --blur 2 > render.log 2>&1)
  [ -f "$v/film.mp4" ] || { echo "$v try $try: no film ($(grep -m1 -E 'FIX|STOP' "$v/render.log" | cut -c1-120))"; continue; }
  low=$(ffmpeg -v error -i "$v/film.mp4" -vf "fps=1,scale=32:-2,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-" -f null - | grep -o 'YAVG=[0-9.]*' | cut -d= -f2 | sort -n | head -1)
  if awk "BEGIN{exit !($low>19)}"; then echo "$v ok (try $try, darkest second $low)"; break; else echo "$v try $try: dark frames ($low)"; fi
done; done; echo "queue done"
