# Project status: read this first in every new session

The living summary of where Learn Things Fast stands: what's made, what's posted, what's next. **Update it at the end of every session** (and whenever something is made, posted or decided), then commit and push. Details live in the files linked here.

_Last updated: 2026-12-26_

**Voice decision (the user, 2026-12-25):** long videos use Gemini TTS only (`production/tools/gemini_voice.py`), not ElevenLabs, because of its plan limits. Target: sound like Mike Mills. Samples of Iapetus, Charon and Rasalgethi made for older-than-earth; Iapetus measured closest overall (pitch, range, pauses). Then tested with Mike-like styles (`production/videos/older-than-earth/audio/VOICE-STYLES.md`). Waiting for the user to pick. **Latest (2026-12-26):** the user chose Rasalgethi, style D (upbeat). All 9 parts made: `audio/part1..9.flac`, joined as `audio/narration.mp3` (6:02), timings in `audio/part-timings.txt`; rebuild narration.wav with `production/tools/join_parts.py`. Words checked against the script. WAITING for the user's OK on the full audio. **Quota: 10 TTS requests per day**, resets 08:00 UTC, 1 request = 1 part; all 10 used on 2026-12-26.

## CURRENT DIRECTION (2026-12-23; replaces every older roadmap and series plan below)
- **NEWEST DECISION (the user, 2026-12-28, evening): science explainer, one topic per film, cinematic; the "What if only" rule is dropped.** **Film 2 IN PRODUCTION: where does the light go when you switch it off** (`production/videos/light-switch/BRIEF.md`): test shot and script v1 with the user. Older note: See the end of `coach/vision.md`. Film 2: no idea chosen; atoms, time and alien ideas all rejected by the user. Follow "Idea process" at the end of `coach/playbook.md`; now at step 2. Every film must explain real science in a cinematic way; not a story channel. Overrides the magnet lines below.
- **LIVE (checked in Studio 2026-12-28, 11:56 IST; replaces the Dec 29/30 plan):** film "How Old Are the Atoms in Your Body?" (oDpj5mmENDY) out Dec 27, 23:27. First 12.5 hours: 22 views, only 16 thumbnail impressions, 12.5% CTR, 1:17 average (17%), 0 subscribers; sources: related Shorts 22%, channel pages 22%, other 54%. Too small to judge; do not change the title or thumbnail yet. Short 1 "What's the Oldest Thing Inside Your Body?": 1.2K views in 10h42m, 65.6% viewed, 16 likes, 4 comments; about 5 clicks through to the film (~0.4%). Channel: 25 subscribers. Next check: Dec 30.
- **Mentoring style (the user, 2026-12-28):** he is new; act as a mentor: decide, explain simply, one task at a time.
- **Research first (the user, 2026-12-28):** study what works before building strategy. First round: `coach/sources/research-long-form-2026-12-28.md`. Bitcoin dropped as film 2.
- **Creator research (2026-12-28):** `coach/sources/06-creators-on-long-form.md`. The user wants Max to learn from creators who have done it (videos and articles) and will send more. Next: puzzle questions with title and thumbnail idea first, demand checked.
- **2026-12-28, 15:00 IST:** the user made the four System Design videos private himself. He approved renaming the film to "Your Body Is Older Than the Earth"; NOT done yet (Chrome was unreachable), he has the steps. Once renamed, note the time and compare impressions and click rate after 48 hours (before: 16 impressions, 12.5%, 22 views at 11:56 IST).
- **Test 1 running (2026-12-28, 15:03 IST):** film oDpj5mmENDY renamed from "How Old Are the Atoms in Your Body? (Older Than Earth)" to "Your Body Is Older Than the Earth". Before: 26 views, 22 impressions, 13.6% CTR, 1:08 average (15%), browse features now 23% of views. Compare on Dec 30, about 15:00. The four System Design videos are unlisted (done by the user). This replaces the older "do not change the title" and "waiting to unlist" lines.
- **Film 2 shortlist sent (2026-12-28):** Sun vanishes (Max's pick), faster than light, magnet. End of `coach/sources/research-long-form-2026-12-28.md`. Waiting for the user to pick; then thumbnail, then script.
- **Research source (the user, 2026-12-28):** use Studio > Insights > Research and Ask Studio through Claude in Chrome before outside searches. First run changed Max's film 2 pick to the fridge magnet; "What if" space film proposed for film 3. Waiting for the user's OK. Details at the end of `coach/sources/research-long-form-2026-12-28.md`.
- **Strategy review (2026-12-28):** the user asked for a channel strategy. Max PROPOSED "films are the product, Shorts are the test", with a three-part filter and a six-film trial: last section of `coach/vision.md`. Waiting for the user's OK. The film and Short 1 plan does not change.
- **Long film, 2026-12-26 (newest, overrides older lines about it):** the 3D build was overkill for the user. New build = gold / heaviest-atom Shorts look, 16:9, voice Rasalgethi (approved). First cut was too fast and overwhelming for the user; **the user OK'd the calm part 1 and said "generate the rest". All 9 parts are built and joined (7:42), sent to the user to watch. Upload pack: `production/videos/older-than-earth/upload.md`. Next: the user watches it, makes the thumbnail in Gemini, then uploads with the Chrome side panel (`coach/chrome-prompts/youtube-older-than-earth.txt`), then three Shorts cut from the film.** **The user watched it (2026-12-26): the first 30 s would lose viewers, and it feels empty without music. DON'T upload yet.** New voice clip received and built in (2026-12-27): the 25 s opening "Breathe out..." was sent to the user to check; "three kilos" line is cut; parts 2 and 3 re-rendered. **Music added (2026-12-27):** `flat/music.py` lays the 4 tracks under the film; final film 7:26 sent. The upload pack and the Chrome prompt have the new times. **The user approved it (2026-12-27); narration +3 dB in `older-than-earth_FINAL_v2.mp4`. Next: thumbnail and upload; then three Shorts: scripts in `production/videos/older-than-earth/SHORTS.md`, sent 2026-12-27, waiting for the user's 3 voice clips.** **Voice feedback (2026-12-27, a friend of the user): "very robotic".** Suspects: my 0.93 slow-down and pure silence in `pace.py`, and the announcer-like style D. Test running: voice_1 (slowed, as in the film) against voice_2 (raw clip), then 3 new natural clips. The user will send a completely new recording (full film script given 2026-12-27); then redo parts.json, words.json and pace.py WITHOUT the slow-down, re-render, re-mix. Hold the upload until then. **The user chose the voice "Zeno" (2026-12-27), for all parts and the three Shorts.** Voice prompt for Chrome (Google AI Studio; ElevenLabs has only about 1,700 credits left): `coach/chrome-prompts/voice-older-than-earth.txt`. The old film upload is unlisted. **New voice in (2026-12-27): `older-than-earth_FINAL_v3.mp4` sent**, same picture, new narration at natural speed, louder (-12.6 LUFS), music and effects further back. The three Shorts voices are recorded too (10_22PM = short1, 10_22PM_1 = short2, 10_23PM = short3); their pictures are not built. Next: user listens, uploads v3 as a NEW video; build short1. **Short 1 built and sent (2026-12-27):** `short1_oldest-thing.mp4`, 28 s, upload pack in `upload-short1.md`; waiting for the user's OK, then build short3 and short2 the same way (`short_voice.py`, `flat/partsN.js`, `flat/make_short.sh sN`). Post Shorts only after the film is live. **Upload plan (given 2026-12-27):** film Tue Dec 29, Short 1 Wed Dec 30, both 7:30 PM India time. Chrome prompts in order: `covers-older-than-earth`, `youtube-older-than-earth` (film + Short 1), `instagram-older-than-earth-short1`, `pin-comments-older-than-earth` (after both are live). **Film thumbnail: first one rejected by the user (2026-12-27);** two new ideas sent (see the end of `coach/playbook.md`). Don't schedule the film until the user likes a thumbnail. **Film thumbnail made (2026-12-27): T. rex "YOUNGER THAN YOU"**, star removed with `production/tools/unstar.py`, sent as `thumbnail_dinosaur.jpg`. The covers prompt now holds only the Short's cover. **Reel workflow test on Short 1 (2026-12-27): steps 1 and 2 done (the user says the logo is off the cover), step 3, the YouTube prompt, is with the user.** Next: `instagram-older-than-earth-short1`. The film has its own prompt again (`youtube-older-than-earth`). **2026-12-28:** a video (id 7daf3NQVOCc, probably Short 1) has its first two guesses, "Hydrogen"; replies given to the user. Video files are not in git; rebuild with `flat/make.sh 1..9`, then `flat/join.sh`. How to continue: "CURRENT BUILD" in `production/videos/older-than-earth/BRIEF.md`.
**Read `coach/vision.md` first.** The user wants Max to think like a CEO: vision, brand and image before view counts.
- **Vision:** no idea is too hard for anyone, it just hasn't been shown properly yet. We make hard ideas clear.
- **Series:** Movie Science and Impossible Machines (start now), Space Mysteries (home base), Everyday Physics (on hold). The themes are the user's; the names are proposed by Max.
- **Posted:** everything through quantum (user confirmed 2026-12-25).
- **Next (the user's decision, 2026-12-25):** long-form pilot first, **"Your Body Is Older Than the Earth"** (`production/videos/older-than-earth/BRIEF.md` and `SCRIPT.md`), then three Shorts from it, then the series. Order in `vision.md`. **Voice (2026-12-26):** Rasalgethi, style D (see above); replaces Sadaltager. The user has the full audio but has not yet said it is OK. **Video:** parts 1 and 2 were built in detailed 3D to the old Sadaltager timing (part 1 finished, part 2 unfinished; source in `src/`). The user then called that overkill and wants the simpler style of the Shorts (Elements series; gold / heaviest atom or iron-blood look, not yet chosen). **Waiting for:** the user's OK on the audio, the look, and which session builds it. Then redo part 1 only, timed to the new audio, and send it before part 2. The universe-crash and night sky scripts are also ready to record.
- **CTA test** runs on the next five Shorts: see `vision.md`.
- **Dec 25 review done** (`channel.md`, last section): hooks decide the first gate, flat stretches after 0:08 lose people. Universe-crash script is in `coach/scripts-movie-science.md`, waiting for the user's approval and audio. Recheck quantum after 48 hours.
- **Channel trailer** (the user on camera): draft in `coach/script-channel-trailer.md`, waiting for his edits.
- Still valid from below: standing rules, production workflow, puzzle channel, topic-mix rule on metals.

**Streak (S1):** the gold Short hit, so the next Shorts ride its angle, a series on "elements forged by dead stars": 1) Why is Earth's core still hot? (uranium) 2) What's the heaviest atom a dying star can make? (plutonium-244 on the seafloor). Still post the cosmic-ray Short (already made).

**Audience-requested idea:** "Why is Earth's core still hot?" (uranium from dead stars, radioactive decay; a commenter asked about uranium).

## Standing rules from the user
- **Token-saving rule (the user asked):** don't spend tokens on research or data-gathering that the user's Gemini can do. When Max needs YouTube Studio data, competitor or topic research, transcripts or fact-finding, give ONE copyable prompt for Gemini (Ask Studio in YouTube Studio, or the Gemini app) and wait for the user to paste the answer. Keep replies short, avoid unneeded tool calls, searches and re-renders, and batch every question into a single prompt.

## Content strategy (the user's plan, 2026-12-21)
Random long-form videos won't work, so: post Shorts first, then make long-form only on what proves itself (1K+ views).
- **Week 1:** 5 Shorts. At the end of the week, find the top Short(s) over 1K views; those topics get a long-form video.
- **Week 2:** 2 long-form videos (the top 2 performing Shorts, 1K+ views) plus 2 Shorts to promote them and build an audience.
- **Week 3:** 5 Shorts. **Week 4:** 2 long-form + 2 Shorts. Repeat.
**Max's proposed tweaks (waiting for the user's OK):** (1) start with 1 long-form in week 2, not 2, until the long-form template exists; (2) keep ~5 Shorts every week (Shorts feed is 74% of views); long-form weeks = 1 long + 4 Shorts; (3) one long-form can combine a theme's winners (e.g. gold + heaviest atom + uranium) rather than 1:1 with a single Short; if nothing crosses 1K, no long-form that week; (4) link each long-form from related Shorts and pin a comment.
**Week 1 = Dec 19–25:** gold (posted), heaviest atom (posted Dec 20), cosmic-ray votes (made, to post), uranium/Earth's core (script next), + one more. Review on Dec 26.

