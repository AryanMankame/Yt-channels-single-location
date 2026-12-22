# usage: render.sh "s1:3 s4:2"  (scene:motion-blur samples) -> build/sN/film.mp4 + film.wav
export CHROME=/opt/pw-browsers/chromium; D=/home/user/Yt-channels-single-location/.claude/skills/director/scripts/direct.mjs; R=$PWD
for x in $1; do s=${x%%:*}; b=${x##*:}; mkdir -p $R/build/$s; cat $R/src/common.js $R/src/$s.js > $R/build/$s/film.js; cd $R/build/$s
  for try in 1 2 3; do node $D render film.js --blur $b > render.log 2>&1 && [ -s film.mp4 ] && break; done; echo "$s $(tail -1 render.log | cut -c1-140)"; done
