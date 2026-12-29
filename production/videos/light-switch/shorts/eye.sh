cd "$(dirname "$0")/.."; while ! grep -q SPACED build/t4.log; do sleep 4; done; python3 blend/eye.py 2>&1 | grep -E "Saved|Error"; echo EYED
