# Database schema

What is stored, where, and what comes later. The first migration is [`supabase/migrations/20261226000000_unblock.sql`](../supabase/migrations/20261226000000_unblock.sql); its comments explain each table in place.

- [1. Principles](#1-principles)
- [2. What exists now](#2-what-exists-now)
- [3. The same data on the device](#3-the-same-data-on-the-device)
- [4. The same data on the Claude page](#4-the-same-data-on-the-claude-page)
- [5. Every table from the brief, decided](#5-every-table-from-the-brief-decided)
- [6. Tables to come](#6-tables-to-come)
- [7. Changing the schema](#7-changing-the-schema)
- [8. Export and deletion](#8-export-and-deletion)

## 1. Principles

1. **A table arrives with the code that writes to it.** Empty tables rot: they get designed for a guess and are wrong when used.
2. **Every row belongs to one person** and row-level security says so on every table, without exceptions.
3. **Records, patterns, guesses and suggestions are different things** and never share a table. Something that was observed can't be confused with something a model thought.
4. **Process and outcome are separate.** Weight is not in the same table as walking, and nothing joins them into a score.
5. **Calculated things aren't stored** when they can be worked out quickly from records: trends, streaks, "how often did this help". A stored total can be wrong; a calculated one can't.
6. **The device makes the ids and the times,** so work done offline keeps its identity.
7. **Deleting keeps the id and nothing else.** Other devices need to hear about it.
8. **Units are fixed:** kilograms, centimetres, seconds, UTC. The screen converts.

## 2. What exists now

```mermaid
erDiagram
  profiles ||--|| auth_users : "is"
  unblock_sessions }o--|| auth_users : "belongs to"
  unblock_sessions ||--o{ intervention_runs : "tried"
  intervention_runs ||--o{ unblock_steps : "answered"
  set_downs }o--|| auth_users : "belongs to"
  ai_calls }o--|| auth_users : "belongs to"
```

| Table | One row is | Worth knowing |
|---|---|---|
| `profiles` | A person | Name, country, what they do for fun, "about me", and whether the coach may read it. All optional |
| `unblock_sessions` | One time UNBLOCK was used | Way in, how it ended, what it was about, the final ten weights as JSON (always read whole), the line left for next time |
| `intervention_runs` | One exercise or question inside it | The script's key, the kind of stuck it was chosen for, how it ended. This is what the engine learns from |
| `unblock_steps` | One answer | The step's key, the answer, and their own words if they typed any |
| `set_downs` | One thought put on the water | When it comes back, or never. Keeps a loose link to its session, because the thought may outlive it |
| `ai_calls` | One request to the coach | Time, tokens, model, prompt version, result. Never words. It is also what the hourly limit counts, so it can be added to but not changed |

**Script keys are not foreign keys.** The library is code and is versioned in git. A key that no longer exists still shows its history, under a name made from the key; see [Changing the schema](#7-changing-the-schema).

**Security.** One policy per table: `user_id = auth.uid()`, for reading and for writing. Child tables carry `user_id` too and point at their parent with both columns, so a row can't be attached to someone else's session even by mistake. The signed-out role has no rights at all.

**Three functions** are the whole interface for sync:

| Function | Does | Runs as |
|---|---|---|
| `save_records(batch)` | Saves sessions, set-downs and the profile in one transaction. Older versions are ignored. Sending twice changes nothing | the person |
| `changes_since(cursor, page)` | Everything that changed, and the next cursor. The cursor stays ten seconds behind, so a save that was still finishing isn't missed | the person |
| `erase_my_data()` | Deletes every row of the caller, including the call log | the owner, tied to the caller's id |

A device whose clock is far ahead can't win every argument from then on: times are cut to five minutes from now.

## 3. The same data on the device

IndexedDB, database `project-70`, version 1.

| Store | Key | Holds |
|---|---|---|
| `records` | `[kind, id]` | `{ kind, id, updatedAt, deleted, body, dirty }`. `dirty` is 1 until it has been sent |
| `meta` | a name | Choices for this screen (`prefs`) and one sync cursor per account |

`body` is the whole object as the engine uses it (`Session`, `SetDown`, `Profile` in `src/engine/types.ts`). One write per answer, no joins. What only matters while a session is open (the current screen, how much effort is still worth asking for) is stored here and not in PostgreSQL.

Choices for the screen (picture or world, calm motion, reading aloud) stay on the device on purpose. A phone and a laptop deserve different ones.

## 4. The same data on the Claude page

The private page has a small document store. Each record is one document under `data/users/<user>/`, named `<kind>~<id>`, with a `sentAt` time that serves as the cursor. Only its owner can read it. Same `Remote` interface, same rules.

## 5. Every table from the brief, decided

The brief listed 27 tables to consider. Nothing was created just because it was on the list.

| From the brief | Decision |
|---|---|
| profiles | **Exists** |
| user_preferences | **Merged.** About the person: in `profiles`. About the screen: on the device |
| interventions | **Exists as code,** `src/library`. A table would let the text and the tests drift apart |
| intervention_outcomes | **Exists** as `intervention_runs.outcome`. An outcome without its run means nothing |
| reflections | **Merged for now:** the line for next time is `unblock_sessions.note`, typed words are in `unblock_steps`. A table of its own only if reflections ever exist outside a session |
| ai_conversations | **Exists differently.** What was said is part of the session (`unblock_steps.said` and `.text`), what it cost is in `ai_calls`. There are no free-standing chats |
| goals | **Phase 4 and 6,** as `ambitions`: what is wanted for its own sake, and the next piece. No target weights with dates |
| weight_entries, body_measurements | **Phase 4,** together as `body_readings`. Same shape: a date, a kind, a number |
| daily_activity | **Phase 4,** as `days`: steps, sleep, one row per date |
| workouts, workout_exercises, exercise_records | **Phase 4,** as `workouts` and `workout_sets`. Personal bests are calculated |
| progress_photos | **Phase 4, on the device only.** The server gets no picture of a body unless that is asked for one day, encrypted |
| meals, hunger_fullness_logs, eating_reflections | **Phase 5,** as one table, `eating_moments`. It has no field for calories, so nobody can start using one |
| emotional_events | **Phase 6,** not as a diary. `unblock_sessions` already records hard moments. `recoveries` adds when it lifted |
| comparison_events | **Phase 6,** as `comparisons`, filled from UNBLOCK answers and corrected by hand |
| personal_beliefs | **Phase 6,** as `beliefs` and `belief_evidence` |
| achievements | **Phase 7.** Calculated from records by rules in code. Only the moment it was first shown is stored |
| challenges, sports_sessions | **Phase 7** |
| daily_missions | **Dropped.** A list of missions is what a blocked day can't use. Home shows one true line instead. Phase 4 may suggest one thing for today, calculated and never stored as a debt |
| personal_memories | **Phase 8,** as `insights` with evidence. See below |
| ai_insights | **Phase 8,** the same table, marked by where it came from |
| weekly_reports, monthly_reports | **Phase 9,** as one table, `reviews`, with a period |

## 6. Tables to come

Sketches, so that later phases start from a decision. Each gets `id`, `user_id`, `updated_at`, `deleted_at`, `synced_at`, a policy and tests like the ones above.

**Phase 4**

```sql
body_readings (measured_on date, kind text,            -- weight_kg, waist_cm, chest_cm, hips_cm, arm_cm, thigh_cm
               value numeric(6,2), source text)         -- hand, import
days          (day date, steps int, sleep_minutes int, sleep_felt smallint, source text)
workouts      (started_at, size text,                   -- full, short, one_set
               plan_key text, felt text, note text)
workout_sets  (workout_id, position, exercise_key text, reps int, seconds int, load_kg numeric,
               left_in_tank smallint, pain boolean)     -- pain stops progression for that exercise
```

The exercise list with its easier and harder versions is code, like the library. Trends (7-day and 30-day averages) are a view, calculated from what exists and silent below a minimum number of readings.

**Phase 5**

```sql
eating_moments  (at, hunger_before text, screen boolean, company boolean, fullness_after text,
                 second_portion boolean, enjoyed text, note text)
experiments     (area text, idea_key text, starts_on date, ends_on date, verdict text)  -- keep, change, drop
experiment_days (experiment_id, day date, happened boolean)
```

**Phase 6**

```sql
comparisons     (at, session_id, about text, seen_where text, concluded text)
beliefs         (sentence text, first_seen, status text)
belief_evidence (belief_id, side text, fact text, at)
belief_checks   (belief_id, at, feels_true smallint)
ambitions       (what text, wanted_for text, next_piece text, status text)
ambition_days   (ambition_id, day date, kind text)      -- touched, only imagined
recoveries      (started_at, lifted_at, what_shortened_it text)
```

**Phase 7**

```sql
sports_sessions (played_at, sport text, minutes int, fun text, focus text, score text)
challenges      (title text, measure text, best numeric, starts_on, ends_on)
attempts        (challenge_id, at, value numeric)
achievements    (rule_key text, first_shown_at)
```

**Phase 8: what the app believes it knows.** The one place where a guess may be stored, so it is the strictest.

```sql
insights (
  kind        text,        -- 'pattern' (calculated by code) | 'guess' (from a model)
  statement   text,
  confidence  text,        -- 'thin' | 'fair' | 'good', from counts, never from the model
  support     int,         -- records that agree
  against     int,         -- records that don't
  made_by     text,        -- rule key, or agent and prompt version
  status      text,        -- 'offered' | 'confirmed' | 'corrected' | 'rejected'
  correction  text,        -- in the person's words. Wins over everything else
  last_seen   timestamptz
)
insight_evidence (insight_id, source_table text, source_id uuid, agrees boolean)
```

An insight without evidence rows can't be saved (checked by a deferred constraint). Deleting a record deletes its evidence rows, and an insight that falls below its minimum disappears. A rejected guess is kept as rejected, so it isn't made again.

**Phase 9**

```sql
reviews (period text, starts_on date, facts jsonb, words text, prompt_version text, reaction text)
```

`facts` is calculated first and stored. `words` may only describe what is in `facts`.

## 7. Changing the schema

- One migration per change, named by date, never edited after it has run anywhere.
- Add a column or a table first, use it, and remove the old one in a later release. A phone that has been offline for a month still sends the old shape.
- `save_records` and `changes_since` have to learn about new tables in the same migration.
- Renaming an exercise means keeping the old key in the library with the new title. History is stored under keys.
- `npm run test:db` applies all migrations to an empty Supabase and runs every rule against it.
- A new version of the device database raises the number in `data/local.ts` and handles the upgrade there. Never clear what is unsent.

## 8. Export and deletion

**Export** is one readable file, `{ app, version, savedAt, profile, sessions, setDowns }`, made on the device. Restoring adds what is missing and keeps whatever is newer. A file that isn't a backup is refused with a sentence. The same format accepts a file with only a profile, which is how personal context can be loaded without typing.

**Delete one thing:** content goes at once on this device, and everywhere else at the next sync. The empty id stays.

**Delete everything:** `erase_my_data()` first, then the device. After it, not even the call log is left. The sign-in itself is removed in the Supabase dashboard.
