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
`K` = this folder. Needs node + Playwright Chromium, ffmpeg, `npm i three`, `pip install kokoro-onnx soundfile numpy praat-parselmouth`, and the Kokoro model and voice `.bin` files (Apache-2.0; also bundled inside the npm package `expo-kokoro` under `build/`: unpack it with `npm pack`, do not install it).

1. **Script**: `story.json`, one entry per beat; `after` is the silence that follows, `mood` is how the line is acted. About 150 words a minute: 130 words = 1 min, 3000 words = 20 min.
2. **Voice**: `python K/scripts/tts.py story.json OUT --model kokoro-quantized.onnx --voices DIR` writes `voice.wav`, `timing.json`, `captions.srt`. See Acting below; `--flat` turns acting off.
3. **Scenes**: `story.js` exports `film(timing)`, returning `sets`, `shots`, `duration`. Time shots from line ids (`A('dog', -.4)`), never typed-in seconds, so a changed script re-times itself. Put the file inside this folder; the renderer only serves files from here. Copy `example/story.js` (comedy, 54 s) `ember/story.js` (survival drama, 2 min 40 s) or, for anything long, `wick/` (see Long stories).
4. **Review stills**: `node K/scripts/render.mjs story.js OUT/timing.json STILLS --three node_modules/three --stills` gives one frame per shot in seconds. Repeat with `--frac .02` (first frames) and `--frac .4` (mid-move). Look at them all before rendering. It also prints any shot under half a second.
5. **Picture**: same command without `--stills`, into OUT. About 3-4 min of work per minute of film at 1080p on 4 cores. Run nothing heavy beside it.
6. **Sound**: `cues.json` ties effects and music moods to line ids; `python K/scripts/mix.py OUT cues.json` writes `final.mp4` at -14 LUFS.
7. **Thumbnail**: a shot placed after the end (`at: 999`), rendered with `--stills 1000`.

## Acting (emotion in the voice)
The narrator stays `am_michael`; each mood keeps his timbre, borrows another speaker's rhythm, then reshapes melody, pace, breath, grit and loudness.
- Moods: story, warm, playful, excited, tense, urgent, grave, cold, sad, hush, whisper, awe, angry, hopeful. Any setting can be overridden on one line (`"mood": "sad", "speed": 0.9`).
- Change mood when the situation changes, not on every line. Contrast is what reads as emotion: a hush after an urgent line beats two loud ones.
- Whisper and hush cost clarity. Keep those lines short, with plain words.
- Nobody can hear the result from here: check numbers (pitch range, pace, speech recognition against `--flat`), then ask the person to listen.

## Long stories in parts
`wick/` is a full story in five parts (about 11 min). Each part has `partN.json` (script), `partN.js` (shots) and `cuesN.json` (sound); `world.js` holds the sets, props and a shorthand that keeps a shot to one line.
- Outline all parts before writing any. Each part has its own question, its own main place and a last line that changes the situation. End on that line, then a title card.
- Plant early, pay late, and list the plants: here the two blinks, the spare match, the "a flame can't be split" rule, the upside-down bucket, and the six unnamed lanterns.
- Keep a continuity list (who is alive, who holds what, time of day) and check it against the lantern row shown on screen.
- `studio(T, title)` gives `S(name, start, set, camera, who, act, extras)`, `card` (flat drawings), `end` and `thumb`. `who` names everyone in shot; anybody not named is hidden. `o(target, angle, from, to, height, fov)` is the camera. `F` holds faces and `Q` poses by name.
- Work in a line: direct part N+1 while part N renders from a copied snapshot of this folder, so edits cannot leak into a running render. Mix after the picture is done.
- Deliver each part when it is ready, then join them: re-encode nothing, `ffmpeg -f concat -c copy` works because all parts share one format.

## Props and people in the engine
`Character` takes `coat, fur, scarf, skirt, stache, hatC` and the styles `braids`, `tophat`. Also `run(t)` and `walk(t)` poses, `Flame`, `Lantern`, `Match`, `glow`. Push a held prop into `character.up` to keep it hanging straight down.

## Borrowing a genre without copying
Keep the genre's engine (chosen by lot, last one standing, a friend you must fight). Replace everything recognisable: names, world, selection ritual, weapons, hero's reason for going, villain, ending. In `ember/`, the prize is fire, the lot is a match that lights, lives are lanterns, and the twist is that a flame can be shared. Keep deaths off screen: a lantern goes out and a bell tolls.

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
- Cast lists: never reuse a face from a group that dies in a later crowd. Give each group its own palette.
- Give an object shown for its meaning (the relit match) at least 0.8 s, by adding silence with `after`.
- Anything a shot moves or hides (a tilted lantern, a hidden prop) stays that way for later shots unless the set's `reset` puts it back. Stills taken one at a time will not show this; stills taken in order will.
- Warm light on green or blue skin turns it yellow. Keep the lamp weak and check the face still reads as that person.
- Thumbnails: freeze blinking, keep the key object above the words, and check held props touch the hands.
- On-screen text goes bottom-left, clear of blackboards and faces.

## Before publishing
YouTube's paid programme excludes mass-produced, near-identical videos, and animated stories with little variation are a named risk. Vary premise, sets and structure per episode. Disclosure of altered or synthetic media is for realistic content; check the current policy page each time.
