cd "$(dirname "$0")/.."; while ! grep -q SIMS build/t2.log; do sleep 5; done
python3 blend/legs.py tall 2>&1 | grep -E "TALLGRAIN|Saved|Error"; python3 blend/fridge.py 2>&1 | grep -E "Saved|Error"; echo BLENDS
