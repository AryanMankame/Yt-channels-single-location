#!/bin/bash
# usage: small.sh in.mp4 out.mp4 [megabytes, default 9.3]
# Claude in Chrome can attach at most 10 MB per upload, so this makes a copy that fits. Two-pass, same size and frame rate.
set -e; MB=${3:-9.3}; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$1")
V=$(awk "BEGIN{printf \"%d\", ($MB*8000/$D-165)*.985}") # kbps left for the picture after 160k audio
ffmpeg -v error -y -i "$1" -c:v libx264 -preset slow -b:v ${V}k -pass 1 -passlogfile "$T/p" -an -f null /dev/null
ffmpeg -v error -y -i "$1" -c:v libx264 -preset slow -b:v ${V}k -maxrate $((V*3))k -bufsize $((V*6))k -pass 2 -passlogfile "$T/p" -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart "$2"
S=$(stat -c%s "$2" 2>/dev/null || stat -f%z "$2"); echo "$2: $((S/1000)) kB at ${V} kbps"; [ "$S" -lt 9900000 ] || { echo "TOO BIG for the extension"; exit 1; }
