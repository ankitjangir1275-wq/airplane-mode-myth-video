#!/usr/bin/env bash
# Rebuild Part 1. Usage: npm install && ./build.sh [output.mp4]   (voice/*.mp3 are the ElevenLabs takes)
set -euo pipefail
cd "$(dirname "$0")"
out=${1:-aakhri-sawari-part1.mp4}
[ -f models/operator_head.bin ] || python3 model.py   # needs numpy scipy scikit-image
python3 story.py
npm run -s build
python3 audio.py
node render.js full        # delete seg/ first if the picture changed
ls seg/*.mp4 | sed "s/.*/file '&'/" > l.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i l.txt -i mix.wav -c:v libx264 -crf 21 -preset fast -pix_fmt yuv420p -af "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000" -c:a aac -b:a 192k -movflags +faststart -shortest "$out"
