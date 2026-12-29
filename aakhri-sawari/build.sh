#!/usr/bin/env bash
# Rebuild the look test. Usage: npm install && ./build.sh [output.mp4]
set -euo pipefail
cd "$(dirname "$0")"
out=${1:-aakhri-sawari-look.mp4}
python3 model.py   # needs numpy scipy scikit-image
npm run -s build
python3 audio.py
node render.js full
printf "file part%d.mp4\n" 0 1 2 3 > l.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i l.txt -i mix.wav -c:v libx264 -crf 20 -preset fast -pix_fmt yuv420p -af "loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000" -c:a aac -b:a 256k -movflags +faststart -t 25 "$out"
