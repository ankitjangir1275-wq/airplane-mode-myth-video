# airplane-mode-myth-video

Hinglish animated short (1080x1920, 30 fps, 33.4 s, seamless loop): does a plane crash if you don't turn on Airplane Mode?

**Finished video:** [`airplane-mode-short.mp4`](airplane-mode-short.mp4)

## Files

| File | What it is |
|---|---|
| `scene.html` | All artwork, animation, scene timings (`SC`) and word-synced captions (`CAP`), drawn on a canvas |
| `render.js` | Renders frames with Playwright/Chromium |
| `audio.py` | Synthesizes the music and sound effects, and mixes them with the voice |
| `voice.mp3` | Hindi voiceover (ElevenLabs, model `eleven_v4`, library voice "Abhinav - Hindi Storyteller") |
| `fonts/` | Lilita One, SIL Open Font License (`fonts/OFL.txt`) |
| `build.sh` | Runs everything and writes the MP4 |

## Build

Needs Node with `playwright` (and its Chromium), Python 3 with `numpy`, and `ffmpeg`.

```sh
./build.sh                                # full video
node render.js test 0,5.2,20.3            # still frames at those seconds, in t/
```

If you replace `voice.mp3`, update the word times in `CAP` and the scene times in `SC` (`scene.html`), and the effect times in `audio.py`.

## Voice licence

The voiceover was made on a free ElevenLabs plan. Check their terms on commercial use and attribution before monetizing the video.

## Videos

- `airplane-mode-short.mp4`: source in the repo root.
- `plane-door/plane-door-short.mp4`: "Udte plane ka darwaza khol diya toh?", source in `plane-door/`. Build with `cd plane-door && ./build.sh`.
- `wow-signal/wow-signal-short.mp4`: "Space se aaya 72 second ka signal kisne bheja?". Build with `cd wow-signal && ./build.sh`.
- `lift-jump/lift-jump-short.mp4`: "JUMP vs NO JUMP", a sample in a dark stick-figure split-screen style with no voiceover. Build with `cd lift-jump && ./build.sh`.
- `car-edit/car-edit.mp4`: 15 s day-to-night car edit cut from real footage (1080x1920, 60 fps). The raw clips are not in the repo: put them in `car-edit/clips/` as `day-sedan.mp4`, `day-suv.mp4` and `night-city.mp4`, then run `cd car-edit && ./build.sh` (also needs `opencv-python-headless` and `pillow`). Cuts are in `S` in `edit.py`; the original music is in `audio.py`.
- `defender-edit/defender-edit.mp4`: 12 s dark cinematic car edit (1080x1920, 60 fps), cut to a 120 BPM track (`music.mp3`, generated with ElevenLabs). The raw clip is not in the repo: put it at `defender-edit/clips/defender.mp4`, then run `cd defender-edit && ./build.sh` (same Python packages as `car-edit`). Shots are in `S` in `edit.py`; `prep.py` tracks the car, blurs the plate and stacks real frames for the close-ups; `fuse.py` cleans the moving footage.
- `porsche-edit/`: 26 s Porsche edit (1080x1920, 30 fps) that follows a reference reel cut for cut. Code only; the clips, song, logo and video are not in the repo. `logo_track.npy` holds the logo movement measured from the reference.
- `chandravilas-promo/`: 31 s vertical restaurant promo with a Gujarati song and sung-word captions. Put the clips in `clips/`, then run `node text.js` and `python3 edit.py chandravilas-promo.mp4`.
- `ahmedabad-fun/`: 26 s vertical "Amdavad ma moj padi gai" reel, cut to its own song, with the title standing behind the person at the drop. Needs the photos and clips in `clips/`; run `mask.py` (cut-outs), `node text.js`, then `python3 edit.py ahmedabad-fun.mp4`. `short.py` makes the 14 s version that opens on the AMDAVAD shot and loops.
- `stadium/`: 26 s Hindi party-song reel about the Narendra Modi Stadium, Ahmedabad (`prep.py`, `node text.js`, then `edit.py out.mp4`; the source clip is not in the repo)
- `night-cars/`: 13 s car reel cut to a reference edit (parallax whips, wheel match cuts, cinema strip). Put your own media in `night-cars/clips/`, run `select_shots.py`, then `edit.py`. For the red Mercedes reel run `fuse_live.py`, then `mercedes.py`. For the green Mini reel run `fuse_live.py 105446 live_mini.npy 68`, then `mini.py`. Media is not in the repo. `cyber_prep.py` and `cyberster.py` make the black and white MG Cyberster reel from one clip.
- `defender-photo-reel/`: 16 s Land Rover Defender reel from Wikimedia Commons photos, where each photo opens through a headlight, wheel or screen. Run `cut.py`, `prep.py`, then `reel.py`. Photo credits are in `CREDITS.md`.
- `new-year/`: 18 s "2026 to 2027" New Year reel with its own Hindi song. Uses the clips of `ahmedabad-fun/`, `night-cars/` and `stadium/`; run `node text.js`, then `python3 edit.py new-year-2027.mp4`.
- `gta-poster/`: 16 s "AMDAVAD" reel drawn like a game poster from the clips of `ahmedabad-fun/` and `night-cars/`. Run `grab.py`, `mask.py isnet.onnx`, `look.py`, `node text.js`, then `python3 edit.py gta-amdavad.mp4`. No sound; cuts sit on 120 BPM.
- `new-year-story/`: 14 s New Year 2027 wish for an Instagram or WhatsApp story, from the clips of `ahmedabad-fun/`. Run `node text.js`, then `python3 edit.py new-year-wish-story.mp4`. No sound.
- `new-year-song/`: 17 s New Year 2027 reel with English titles, cut to the song in the user's own clip. Photos and clips go in `src/` (not in git). Run `node text.js`, then `python3 edit.py new-year-2027-reel.mp4` (add `story` for the 14.9 s story cut, `long` for the 22.5 s cut with more photos).

## Brand

The channel name is "The What If Show": use `logo/` and `banner/`. `brand/` holds an unused Dimaagzilla concept.
