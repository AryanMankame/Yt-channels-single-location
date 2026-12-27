# Video Production Guide: Learn Things Fast

The production knowledge base for the channel's faceless explainer Shorts and Reels. Read this before starting any new video. Update it whenever a production teaches something new.

- **What we make:** English explainers on astronomy, physics, technology and engineering. Mainly 45–90s vertical Shorts and Reels (9:16), with some longer YouTube explainers.
- **What wins (channel data, see `coach/channel.md`):** every hit (Bitcoin 1.7K, Neutron Stars 1.3K, B-2 1.2K, Telescope 1K) is a How/Why/What question explained with **programmatic motion graphics that change every 1–2 seconds**. Both Shorts made from AI-generated cinematic images flopped (104 and 49 views). This guide exists to make the winning style fast to produce.
- **Coaching rules** (hooks, titles, topics) live in `coach/playbook.md`. This guide covers *how to build* the video.

---

## 1. What the previous projects do (studied 2026-12-19)

Files studied: **B-2 documentary, Phase 5 prototype** (scenes 1, 3, 4, 5, 7; complete file) and **"How does a telescope see galaxies billions of light-years away?"** (the paste was cut off partway through, at the `earth()` helper, so its scenes, timeline and export code were not seen). The brief mentioned 3–4 files; only these two arrived.

### 1.1 Architecture
- **One self-contained HTML file per video.** No libraries, no build step, no external assets. Everything is drawn with **Canvas 2D** at **1920×1080, 30 fps**.
- **Every frame is a pure function of time.** `renderFrame(t)` finds the scene for `t`, calls `scene.draw(localTime)`, then draws overlays. There is no mutable animation state, so any frame can be rendered in any order. This is the most important property: it makes scrubbing, frame-exact export and parallel rendering possible.
- **The timeline is a data array:** `SCENES = [{ n, name, dur, draw, nar }]`. Start times are summed from durations.
- **Exposed control API:** `window.seek(t)`, `window.DURATION`, `window.FPS`, `window.SCENES`, plus URL parameters `?render=1` (hide the UI, fixed canvas size), `?t=` (start time) and `?subs=1`.
- **Preview UI:** play/pause, scrubber, scene jump buttons, frame-stepping with the arrow keys, subtitles toggle, fullscreen.

### 1.2 Animation technique
- **Timing primitives:** `clamp`, `lerp`, smoothstep `sm`, and **`seg(t, a, b)`**, an eased 0→1 ramp between times a and b. Nearly every animation is `seg(...)` windows multiplied together, e.g. fade in, hold, fade out: `seg(t,1.3,1.7) * (1 - seg(t,5.4,6))`.
- **Draw-on strokes:** `partial(points, k)` strokes a polyline up to fraction k of its length and returns the head point. It's used for outlines drawing themselves and for travelling rays.
- **Glow:** `glowStroke()` uses `shadowBlur` in the stroke colour; `ray()` draws a faint full trail plus a bright glowing head.
- **Physically correct diagrams:** `refl(d, n)` mirrors a direction about a surface normal, so radar rays really bounce off the fin, the corner and the curved surface at the right angles. Planform maths (33° sweep, sawtooth trailing edge) gives correct edge families for the "few directions" explanation.
- **Highlight groups:** each mesh polygon has a group tag (`fus`, `wing`, `tail`) and the renderer can tint a group (`hl`). It pulses each part as the narration names it.
- **Callouts:** `callout(px,py,tx,ty,label)` draws a dot, a leader line and a label, positioned from the 3D projection, so labels track the moving model.

### 1.3 The 3D renderer (homemade)
- A perspective camera from `(target, yaw, pitch, dist, focal)`; `proj()` maps 3D to screen.
- **Painter's algorithm:** polygons are sorted by depth with a per-polygon `bias` to fix ordering; flat shading = ambient + Lambert diffuse + Blinn specular + a Fresnel rim (blue). The telescope version adds `em` (emissive) for the gold mirror segments.
- **Procedural meshes:** B-2 from public planform proportions (span 52.4 m, length about 21 m, airfoil thickness function); a generic airliner from `slab()` and `cyl()`; JWST-inspired model from `box()`, `beam()` and a hex-segment parabolic mirror (18 segments, about 6.5 m).
- **Camera moves:** interpolate target, yaw, pitch and distance with `seg()`. Scene 1 flies from the airliner to the B-2. 2D scenes use plan-view mapping and rotation (scene 7 yaws the whole aircraft).

