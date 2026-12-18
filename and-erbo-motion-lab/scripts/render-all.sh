#!/usr/bin/env bash
# Renders every silent master. ~15 min on 4 CPU cores with software WebGL.
# usage: scripts/render-all.sh [CompId ...]   (no args = all)
set -euo pipefail
cd "$(dirname "$0")/.."
declare -A JOBS=(
  [HeroDesktop]=hero-desktop  [HeroMobile]=hero-mobile
  [Reel]=reel  [TikTok]=tiktok  [TikTokHookA]=tiktok-hook-a  [TikTokHookB]=tiktok-hook-b
  [Behance]=behance  [Showcase]=showcase
  [StudyA-Material]=study-a-material  [StudyB-Typography]=study-b-typography
  [StudyC-Identity]=study-c-identity  [LogoStudy]=logo-animation-study
)
ORDER=(HeroDesktop HeroMobile Reel TikTok TikTokHookA TikTokHookB Showcase Behance StudyA-Material StudyB-Typography StudyC-Identity LogoStudy)
[ $# -gt 0 ] && ORDER=("$@")
mkdir -p renders/masters
for c in "${ORDER[@]}"; do
  echo "== $c"
  start=$(date +%s)
  scripts/render-video.sh "$c" "renders/masters/${JOBS[$c]}-master.mp4"
  echo "   done in $(( $(date +%s) - start ))s"
done
