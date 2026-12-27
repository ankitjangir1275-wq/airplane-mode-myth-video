#!/usr/bin/env bash
# Rebuild the video. Usage: ./build.sh [output.mp4]
set -euo pipefail
cd "$(dirname "$0")"
out=${1:-airplane-mode-short.mp4}
python3 audio.py          # voice + music + SFX -> mix.wav
node render.js full       # 1002 frames -> part0..3.mp4
printf "file part%d.mp4\n" 0 1 2 3 > l.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i l.txt -i mix.wav -c:v copy \
  -af "volume=5.6dB,aresample=176400,alimiter=limit=0.74:level=0:latency=1,aresample=48000" \
  -c:a aac -b:a 256k -movflags +faststart -t 33.4 "$out"
