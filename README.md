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
- `snake-bite/snake-bite-short.mp4`: "Saanp ne kaata: zeher choosoge ya hospital?", a family story with five voices (`voice/`). Build with `cd snake-bite && ./build.sh`.
- `burn-first-aid/burn-first-aid-short.mp4`: "Haath jal gaya: toothpaste ya paani?", 2D version with the full family: Papa, Mummy, Chintu and Pinky (`voice/`). Build with `cd burn-first-aid && ./build.sh`.
- `burn-first-aid-3d/burn-3d-4k.mp4` (2160x3840) and `burn-3d-1080.mp4`: the same story in inked 3D with the family. Build with `cd burn-first-aid-3d && npm install && ./build.sh` (reuses the word timings in `burn-first-aid/`).
- `gas-leak/gas-leak-4k.mp4` (2160x3840) and `gas-leak-1080.mp4`: "Gas leak: Dadi kahan hai?", Part 1, the family in inked 3D with full-body movement and a sound for every action; ends on a cliffhanger with Dadi. `shots.js` holds the shots, `set.js` the kitchen, `end.js` the cards and film grade, `timeline.json` the dialogue. Build with `cd gas-leak && npm install && ./build.sh`.
- `highway-trap/highway-trap-4k.mp4` (2160x3840) and `highway-trap-1080.mp4`: "Aadmi gira hai, rukoge?", the family in a taxi at night, a fake accident and a driver who is part of it; 38 s, and the last shot runs into the first so it replays without a seam. `warp.json` maps story time to the finished cut. `shots.js` holds the shots, `set.js` the taxi and road, `end.js` the cards and film grade, `audio.py` the sound, `timeline.json` the dialogue. Build with `cd highway-trap && npm install && ./build.sh`.
- `papa-bahar/papa-bahar-4k.mp4` (2160x3840) and `papa-bahar-1080.mp4`: "Papa bahar hain, khologe?", a stranger at the door plays an AI copy of Papa's voice; 38 s, and the last shot (the store-room door) runs into the first frame. `set.js` holds the hall, porch and passage around one shared door, `shots.js` the shots, `audio.py` all the sound. Build with `cd papa-bahar && npm install && ./build.sh`.
- `papa-so-gaye/papa-so-gaye-4k.mp4` (2160x3840) and `papa-so-gaye-1080.mp4`: "Papa so gaye, bachoge?", Papa falls asleep at the wheel on a hill road; 38 s, and the calm second half turns out to be his dream, so the last shot runs into the first frame (the dashboard clock stays at 2:47). `set.js` holds the family car, hill road, valley, truck and dhaba, `shots.js` the shots, `audio.py` all the sound. Build with `cd papa-so-gaye && npm install && ./build.sh` (numpy and ffmpeg needed). Script, title and caption are in `script.md`.
- `aakhri-sawari/aakhri-sawari-part1.mp4`: "Aakhri Sawari, Part 1", a 3.5 minute 16:9 story in realistic 3D with five voices (`voice/`), story questions top left and live counters top right. `story.py` holds the dialogue timeline, `scene.js` the shots. Build with `cd aakhri-sawari && pip install numpy scipy scikit-image && npm install && ./build.sh`. `aakhri-sawari-look.mp4` is the first look test.
- `aakhri-sawari/aakhri-sawari-part2.mp4`: "Aakhri Sawari, Part 2", the roadside CPR, 3:43, with eight voices (`voice2/`). `story2.py` holds the dialogue timeline, `scene2.js` the shots (it reuses the people, taxi and city from `scene.js` through `gen2.js`), `audio2.py` the sound. Build with `./build2.sh`.
- `taxi-3d/taxi-3d-sample.mp4`: 25 s 16:9 look test for a long 3D story, "Aakhri Sawari" (three.js, no voices yet). Build with `cd taxi-3d && npm install && ./build.sh`.
- `lift-jump/lift-jump-short.mp4`: "JUMP vs NO JUMP", a sample in a dark stick-figure split-screen style with no voiceover. Build with `cd lift-jump && ./build.sh`.

## Brand

The channel name is "The What If Show": use `logo/` and `banner/`. `brand/` holds an unused Dimaagzilla concept. `banner/samjho-studio-*` and `banner/samjho-lab-*` are the same banner with two proposed new channel names. `logo/samjho-studio-logo*` is the matching name logo, drawn by `logo/samjho.js`. `banner/samjho-studio-dark-*` (from `banner/dark.js`) is the dark banner the user asked for last.
