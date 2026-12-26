# usage: test.sh 2 "0.5,3,7" -> out/t2.jpg : test frames of a part in one picture (3 browsers)
cd "$(dirname "$0")"; N=$1; rm -rf out/t$N; mkdir -p out; IFS=, read -ra A <<< "$2"; G=("" "" ""); for i in "${!A[@]}"; do G[$((i%3))]+="${A[$i]},"; done
cd ../../..; for g in "${G[@]}"; do [ -n "$g" ] && node tools/render.js videos/older-than-earth/flat --w 1920 --h 1080 --part $N --stills "${g%,}" --into t$N 2>&1 | grep -iE "error|cannot" & done; wait; cd - >/dev/null
n=${#A[@]}; c=${COLS:-4}; i=""; f=""; k=0; for t in $(printf '%s\n' "${A[@]}" | sort -n); do i+=" -i out/t$N/s_$t.png"; f+="[$k:v]scale=640:-1[a$k];"; k=$((k+1)); done; l=""; for j in $(seq 0 $((n-1))); do l+="$((j%c*640))_$((j/c*360))|"; done; for j in $(seq 0 $((n-1))); do f+="[a$j]"; done
ffmpeg -loglevel error -y $i -filter_complex "${f}xstack=inputs=$n:layout=${l%|}:fill=gray" out/t$N.jpg