### 1.4 Assets (telescope file)
- **Seeded RNG** (mulberry32-style `rng(seed)`) makes procedural art identical on every render.
- **Pre-rendered sprites on offscreen canvases**, built once at load: spiral galaxies (arms, twist, inclination), a young clumpy galaxy, a 1,100-star field, a deep field of 480 galaxies with JWST-style 6+2 diffraction spikes, and colour-coded redshifted specks. Drawn each frame with `drawImage` (cheap).
- **Typography upgrades:** letter-spacing for all-caps, a soft text shadow for legibility over imagery.

### 1.5 Narration, captions and transitions
- The narration is stored per scene as plain text (`nar`); animation cue times are **hard-coded seconds** chosen by hand (callouts at 1.3, 2.6, 3.9s for "fuselage, wings, tail").
- Optional subtitles show the scene's **whole narration paragraph**, not word-by-word captions.
- Each scene shows a chapter label ("01 — THE QUESTION").
- Transitions: a 0.4s fade to black at the start and end of every scene (`dip()` in the telescope file).
- Honesty captions such as "Conceptual illustration — not measured radar data" (good for credibility).

### 1.6 Export
- **Real-time:** `MediaRecorder` on `canvas.captureStream(30)` produces WebM. Timing depends on the machine, and there is **no audio**.
- **Frame-exact:** `?render=1` + `seek(i/30)` + a screenshot per frame (noted in a code comment; no script existed).

---

## 2. What to keep (reusable techniques)
1. **Time-pure scenes** (`draw(t)` with no state) and the **`SCENES` data timeline**. Non-negotiable.
2. **`seg`/`lerp`/`sm` timing windows.** Simple and readable, so keep them.
3. **The `seek()` API + `?render=1`** as the hook for automated rendering.
4. **The 2D diagram kit:** `txt`, `callout`, `arrow`, `partial`, `ray`, `glowStroke`, `meter`, `refl`.
5. **Highlight groups** on meshes, so the narration can point at parts.
6. **Seeded procedural sprites, pre-rendered once** (galaxies, stars, deep fields). Grow this into an asset library.
7. **The lightweight 3D renderer** for simple, convex-ish hero objects (aircraft, telescopes, satellites).
8. **Physically correct geometry** (real reflection angles, real proportions). This is our quality edge over AI slideshows, so keep it.
9. **Honesty captions** for conceptual illustrations.

## 3. Weaknesses to fix
| # | Problem | Why it matters | Fix |
|---|---|---|---|
| 1 | **16:9 at 1920×1080 with hard-coded pixel positions** | Shorts and Reels are 9:16. Every layout has to be redone by hand for vertical. | Design at **1080×1920** logical size with layout zones (section 4.4). Allow a 16:9 variant via the same zones. |
| 2 | **Hard-coded cue times, narration stored twice** | The script in the text block has already drifted from the `nar` strings in `SCENES`. Re-voicing means re-timing by hand. | **Word-cue timing** from TTS word timestamps: `cue('wings')` instead of `2.6` (section 4.3). One script source. |
| 3 | **Engine code copy-pasted into each video** | The two files differ slightly (fonts, `txt`, `meter` signature, `em`). Fixes don't spread. | Extract a shared engine; a build step inlines it into one HTML file per video. |
| 4 | **No audio pipeline** | Narration, music and sound effects are mixed elsewhere by hand. | TTS → alignment → render → ffmpeg mux, all one command. |
| 5 | **Export is real-time WebM with no audio** | Frame drops, wrong timing, no sound. | A headless Playwright frame renderer piped to ffmpeg (H.264 + AAC MP4). Both tools are available in this environment. |
| 6 | **Painter's algorithm needs bias hacks** | Only safe from certain camera angles ("front-facing shots only"). | Keep for simple objects; use Three.js (z-buffer, real lighting) only when a scene genuinely needs free 3D camera moves. |
| 7 | **Fades to black between every scene** | 0.4s of black at each boundary is dead frames; the playbook says every frame should carry information. | Default to cuts, match cuts and morphs (the outline becomes the next diagram); keep a fade only for chapter breaks. |
| 8 | **Paragraph subtitles** | The hits used word-synced captions, and captions are mandatory (playbook). | Word-by-word kinetic captions from the alignment JSON. |
| 9 | **The question isn't held on screen** | In B-2 scene 1, the title shows for about 1.4s, disappears, and returns at 7.9s. The playbook says the question should be on screen from frame 1 and the hook must survive a silent watch. | A persistent question band in the first scene. |
| 10 | **Text sized for desktop** (26–60px at 1920 wide) | Too small on a phone in 9:16. | Minimum body text about 44px and captions about 64px at 1080 wide. |
| 11 | **`shadowBlur` on many strokes** | Slow for real-time preview. | Fine for offline render; cache static glow layers to offscreen canvases. |
| 12 | **No QC step** | "The code runs" isn't the same as "the video works". | An automatic QC report (section 5). |

