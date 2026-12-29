cd "$(dirname "$0")/.."
VT="2.86 2.35 3.05 2.86 0.62 1.15 62"; VE="0.35 2.45 4.30 2.55 0.75 1.2 76"
export TALL=1
./build/room2 720 1280 130 290 12 build/TT.f32 $VT >/dev/null && python3 sim/prep.py build/TT.f32 TT; rm -f build/TT.f32
./build/room2 720 1280 130 290 12 build/TE.f32 $VE >/dev/null && python3 sim/prep.py build/TE.f32 TE; rm -f build/TE.f32
echo SIMS
