#!/bin/bash
# usage: upload_kit.sh <out.zip> <NN-slug>...     e.g. upload_kit.sh /tmp/puzzles-7-11.zip 07-fake-coin 08-haunted-hotel
# One zip for the upload skill: per video a folder NN-slug with video.mp4 (under 10 MB), pack.md and, if it exists, cover.png.
set -e; cd "$(dirname "$0")/../videos"; Z=$(realpath -m "$1"); shift; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; K="$T/$(basename "$Z" .zip)"
for x in "$@"; do s=${x#*-}; mkdir -p "$K/$x"; ../tools/small.sh "$s/$s.mp4" "$K/$x/video.mp4"; cp "$s/upload.md" "$K/$x/pack.md"
  if [ -f "$s/thumbnail_9x16.png" ]; then cp "$s/thumbnail_9x16.png" "$K/$x/cover.png"; else echo "  no cover yet for $s"; fi; done
rm -f "$Z"; (cd "$T" && python3 -m zipfile -c "$Z" "$(basename "$K")"); ls -la "$Z"
