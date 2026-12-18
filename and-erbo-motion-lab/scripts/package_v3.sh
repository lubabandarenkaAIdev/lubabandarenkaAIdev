#!/usr/bin/env bash
# Builds the V3 archive, dist/and-erbo-motion-lab-v3.zip: project source (V1–V3 code, docs, fonts),
# the V3 .blend scenes, the film01 MP4s (16:9, 9:16, silent, preview) with contact sheet, every finished V3 benchmark MP4 with its keyframes and render log, and previews/v3.
# Left out (regenerable or already delivered): frame sequences, node_modules, V1/V2 renders and archives.
set -euo pipefail
cd "$(dirname "$0")/.."
NAME=and-erbo-motion-lab
OUT=dist/$NAME-v3.zip
LIMIT=$((400 * 1024 * 1024))
rm -f "$OUT"
cd ..
zip -qr -X "$NAME/$OUT" "$NAME" \
  -x "$NAME/node_modules/*" "$NAME/renders/*" "$NAME/previews/*" "$NAME/dist/*" "$NAME/assets/audio/*.wav" \
     "$NAME/integration/website-preview/media/*" "$NAME/scripts/__pycache__/*" "$NAME/.git/*" "$NAME/v3/scenes/*.blend1"
for mp4 in "$NAME"/renders/v3/tests/*/*/*.mp4; do
  d=$(dirname "$mp4")
  zip -q -X -0 "$NAME/$OUT" "$mp4" "$d/render.log" "$d"/keyframes/*.png
done
zip -qr -X -0 "$NAME/$OUT" "$NAME/previews/v3" "$NAME/renders/v3/showreel/and-erbo-v3-showreel-preview-960x540.mp4"
zip -q -X -0 "$NAME/$OUT" "$NAME"/renders/v3/films/film01_becoming/*.mp4 "$NAME"/renders/v3/films/film01_becoming/contact_sheet*.jpg
zip -q -X "$NAME/$OUT" "$NAME/dist/$NAME-v3-report-ru.pdf" "$NAME/dist/$NAME-film01-report-ru.pdf"
cd "$NAME"
unzip -tq "$OUT"
SIZE=$(stat -c %s "$OUT")
printf '%s: %.1f MiB, %s files\n' "$OUT" "$(echo "$SIZE/1048576" | bc -l)" "$(unzip -Z1 "$OUT" | grep -vc '/$')"
[ "$SIZE" -le "$LIMIT" ] || echo "WARNING: archive exceeds 400 MiB transfer limit"
( cd dist && sha256sum "$NAME-v3.zip" "$NAME-v3-report-ru.pdf" "$NAME-film01-report-ru.pdf" > SHA256SUMS-v3.txt )
