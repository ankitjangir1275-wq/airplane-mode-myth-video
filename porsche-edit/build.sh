#!/bin/sh
# Needs clips/porsche.mp4, clips/reference.mp4 (cuts and song) and clips/logo.png (crest on white). About 1.1 GB free disk while it runs.
set -e
cd "$(dirname "$0")"
python3 prep.py
python3 edit.py porsche-edit.mp4
rm -f src.npy mask.npz
