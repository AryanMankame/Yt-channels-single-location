cd "$(dirname "$0")/.."; . sim/cams.sh
for k in A C E_ F D; do ./build/room2 1280 720 200 290 12 build/$k.f32 ${!k} && python3 sim/prep.py build/$k.f32 $k; rm -f build/$k.f32; date; done
for k in A C; do IR=1 ./build/room2 1920 1080 100 60 12 build/IR$k.f32 ${!k}; done; echo ALLDONE
