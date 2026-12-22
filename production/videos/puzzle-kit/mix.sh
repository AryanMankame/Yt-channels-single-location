#!/bin/bash
# usage: mix.sh <video-folder> <second to cut the voice> <out-name>   adds 4 s of silence there, then mixes voice over film.mp4
cd "$(dirname "$0")/../$1" || exit 1
ffmpeg -v error -y -i film.mp4 -i film.wav -i voice.mp3 -filter_complex "[2:a]aresample=48000,aformat=channel_layouts=stereo,asplit=2[x][y];[x]atrim=0:$2,asetpts=PTS-STARTPTS[a];[y]atrim=start=$2,asetpts=PTS-STARTPTS[b];aevalsrc=0|0:d=4:s=48000,aformat=channel_layouts=stereo[g];[a][g][b]concat=n=3:v=0:a=1,apad,volume=1.2[v];[1:a]aresample=48000,volume=0.35[m];[m][v]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5[o]" -map 0:v -map "[o]" -c:v copy -c:a aac -b:a 192k -ar 48000 "$3.mp4"
