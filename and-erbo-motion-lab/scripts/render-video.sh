#!/usr/bin/env bash
# Render one composition to a silent high-quality master (H.264 CRF 10, yuv420p, BT.709).
# usage: scripts/render-video.sh <CompositionId> <out.mp4> [extra remotion args]
set -euo pipefail
cd "$(dirname "$0")/.."
COMP="$1"; OUT="$2"; shift 2
BROWSER_ARGS=()
if [ -n "${REMOTION_BROWSER:-}" ]; then BROWSER_ARGS=(--browser-executable="$REMOTION_BROWSER"); fi
npx remotion render src/index.ts "$COMP" "$OUT" \
  --codec=h264 --crf=10 --pixel-format=yuv420p --color-space=bt709 \
  --gl=swiftshader --concurrency="${CONCURRENCY:-4}" --muted --log=error "${BROWSER_ARGS[@]}" "$@"
