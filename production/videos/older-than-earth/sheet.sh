# usage: sheet.sh <video> <start> <step seconds> <count> <columns> <out.jpg>   a strip of frames, to check movement
ffmpeg -loglevel error -y -ss $2 -i "$1" -vf "fps=1/$3:round=up,scale=${W:-640}:-1,tile=${5}x$(( ($4 + $5 - 1) / $5 ))" -frames:v 1 -q:v 3 "$6"
