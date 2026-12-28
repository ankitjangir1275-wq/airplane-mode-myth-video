#!/bin/sh
# Put the three source clips in clips/ first (see README.md).
set -e
cd "$(dirname "$0")"
python3 audio.py &
python3 edit.py video.mp4; wait
ffmpeg -v error -y -i video.mp4 -i mix.wav -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 256k -shortest -movflags +faststart car-edit.mp4
rm -f video.mp4 mix.wav
