# Video style guide

Write the script first with [SCRIPT-SYSTEM.md](SCRIPT-SYSTEM.md).

Every new short for the channel uses the same look, captions, characters, animation and sound as `airplane-mode-short.mp4`.

- **Format:** 1080x1920, 30 fps, about 30-40 s. The script ends mid-sentence into the hook, and the last frame matches the first.
- **Art:** flat 2D cartoon on canvas. Outline `#1d1b3a`; yellow `#ffcf33`, red `#ff4d4d`, green `#35c98a`, teal `#22b8c7`, cream `#fff4dc`; sunburst backgrounds.
- **Characters:** reuse `face()`, `pilot()`, `phone()`, `minime()` in `scene.html`: big eyes, thick brows, simple mouths, sweat drops. Key objects get faces.
- **Editing:** a new shot every 3-4 s, 0.3 s slide transitions, `pop()` for graphics, shake on dramatic beats.
- **Captions:** Roman Hinglish, uppercase Lilita One, white with thick outline, 1-4 words at a time, current word yellow (red for key words), centred at y=1500.
- **Voice:** ElevenLabs `eleven_v4`, "Abhinav - Hindi Storyteller" (`CN4msnMKzFPXMXxNFGVA`), text in Devanagari, one take. Its word timings drive `CAP` and `SC`.
- **Sound:** `audio.py`: 16-bar looping music bed ducked under the voice, whoosh on each cut, pops on graphics, topic effects. About -14 LUFS.

## Family Shorts in inked 3D

- **Cast** (`burn-first-aid-3d/people.js`, `CAST`): Papa, Mummy, Chintu (son), Pinky (daughter). Keep the same faces, clothes and voices every time.
- **Look:** matte 3D, thin dark ink lines, one soft light/shadow step, night kitchen light, low or tilted cameras. No gloss. Master in 2160x3840.
- **Emotion:** `face({smile,sad,brow,wide,open,lid,tears,sweat,...})`; push it hard, one clear feeling per shot.
- **Captions:** Nunito 900, `Name: ` in the speaker's colour, current word yellow. Question card top left with wrong answers struck out, counter top right.
- **Voices (ElevenLabs):** Papa `KJoVndFL5L6d6P19lOUk`, Mummy `bbVWMUlw1NDnUfF7QeBO`, Chintu `e7ZLhtmSbbkWc2nP51X6`, Pinky `nUX4UWK0Tf1qh5zvFZWR`, narrator `CN4msnMKzFPXMXxNFGVA`.

- **Movement:** whole bodies walk, run, grab, pull and crouch (`act()` and `go()` in `gas-leak/shots.js`). Nobody just stands and talks.
- **Colour:** old gold film grade (`gas-leak/end.js`), warm highlights, dark green-blue shadows, light grain.
- **Sound:** one sound for every visible action (`gas-leak/audio.py`). Footsteps come from the animation (`node render.js steps`). Music follows the mood: horror, comedy, action, silence.
- **Dadi** (`gas-leak/people.js`), voice `wSMP2ehaozb5I36yi8vg`. LPG or 108 operator voice `diwmCoikrXSjiTKbIHz9`.
- **Ending:** suspense sound and a slow fade to black, not a loop. No ending text, no Part 2. See SCRIPT-SYSTEM.md.

## New video

1. Put it in its own folder with copies of `scene.html`, `render.js`, `audio.py`, `build.sh` and the font.
2. Generate the voice, then set the duration (`D` in `scene.html` and `audio.py`, the frame count `N` in `render.js`, `-t` in `build.sh`).
3. Update `CAP` and `SC`, write the new scenes, and place the effects.
4. Check stills with `node render.js test <seconds>`, compare the first and last frames, then run `./build.sh`.

## Opening hook text and human movement

- Hook text: two very short lines, about five words in all. The situation in white, the question in yellow under it, both with a thick dark outline. The main character's frightened face sits large right below it in the first frame.
- Walking and running use the gait in `gas-leak/shots.js` (`act`, `stride`): heel kicks up behind, knee drives forward, both feet leave the ground in a run, 3 to 5 steps a second, and the planted foot moves at body speed so it does not slide. A saree keeps the heel low.
- Before a full render, run `node run.js '[["PAPA",1],["PINKY",1]]'` in `gas-leak/` and look at the side view.
