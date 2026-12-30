#!/usr/bin/env bash
# (4K is capped at 15.5 Mbit/s so the file stays under GitHub's 100 MB limit)
# 4K master + 1080p copy. Needs: npm install (three, esbuild, playwright), python3 with numpy, ffmpeg.
set -e; cd "$(dirname "$0")"
python3 prep.py; ./mk.sh; node render.js steps; python3 audio.py
node render.js full ${1:-4}
for f in seg/*.mp4; do echo "file '$PWD/$f'"; done > seg/list.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i seg/list.txt -i mix.wav -c:v libx264 -crf 18 -preset veryfast -maxrate 15.5M -bufsize 31M -pix_fmt yuv420p -af "volume=4dB,aresample=176400,alimiter=limit=0.60:level=0:latency=1,aresample=48000" -c:a aac -b:a 256k -frames:v 1148 -movflags +faststart highway-trap-4k.mp4
ffmpeg -y -loglevel error -i highway-trap-4k.mp4 -vf scale=1080:-2:flags=lanczos -c:v libx264 -crf 19 -preset medium -pix_fmt yuv420p -c:a copy -movflags +faststart highway-trap-1080.mp4
