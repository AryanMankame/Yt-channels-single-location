#!/usr/bin/env bash
# Renders the still pictures of every place into src/shell/stills. They are the
# first thing on screen while the 3D world loads, and the whole picture for
# anyone who can't or doesn't want to run it. Run after changing how the world looks.
#   npx vite --config tools/studio/vite.config.ts &   then   bash tools/studio/stills.sh [place]
# The frame sizes, and where things stand in them, are also in src/world/still.ts: the live world starts from these pictures.
set -euo pipefail
cd "$(dirname "$0")/../.."
work=$(mktemp -d)
out=src/shell/stills
mkdir -p "$out"

declare -A hours=([night]=22.5 [dawn]=6.4 [day]=12 [dusk]=19)
shots=()
only=${1:-}
for sky in night dawn day dusk; do shots+=("sanctuary $sky"); done
for place in training observatory arena archive; do for sky in night day; do shots+=("$place $sky"); done; done

for shot in "${shots[@]}"; do
  read -r place sky <<<"$shot"
  [[ -n $only && $only != "$place" ]] && continue
  q="hour=${hours[$sky]}&place=$place&mode=idle&quality=high"
  echo "$place-$sky-tall:540x1170@2:$q"
  echo "$place-$sky-wide:960x600@2:$q"
done | SETTLE=1500 xargs -P 3 -n 4 node tools/studio/shoot.mjs "$work" | grep -E "ms|FAILED"

python3 - "$work" "$out" <<'PY'
import pathlib, sys
from PIL import Image
work, out = map(pathlib.Path, sys.argv[1:])
total = 0
for f in sorted(work.glob("*.png")):
    to = out / f"{f.stem}.webp"
    Image.open(f).convert("RGB").save(to, "WEBP", quality=74, method=6)
    total += to.stat().st_size
print(len(list(out.glob("*.webp"))), "stills,", total // 1024, "KB")
PY
rm -rf "$work"
