---
name: pro-script
description: Write or fix the voice-over of an explainer video to a professional standard, measured against 18 scripts from big science and documentary channels. Use for every long video script, or when a script sounds amateur or like AI.
---

# Professional explainer scripts

Built on 2026-12-28 from the transcripts of 18 videos (about 315 million views together): Kurzgesagt x5, Vsauce x2, Epic Spaceman x2, and one each from Veritasium, LEMMiNO, Be Smart, Primal Space, Aperture, Astrum, melodysheep, Real Engineering and fern. Short ones were read in full; long ones at the opening, middle and end. Learn the craft. Never copy their sentences.

## What amateurs do, and what professionals do

| | Professionals (range over the punctuated scripts) | Our rejected drafts |
|---|---|---|
| Words in a typical sentence (median) | 11 to 21, mostly 14 to 17 | 5, then 9 |
| Long sentences (top tenth) | 23 to 37 words | 11, then 21 |
| Sentences under 5 words | 1 to 15%, mostly 3 to 9% | 48%, then 12% |
| Sentences that are questions | 0 to 16%, mostly 2 to 8% | 8% |
| Speaking speed | about 140 to 180 words a minute; slower only for slow, visual films | |

The biggest difference: professionals speak in complete sentences that each carry a fact and a reason. Amateurs chop thoughts into dramatic pieces.

## How the professionals build it
1. **Open on something solid.** A plain, surprising statement about the subject, a real event with a date and a place, or a common belief that is wrong. Not a mood, not a greeting for its own sake.
2. **Say what the film will find out, within the first minute.** One clear question, plus why the answer matters or where it leads. The viewer should be able to repeat it.
3. **Build a chain of causes.** Each paragraph exists because of the last one. The joints are logic words (because, so, which means, as long as, until), not announcements (but here's the thing, hold on, everything changes).
4. **Prove it with the real world.** A named scientist, a year, an experiment, an instrument. One roughly every two minutes. This is what stops a script from sounding made up.
5. **Turn every big number into a thing.** Give the number once, then one everyday comparison. Never two comparisons for one number, unless the second is much funnier or clearer.
6. **Name a term only after the viewer has met the thing itself.** Explain first, then: today we call it...
7. **Correct a belief with care.** State what people think, show where it fails, give the better version.
8. **Say what isn't known,** plainly. It builds trust.
9. **End by widening the view.** Return to the first image or question and show it means more now. One calm thought. No slogan.

## Sentence rules
- Full sentences by default. A very short sentence is a tool for one moment: about one in twenty, never two in a row.
- Every sentence must add a fact, a cause, a picture or a turn. If removing it changes nothing, remove it.
- Use exact words: absorbed, scattered, reaches. Not magic, crazy, insane, mysterious.
- Vary length on purpose: a long sentence that explains, then a medium one that lands it.
- No lists of fragments for drama. No "X. Y. Z." rows.
- No fake endings ("mystery solved"), no begging questions ("right?"), no fake-deep last lines ("something. Or someone.").
- "You" is for things that are true of the viewer, not for decoration.
- Simple words for non-native speakers, but not childish ones. Explain; don't talk down.
- Read it aloud. If a line can't be said in one breath, split it. If it sounds like an advert, rewrite it.

## Steps
1. **Research sheet:** the question, the answer in two sentences, 5 to 8 checked facts with sources, 1 or 2 real people or experiments, the best comparison, what is unknown.
2. **Chain:** 6 to 8 beats in one line each. Between every two write "because", "so" or "but". If "and then" is the only word that fits, the order is wrong.
3. **Draft** in full sentences, with a PICTURE line per beat. Don't describe what the picture already shows.
4. **Measure:** `python3 measure.py SCRIPT.md` (if this file is not there, count by hand). Aim for a median of 12 to 17 words, under 8% very short sentences, under 10% questions.
5. **Stranger test:** underline every line a bored viewer would skip and every line that only sounds clever. Cut or replace them.
6. **Fact check** every number and every "always", "never", "first", "all".
7. Then use `story-loop` to check the stakes, the big question and the re-hooks. If the two disagree, keep the clear sentence.

## Voice-over text
One calm style line in the tool's style box. In the text use punctuation for rhythm; add a pause tag only where the picture needs silence, at most two per block.
