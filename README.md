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

## Game

`game/` is a browser game based on the airplane mode short: tap red phones into Airplane Mode before the pilot's headphone buzz fills up, and answer what the tower said. No build step; run `cd game && python3 -m http.server` and open the address it prints. `game/art.js` holds drawing code copied from `scene.html`; rules, speeds and texts are in `game/game.js`.

## Brand

The channel name is "The What If Show": use `logo/` and `banner/`. `brand/` holds an unused Dimaagzilla concept.

## Drift Island

`drift/` is a 3D open world drifting game (three.js r147, included in `drift/lib/`). No build step; run `cd drift && python3 -m http.server` and open the address it prints. Files, in the order the page loads them:

- `gfx.js`: the renderer (volumetric clouds, HDR sky light, PBR materials, soft shadows, road and car reflections, particles, edge smoothing, one colour grade, raindrops on the lens, Gerstner sea, wind, falling leaves)
- `photos.js`: brick, plaster, concrete and soil textures from Poly Haven (CC0)
- `models.js`: touring car, trees, grass and city buildings made by other people, simplified and packed. Makers and licences are in `model-credits.txt`; keep their credit in the pause menu, and do not share the car on its own
- `world.js`: the island: ground, every road, railway, trees, lamps
- `town.js`: village, railway crossings, race track, stunt park, airport, harbour
- `lake.js`: the lake village and the shallow crossing
- `city.js`: city blocks, shops, traffic lights, wind turbines
- `cars.js`: the nine cars with their numbers (speed, weight, grip, price), garage options, and the traffic models
- `garage.js`: the workshop the garage menu shows
- `people.js`: walking people from Microsoft Rocketbox (MIT, see `people-license.txt`)
- `life.js`: traffic loops and people on foot
- `load.jpg`: picture on the first loading screen, taken from the game itself
- `pops.js`: exhaust crackles cut from "BMW M3 Competition with Fi Exhaust" by [FiExhaust](https://www.youtube.com/watch?v=kUIorGHpeVg) (via Wikimedia Commons, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), edited); keep the credit in the pause menu
- `game.js`: driving, missions (`JOBS`), races, garage, map, sound, controls
