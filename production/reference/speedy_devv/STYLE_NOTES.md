# Reference format: speedy (@speedy_devv)

Three Shorts the user wants to use as a visual-format reference (the user says these were also generated with Claude):

| ID | Title |
|---|---|
| Ue5vXRvg2RY | What's the exact order to build a gaming PC? |
| jkjoj7Sc_4M | Who's making the mistake: China sinking AI servers under the sea, or America walking away? |
| 3hBdG3OO-YY | Do you really own the GPU you paid for? |

**Evidence so far:** each Short's preview frame plus 3 YouTube auto-captured stills (about 25/50/75%). No motion, audio or pacing yet. Gemini analyses go in `<id>.md` beside this file when they succeed (Gemini was overloaded on 2026-12-19).

## What the stills show
- **One hero object per scene**, as a glossy, slightly stylised 3D product render filling the frame: a motherboard with a CPU cooler, an exploded PC build, a PC case from the back, an offshore platform with an underwater cutaway (sky above, sea below), a pod on the seabed, a satellite server rack in space, an NVIDIA GPU and chip module.
- **Backgrounds and lighting change with the topic** (dark studio with a wooden desk, sky and sea, space); a consistent look within one video.
- **Mascot:** a cartoon boy (red t-shirt, green wraparound sunglasses) in the bottom centre or right, cropped at the waist, at roughly 25–30% of the frame height. His pose changes with the narration beat: pointing up, facepalm, shrug, holding a stopwatch, holding a padlock. He works as the viewer's stand-in and reaction.
- **Captions:** top-centre, at about 17–23% of the frame height, one or two lines, bold geometric sans (Inter-like), white with a soft shadow. Karaoke style: words already spoken are grey, the current word is bright white and bold.
- **Keyword highlight:** the key word gets a thin rectangle with small square corner handles, like an object selected in Figma or Canva ("closed", "space.", "40-minute"). Small icons appear inline before key words (a padlock before "closed").
- **In-scene labels:** UI-style chips attached to the object, such as a "✅ bIsGeForce" checkbox chip with a leader line, a "SHA-256 5269a23f…6f4b" plate on the chip, "40 min" with a small unit, a dark "classic mistake" tag. A stopwatch icon for time.

## For our version (keep the format, not the identity)
- **Create our own mascot.** Don't copy this character's design (red t-shirt, green glasses). Same role, different person: a distinctive outfit, colour and accessory tied to Learn Things Fast (for example a lab coat, or an astronaut patch, in the channel colours). Copying a creator's character would be imitation, not a format.
- **What fits our data:** objects that move constantly, labels arriving on the narration, captions synced word by word, a reacting character. **What to watch:** the scenes are image-led, which is the area where our AI-cinematic Shorts flopped. The difference is that here every beat adds a label, a highlight or a pose change, while ours held still for 6–10 seconds. Keep the "something new every 1–2 seconds" rule.
- **Open question:** how speedy made the renders (AI image generation, real 3D, or Claude-written 3D code) and animated them. Ask the user what they know.

## Full analysis (Gemini app, 2026-12-19, all three Shorts)
Lengths: PC build 1:09, undersea servers 2:25, GPU driver 1:33. Each ends on a "follow for more" call to action; two end on a promo card for the creator's paid guide ("FULL VISUAL", getkeyframes.com, comment "FOLDER"). None loops back to the start.

**Structure:** a hook statement plus a moving 3D hero in the first 2s → "let's open one up" style explanation → numbers and comparisons → the catch → a closing line. Example: the PC build is a sequence of 8 steps, each one a shot of a part seating itself.

**3D:** mostly real 3D renders with independent part motion: exploded views that separate or assemble, parts dropping or sliding into place, cutaways, camera orbits and push-ins. These are mixed with 2D UI cards (GitHub repo, terminal, code, star counters, profile cards). The tool used isn't visible.
**Shots:** 4–9s on average (2–3s minimum, 10–18s for long sequences), but something new lands every 1–3s (a caption beat, highlight box, label, chart value or pose).
**Transitions:** mostly hard cuts; some 0.1–0.3s zoom, whip or match cuts.
**Captions:** centred, 10–28% from the top; bold geometric sans at about 4–6% of the frame height; 2–4 word chunks; the active word white (#FFFFFF), upcoming words dimmed (#9AA0A6).
**Key-word box:** a thin blue (#3B82F6) rectangle with square corner handles that snaps onto nouns and numbers. Inline emoji or icons appear occasionally (gamepad, lock, pickaxe, satellite, money bag).
**Mascot:** bottom centre or right, 22–30% of the frame height. **Absent at the start** (enters at 5–13s). Pose changes every 2–5s by quick cut or pop (pointing, shrug, thumbs up, facepalm, holding props), with a subtle idle bob.
**Labels:** hairline leader lines with a small anchor dot; mono or sans pill tags ("01 Motherboard", "36 m", "7%", "bIsGeForce") on a dark chip (#111827, semi-transparent); green pass (#22C55E) and red block (#EF4444) badges; accents cyan #38BDF8 and amber #F59E0B. They pop or draw in on the beat.
**Data devices:** counters (6/855, 6,425 stars), 3D bar charts (+27%, x8), cost blocks (7% vs 60%), grids (100 pods, 3 lit), maps with pins.
**Voice:** male, neutral North American, fast (about 160–185 words per minute), confident and conversational.
**Sound:** a quiet electronic music bed; UI pops and clicks on labels and highlights, whooshes on part motion and cuts, chimes and thuds on reveals.

## Gap analysis against our engine
| Need | Have? | Plan |
|---|---|---|
| Kinetic captions, the selection box, label chips, counters, 2D UI cards | Partly (draw2d kit) | Build as engine components, which is easy |
| Exploded or assembling 3D parts, cutaways, orbits | Limited (the painter's renderer suits simple shapes only) | Add **Three.js** for hero scenes: real depth, lighting and independent parts; model parts procedurally or from free low-poly assets |
| Mascot with pose cuts | No | Design **our own** character: a set of pose PNGs (generated once, consistent), with cut/pop and idle-bob animation |
| Fast voice with word timings | Yes (ElevenLabs with timestamps, tested) | Get the channel voice ID |
| Sound effects on events | No | A small SFX library; events in the storyboard trigger sounds in the ffmpeg mix |
