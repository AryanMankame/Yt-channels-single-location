# Puzzle kit
Shared parts for the puzzle Shorts (countdown, heart, struck-out number, people, cards, closing words).
1. Write `<video>/scene.js`: a `T` table of real word times, then `film({...})`. 2. `puzzle-kit/build.sh <video>` makes film.js.
3. In the video folder: `direct.mjs check film.js`, fix every FIX, look at check/sheet.jpg. 4. `direct.mjs all film.js --blur 2` (about 35 min on 4 cores; one at a time).
5. `puzzle-kit/mix.sh <video> <cut second> <name>` puts 4 s of silence before "Comment..." and mixes the voice.
Gotchas: `D.marks` and `D.mark` are taken by the toolkit. Cards stacked on cards need a higher renderOrder or their clear corners cut holes. Labels must match the voice word for word.
