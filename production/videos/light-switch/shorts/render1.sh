cd "$(dirname "$0")/.."
V1="2.86 2.35 3.05 2.86 0.62 1.15 62"; V2="1.75 1.45 4.45 2.62 1.05 0.6 74"; V3="2.35 1.42 1.35 2.86 0.80 0.80 58"
IR=1 ./build/room2 1080 1920 70 60 12 build/IRt1.f32 $V1; IR=1 ./build/room2 1080 1920 60 60 12 build/IRt3.f32 $V3; IR=1 ./build/room2 1080 1920 40 60 12 build/IRt2.f32 $V2
./build/room2 1080 1920 90 52 12 build/T1.f32 $V1; echo ONE
python3 blend/mug.py tall 2>&1 | grep Saved; echo MUG
./build/room2 720 1280 150 290 12 build/T2.f32 $V2; echo ALLT
