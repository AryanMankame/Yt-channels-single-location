# Build brief: Your Body Is Older Than the Earth
The channel's first real long-form test. Read `SCRIPT.md` here first, then this page, then `VIDEO_PRODUCTION_GUIDE.md` and `.claude/skills/director/SKILL.md`.

**Title (the user's choice):** Your Body Is Older Than the Earth
**Format:** 1920x1080, 30 fps, about 6 to 7 minutes, voice plus sound effects only (no music).
**Big idea:** time runs backwards through the viewer's body. The oldest thing in you is held back until part 8.
**Voice:** 9 clips, part1 to part9, from `SCRIPT-gemini-tts.txt`. Either the user attaches them, or, if `GEMINI_API_KEY` is set in this environment, make them with `production/tools/gemini_voice.py` (works with the real key, 2026-12-25). Final voice: **Rasalgethi, style D** (`audio/VOICE-STYLES.md`); all 9 parts are made, timings in `audio/part-timings.txt`. Send the user the audio and wait for their OK before building. Never ask him to paste the key in chat. Match their loudness, trim silence at the ends, join them in order as audio/narration.wav with about 0.6 s between parts, then take all timings from that file. For captions use `SCRIPT.md`.

**Replaced on 2026-12-26 by Rasalgethi (line above); `parts.json`, `words.json` and the current scene times still belong to the OLD voice, so realign before building.** Old status (2026-12-25): the user approved the Sadaltager voiceover **for now** ("I may later change but keep this for now"). It is one file, 7:22.6, -16.6 LUFS: `audio/narration_Sadaltager.mp3`, with `audio/parts.json` (start and end of each part) and `audio/words.json` (start and end of every word). `assemble.sh` makes the WAV it needs. If the voice changes: `gemini_voice.py ... --only N`, `join_voice.py`, then `align_words.py`; captions follow by themselves, but scene times in `scenes.json` and inside the scenes must be moved to the new word times.

## CURRENT BUILD (2026-12-26, the user's decision; replaces the 3D "director" build below)
The user called the detailed 3D build overkill and chose the **gold / heaviest-atom Shorts look** in 16:9, with the final Rasalgethi voice (he listened to all of it and said OK). Everything is in `flat/`:
- `kit.js` = the shared look (captions at the top with a blue box on key words, pill labels, element cards, red crosses, body, bones, blood). `partN.js` = the shots, label texts and sound cues of one part. All times are seconds inside the part.
- Test frames: from `production/`, `node tools/render.js videos/older-than-earth/flat --w 1920 --h 1080 --part 1 --stills 1.9,4.2` (about a second each). Whole part with sound: `bash flat/make.sh 1` (about 80 seconds) gives `flat/out/part1.mp4`. Only the sound: `SOUND=1 bash flat/make.sh 1`.
- **Pace (the user, 2026-12-26: the first version was "too fast", cuts "pretty quick", "overwhelming"):** keep a picture 5 seconds or longer, let one long take carry several sentences, melt between pictures (0.8 s), one label at a time in the same place, no popping text, slow camera. About 6 pictures in 38 s.
- `pace.py` makes the calm voice track: 0.93 speed, 0.8 s between sentences, 1.35 s between paragraphs, 1.7 s between parts (`audio/paced.wav`, rebuilt when missing; `audio/paced.json` = word times). Whole film: 7:35. Shots and sounds take their times from the words with `at('phrase', n)`.
- `audio/parts.json` and `audio/words.json` are redone for Rasalgethi. "And" at 8.73 was corrected by hand (the tool said 8.38), so check the first word after each pause.
- A new part needs only a new `partN.js`. Don't reuse the old scene times (`scenes.json`, `captions.txt`, `overlay.html`, `src/1*.js`, `src/2*.js`): they belong to the old voice and look.
- All 9 parts are built (2026-12-26). `props.js` = shared objects (body dots, Earth, stars, bursts, animals from `models/`, CC0). `bash flat/test.sh 4 "1,3.5"` = quick test sheet. `bash flat/join.sh` joins the 9 parts.
- Lessons: coloured dots turn white when blue ones or the blue shell sit behind them, so dim the rest to almost black; keep effects out of words (15 dB or more under the voice, `voice_gap.py`); part 9 has a 6 s quiet tail with an empty right side for the end screen.

## The kit (built with part 1, reuse it for every part)
- `src/common.js`: glowing glass body (`HUMAN`), bones, blood vessels and heart, the body in pieces, real Earth that can melt (`PLANET`), rocks (`RUBBLE`), sky, specks, flares. **Blue = you, orange = the young hot Earth, white-gold = the oldest thing** (never named before part 8).
- `scenes.json` lists the scenes of each part and when they start. `captions.txt` holds the caption lines, typed by hand, checked against the voice.
- One scene: `stills.sh 1a 0,2.4,5` (look at `build/check_1a.jpg`), then `render.sh "1a:5 1b:5"` (three at once), then `assemble.sh 1` gives `out/part1.mp4`.
- Measured: about 1.5 to 2.5 seconds per frame, so about 15 minutes of rendering for a 34-second part with three at once. Give a scene `burst` (see the director's `reference/film.md`) wherever specks fly fast.
- Before sending a part: `check.sh N`, and look at a frame strip (`sheet.sh`). `mix_check.py` finds every word again in the finished mix (93 of 93 in part 1), a good test when nobody can listen.
- The user got a lighter copy to watch on a phone: `ffmpeg -i out/part1.mp4 -c:v libx264 -crf 22 -maxrate 9M -bufsize 18M -c:a copy out/part1_preview.mp4`.
- `words.json` was corrected by hand once: "Before" at 19.92 (the tool starts it 0.16 s early).

## The device that holds it together
A small **time clock** at the top left, always moving backwards: TODAY > 66 MILLION YEARS AGO > 4.5 BILLION > 4.6 BILLION > BEFORE THE SUN (parts 4 to 7: no exact date, nobody knows it) > 13.8 BILLION. In part 9 it returns to TODAY.
A faint **human outline** returns between parts and fills in: breath, skin, bones and blood, neck, then water lights the whole body.

## Scenes
Change the picture or the camera at least every 4 to 6 seconds. One directed scene can carry two beats with a camera move, so aim for about 40 scenes, not 60.

| Part | What we see | Reuse |
|---|---|---|
| 1 Opening | Frame 0: a glowing human outline in front of a half-formed molten Earth, with the question on screen: "What's the oldest thing inside you?" Bones and blood light up and are crossed out; a breath drifts away. Clock starts to spin back. | earth-hot-inside s1, s2 |
| 2 Lunch | Baby scale, plate of food, bread turning to grain, rain, soil; giant dinosaur silhouette; molten Earth gathering rocks | iron-blood s7; earth-hot-inside s2 |
| 3 Cloud | Vast cold cloud, faint outline of a person as specks inside it; cloud flattens; the Sun lights; crumbs become Earth | iron-blood s6 |
| 4 Breath | Lungs glow; giant star opens in layers; collapse; explosion; "about 73% of your weight" fills the outline | iron-blood s2, s3 |
| 5 Skin | Hand; a small star swells red and sheds layers; white dwarf left behind | iron-blood s4 (start) |
| 6 Blood and bones | White dwarf pulls gas from its neighbour and explodes; iron into blood cells, calcium into teeth; the outline is nearly full | iron-blood s4, s8 |
| 7 Neck | Neck close-up; tiny speck of iodine on a spoon; two neutron stars spiral, hit, ripples spread | earth-hot-inside s4 |
| 8 Water | Glass of water; clock races past the last star, then the first; hot glow; hydrogen centres; "13.8 billion years" | new, the hero moment of the film |
| 9 Ending | One breath leaves the body as glowing hydrogen and drifts into air, rain, sea and a leaf (pays off the breath in part 1). Then stillness on "ancient, on a young one". | iron-blood s7 |

**Tested 2026-12-25:** iron-blood s2 and s4 and earth-hot-inside s4 render correctly at `size: [1920, 1080]` with no other change. The big star is cropped top and bottom, so raise the camera's `wide`.

## On screen
- Word-synced captions near the bottom, smaller than in Shorts (about 48 to 54px at 1920 wide). Labels 40px or more, because many people watch on phones.
- "Conceptual illustration, not to scale" on the space scenes.
- Middle (about the end of part 6): silent "Subscribe for the next one", 3 seconds.
- **Last 15 to 20 seconds:** keep the right side calm and empty for YouTube's end screen.

## Facts: never overstate these
- It is the **atoms** that are old, not the living body. The script says "the pieces you're made of".
- Nobody can date your oxygen, carbon, calcium or iron exactly. Only say they are older than the Sun.
- 73% by weight from exploding massive stars, 16.5% dying low-mass stars, 9.5% Big Bang (Chandra, chandra.harvard.edu/chemistry). Oxygen about 65%, carbon 18%.
- Iodine: neutron star crashes are ONE possible source. The 2017 crash is an example, not our source.
- Hydrogen: the centres of the atoms formed in the first minutes, whole atoms much later.
- Earth about 4.54 billion years, Sun about 4.6, universe about 13.8. 13.8 / 4.54 = 3.04.

## How to build it
1. The old `render.sh` and `stills.sh` have a fixed path, `/home/user/Yt-channels-single-location`. Use the real repo path. In the cloud, set `CHROME=/opt/pw-browsers/chromium`.
2. Get exact timings from the audio first (`ffmpeg silencedetect`, -35 dB, 0.18 s). Never guess timings and fix them later.
3. **Build part 1 only, render it, send it to the user and wait for his OK.** It sets the look for everything.
4. Then one part at a time: stills first, fix, render, commit the source, move on. Render at most 3 scenes at once.
5. Join each part with `assemble.sh N` (captions and one effects-only track included). Check the voice with `voice_gap.py --part <folder> <start> <length> build/sfxN.wav`: at least 15 dB above the effects.
6. Check: nothing still for more than 2 seconds, no black frames, captions match the voice, all facts above.
7. Send the MP4 to the user straight away. Rendered videos aren't in git and are lost when the container resets.
8. Then give the upload pack (title, description with sources and chapters, tags, 16:9 thumbnail prompt, pinned comment, end screen settings).

**Thumbnail idea (the user makes it in Gemini):** a glowing human shape standing in front of a young molten Earth, text "YOU WERE HERE FIRST".

**Success:** 60%+ still watching at 0:30, 30%+ average watched, a better subscriber rate than the Shorts.

## Afterwards: three Shorts, each with its own hook and vertical scenes
How old are you really? (part 8) / The star that died twice to make your blood (part 6) / What's hiding in your neck that a normal star can't make? (part 7)

## Revision 2 (the user, 2026-12-26)
New opening, replaces part 1 (about 22 s): "Breathe out. / Something just left your body that's older than the Earth. / And there's a lot more of it still inside you. / You'd think it came from the Earth, like everything you eat. But the Earth wasn't even here yet. / So what's the oldest thing inside you? / To find it, we have to run time backwards, past stars that had to die to make you."
Picture: a face breathing out, gold specks leave the mouth, follow one speck back in time while the Earth disappears behind it.
Music map (parts): 1 tension · 2 calm · 3 tension · 4 calm, then tension up to the explosion · 5 calm · 6 tension, stop dead before "twice" · 7 tension to the crash, calm after · 8 silence at "no stars at all", then awe · 9 warm. At least 15 dB under the voice, dip while it speaks, short silences before big moments.

**Music (done 2026-12-27):** `python3 -I flat/music.py out/..._FULL.mp4 MUSICDIR OUT`. Tracks from the YouTube Audio Library, no attribution needed, not in git: A Swans In Flight, B There's nowhere to run, C The Infinity of Space, D Hopeful Freedom. The film times, track seconds and fades are in `CUE`. B hits at 30.5 s after a short silence: put that on an explosion. Words sit about 16 dB above the music.
**Bug fixed:** `join.sh` lost a little sound at every seam (0.4 s by the end), so the voice ran ahead of the picture. After every join, compare the voice of each part with the joined film.

**New voice without new pictures (2026-12-27):** `python3 refit.py LIB MAP OUTDIR` finds the words in the new clips and lays each phrase on its old caption at natural speed; then `python3 -I flat/music.py out/..._FULL.mp4 MUSICDIR OUT OUTDIR` mixes voice, effects and music from scratch (never on top of the old voice) with a true-peak limiter. ffmpeg's `alimiter` let peaks through; don't use it as the last step.

**Shorts from the film (2026-12-27):** same kit, vertical (`index.html?part=s1`, `kit.VERT`). `python3 short_voice.py LIB CLIP s1 TEXT` (word times, cuts the breath at the start and pauses over 0.4 s), scenes in `flat/parts1.js`, test with `flat/test_short.sh s1 "0.5,3"`, build with `flat/make_short.sh s1` (2 minutes; SOUND=1 = sound only). Captions sit at y 400, so heads must start below y 480.
