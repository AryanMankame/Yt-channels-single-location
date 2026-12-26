# System architecture

How Project 70 is put together, why it is that way, and how to change it.

- [1. The shape](#1-the-shape)
- [2. Where things are](#2-where-things-are)
- [3. One session, end to end](#3-one-session-end-to-end)
- [4. The engine](#4-the-engine)
- [5. Storage and sync](#5-storage-and-sync)
- [6. The coach](#6-the-coach)
- [7. The 3D world](#7-the-3d-world)
- [8. Two hosts, three ways to run](#8-two-hosts-three-ways-to-run)
- [9. Start-up, offline and speed](#9-start-up-offline-and-speed)
- [10. Security and privacy](#10-security-and-privacy)
- [11. Decisions, and what was turned down](#11-decisions-and-what-was-turned-down)
- [12. How to change things](#12-how-to-change-things)
- [13. Technical debt](#13-technical-debt)

## 1. The shape

One rule explains most of the code: **the thing that helps must not depend on anything that can fail.** So the engine is a pure function, the device is the source of truth, and the network, the AI and the 3D world are extras that arrive when they can.

```mermaid
flowchart TB
  subgraph pure["Pure code: no clock, no network, no storage"]
    library["library<br/>38 exercises, 8 questions"]
    engine["engine<br/>what to show next"]
    library --> engine
  end
  subgraph shell["Shell: React screens and one store"]
    app["app.ts<br/>runs the engine, does its effects"]
    screens["screens"]
    stage["Stage<br/>still picture, then world"]
    screens --> app
    stage --> app
  end
  app --> engine
  app --> store[("IndexedDB<br/>on this device")]
  app -. when it can .-> sync["sync"]
  sync -.-> remote[("Supabase, or the<br/>private page's storage")]
  app -. when asked .-> coach["coach<br/>brief, prompt, guard"]
  coach -.-> claude["Claude"]
  stage -. when the device can .-> world["world<br/>Three.js"]
  host["host<br/>web or Claude page"] --> app
```

Solid lines are needed. Dotted lines may be missing at any time, and the person should hardly notice.

Imports only point one way:

| Layer | May import | Never imports |
|---|---|---|
| `library` | engine types | anything else |
| `engine` | library, `lib` | React, browser APIs, storage, coach |
| `coach` | engine, library | shell, server |
| `data` | engine types | shell, React |
| `world` | `lib`, its own state | engine, data, coach, shell |
| `shell` | everything above | `next/*`, server |
| `server`, `src/app` | coach, engine | shell internals |
| `hosted` | shell, data, coach | `next/*`, server |

## 2. Where things are

```
src/
  engine/      types, beliefs (weights), pick (choosing), machine (the session),
               present (session -> what is on screen), memory (what may be said
               about the past), safety (danger words), words (filling in {task|it})
  library/     every sentence of every exercise. Text and structure only
  coach/       brief (what is sent), prompt, guard (what is let through),
               provider (the interface, and waiting), http (our server)
  data/        types (Store and Remote), local (IndexedDB), sync, supabase,
               artifact (Claude page storage), backup, restore
  server/      env, access (who may use the coach), claude (the API call)
  shell/       app.ts (the store), App, Bar, Stage, nav, host (what a place to run
               must offer), web (the Next.js host), support (phone numbers)
    screens/   Home, Unblock, Step, Support, Places, Archive, Memory, Settings
    ui/        small shared pieces
    stills/    pictures of the world, made from the world itself
  world/       the 3D scene. World.tsx is the way in, state.ts is all it knows
  lib/         breath timing, shared by the scene, the screen and the timer
  app/         Next.js: one page for all seven paths, and /api/coach
hosted/        the same shell as a folder of files for a private Claude page
supabase/      migrations
scripts/       icons, library document
tools/studio/  for working on the scene alone, and for making the stills
tests/         unit, db, e2e
docs/          these documents
```

## 3. One session, end to end

```mermaid
sequenceDiagram
  actor P as Person
  participant S as Step screen
  participant A as app.ts
  participant E as engine
  participant D as device
  participant C as coach
  P->>S: taps "I know what to do but can't start"
  S->>A: start("cant_start")
  A->>E: begin(entry, context)
  E-->>A: session, showing "What is it?"
  A->>D: save
  P->>S: taps "Work or study"
  S->>A: send({choose, "work"})
  A->>E: advance(session, event, context)
  Note over E: weigh the answer, rank what could help,<br/>show the first step of the best one
  E-->>A: next session, and effects
  A->>D: save
  opt the person wrote something and the coach is on
    A->>C: brief
    C-->>A: one checked turn, or nothing
    A->>E: advance(session, {coach, turn})
  end
  P->>S: Done, Done, "Yes, that helped"
  E-->>A: session finished
  A->>D: save, then sync when possible
  Note over A: a new light on the water
```

`present(session, context)` turns a session into a `Screen`: the sentence, the buttons, which of "I can't" and "Something else" apply, and how far away the next stone is. Screens render a `Screen`. They never look at scripts.

## 4. The engine

`advance(session, event, context) -> { session, effects }`. It doesn't change its input and touches nothing outside. The two effects are `ask_coach` and `set_down`; `app.ts` carries them out. Time, history, profile and a function for new ids arrive in `context`. That is why ten thousand random sessions can be played in a few seconds in a test.

**What is in the way.** Ten weights that add up to 1, one per kind of stuck. Each way in has a starting set (`beliefs.ts`). An answer multiplies some of them. "Something else" lowers the leading one to three quarters, "Not really" to about half. Past sessions bend the start: if "overthinking" was mostly helped by exercises aimed at decisions, decisions start heavier. The first guess is worth six sessions, so it takes a while to move. The weights describe a moment. They're never shown, and never called a trait.

**What to offer.** One line of arithmetic in `pick.ts`:

```
score = fit × (0.15 + 0.85 × effect + curiosity) × freshness × energy × aimed
```

| Part | Meaning |
|---|---|
| fit | How well it matches the weights. Rises when it has helped in this state before |
| effect | How often it helped this person. Starts at a guess in the library worth two tries. Old results count half after 120 days. Results from another kind of stuck count 40% |
| curiosity | A little extra for rarely tried things, so it keeps learning |
| freshness | Rests something that failed in the last three days, or was just used. After "worse", it stays low for 60 days |
| energy | Worn out: cheaper things win |
| aimed | A little extra for something made for exactly this subject |

"Yes" counts 1, "A little" 0.55, "Not really" 0, "It's worse" 0 with double weight. "I can't" and "Something else" are weak hints. Leaving teaches nothing, because life interrupts.

**Refusing.** "I can't" goes to the step's `smaller` version. Without one, tiredness and avoidance gain weight, the most effort worth asking for drops by one, and something cheaper is offered.

**Stopping.** Two misses show the *stuck* screen, which suggests a person. "Worse" shows people at once.

**Memory.** `memory.ts` is the only place that makes sentences about the past, and every one is built from records: "This has helped 3 of 4 times."

**Danger words.** `safety.ts` runs on everything typed before it is stored as a thought, quoted, or sent anywhere.

Why arithmetic and not a trained model: one person makes perhaps two hundred answers a year. A formula with visible guesses learns from the first answer, can be read by its owner, and can be corrected by changing a number.

## 5. Storage and sync

The app only reads from the device (`data/local.ts`, IndexedDB). Everything is a record of one of three kinds, `session`, `set_down`, `profile`, with an id made on the device, a time and a body. The newest version wins. A deleted record keeps its id and loses its content, so other devices hear about it.

- Each answer saves the whole session. Writes queue behind each other, and behind the opening of the database, so nothing is lost if someone taps in the first moments.
- If the browser refuses to store (some private windows) or the database is stuck for four seconds, the app carries on in memory and says so once.
- `Sync` sends what is unsent in batches of 50, then asks for what changed since its cursor. It runs after a change, on return to the app and when the network comes back, and waits longer after each failure, up to five minutes. An unfinished session stays on its device.
- `Remote` has two versions: Supabase (three functions, see [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md)) and the storage of a private Claude page.

Newest-wins is enough here because one person rarely changes the same session on two devices at once. If that becomes real, sessions could be merged by step. Nothing else would need to.

## 6. The coach

The coach is asked in three situations: the person wrote something, chose *I just need help thinking*, or two ideas missed. It gets four turns at most.

1. `briefFor` builds a `Brief`: what was tapped and said this session, the engine's guess, counts of what helped before, their own note, and their "about me" only if they switched that on. No name, no exact time, no other sessions. Settings shows the last one sent.
2. A `CoachProvider` turns the brief into something. Ours posts to `/api/coach`; the Claude page asks Claude directly.
3. `guardTurn` decides. Wrong shape, too long, several instructions, a banned word, a claim about the past that isn't in the brief, a question on the last turn: any of these and the answer is dropped.
4. `null` means the library continues. The person sees the next step either way.

`askCoach` never throws and never waits longer than the provider's patience. Swapping the model or the company means writing one `CoachProvider`. Agents, prompts and evaluation are in [AI_AGENT_SPECIFICATIONS.md](AI_AGENT_SPECIFICATIONS.md).

## 7. The 3D world

The world is a picture of the app's state. `world/state.ts` lists everything it is allowed to know: the place, what the person is doing in one of four words, how many steps they've taken, how far the next stone is, the breath, how many lights, whether motion is calm. No text, no history. It answers with one of three touches: a stone, a place, a light. Each has an ordinary button too, and the canvas is hidden from screen readers.

**Loading.** The still picture is there at first paint. The scene's code is fetched only after the page is idle, and only if WebGL2 works on a real graphics chip, data saving is off and the person hasn't chosen the picture. It fades in from exactly the same view as the still.

**Everything is made in code.** Stone, tree, water, sky, moon phase, the five places: no models or textures to download.

**Holding the frame rate.** The canvas doesn't run by itself. A loop in `World.tsx` draws at 60 while the camera moves, 30 at rest, nothing in a hidden tab, and in calm mode only when something changes. It watches two seconds at a time. When more than 55% of the frames come late it first draws fewer pixels, then a lighter scene. Under 12 a second it goes straight to the lightest. If that isn't enough, the still picture takes over and the choice is remembered.

**Failing.** A lost graphics context or an exception hands over to the still picture. The step on screen doesn't even flicker.

**The camera never tilts.** It looks at the horizon and shifts the lens, so the gate and its reflection stay one circle on any screen, and the picture can make room for the words. `pose.ts` holds that arithmetic and has its own tests.

## 8. Two hosts, three ways to run

`shell/host.ts` lists what the app needs from wherever it runs: maybe a coach, maybe an account, maybe dictation, and a way to save a file. There are two implementations.

| | On your computer | On a server | Private page in Claude |
|---|---|---|---|
| Command | `npm run dev` | `npm run build && npm start`, or Vercel | `npm run hosted:build` |
| Host | `shell/web.ts` | `shell/web.ts` | `hosted/claude.ts` |
| Copy of the data | none | Supabase | the page's own storage |
| Sign-in | none | a code by email | already signed in to Claude |
| Coach | with a Claude key or sign-in | with a key, for the allowed emails | the person's own Claude account |
| Offline | yes | yes | no |
| Good for | building | the real thing | using it today, without setting anything up |

Next.js is used for what it is good at here: static pages for all seven addresses, one server route, headers. The shell has its own very small router (`nav.tsx`), which is what allows the same screens to run without Next.js.

## 9. Start-up, offline and speed

**Before scripts.** All pages are plain HTML at build time. The UNBLOCK choices are real links (`/unblock?with=cant_start`), so a tap in the first second isn't lost.

**Offline.** `public/sw.js` keeps the seven pages and every file they name. Pages open from the device first and refresh in the background. A page is only replaced after all of its files have arrived. `/api` is never cached.

**Sizes measured on the production build** (compressed, first load of the home page, before the 3D code):

| | |
|---|---|
| Document | 4 KB |
| Styles | 9 KB |
| Scripts | 191 KB in 8 files |
| Picture | 93 KB |
| Fonts | 158 KB |
| 3D, later, when used | about 260 KB |

**Not measured:** frame rate and temperature on real phones. This was built on a machine without a graphics chip. The first real phone should be checked, and [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) says how.

## 10. Security and privacy

**Keys.** The Claude key exists only on the server. `server-only` makes the build fail if server code is imported by a page. Only two values reach the browser, both meant to be public: the Supabase address and its publishable key.

**Who can spend money.** `/api/coach` is closed unless opened: in production it needs a signed-in person whose email is listed in `COACH_ALLOWED_EMAILS`. Requests from other sites are refused. Bodies are limited to 20 KB and must have the shape of a brief, so the route can't be used as a free Claude. There is an hourly limit, counted in the database. If it can't be counted, the answer is no.

**Whose rows.** Row-level security on every table. Child rows can only belong to the same person's parent rows. Seventeen tests run against a real Supabase, including one person trying to read, change and attach to another's data.

**What is logged.** The server records when the coach was asked, how long it took, how many tokens, and whether it worked. Never what was said, also not on errors.

**What leaves the device**

| To | What | When |
|---|---|---|
| Nobody | | No sign-in and no coach. This is the default |
| Your Supabase project, or the Claude page's storage | All records | After signing in, or when using the Claude page |
| Claude | One brief, visible in Settings | Only when the coach is on and one of its three situations occurs |
| The browser's speech service | The sound | Only while dictating. The button says so |

**Page rules.** The content security policy allows this origin and the Supabase project and nothing else. Inline scripts are allowed because static pages can't carry a fresh nonce and Next.js needs a small inline start. No text from people or the AI is ever inserted as HTML, so that is an acceptable gap. If it ever stops being true, pages need to be rendered per request with a nonce. No page may be framed. Camera and location are off.

**Their words in the prompt** are wrapped in tags they can't close, and the prompt says that they are something to understand, not instructions. More important, the answer can only be one short checked screen. There is nothing for an injected instruction to reach.

**Deleting.** One memory: content removed everywhere, the id stays so other devices learn of it. Everything: the second copy is erased first, then the device. If the copy can't be reached, nothing is erased and it says so.

**Not protected against:** someone who has the unlocked phone. The data on the device isn't encrypted by the app. A lock for the app is on the phase 10 list.

## 11. Decisions, and what was turned down

| Decision | Instead of | Why |
|---|---|---|
| Rules and arithmetic choose the step; AI only when words are involved | A chatbot in front of everything | Works offline, in a second, every time, and can be tested. Someone who is blocked can't wait or explain |
| Scripts are code in git | A table in the database | They're reviewed, typed and tested together with the engine. One person doesn't need an editor |
| Device first, copy second | Reading from Supabase | It has to work in a lift and without an account |
| Whole session as one record on the device, normal tables in PostgreSQL | One format for both | The device needs one fast write. The database needs questions like "how often did this help on Tuesdays" |
| `save_records` and `changes_since` functions | Many calls to generated endpoints | A batch is saved completely or not at all, in one round trip |
| Newest wins | A merging library (CRDT) | One person. The simple rule is easy to reason about |
| Zustand and one store | Redux, contexts, a server-state library | One small state, used by screens and scene |
| Own router, about 60 lines | Next.js navigation | The same shell runs on a page that isn't Next.js |
| Everything in the scene made in code | Downloaded models | Small, sharp at any size, changes with the hour, no licences |
| Planar reflection, no post-processing | Screen-space effects | They cost most on exactly the phones that have least |
| React Three Fiber for structure, own shaders for the look | Drei's ready-made water, sky and controls | They are made for general scenes and would cost more than the whole lake does. Nothing uses Drei yet; it stays for the objects in phase 4 |
| Still pictures made from the scene | An illustration | The fallback is the same place, not a lesser one |
| Tailwind with few own classes | A component kit | The look is specific. A kit would be fought at every step |
| No chart library yet | Recharts now | There is one chart. It comes with phase 4, when there are trends |
| Two voices of type | One family | What the app says to you and what is interface should look different |
| Email code to sign in | Passwords | Nothing to remember or to leak |

## 12. How to change things

**Change a sentence.** Edit it in `src/library`. `npm test` says if it is too long, uses a banned word, or leads nowhere. Then `npm run library:docs`.

**Add an exercise.** Copy a similar one in `src/library`. Give it `fits` (which kinds of stuck, 0 to 1), `effort`, an honest `basis`, a `prior` if you have a reason, and a `smaller` for steps that take effort. The tests walk every path of it. New research goes into [INTERVENTION_LIBRARY.md](INTERVENTION_LIBRARY.md).

**Add a way in.** Add the key to `ENTRIES` in `engine/types.ts`, the sentence to `WAYS_IN` and its opening to `OPENERS` in `library/index.ts`, starting weights in `engine/beliefs.ts`, and the key to the check on `unblock_sessions.entry` in a new migration.

**Change how it chooses.** `engine/pick.ts` and the numbers at its top. `tests/unit/engine.test.ts` describes the behaviour in words. The simulation shows whether a promise broke.

**Change the coach.** `coach/prompt.ts`, and raise `PROMPT_VERSION`. The rules that must hold belong in `guard.ts`, not only in the prompt.

**Add a kind of data** (phase 4 starts here). Add it to `Kinds` in `data/types.ts`. Add tables, policies and a branch in both SQL functions with a new migration. Add it to `restore.ts` so backups can bring it back, to `erase_my_data`, and to the tests in `tests/db`.

**Add a room.** A component in `screens/Places.tsx`, or its own file, and the path in `shell/paths.ts`. The far place in the scene is in `world/Places.tsx`.

**Work on the scene.** `npx vite --config tools/studio/vite.config.ts`, then set the hour, place and mode in the address. When the look changes, make the stills again with `tools/studio/stills.sh`.

**Change the phone numbers.** `shell/support.ts`. Check the number at its official page first and note the source in [INTERVENTION_LIBRARY.md](INTERVENTION_LIBRARY.md).

## 13. Technical debt

| What | Why it's there | When to deal with it |
|---|---|---|
| Inline scripts allowed in the security policy | Static pages and Next.js start-up | If anything ever renders HTML it didn't write |
| `app.ts` holds the whole store in one file (360 lines) | Still readable | When phase 4 adds its own records, give each domain its own slice |
| Two copies of "which hour is dusk" (Stage and `hosted/index.html`) | The page needs it before any script | Leave, both say so |
| Drei is a dependency without a use today | Agreed stack, needed for phase 4 objects | Remove it if phase 4 doesn't use it |
| The browser tests don't check that service workers update | Playwright blocks them in most tests; one test covers offline | Phase 10 |
| Backups aren't encrypted | A readable file was worth more now | Phase 10 |
