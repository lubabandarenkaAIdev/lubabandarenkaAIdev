#!/usr/bin/env bash
# Assemble film01 "The Art of Becoming" from its PNG frames: H.264 (BT.709), original studio audio (behance.flac,
# synthesised in-house) trimmed to the film with a 2 s fade-out; plus a silent loop version for the website hero.
set -euo pipefail
cd "$(dirname "$0")/.."
F=${F:-renders/v3/films/film01_becoming/960x540_32spp_30fps}
O=renders/v3/films/film01_becoming
n=$(ls "$F"/f_*.png | wc -l); [ "$n" -eq 600 ] || { echo "only $n/600 frames"; exit 1; }
V="-c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart"
ffmpeg -y -v error -framerate 30 -i "$F/f_%04d.png" -i assets/audio/behance.flac \
  -af "atrim=0:20,afade=t=in:d=0.5,afade=t=out:st=18:d=2" $V -c:a aac -b:a 192k -shortest "$O/and-erbo-the-art-of-becoming-${SUF:-960x540}.mp4"
ffmpeg -y -v error -framerate 30 -i "$F/f_%04d.png" $V -an "$O/and-erbo-the-art-of-becoming-${SUF:-960x540}-silent.mp4"
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames:format=duration -of compact "$O/and-erbo-the-art-of-becoming-${SUF:-960x540}.mp4"