**Cadence and series (Max's proposal 2026-12-21, waiting for the user's OK):** 1 Short per day (7/week) is fine: the 3,098-Shorts study found posting 3/day performed the same per Short as 1/day (no penalty, no boost), so more Shorts = more chances. Batch-produce 5–7 at a time (the user can make about 10 in 2 hours), but post one a day and keep 2 open slots for follow-ups to winners and viewer questions. Series are the containers for topics: A "Where your elements come from" (gold, heaviest atom, uranium...), B "Physics hiding in your ___" (cosmic-ray votes, 370 km/s, ...), C "How X works" (search lane, 1–2 tests). Each week is mostly one series; its winners become the long-form.

## Roadmap (Max, 2026-12-21; the user is new to series, keep it simple)
**3 rules:** (1) never hold a finished Short just to keep series order; (2) from now on every new Short carries a small on-screen series tag ("ELEMENTS · PART 3") and a line in the description; (3) at most 2 series at a time.
**Series (each is a field combination):** A "Where your elements come from" (chemistry × astrophysics): Part 1 gold (posted), Part 2 heaviest atom (posted), Part 3 uranium/Earth's core, Part 4+ later. B "Physics hiding in your tech" (computer science × physics): Part 1 cosmic-ray votes (made), then 370 km/s / spacecraft chips etc. Later: C biology × physics (mouse heart, body and relativity). Astrology × machine learning: one test later, once the core is working (audience is 99% male, tech-minded, so a weak fit).
**Already posted without part numbers:** don't re-upload or rename. Fix with playlists ("Where your elements come from": gold, heaviest atom) and a pinned comment teasing the next part.
**Dates:** Dec 22 post cosmic-ray (B1). Dec 22–23 write and build uranium (A3). Dec 24 check black hole Short; post uranium when ready. Dec 25 one more B (or an open slot). Dec 26 review Week 1: pick the winning series and the top Shorts over 1K, decide the first long-form. Candidates already over 1K: Bitcoin, gold, neutron stars, B-2, telescope. B-2 has an existing 16:9 prototype (5 scenes), which would cut production time; elements has the stronger data (72% stay, viewer questions).

