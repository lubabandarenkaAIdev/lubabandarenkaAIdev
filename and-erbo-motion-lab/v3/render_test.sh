#!/usr/bin/env bash
# Render one V3 realism benchmark test to a PNG sequence, then assemble an MP4 and pull keyframes.
#
#   v3/render_test.sh test01_silk                       # cloud preview: 960x540, 32 spp (CPU)
#   RES=1920x1080 SPP=160 GPU=1 v3/render_test.sh test01_silk   # full quality on a local GPU
#   FRAMES=1-120 v3/render_test.sh test03_lines         # partial range
#   FPS=60 v3/render_test.sh test01_silk                # 60 fps variant (re-bakes simulations)
#
# BLENDER: path to a Blender 5.x binary; if unset, uses the bpy module in $PY (pip install bpy).
set -euo pipefail
cd "$(dirname "$0")/.."
T=${1:?test name, e.g. test01_silk}
RES=${RES:-960x540}
SPP=${SPP:-32}
FPS=${FPS:-30}
TAG=${TAG:-${RES}_${SPP}spp_${FPS}fps}
OUT=renders/v3/tests/$T/$TAG
mkdir -p "$OUT"
ARGS=(--out "$OUT/f_" --res "$RES" --samples "$SPP")
[ -n "${FRAMES:-}" ] && ARGS+=(--frames "$FRAMES")
[ "${GPU:-0}" = 1 ] && ARGS+=(--gpu)
[ "$FPS" != 30 ] && ARGS+=(--fps "$FPS" --rebuild)
[ "${REBUILD:-0}" = 1 ] && ARGS+=(--rebuild)
# resume: a frame cut off by a restart is unreadable — remove it so it is rendered again
for f in $(ls -t "$OUT"/f_*.png 2>/dev/null | head -2); do
  "${PY:-/home/user/blender-env/bin/python}" -c "import sys;from PIL import Image;Image.open(sys.argv[1]).load()" "$f" 2>/dev/null || rm -f "$f"
done
s=$(date +%s)
if [ -n "${BLENDER:-}" ]; then
  "$BLENDER" -b -P "v3/blender/$T.py" -- "${ARGS[@]}" >> "$OUT/render.log" 2>&1
else
  "${PY:-/home/user/blender-env/bin/python}" "v3/blender/$T.py" "${ARGS[@]}" >> "$OUT/render.log" 2>&1
fi
echo "render $T: $(( $(date +%s) - s ))s" | tee -a "$OUT/render.log"
# MP4: H.264 High, 4:2:0, CRF 16, BT.709 tags; frames are display-referred (AgX) 16-bit PNG
ffmpeg -y -loglevel error -framerate "$FPS" -pattern_type glob -i "$OUT/f_*.png" \
  -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -profile:v high \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart "$OUT/$T.mp4"
# keyframes: first, 1/3, 2/3, last
mapfile -t F < <(ls "$OUT"/f_*.png)
n=${#F[@]}
mkdir -p "$OUT/keyframes"
for i in 0 $((n / 3)) $((2 * n / 3)) $((n - 1)); do
  cp "${F[$i]}" "$OUT/keyframes/"
done
echo "done: $OUT/$T.mp4 ($n frames)"