## 4. Production architecture (proposed)

```
production/
  engine/
    core.js        timing (clamp, lerp, sm, seg), timeline, renderFrame, seek API, cue() resolver
    draw2d.js      txt, callout, arrow, partial, ray, glowStroke, meter, refl, captions
    lite3d.js      camera, mesh builders (slab, cyl, box, beam), draw3D, highlight groups
    sprites.js     seeded rng, galaxy, starfield, deep field, earth, sun …
    layout.js      9:16 and 16:9 zones, safe areas, type scale
    templates/     reusable scene templates (section 4.2)
  tools/
    tts.*          script.md → narration.wav (+ cleaned text)
    align.*        narration.wav → words.json (word start/end times)
    build.js       inline engine + video scenes → one self-contained index.html
    render.js      Playwright: seek every frame → raw frames → ffmpeg → video.mp4 (+ audio mux, loudness normalised)
    qc.js          contact sheet, static-shot and blank-frame detector, safe-area overlay, caption overflow
  videos/<slug>/
    script.md      narration (single source of truth) + title + description
    storyboard.json
    scenes.js      only this video's scene code (mostly template calls)
    narration.wav, words.json, music/sfx
    dist/index.html, dist/video.mp4, dist/qc/
```

### 4.1 One script, one storyboard
`storyboard.json` per scene: `id`, `narration` (the exact words), `template`, template parameters, `visual` (what the viewer should understand), `camera`, `transition`, `assets`. A scene exists only when the explanation needs a new picture. If two consecutive scenes would look the same, merge or rethink them.

### 4.2 Scene templates (build once, reuse)
These cover most of what our hits do:
| Template | Use |
|---|---|
| `questionHook` | The question on screen from frame 0 + a hero visual that is already moving + the twist line. |
| `labelledObject` | A 3D or 2D object with parts highlighted and called out in sync with the narration. |
| `scaleCompare` | "Earth vs. a 20 km neutron star", "a teaspoon vs. a mountain". |
| `flowDiagram` | Rays, signals, money or data moving along paths (`partial` + `ray`). |
| `counter` | Big numbers rolling up (4,096 votes, 370 km/s, $440M). |
| `timeline` | Dates and "farther back in time" stacks. |
| `splitCompare` | Before/after, normal/strange, you/them. |
| `processLoop` | Sense → compute → correct cycles (the B-2 scene 7 pattern). |
| `payoffYou` | The final line about the viewer, with the series tag and a "next" teaser. |
Each template takes data and cue words, picks its layout from `layout.js`, and varies palette and background per video so videos don't all look the same.

### 4.3 Word-cue timing
- `words.json` = `[{w, start, end}]` from alignment. `cue('wings')` returns the start time of the next matching word in the current scene; scene durations come from the first and last words of its narration.
- Before TTS exists, estimate timings at about 2.6 words per second so the animation can be built first; re-run with real timestamps without touching scene code.

### 4.4 Vertical layout (1080×1920)
- **Top band** (y about 120–420): the question or heading, persistent in the hook.
- **Stage** (about 420–1350): the visual explanation.
- **Caption band** (about 1350–1560): word-synced captions, 64–80px, high contrast.
- **Keep clear:** bottom about 360px (title, channel and description overlay) and right about 140px (like/comment/share buttons). These are estimates; verify with a QC safe-area overlay on a real phone screenshot and adjust.
- Type scale at 1080 wide: captions 64–80, headings 72–96, labels 44–52, footnotes 32 minimum.