## Roadmap v2 (Max as manager, 2026-12-21; the user agreed to follow Max's decisions)
**Weekday correction:** Dec 21 2026 is a Monday (earlier notes had it a day off). Week 1 = Sat Dec 19 – Fri Dec 25. Review Sat Dec 26. Week 2 = Sun Dec 27 – Sat Jan 2.
**Shorts (1 per day):** Mon Dec 21 cosmic-ray (B1, post today) · Tue Dec 22 uranium (A3) · Wed Dec 23 a B Short (370 km/s) · Thu Dec 24 black hole views check + next A Short · Fri Dec 25 follow-up to the best / viewer question · Sat Dec 26 review. Then 5–7 Shorts every week, each tagged with its series part.
**Long-form track (1 per week from Week 2; the user may do 2 once the template exists):**
- **Long #1, Week 2 (publish about Dec 30–Jan 1): "Where does every element come from?"** (gold + heaviest atom + uranium + more; 6–8 min; searchable title). Script by Dec 28, audio, build 16:9 version, thumbnail 16:9.
- **Long #2, Week 3 (about Jan 6–8): the B-2** (reuse the existing 16:9 prototype, 5 scenes), with 3–4 Shorts around it.
- **After that:** 1 long per week chosen from the Shorts that crossed 1K (+ viewer questions). Track watch time, retention and subscribers per view for long-form (Bitcoin long got 1 sub from 6 views, a hint to test).
- **Engine work needed:** a 16:9 layout (captions at the bottom, title card, chapters) in the video engine; update `VIDEO_PRODUCTION_GUIDE.md`.
- **Linking:** each Short links to its long video (Related video in Studio) plus a pinned comment; the long video's end screen points to the Shorts playlist.
**Fact correction (uranium):** radioactive heat (uranium, thorium, potassium) is mostly in the mantle and crust, roughly half of Earth's internal heat. It does not mainly heat the core, whose heat is mostly leftover from formation and the inner core slowly freezing. Say "Earth is still hot inside", not "uranium heats the core".

