cd "$(dirname "$0")/.."; while ! grep -q BLENDS build/t3.log; do sleep 4; done
for w in earth neptune house; do python3 blend/space.py $w 2>&1 | grep -E "Saved|Error|WINDOW"; done; echo SPACED
