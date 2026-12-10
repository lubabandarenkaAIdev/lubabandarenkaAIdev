#!/usr/bin/env bash
# Builds ONE V2 delivery archive, dist/and-erbo-motion-lab-v2-full.zip, verifies it and writes checksums.
# Contents: the whole project source (V1 + V2 code, docs, fonts, website preview), every V2 film / cover /
# poster / keyframe (renders/v2), the V2 review boards (previews/v2) and the soundtracks as lossless FLAC.
# V1 films are not repeated here: they are in the V1 archive (and-erbo-motion-lab-v1-full.zip), unchanged.
# Left out (regenerable): node_modules, renders/masters (CRF-10 intermediates), WAV copies.
set -euo pipefail
cd "$(dirname "$0")/.."
NAME=and-erbo-motion-lab
OUT=dist/$NAME-v2-full.zip
LIMIT=$((400 * 1024 * 1024))
mkdir -p dist
rm -f "$OUT"

for w in assets/audio/*.wav; do
  f="${w%.wav}.flac"
  [ -f "$f" ] || ffmpeg -v error -y -i "$w" -c:a flac -compression_level 12 "$f"
  [ "$(ffmpeg -v error -i "$w" -f s32le - | sha256sum)" = "$(ffmpeg -v error -i "$f" -f s32le - | sha256sum)" ] \
    || { echo "FLAC mismatch: $f"; exit 1; }
done

cd ..
zip -qr -X "$NAME/$OUT" "$NAME" \
  -x "$NAME/node_modules/*" "$NAME/renders/*" "$NAME/previews/*" "$NAME/dist/*" "$NAME/assets/audio/*.wav" \
     "$NAME/integration/website-preview/media/*" "$NAME/scripts/__pycache__/*" "$NAME/.git/*"
zip -qr -X -0 "$NAME/$OUT" "$NAME/renders/v2" "$NAME/previews/v2"
cd "$NAME"

unzip -tq "$OUT"
SIZE=$(stat -c %s "$OUT")
printf '%s: %.1f MiB, %s files\n' "$OUT" "$(echo "$SIZE/1048576" | bc -l)" "$(unzip -Z1 "$OUT" | grep -vc '/$')"
[ "$SIZE" -le "$LIMIT" ] || echo "WARNING: archive exceeds 400 MiB transfer limit"
