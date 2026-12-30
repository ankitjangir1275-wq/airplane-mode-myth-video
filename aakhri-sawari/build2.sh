#!/usr/bin/env bash
# Rebuild Part 2. Usage: npm install && ./build2.sh [output.mp4]   (voice2/*.mp3 are the ElevenLabs takes)
set -euo pipefail
cd "$(dirname "$0")"
out=${1:-aakhri-sawari-part2.mp4}
[ -f models/operator_head.bin ] || python3 model.py   # needs numpy scipy scikit-image
[ -f models/guddi_std_body.bin ] || python3 model2.py
python3 story2.py
npm run -s build2
python3 audio2.py
mkdir -p seg2; PART=2 node render.js full      # delete seg2/ first if the picture changed
ls seg2/*.mp4 | sed "s/.*/file '&'/" > l2.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i l2.txt -i mix2.wav -vf hqdn3d=1.5:1.5:3:3 -c:v libx264 -b:v 3400k -maxrate 7000k -bufsize 14000k -preset fast -pix_fmt yuv420p -af "loudnorm=I=-14:TP=-2:LRA=11,aresample=48000" -c:a aac -b:a 192k -movflags +faststart -shortest "$out"