## Roadmap v3 (replaces v2; 2026-12-21, after the user rightly challenged v2's vague, unjustified items)
**Principle:** Shorts are decided by Shorts data and the user's own idea research. They are NOT built around a long-form video. Long-form is decided separately, from data, on review days. No "e.g." entries: every slot names an exact Short. No forced promo Shorts that repeat what is already posted.
**Series (the user's own names):** Elements: gold (posted), heaviest atom (posted), uranium. Physics hiding in your tech: cosmic-ray votes, spacecraft chips, WiFi/microwave. Physics hiding in your body: 370 km/s, heartbeat near a black hole (the remake), mouse vs elephant heart. Money series later, after data.
**Week 1 (exact):** Mon Dec 21 cosmic-ray votes (Tech 1, made) · Tue Dec 22 "Why is Earth still hot inside?" (Elements 3) · Wed Dec 23 "How much younger are you because Earth flies through space at 370 km/s?" (Body 1) · Thu Dec 24 "Why do spacecraft still use old computer chips?" (Tech 2; follows the cosmic-ray bit-flip story) · Fri Dec 25 "What happens to your heartbeat near a black hole?" (Body 2; remake of the failed Short: 53 views, 51% stay, -12% at 0:04–0:05; new diagram visuals, question in frame 1, Einstein and 1971 early; unlist the old one after) · Sat Dec 26 review.
**Long-form:** withdrawn as a fixed plan (the elements and B-2 picks were unjustified). On Dec 26 choose ONE topic by: views, stay rate, search/comment demand. Candidates with data: Bitcoin (1,492 views, 88% stay, about 830 search views), gold/elements (1,498, 72.6%, viewer follow-ups), neutron stars (1,319, 62%), B-2 (1,201, 57% stay, existing 5-scene prototype). Caveat: long-form got only 119 views in 28 days; Shorts are 98% of views, so don't let long-form slow the Shorts. Long-form must be a standalone video that goes deeper, not a recap of Shorts.
**Pending:** the user checks crowding of the Week 1 titles with Gemini (prompt given).

## Series naming: how it works (decided 2026-12-21)
- **Yes, we number them.** Three series, three names, three playlists: "Where your elements come from" (tag ELEMENTS), "Physics hiding in your tech" (TECH), "Physics hiding in your body" (BODY). Numbers follow posting order: Elements 1 gold, 2 heaviest atom, 3 uranium. Tech 1 cosmic-ray votes, 2 spacecraft chips. Body 1 370 km/s, 2 heartbeat near a black hole.
- **Where the label goes:** (1) a small on-screen tag at the top of the video, "ELEMENTS · PART 3", from the uranium video on; (2) one line in the description right after the first two hook lines: "Part 3 of 'Where your elements come from' · Playlist: <link>"; (3) the playlist; (4) a pinned comment teasing the next part; (5) one line in the Instagram caption. Titles stay clean How/Why/What questions with NO part number (search titles are what work).
- **Each Short must work on its own.** The tag is a label, never a dependency: no "as we saw last time".
- **The tease is silent and on screen only:** in the last 2 seconds a small "NEXT · <topic>" under the tag, no voiceover, so the voiceover still ends on the payoff.
- **Already posted / already rendered without a tag** (gold, heaviest atom, cosmic-ray): don't re-render or re-upload. Use the playlist, the description line and the pinned comment.
- The upload pack (CLAUDE.md) now includes the series line, the pinned-comment text and the playlist name.

## Upload automation plan (2026-12-21; the user works from a phone and wants one-message uploads)
- **Goal:** the user says "upload <video>" and pastes the Gemini thumbnail; Max removes the Gemini logo, then uploads to YouTube (title, description, tags, not made for kids, thumbnail, playlist if the tool supports it) and to Instagram (Reel, caption, cover), after one confirmation of the exact text.
- **Tool:** Uplika (third party; unverified company, check pricing and permissions). The plugin is installed in the cloud container but a plugin MCP server can't be signed in from a cloud session. **Route:** the user adds it as a claude.ai connector at https://claude.ai/customize/connectors (custom connector URL `https://api.uplika.com/mcp`), signs in, connects YouTube and Instagram inside Uplika, then starts a NEW session (connectors load at session start). If Uplika offers an API token, an alternative is `.mcp.json` plus a network secret.
- **Instagram requirement:** a Professional (Creator or Business) account, usually linked to a Facebook Page, for publishing through the API.
- **Stays manual (no API for it, as far as known):** pinned comment, "Related video" link on Shorts. Max gives the pinned-comment text each time. Playlist adding: check when connected.
- **Convention:** save each video's upload pack in `production/videos/<slug>/upload.md` (title, description with series line, tags, Instagram caption, pinned comment text, playlist name) so an upload needs only one sentence.
- **Files:** rendered MP4s aren't in git. A new session starts without them, so Max re-renders (about 7 minutes) or uploads right after rendering. The cosmic-ray MP4 was sent to the user in chat on 2026-12-21: post it by hand.
- Possible extra host: the connector's media upload may need a storage host added to the environment's allowed hosts (Max asks when needed).

## Uplika is connected (2026-12-21)
- Connected as a claude.ai connector; tools are `mcp__Uplika_MCP__*` (load with ToolSearch). Accounts: YouTube `conn_e8e3cc810228262e` (learn-things-fast), Instagram `conn_29cbb7eb7ecb4b7f` (**@learn_things_fast**). Both healthy; Instagram token expires about 2027-02-19 (reconnect then).
- **Upload flow (tested):** `media_presign` (size, 1080x1920, duration) → curl PUT to the returned URL (the environment now allows `s3.us-west-004.backblazeb2.com`) → `media_complete` → show the user everything → `publish` with `wait: true`. Read `.claude/plugins/.../skills/yt-upload/SKILL.md` rules: title ≤100 chars, tags ≤500 chars, `madeForKids` false (the user asked for "not for kids"), `defaultLanguage` en-US, privacy default private.
- **Limits found:** YouTube does NOT take a custom thumbnail for Shorts through the API, so it has to be set in Studio (Studio on a computer does take custom Shorts covers, checked 2026-12-25; the channel must be phone-verified). The Instagram reel cover CAN be set (`options.instagram.coverMediaId`). No pinned comment, no playlist, no "Related video" through Uplika: manual.
- **Safe first-run pattern:** YouTube as `private` (user checks it in Studio, then I switch it to public with `update_post`); Instagram as `draft: true` (nothing sent) until the user approves.
- **Standing upload mode (the user's choice, 2026-12-21):** Max fills in everything and leaves YouTube as a PRIVATE upload and Instagram as an Uplika DRAFT; the user adds the thumbnail/cover and publishes. (YouTube description without a playlist link; the user adds it in Studio.)
- Each video's pack is in `production/videos/<slug>/upload.md`. The cosmic-ray pack and its staged media (`med_079989ed5860a6d6`, expires 2026-12-23) are ready; nothing is published yet.

## Max everywhere (2026-12-21)
- Max is also a plugin (`plugins/max`, marketplace `learn-things-fast` in `.claude-plugin/marketplace.json`). **Install once on any computer with Claude Code:** `claude plugin marketplace add aryanmankame/yt-channels-single-location` then `claude plugin install max@learn-things-fast --scope user`. Then in any folder say "Max, ...": the plugin's skill clones/pulls this repo into `~/max-workspace`, reads CLAUDE.md + STATUS.md + the project SKILL.md, and commits/pushes changes back. Memory stays in this repo only.
- Cloud sessions on other repos need the repo attached (add_repo) and the plugin installed in that environment (setup script, untested). Regular claude.ai chats: use a Project with the repo notes (read-only).
- **Puzzle channel (second channel, Max manages it too):** idea list and proposed pilot in `coach/puzzle-channel.md`; pilot awaits the user's OK; launch after the Dec 26 review as a 10-Short experiment.
- **Puzzle Short 1, The Staircase: MADE (2026-12-22), not posted.** `production/videos/staircase-ways/` (director skill), 30.1s, question only: viewers comment, the user likes correct ones. Answer 34 (keep out of title, description, pins). Re-render with `direct.mjs all film.js --blur 2` (about 27 min), then mix the voiceover with a 5s gap at 22.0s.
- **Puzzle Shorts 2 to 6: MADE with voice and sent to the user (2026-12-22), all six puzzle Shorts now effects-only (no music), not posted; the user still has to check the sound by ear.** Folders in `production/videos/`: `night-ferry` (answer 9), `gold-thief` (Cleo), `one-oven` (70 minutes), `shop-memory` (honey), `cake-slice` (5). Keep answers out of title, description, pins. Post in that order: each ends with "Next: ..." for the following one. Media is not in git; rebuild with `puzzle-kit/README.md` and the user's voice files.
- **Puzzle upload packs (Shorts 1 to 6): written 2026-12-23** in `coach/upload-packs/puzzle-shorts-1-6.md`, answers left out. The six videos have no on-screen series tag; the number is only in the description and Instagram caption.
- **Puzzle batch 2 (Shorts 7 to 11: coins, hotel, choco, tunnel, bus): scripts written and answers proven 2026-12-24, waiting for the user's five voiceovers.** Scripts, answers and picture ideas in `coach/puzzle-channel.md` under Batch 2. Covers: Shorts 1 to 5 cleaned; the Staircase cover shows 9 steps and needs 8; Cake Slice cover still to come.
- **Puzzle batch 2 (Shorts 7 to 11): IN PRODUCTION since 2026-12-25; the hold is lifted by the user.** Order: `fake-coin` (2), `haunted-hotel` (4), `chocolate-cube` (12), `dark-tunnel` (16 min), `lost-count` (5). Scenes are built with `puzzle-kit` and carry the on-screen tag "PUZZLE N". Voices are made and sit in the user's ElevenLabs history (about 1,700 free credits left until 2027-01-21); the user fetches them with `coach/chrome-prompts/voice-download-7-11.txt` and attaches the five MP3s. Then: save each as `voice.mp3`, run `puzzle-kit/mix.sh <video> <cut> <video>` (cuts: coin 17.4, hotel 24.84, cube 21.34, tunnel 22.04, bus 23.68; check the silence first). Packs: `coach/upload-packs/puzzle-shorts-7-11.md` and each video's `upload.md`. Covers still to come from the user (Gemini).
- **Upload workflow (2026-12-25):** paste-ready prompts for Claude in Chrome in `coach/chrome-prompts/` (voice, covers, YouTube, Instagram, pinned comments). The user prefers this over the API and over a session on the computer. Not tried yet; the first video stops for the user's OK before the last click. `upload` skill and `production/tools/upload_kit.sh` are the version for a session that has the Chrome tools itself.
- **Gold Thief wording flaw (the user spotted it, 2026-12-25):** Cleo's "It wasn't me EITHER" can also mean "Ben didn't do it"; read that way, both Ben and Cleo fit. Upload pack fixed to "It wasn't me" and the pinned comment clarifies. The video is ALREADY POSTED with "either" in the voice and bubble: keep it up, fix by pinned comment and description, like Cleo and well-reasoned Ben answers. Lesson: solvers must test every natural reading of each spoken line, not only the intended one.
- **Puzzle channel name (the user's choice): Sharpen Your Mind**; suggested handle `sharpenyourmindpuzzles`. **Voice:** "Mike Mills - eLearning & Training", ElevenLabs id `FGr8QGkaG37Ub1YI8tEG`. The ElevenLabs account is on the free plan: the API refuses library voices (402), so use the ElevenLabs MCP plugin (`creative_generate_speech`, model eleven_v4) or the website.
- **Puzzle Short format (the user's rule):** about 30s, question only, never show the answer, ask for it in the comments, the user likes correct ones.

## CORRECTION + Roadmap v4 (2026-12-22; replaces the "TECH paused" decision below and v3)
**Max's error:** Quantum Computing was quoted as 51 views. That was Studio's 28-day window (from Nov 22), which misses its first week (published Nov 15). Public lifetime views: 626. Use lifetime views to judge a Short.
**Public views Dec 22:** gold 2.4K, Bitcoin 1.8K, heaviest atom 1.7K, neutron stars 1.3K, B-2 1.2K, telescope 1K, quantum 626, underwater 303, AI "think" 292, cosmic-ray 228 (1 day old), GTA 201, photo black hole 108, body black hole 57, bank 50, bug 28. Median about 303; hit (3x) about 900; 6 hits of 15.
**Real pattern:** ELEMENTS is on a streak (2.4K, 1.7K). "How X works" tech explainers are at or above normal (1.8K, 626, 303, 292), so TECH is NOT paused. What flops: stories about past events (bank, bug, GTA, cosmic-ray so far) and AI-cinematic visuals.
**Week:** Tue Dec 22 uranium (ELEMENTS 3) · Wed Dec 23 "Where does the iron in your blood come from?" (ELEMENTS 4) · Thu Dec 24 "Why can a quantum computer break your passwords?" (TECH 2) · Fri Dec 25 370 km/s (BODY 1) · Sat Dec 26 review. Heartbeat remake moves to next week. Long-form: decide Dec 26; ELEMENTS leads. Hook rules (3 options, no date openers) stay.

## Decision 2026-12-22: TECH series paused
Cosmic-ray votes flopped (user's report; numbers pending), joining every other computing/tech Short except Bitcoin: underwater internet 300, quantum 51, bank failure 50, deployment bug 28, AI "think" 5. The hits are space and big-engineering awe (gold, neutron stars, telescope, B-2) plus Bitcoin (search demand). **Thursday's "spacecraft chips" (Tech 2) is cancelled.** Keep ELEMENTS (hit lane) and one BODY test (370 km/s, built properly). Max's miss: the cosmic-ray script opened with a date ("In 2003,"), which the playbook already lists as a weak hook; the visuals (voting machine, chip) had no awe-scale moment.
**New workflow:** for every script Max gives 3 hook options and the user picks; the question appears on screen in frame 1; no date or "in 20xx" openers; the first 3 seconds must show something awe-scale and moving. Pending: Studio numbers for cosmic-ray, heaviest atom and the other recent Shorts (Gemini prompt given), plus a hooks scan of top space Shorts.

## Director skill test: uranium hook (2026-12-22)
- `production/videos/uranium-hook/` (DIRECTION.md, film.js): 6.5s, hook C ("Earth should be cold. It isn't. Thank dead stars."). A frosted Earth opens like a fruit, molten inside, star-blue uranium seeds in the mantle. Made with the `director` skill. In cloud sessions run it with `CHROME=/opt/pw-browsers/chromium`. Waiting for the user's verdict; if liked, it opens the uranium Short and becomes the visual standard for hooks.

## Uranium Short (ELEMENTS 3): full director-style build (2026-12-22)
- `production/videos/earth-hot-inside/`: 55s, 8 directed scenes (`src/`), narration by "Mike Mills" voice (user's file), captions/labels layer (`overlay.html`), `render.sh`, `assemble.sh`, `upload.md`. **This is the new visual standard.** Steps: `bash render.sh "s1:3 s2:2 ..."` (at most 2 at once: more crashes the graphics), `node overlay.js`, `bash assemble.sh`.
- Idea from a viewer comment on cosmic-ray votes: "Could a glitch prove we live in a simulation?" (2012 proposal to look for a grid in cosmic rays). Candidate for next week, not decided.

## Batch week (2026-12-22)
- Scripts for Wed (iron), Thu (quantum encryption, retitled for accuracy), Fri (370 km/s) are in `coach/scripts-week-dec22.md`; the user records all audio at once and will SCHEDULE uploads. Sat and Sun stay open until the uranium Short's 48-hour stay rate is in. Uranium Short: video delivered, waiting for "upload it" and the thumbnail.

## story-loop skill (installed 2026-12-22)
- `.claude/skills/story-loop/`: checks a script for stakes, big question, head fake and re-hooks, flags skip risks and rewrites it. From the user's zip (pozy.ai), text only. Its guide advertises Pozy for posting; we use Uplika, so Pozy is not connected.

- **Record the v2 scripts** at the top of `coach/scripts-week-dec22.md` (story-loop scores there too). Run story-loop on every new script before recording; never give the answer away in the first 10 seconds.

## Iron Short (ELEMENTS 4), 2026-12-22
- `production/videos/iron-blood/`: 62s, 9 directed scenes, user's Mike Mills narration, spoken CTA, NEXT = quantum ("why your bank is still safe"). Upload text in `upload.md`. Status: DELIVERED 2026-12-22, waiting for the user's review and thumbnail (the MP4 is not in git; rebuild with render.sh, overlay.js, assemble.sh). Still waiting for audio: Earth CTA line, quantum v2, 370 km/s v2.

- **370 km/s is DROPPED (the user: "seems stupid", 2026-12-22).** Fri Dec 25 is now "How did scientists turn lead into gold?" (ELEMENTS 5); script in `coach/scripts-week-dec22.md`. This overrides every older mention. Lesson: a tiny, unfelt effect is a weak payoff.

- **2026-12-22:** the user disliked the background music under the voice. Iron and Earth Shorts were remixed (effects only) and re-sent; waiting for approval.

- **2026-12-22, topic mix (the user: "it's too much to just keep posting about metals everyday"):** lead-into-gold is PARKED. Fri Dec 25 = "Why is the night sky black if space is full of stars?" (new series **SPACE**, Part 1, playlist "Simple questions about space"). **Rule: at most 2 ELEMENTS Shorts a week, and no metals until after New Year** (uranium and iron are already made). The quantum Short's NEXT line = "why the night sky is black".

- **Uplika is dropped (2026-12-22).** Manual uploads with a full pack. The Earth Short is being uploaded by the user on Dec 22 (confirm the link, then mark it posted).

- **2026-12-22:** clean thumbnails done for Earth and iron (`thumbnail_9x16.png` in each folder; tool: `production/tools/clean_thumb.py`). The user is scheduling iron for Wed Dec 23 (suggested 7:30 PM IST, not confirmed). Next: audio for quantum and night sky.

## Quantum Short (TECH 2), 2026-12-22
- **DELIVERED 2026-12-22; 9:16 cover ready (`thumbnail_9x16.png`).** `production/videos/quantum-lock/`: 59.5s, 8 directed scenes; `build_all.sh` finishes everything. The user's audio lacks the spoken CTA ("So like this, share it, encrypted of course, and follow for more."), so it's on screen from 55.1s; if they record it, place it at 55.2s. Planned for Thu Dec 24. Upload text in `upload.md`.

- **2026-12-25: the user confirmed everything through quantum is POSTED** (cosmic-ray, Earth, iron, quantum). Links and stats still to collect. Next: night sky (SPACE 1), audio not received yet. The newer series idea from another chat is now logged in `coach/vision.md`.

## Who's who
- **The user** runs the faceless YouTube/Instagram channel **Learn Things Fast** (@learn-things-fast): science, space and tech explainers as 45–90s Shorts and Reels.
- **Max** is the channel's manager and coach (`.claude/skills/max/SKILL.md`). The user talks to Max by name.

## Where everything is
| What | Where |
|---|---|
| Rules learned (hooks, titles, topics, editing) | `coach/playbook.md` |
| Channel profile, Studio analytics, audit, idea list, posting plan, decisions | `coach/channel.md` |
| Notes on videos studied (S1 3,098-Shorts study, S2 psychology, S3 competitor gold Shorts) | `coach/sources/` |
| Gemini watch logs of our own Shorts | `coach/shorts/` |
| How we build videos (architecture, QC, path to 30 min) | `VIDEO_PRODUCTION_GUIDE.md` |
| Reference format (speedy_devv: 3D objects, karaoke captions, blue selection box, mascot) | `production/reference/speedy_devv/STYLE_NOTES.md` |
| Video source code (Three.js + 2D overlay, one folder per video) | `production/videos/<slug>/index.html` |
| Renderer (frame-exact MP4) | `production/tools/render.js` |

## The production workflow (how we make each Short)
1. **Idea:** the next one from the posting plan in `coach/channel.md`.
2. **Script:** Max writes it, following the playbook (negation or question hook, a twist within 5s, one true jaw-drop number, a "you" payoff, 40–60s, facts checked). The user pastes it into **ElevenLabs** and uploads the MP3.
3. **Timing:** detect pauses with `ffmpeg silencedetect` (-35 dB, 0.18s). They match the script's phrases; spread words within each phrase. (The ElevenLabs key can't do speech-to-text, and the user brings the audio anyway.)
4. **Build:** copy the latest `production/videos/<slug>/index.html` as a template; write the `PHRASES` table and the shots (cue everything to phrase starts with `P(i)`).
5. **Check:** `node tools/render.js videos/<slug> --stills ...`, make a contact sheet, look at it, fix overlaps and empty frames.
6. **Render:** `node tools/render.js videos/<slug> --name silent.mp4`, then mux with ffmpeg (`-c:v copy -c:a aac`). Run `freezedetect` (nothing still for more than 2s). About 6–8 minutes for 70s.
7. **Upload pack:** title, a full description (150–300 words), tags, an Instagram caption and a Gemini thumbnail prompt (the standing rule in `CLAUDE.md`). The user makes the thumbnail in Gemini; Max can fix it locally (PIL/OpenCV).
8. **Log** the video below and in `coach/channel.md`.

Setup a new session needs: `cd production && npm install` (Three.js). Chromium, Playwright and ffmpeg are preinstalled. The ElevenLabs key is a network secret on the cloud environment. The Gemini key (`~/.config/watch/.env`) is lost on reset: ask the user again if it's needed.
Rendered MP4s (`production/videos/*/out/`) are **not** in git: re-render from source if they're missing.

## Videos
| # | Short | Status | Files |
|---|---|---|---|
| 1 | How did the gold in your jewellery come from dead stars? | **Made** (69s, narrated); upload pack done; thumbnail fixed (`thumbnail_9x16.png`). **Posted** on YouTube: https://youtube.com/shorts/ZKx78kr7C_w **1.6K views on YouTube + 1,348 on Instagram by Dec 20 (about 5x normal: a HIT)**. Comment thread about uranium; the user replied. **Correction needed:** the script implies the 2017 merger's gold reached Earth; fix the description and pin the clarification comment. | `production/videos/gold-dead-stars/` |
| 2 | How did a particle from space add 4,096 votes to an election? | **Made** (70.6s, narrated). Upload pack not yet given. Not posted. | `production/videos/cosmic-ray-votes/` |
| 2b | How did a particle from space add 4,096 votes to an election? (TECH 1) | **YouTube: uploaded PRIVATE** https://www.youtube.com/watch?v=r70lB6BOxbY (id `post_436ac82fc3f49296`, 2026-12-21): the user adds the thumbnail in Studio, sets the playlist and flips it to Public. **Instagram: DRAFT in Uplika** (`post_a1a74835bdc30e52`): the user adds the cover and publishes. Pinned comment manual. | `production/videos/cosmic-ray-votes/` |
| 3 | What's the heaviest atom dead stars can make? (Pu-244 on the sea floor; streak follow-up to gold) | **Posted** Dec 20: https://youtube.com/shorts/Bwpbz3WRzpQ. Check stay rate and retention in 1–2 days (it's 79s, longer than the 60s guideline). | `production/videos/heaviest-atom/` |
| 4 | Why is Earth's core still hot? (uranium; viewer-requested) | Next: script not written. | |

**Posting plan (the rest):** 4) How much younger are you because Earth flies at 370 km/s? 5) How did a student explain the stock market 5 years before Einstein explained atoms? Then: the black hole remake (only if the old one stays well under 295 views; check it around Dec 24), old spacecraft chips, the stock market's GPS clocks, WiFi vs. microwave, market crashes vs. earthquakes. Full details in `coach/channel.md`.

## Key numbers (Studio, Nov 20 – Dec 17)
6,198 views, 18 subscribers (21 by Dec 20), 25% of views from search, 98.8% male, mostly aged 25–44, US 22% / India 20%. Normal ≈ 295 views per Short; hit = 3x ≈ 890+. Hits: Bitcoin 1.7K, Neutron stars 1.3K, B-2 1.2K, Telescope 1K (all motion-graphics How/Why explainers). Flops: AI-cinematic visuals and disaster stories.

## Open items
- **Latest data:** Studio analytics through Dec 19 are in `coach/channel.md` ("Studio data"). Key changes: hook is the flop cause, cut slow beats before the main event, end on the payoff, keep ≤60s, test a search lane ("How X works").
- **Growth plan** (series, stay rate, comments, long-form): see "Growth plan" at the end of `coach/channel.md`.
- **Stay rate and retention graph:** ask the user for the stay rate (and the audience-retention graph) of the gold Short and of each new Short (Studio → Analytics → Engagement). All 5 hits sit at 1.0K–1.7K (the 1K wall; see `coach/sources/04-view-jail.md`); stay rate decides how to break out. Still missing for the flops.
- **Ending test:** make one upcoming Short end on the payoff with no "Follow for more", and compare its stay rate.
- **Uplika** (posting from here): plugin installed, `api.uplika.com` allowed on the environment, but the user hasn't authorised it yet (`/mcp` → uplika → Authenticate). The plugin lives in the container and needs reinstalling in a fresh one: `claude plugin marketplace add uplika/uplika-plugin && claude plugin install uplika@uplika --scope user`.
- **Mascot:** our own character (not a copy of speedy_devv's), still to design.
- **Music and sound effects:** not added to the videos yet.
- **Shared engine:** extract common code from the video folders (see the production guide) to speed up builds.
- **The ElevenLabs voice ID** is unknown (the user generates the audio themselves, so not urgent).
- **Feedback loop:** after posting, get each Short's views and stay rate from Studio and log them in `coach/channel.md`.

## Session log
- 2026-12-18: installed the watch skill; created Max; learned S1 and S2; audited all 12 Shorts; the user's idea research; a posting plan; Studio analytics.
- 2026-12-19: production guide; ElevenLabs tested; speedy_devv reference format; S3 competitor scripts; built and rendered Short #1 (gold) and Short #2 (cosmic-ray votes); upload pack rule; fixed the thumbnail.
- 2026-12-20: gold Short posted and hit (1.6K YT, 1.3K IG); proof-vs-source and no-open-loops rules; built Short #3 (heaviest atom).
- 2026-12-21: learned S4 (view jail); noticed that all 5 hits stall at 1.0–1.7K.
- 2026-12-20: created this status file so every session starts with full context.
