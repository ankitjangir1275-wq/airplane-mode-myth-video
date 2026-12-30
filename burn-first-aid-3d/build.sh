#!/usr/bin/env bash
# (4K is capped at 19 Mbit/s so the file stays under GitHub's 100 MB limit)
# 4K master + 1080p copy. Needs: npm install (three, esbuild, playwright), python3 with numpy, ffmpeg.
set -e; cd "$(dirname "$0")"
python3 prep.py; python3 audio.py
npx esbuild scene.js --bundle --outfile=scene.bundle.js --log-level=error
node render.js full ${1:-4}
for f in seg/*.mp4; do echo "file '$PWD/$f'"; done > seg/list.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i seg/list.txt -i mix.wav -c:v libx264 -crf 18 -preset veryfast -maxrate 19M -bufsize 38M -pix_fmt yuv420p -af "volume=5.6dB,aresample=176400,alimiter=limit=0.74:level=0:latency=1,aresample=48000" -c:a aac -b:a 256k -t 36 -movflags +faststart burn-3d-4k.mp4
ffmpeg -y -loglevel error -i burn-3d-4k.mp4 -vf scale=1080:-2:flags=lanczos -c:v libx264 -crf 19 -preset medium -pix_fmt yuv420p -c:a copy -movflags +faststart burn-3d-1080.mp4
