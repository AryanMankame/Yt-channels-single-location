#!/bin/bash
# usage: render.sh "1a:5 1b:5 1g:9" [how many at once, default 3]   (scene:moments averaged per frame) -> build/<scene>/film.mp4
# 3 at once is the limit on 4 cores: with 4 browsers one of them loses its picture. A crash or a black frame is tried again, up to 3 times.
cd "$(dirname "$0")"; export R=$PWD CHROME=/opt/pw-browsers/chromium D=$PWD/../../../.claude/skills/director/scripts/direct.mjs; mkdir -p build
one(){ s=${1%%:*}; b=${1##*:}; [ "$b" = "$s" ] && b=5; bash $R/build.sh $s; cd $R/build/$s; t0=$(date +%s); ok=FAILED; for try in 1 2 3; do node $D render film.js --blur $b > render.log 2>&1; grep -q "^video " render.log && [ -s film.mp4 ] && ok=ok && break; done; echo "$s $ok $(( $(date +%s) - t0 ))s try $try $(grep -E '^(FIX|ok|STOP)' render.log | cut -c1-120)" | tee -a $R/build/render_done.txt; }
export -f one; printf '%s\n' $1 | xargs -P ${2:-3} -I{} bash -c 'one {}'
