#!/bin/bash
# usage: mix.sh <video-folder> <second to cut the voice> <out-name>
# Adds GAP (default 4) s of silence there, then: voice on top, effects only (no music), effects duck under the voice. The picture is copied.
cd "$(dirname "$0")/../$1" || exit 1
ffmpeg -v error -y -i film.mp4 -i film.wav -i voice.mp3 -filter_complex "[2:a]loudnorm=I=-15:TP=-1.5,aresample=48000,aformat=channel_layouts=stereo,asplit=2[x][y];[x]atrim=0:$2,asetpts=PTS-STARTPTS[a];[y]atrim=start=$2,asetpts=PTS-STARTPTS[b];aevalsrc=0|0:d=${GAP:-4}:s=48000,aformat=channel_layouts=stereo[g];[a][g][b]concat=n=3:v=0:a=1,apad,asplit=2[v][k];[1:a]aresample=48000,volume=${SFX:--8}dB[s];[s][k]sidechaincompress=threshold=0.02:ratio=5:attack=8:release=250[d];[d][v]amix=inputs=2:duration=first:normalize=0,volume=2dB,alimiter=limit=0.85:level=false[o]" -map 0:v -map "[o]" -c:v copy -c:a aac -b:a 192k -ar 48000 -movflags +faststart "$3.mp4"
