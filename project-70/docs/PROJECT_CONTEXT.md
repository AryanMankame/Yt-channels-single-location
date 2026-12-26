# Project context

Read this first. It says what Project 70 is, who it is for, and the ideas everything else has to answer to.

## In three sentences

Project 70 is a private, personal operating system for one person's health, thinking and everyday progress. Its centre is **UNBLOCK**: a button that is always there, for the moments when the mind is stuck and even opening an app feels like work. Everything else (training, eating, sport, patterns, reviews) is built around that, so that the app is most useful on the worst day, not the best one.

## The one test

> I should be able to open Project 70 when my mind is completely blocked and receive a useful, manageable next step without being overwhelmed.

Every decision in these documents was made by asking whether it helps that sentence come true. When two good ideas conflict, this one wins.

## Who it is for

This repository is public, so the person isn't described here. For design purposes it is enough to know that the app has one user, that they are sometimes blocked, and that they prefer direct, practical and honest words to slogans.

Who it is for, in detail, lives in two places only: in the app's own data, and in the git-ignored folder `private/`. See [Privacy of this repository](#privacy-of-this-repository).

## The twelve principles, and what each one changed

A principle that didn't change anything is decoration. These did.

| Principle | What it did to the product |
|---|---|
| Process over destination | No target weight anywhere in the interface. Outcomes and process are stored in separate tables and will be shown in separate places. |
| Improvement over perfection | "I can't" is a normal answer. It makes the step smaller and is never recorded as a failure. |
| Self-competition over comparison | No other people exist in this app: no leaderboards, averages or percentiles. Play starts with "the only score to beat is your own". |
| Awareness over restriction | Food is never counted, scored or called good or bad. A test fails if the words "calorie" or "cheat meal" appear in the library. |
| Consistency over intensity | Every session with at least one real step becomes a permanent light. Size doesn't matter, and there is no streak to break. |
| Play over obligation | `play-first` uses the person's own sport as two-minute games. The Arena opens with play, not a training plan. |
| Ambition without external validation | The comparison scripts look for the part of a wish that is wanted for itself. The coach is told that wanting big things is welcome. |
| Recovery without guilt | "Rest on purpose" is a real intervention that counts as much as any other. |
| Evidence over motivation | The app only says "this helped last time" when there are recorded answers behind it, and shows the count. |
| Action without motivation | The first thing after a tap is something to do with the body or the room, not a reason to feel better. |
| Growth isn't the whole identity | The Sanctuary says "Nothing is needed from you yet." Nothing on it is ever a task. |
| Adaptability over rigid plans | The engine learns from every answer, forgets slowly, and lowers what it asks for as soon as something is too much. |

## What it must never do

- Diagnose, or use clinical words about the person.
- Recommend crash diets, skipped meals or exercise as payment for food.
- Shame, count missed days, go dark or break because goals were missed.
- Make up something that happened. Every sentence about the past is built from records.
- Block help behind a form, a login, a loading 3D scene or a network connection.
- Pretend to be a person's only support. "I need a person" is on every UNBLOCK screen.

## Where it stands

Phases 1 to 3 are finished: discovery, the visual experience, and the Sanctuary with a working UNBLOCK. The current state, known gaps and next tasks are kept in [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) and [IMPLEMENTATION_ROADMAP.md](IMPLEMENTATION_ROADMAP.md). If a document and the code disagree, the code is right and the document is a bug.

## Privacy of this repository

This GitHub repository can be read by anyone.

- Never write weights, names, addresses, employers, health details or anything told in confidence into a tracked file, a commit message or a test.
- Personal context for development goes into `project-70/private/`. It is git-ignored, along with `*.private.md`, `*.private.json` and `.env*`.
- Before each commit, search the staged lines for personal details and keys. The command is in [TESTING_STRATEGY.md](TESTING_STRATEGY.md#before-every-commit).
- Moving Project 70 into its own private repository would be better than all of these rules. It is the first open recommendation in the roadmap.

## Words used in the code and the documents

| Word | Meaning |
|---|---|
| **Entry**, or way in | One of the ten answers to "What is happening right now?" |
| **State** | One of ten kinds of stuck. The engine keeps a weight for each, never a label for the person. |
| **Script** | A short tree of steps. A `help` tries to change something, an `ask` finds out one thing. |
| **Step** | One screen: one instruction or one question. |
| **Run** | One script being used once, with its outcome. |
| **Session** | Everything from opening UNBLOCK to closing it. |
| **Light**, or lantern | A finished session in which at least one thing was done. |
| **Set-down** | A thought put on the water, to come back at a chosen time or never. |
| **Brief** | Exactly what the AI coach is told for one turn. Settings shows it. |
| **Guard** | The code that checks what the coach answered before anyone sees it. |
| **Host** | Where the app is running: its own server, or a private page inside Claude. |
| **The world** | The 3D scene. It shows the app's state and never holds any. |

## The documents

| Document | Answers |
|---|---|
| [PRODUCT_REQUIREMENTS.md](PRODUCT_REQUIREMENTS.md) | What it does, for whom, and how each screen behaves |
| [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md) | How it is put together, why, and how to change it |
| [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) | What is stored, what is deliberately not stored, and what comes later |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | How it looks, moves and speaks, and the five places |
| [AI_AGENT_SPECIFICATIONS.md](AI_AGENT_SPECIFICATIONS.md) | The coach that exists, the seven that are planned, and their limits |
| [INTERVENTION_LIBRARY.md](INTERVENTION_LIBRARY.md) | Every script, why it might help, and the evidence |
| [TESTING_STRATEGY.md](TESTING_STRATEGY.md) | What is tested, how, and what isn't |
| [IMPLEMENTATION_ROADMAP.md](IMPLEMENTATION_ROADMAP.md) | The ten phases and the next tasks |
| [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) | What happened, what works, what is known to be missing |
