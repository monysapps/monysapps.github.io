---
name: what-if-video
description: Make long-form or short animated "What If You..." story videos in the style of YouTube channels like Kokishin and Niko - second-person narration over cartoon-shaded 3D scenes. Use when asked to write, animate, narrate, or thumbnail a what-if story, or to start another episode.
---

# "What If You..." story videos

Everything is made from code: script -> voice -> 3D scenes -> sound -> mp4. Work with original characters and stories. Learn from the reference channels' structure; do not copy their characters, scripts or thumbnails.

## What the format is
Read from public channel pages, chapter lists, descriptions, thumbnails and three sampled frames per video (January 2027). The videos themselves could not be played, so their pacing, voice and music are NOT verified here.

| | Kokishin | Niko |
|---|---|---|
| Typical length | about 20 min | about 20 min (11-20 min a month earlier) |
| Upload pace | nearly daily | nearly daily |
| In-video look | Low-poly 3D, black ball heads, white rim line, letterboxed | Cel-shaded 3D made to read as 2D; white ball-head lead among human-shaped people |
| Thumbnail | Painted cartoon, 2-4 word line of dialogue, white + yellow | Painted cartoon, usually no words, one violent contrast |
| Growth tool | "Full Movie" compilations | Numbered parts, then a "Full story" cut |

**Premise.** "What If You [hidden status] [humiliating situation]?" The gap between what you are and how you are treated is the engine. Biggest hits were about abandonment and regret ("Stopped Saving a World That Hated You", 3.4M) rather than power alone.

**Structure** (chapters run 30-90 s; 12-28 per video)
1. 0:00 Open inside the worst moment. No intro, no logo.
2. Rewind: one relationship the viewer will care about.
3. State the rule of the world, and its cost, in one line.
4. Escalate. Every chapter ends on a changed situation, and is named after an object or moment ("Four Seconds", "The Signature"), never "Part 3".
5. Midpoint: the viewer learns something the hero does not know, or the reverse.
6. The people who threw you away need you.
7. Resolve the relationship, not the fight. Last image repeats the first with a new meaning.

**Voice.** Second person, present tense, short sentences. Use exact numbers and objects (94 percent, eleven seconds, a burger). Plant an object early and pay it off. End the description with a question for the comments.

## Make one
`K` = this folder. Needs node + Playwright Chromium, ffmpeg, `npm i three`, `pip install kokoro-onnx soundfile numpy`, and the Kokoro model and voice `.bin` files (Apache-2.0; also bundled inside the npm package `expo-kokoro` under `build/`: unpack it with `npm pack`, do not install it).

1. **Script**: `story.json`, one entry per beat; `after` is the silence that follows. About 150 words a minute: 130 words = 1 min, 3000 words = 20 min.
2. **Voice**: `python K/scripts/tts.py story.json OUT --model kokoro-quantized.onnx --voices DIR` writes `voice.wav`, `timing.json`, `captions.srt`.
3. **Scenes**: `story.js` exports `film(timing)`, returning `sets`, `shots`, `duration`. Time shots from line ids (`A('dog', -.4)`), never typed-in seconds, so a changed script re-times itself. Put the file inside this folder; the renderer only serves files from here. Copy `example/story.js`.
4. **Review stills**: `node K/scripts/render.mjs story.js OUT/timing.json STILLS --three node_modules/three --stills` gives one frame per shot in seconds. Then pass times (`--stills 0.05,9.6`) for the FIRST frame and mid-move frames. Look at them all before rendering.
5. **Picture**: same command without `--stills`, into OUT. About 2 min of work per minute of film at 1080p on 4 cores.
6. **Sound**: `cues.json` ties effects and music moods to line ids; `python K/scripts/mix.py OUT cues.json DURATION` writes `final.mp4` at -14 LUFS.
7. **Thumbnail**: a shot placed after the end (`at: 99`), rendered with `--stills 100`.

## Directing rules that worked
- Change shot every 1.5-3 s; hold longer only for dread or grief. Push the camera slowly in every shot.
- Order: wide to place us, close-up to feel, insert for the object that matters.
- Act with eyes first, then head, then body, 0.1-0.3 s apart. Small pupils = fear, big pupils = innocence, half lids = smug.
- Cut the music before a scare. Silence makes the knock land.
- Carry consequences forward (the snow stays).
- Give the lead one silhouette detail that can return as a story clue.

## Traps already hit
- Big heads hide raised arms: use a negative `out` and `reachL/R` above 1.
- A foreground head can swallow the camera at the start of a push-in. Always check t=0.05.
- Blending two poses: `mix()` fills missing values from the resting pose, so leave values out rather than writing zeros.
- Sun from behind leaves hat-brim faces dark; lights sit front-left or front-right.
- On-screen text goes bottom-left, clear of blackboards and faces.

## Before publishing
YouTube's paid programme excludes mass-produced, near-identical videos, and animated stories with little variation are a named risk. Vary premise, sets and structure per episode. Disclosure of altered or synthetic media is for realistic content; check the current policy page each time.
