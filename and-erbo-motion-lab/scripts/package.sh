#!/usr/bin/env bash
# Builds ONE delivery archive, dist/and-erbo-motion-lab-v1-full.zip, verifies it and writes checksums.
# Contents: code, docs, fonts, website preview, every delivered film/cover/poster/keyframe/motion study,
# storyboards, contact sheets, boards, logo-study GIF, and the soundtracks as lossless FLAC.
# Left out (regenerable) to stay under the 400 MiB single-file transfer limit:
#   node_modules, renders/masters (CRF-10 intermediates), previews/keyframes, hero/hook GIFs, WAV copies.
set -euo pipefail
cd "$(dirname "$0")/.."
NAME=and-erbo-motion-lab
OUT=dist/$NAME-v1-full.zip
LIMIT=$((400 * 1024 * 1024))
mkdir -p dist
rm -f dist/*.zip dist/SHA256SUMS.txt

# lossless FLAC copies of the soundtracks, verified sample-identical to the WAVs
for w in assets/audio/*.wav; do
  f="${w%.wav}.flac"
  ffmpeg -v error -y -i "$w" -c:a flac -compression_level 12 "$f"
  [ "$(ffmpeg -v error -i "$w" -f s32le - | sha256sum)" = "$(ffmpeg -v error -i "$f" -f s32le - | sha256sum)" ] \
    || { echo "FLAC mismatch: $f"; exit 1; }
done

cd ..
# text, code, fonts, audio: deflate
zip -qr -X "$NAME/$OUT" "$NAME" \
  -x "$NAME/node_modules/*" "$NAME/renders/*" "$NAME/previews/*" "$NAME/dist/*" "$NAME/assets/audio/*.wav" \
     "$NAME/integration/website-preview/media/*.mp4" "$NAME/integration/website-preview/media/*.webm"
# media is already compressed: store
zip -qr -X -0 "$NAME/$OUT" "$NAME/renders" \
  "$NAME/previews/storyboards" "$NAME/previews/contact-sheets" "$NAME/previews/boards" \
  "$NAME/previews/gifs/logo-animation-study.gif" \
  -x "$NAME/renders/masters/*"
cd "$NAME"

unzip -tq "$OUT"
SIZE=$(stat -c %s "$OUT")
printf '%s: %.1f MiB, %s files\n' "$OUT" "$(echo "$SIZE/1048576" | bc -l)" "$(unzip -Z1 "$OUT" | grep -vc '/$')"
[ "$SIZE" -le "$LIMIT" ] || echo "WARNING: archive exceeds 400 MiB transfer limit"
( cd dist && sha256sum ./*.zip $(ls ./*.pdf 2>/dev/null) > SHA256SUMS.txt && cat SHA256SUMS.txt )
