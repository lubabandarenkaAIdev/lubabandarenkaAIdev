#!/usr/bin/env bash
# Builds the delivery archives in dist/ and verifies them.
#   and-erbo-motion-lab-source.zip   code, docs, fonts, audio, timelines, website preview (no node_modules, no renders)
#   and-erbo-motion-lab-renders.zip  every delivered film, cover, poster, keyframe and preview (no CRF-10 masters)
# A single "full" zip would be ~400 MB, so the brief's split variant is used.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p dist
rm -f dist/*.zip
NAME=and-erbo-motion-lab
( cd .. && zip -qr -X "$NAME/dist/$NAME-source.zip" "$NAME" \
    -x "$NAME/node_modules/*" "$NAME/renders/*" "$NAME/previews/*" "$NAME/dist/*" \
       "$NAME/integration/website-preview/media/*.mp4" "$NAME/integration/website-preview/media/*.webm" )
# renders: videos are already compressed, store them (-0) to save time
( cd .. && zip -qr -X -0 "$NAME/dist/$NAME-renders.zip" "$NAME/renders" "$NAME/previews" -x "$NAME/renders/masters/*" )
for z in dist/*.zip; do
  unzip -tq "$z"
  printf '%s  %s files  %s\n' "$(du -h "$z" | cut -f1)" "$(unzip -Z1 "$z" | wc -l)" "$z"
done
( cd dist && sha256sum *.zip > SHA256SUMS.txt && cat SHA256SUMS.txt )
