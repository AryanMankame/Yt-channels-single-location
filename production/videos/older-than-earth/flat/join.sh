# joins out/part1..9.mp4 into out/older-than-earth_FULL.mp4 (picture copied, sound evened to about -15 LUFS)
set -e; cd "$(dirname "$0")"; : > build/all.txt; I=(); F=""; M=""
for n in 1 2 3 4 5 6 7 8 9; do echo "file '$PWD/out/part$n.mp4'" >> build/all.txt; D=$(ffprobe -v error -select_streams v -show_entries stream=duration -of csv=p=0 out/part$n.mp4); I+=(-i out/part$n.mp4); F+="[$n:a]aresample=48000:async=1:first_pts=0,apad=whole_dur=$D,atrim=0:$D,asetpts=N/SR/TB[a$n];"; M+="[a$n]"; done
ffmpeg -y -loglevel error -f concat -safe 0 -i build/all.txt "${I[@]}" -filter_complex "$F${M}concat=n=9:v=0:a=1[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 256k -movflags +faststart out/older-than-earth_FULL.mp4
ffprobe -v error -show_entries stream=codec_type,nb_frames,duration:format=duration,size -of csv=p=0 out/older-than-earth_FULL.mp4