### 4.5 Audio
- **TTS: ElevenLabs** (the channel's existing voice; keep the same voice ID and settings on every video so the channel sounds consistent).
  - Call `POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps` with the key in the `xi-api-key` header. Besides the audio (base64) it returns an `alignment` with per-character start and end times; grouping characters into words gives `words.json` directly, so **no separate Whisper step is needed**.
  - Record the voice ID, model and voice settings (stability, similarity, style, speed) in `production/voice.json` (no key in it), so every video uses identical settings.
  - The API key is stored as a network secret on the cloud environment, never in the repository.
  - **Tested 2026-12-19:** with-timestamps works from the cloud session (HTTP 200; a 3.3s test line came back with clean word timings). The stored key is restricted: it can generate speech but lacks `voices_read`, so it can't list the account's voices. Get the voice ID from the ElevenLabs dashboard (Voices → the voice → copy ID), or add `voices_read` to the key.
  - In scripts, send the header `xi-api-key: proxy-injected`; the network proxy replaces it with the real key.
- **Word timestamps:** from the ElevenLabs alignment (above). Fallback for audio from elsewhere: Whisper or WhisperX (local, a heavy install).
- **Mix:** narration, a low music bed and sound effects on cue words (whoosh on cuts, impact on reveals, as in the hit Shorts); normalise loudness with ffmpeg `loudnorm`.

### 4.6 Rendering
- Playwright opens `dist/index.html?render=1`, calls `seek(i/30)` for every frame, captures the canvas, and pipes the frames to ffmpeg: H.264 (`yuv420p`), 1080×1920, 30 fps, AAC audio, `+faststart`.
- Frames are independent, so long renders can be split across several browser pages in parallel.
- Headless Chromium, Playwright and ffmpeg (libx264, aac) are confirmed available in the cloud session.

## 5. Quality control (automatic, then by eye)
`qc.js` produces `dist/qc/report.md`:
1. **Format:** 1080×1920, 30 fps, duration, audio present, loudness.
2. **Contact sheet:** one frame every 2s, plus **frame 0** on its own (the mute-test frame: does it show the question and something interesting?).
3. **Static-shot detector:** flags any stretch longer than 2s with almost no pixel change (the black hole Short had 8.3s stretches).
4. **Blank or black frames:** flags unintended black or empty frames.
5. **Safe areas:** an overlay of the bottom and right UI zones on sampled frames; flags text inside them.
6. **Captions:** overflow, line count, and timing against `words.json`.
7. **Checklist by eye:** the playbook's review checklist (format clear in 1s, question in frame 0, twist within 5s, authority early, Hook → Problem → Story → Payoff, a "you" payoff, no factual errors).

A video is done only when the rendered MP4 passes QC and has been watched, not when the code runs.

## 6. The path to under 30 minutes per Reel
| Step | Today (estimate) | With automation |
|---|---|---|
| Script (from the idea plan) | ~15–30 min | ~5 min: Max drafts from the plan and playbook; the user edits |
| Storyboard | ~30 min | ~3 min: generated as template calls |
| Visuals | hours (custom code per scene) | ~10 min: templates + a few custom touches |
| Narration + timing | manual (ElevenLabs, then Whisper) | ~1 min: one ElevenLabs call returns audio and word timings; cues resolve automatically |
| Render + mux | real-time capture, no audio | ~3–5 min, one command |
| QC | by eye only | ~2 min: report + one watch |

**Automation that matters most, in order:**
1. Shared engine + `build.js` (stops copy-paste drift).
2. `render.js` with audio mux (frame-exact MP4 in one command).
3. TTS + alignment + `cue()` (removes hand timing).
4. The template library, starting with `questionHook`, `labelledObject`, `flowDiagram`, `scaleCompare`, `counter`.
5. `qc.js` with the static-shot detector and safe-area check.
6. Metadata: title (How/Why/What, search phrasing), description and tags generated from `script.md`.

## 7. Open items
- The other 1–2 files from the brief, and the full telescope file, were not received. Add the original files under `production/reference/` so future sessions can study them directly.
- Get the ElevenLabs voice ID, model and settings used on past videos; test the with-timestamps endpoint.
- Confirm the vertical safe areas with a real screenshot of a published Short.

## Changelog
- 2026-12-19: first version, from the B-2 prototype and part of the telescope file.
- 2026-12-22: five puzzle Shorts built in one session with `production/videos/puzzle-kit/` (shared people, countdown, cards, closing words, voice mix). Read its README before the next puzzle Short.

## Sound mix for directed Shorts (2026-12-22)
- Never use the director skill's per-scene `film.wav` under narration. It normalises each scene to full loudness, so in quiet scenes the music bed is lifted over the voice (the background was up to 5 dB louder than the voice).
- Use `bash production/tools/remix.sh <absolute video folder> <name>.mp4 <seconds> "s1:0 s2:6.4 ..."` after `assemble.sh`: all effects on one timeline, no music, ducked under the voice. `SFX=-8` (dB) sets the effects level. It takes seconds, with no re-render.
- Target: the voice at least 15 dB above the effects in 95% of the spoken moments.

## Long films: lessons from "Older Than the Earth" (2026-12-27)
- **Opening:** make the viewer do or feel something in the first second ("Breathe out"). Watch the finished first 30 seconds as a stranger before building the rest.
- **Music:** the user finds long films empty without it. Pick one track per mood (calm, tension, awe, warm) from as few artists as possible, start tracks so that their own hits land on the explosions, leave real silence before big moments, and dip under every word (`flat/music.py`).
- **Pace:** pictures of 5 seconds or more, soft melts, one label at a time.
- **Joining parts:** check sync of every part in the joined file, not only in the parts.
