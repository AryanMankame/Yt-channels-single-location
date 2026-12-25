#!/bin/bash
# usage: check.sh 1   checks out/part1.mp4 before it is sent: size, length, black or frozen picture, loudness, voice against effects
cd "$(dirname "$0")"; N=$1; F=out/part$N.mp4; read A B < <(node -e "const p=require('./scenes.json').parts['$N'];console.log(p.start,p.end)"); L=$(node -e "console.log($B-$A)")
v(){ ffmpeg -hide_banner -nostats -i $F -an -vf "scale=480:-1,blackdetect=d=0.03:pix_th=0.06:pic_th=0.99,freezedetect=n=0.0006:d=1.5" -f null - 2>&1 | grep -oE "black_start.*|freeze_(start|end).*" | sed 's/^/PICTURE /'; echo "picture checked"; }
a(){ ffmpeg -hide_banner -nostats -i $F -vn -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|LRA:|Peak:" | tail -3 | tr -s ' ' | tr '\n' ' '; echo; }
g(){ python3 ../../tools/voice_gap.py --part . $A $L build/sfx$N.wav ${SFX:--7}; }
ffprobe -v error -select_streams v -show_entries stream=width,height,r_frame_rate,nb_frames -of csv=p=0 $F; echo "length $(ffprobe -v error -show_entries format=duration -of csv=p=0 $F) of $L, $(( $(stat -c %s $F) / 1000000 )) MB"
v & a & g & wait
