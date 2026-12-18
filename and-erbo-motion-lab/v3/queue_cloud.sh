#!/usr/bin/env bash
# Restart-safe render queue for the cloud previews. Each job: <test> <tag> <rebuild 0|1>.
# State lives in renders/v3/queue/: <test>.<tag>.started (rebuild already done) and .done. Re-running the script after
# a container restart skips finished jobs and resumes the current one from its last complete frame.
set -uo pipefail
cd "$(dirname "$0")/.."
Q=renders/v3/queue
mkdir -p "$Q"
job() {  # test, revision tag, rebuild-on-first-start
  local T=$1 R=$2 RB=$3 D=renders/v3/tests/$1/960x540_32spp_30fps
  [ -e "$Q/$T.$R.done" ] && return 0
  if [ ! -e "$Q/$T.$R.started" ]; then
    # keep the previous revision: move a finished run aside under its old tag
    if [ -e "$D/$T.mp4" ]; then mv "$D" "renders/v3/tests/$T/$(cat "$Q/$T.lasttag" 2>/dev/null || echo prev)_960x540_32spp_30fps"; fi
    echo "START $T $R (rebuild=$RB) $(date +%T)"
    touch "$Q/$T.$R.started"; echo "$R" > "$Q/$T.lasttag"
    REBUILD=$RB v3/render_test.sh "$T" 2>&1 | tail -2
  else
    echo "RESUME $T $R $(date +%T)"
    v3/render_test.sh "$T" 2>&1 | tail -2
  fi
  [ -e "$D/$T.mp4" ] && [ "$(ls "$D"/f_*.png | wc -l)" -ge 150 ] && touch "$Q/$T.$R.done"
}
job test02_paper r2 0
job test01_silk r5 0
job test05_transition r3 1
job test06_editorial r3 1
echo "QUEUE DONE $(date +%T)"
