# Product requirements

What Project 70 does, how each screen behaves, and how we will know it works. The principles are in [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md).

- [1. The problem](#1-the-problem)
- [2. Goals and non-goals](#2-goals-and-non-goals)
- [3. Journeys](#3-journeys)
- [4. Features, by phase](#4-features-by-phase)
- [5. Screens](#5-screens)
- [6. How UNBLOCK behaves](#6-how-unblock-behaves)
- [7. How everything else behaves](#7-how-everything-else-behaves)
- [8. Rules for every new feature](#8-rules-for-every-new-feature)
- [9. How we know it works](#9-how-we-know-it-works)
- [10. Risks](#10-risks)
- [11. Open questions](#11-open-questions)

## 1. The problem

Most health and habit apps assume the person is willing and able, and only needs a plan. They ask for numbers, show what was missed and send reminders. On a good day that works. On a bad day it adds one more thing to fail at, and bad days are what decide whether a change lasts.

Three things usually go wrong together:

1. **Starting.** The person knows what to do and can't begin. More information makes it worse.
2. **Meaning.** Today is measured against other people or an imagined future, and loses.
3. **Recovery.** One miss turns into a week, because of the guilt and not because of the miss.

A chatbot doesn't solve this either. It needs the person to explain themselves, answers with paragraphs, and leaves the choosing to them.

## 2. Goals and non-goals

**Goals**

1. From a blocked mind to one doable step in under 30 seconds, without typing.
2. Get better at choosing that step, from what has really helped this person.
3. Support slow, lasting change in body and mind.
4. Keep ambition, and make the work itself the enjoyable part.
5. Be a place the person wants to open when nothing is wrong.

**Non-goals**

- Counting calories, macros or points.
- Diagnosis, therapy, medical advice or crisis care.
- Social features of any kind, including sharing progress.
- Maximising time spent in the app. A good session is short.
- Reminders that chase. At most, the person can ask for one.

## 3. Journeys

**The blocked evening.** 22:30, on the sofa, the thing isn't done. They open the app: a quiet lake at night, one lit stone, one button. They tap Unblock, then *I know what to do but can't start*. "What is it?" They tap *Work or study*. "Open the thing. Don't work on it." They tap *It's open*, or *I can't*, and the step gets smaller. Four taps later they have done something real, or have decided to stop for the day without owing anything. A new light is on the water.

**After scrolling.** Someone else's good news stings. They tap *I'm comparing myself with someone*. No question about feelings: "What did they get?" Then "What did you conclude about you?" Then one line: the first part happened, the second part you added. It ends with ten minutes of something nobody will see.

**With a plate in front of them.** They tap *I'm struggling with food* and *In the middle of it*. "Put the food down for one breath." Every branch allows eating more.

**The missed day.** Nothing on the screen mentions it. If they feel guilty and tap that, the plan gets questioned, not the person.

**The heavy moment.** They type something that sounds like danger, or tap *I need a person*. The app stops coaching and shows people to call, with the right numbers for the country, even offline.

**The good day.** They open it because it is beautiful. The line under the picture says that something helped yesterday, or simply that nothing is needed. They walk to the Archive and look at the lights, or play two minutes in the Arena.

**Three months in** (phases 4 to 9). The Observatory shows that evenings with a screen and evenings with a second plate tend to be the same evenings, with the counts, and says that it's a pattern and not a cause. The weekly review suggests one small experiment.

## 4. Features, by phase

Status: **done**, **part** (a first version is working), **later**. Each feature has to earn its place, so each says what it is for.

### Phase 3: Sanctuary and UNBLOCK (done)

| Feature | Why it exists | Status |
|---|---|---|
| Unblock on every screen, same place, same colour | It has to be findable without thinking | done |
| Nine ways in, plus "I can't explain it. Just help me." | Recognising is easier than describing | done |
| One step at a time, always with "I can't", "Something else" and "I need a person" | A step that can't be refused is an order | done |
| Smaller versions of every step that asks for effort | The way down is part of the design, not a failure | done |
| Ten kinds of stuck, weighed and updated by every answer | The same sentence can come from tiredness or from fear | done |
| Learning from "Did that help?" | Personal evidence beats general advice | done |
| Set a thought down, choose when it returns | Worry with an appointment is quieter than worry on hold | done |
| Permanent lights for finished sessions, each can be opened | Proof of having come back, with no way to lose it | done |
| Archive: what has helped, thoughts set down, every session | Trust needs to be inspectable | done |
| Two-minute games from the person's own sport | Movement that isn't exercise | done |
| People to call, by country, offline | Some moments need a person | done |
| AI coach for typed words, off until switched on | For what a library can't foresee | done, not yet tried against live Claude |
| Works offline, installs like an app, keeps everything on the device | Blocked moments don't wait for a network | done |
| Optional second copy in the person's own account | A lost phone shouldn't erase the evidence | done |
| Backup, restore, erase | It's their data | done |
| 3D world with a still-picture twin | A place, not a dashboard, without locking anyone out | done |
| Reading aloud and dictation | Some states make reading or typing hard | done |

### Phase 4: Training Grounds

| Feature | Why it exists | Status |
|---|---|---|
| Two starting movements that hand over to UNBLOCK scripts | The place shouldn't be empty until phase 4 | part |
| Home strength plan: push, pull, squat, hinge, carry, core, each with easier and harder versions | Muscle protects weight loss and makes daily life easier | later |
| Three sizes of every session: full, short, one set | "Too much today" needs an answer that still counts | later |
| Progression by a fixed rule (repetitions, then a harder version), with a pain check | Predictable, testable, safe. No model decides loads | later |
| Weight with 7-day and 30-day averages; raw numbers behind a tap; can be hidden completely | Single days are noise and shouldn't decide a mood | later |
| Measurements every few weeks: waist, chest, hips, arm, thigh | Shows change when the scale doesn't | later |
| Steps: weekly average, by hand first, import from the phone later | Walking is the easiest habit to keep | later |
| Mobility flows of five minutes | Stiff joints stop people before weak muscles do | later |
| Sleep: hours and how it felt | It explains a lot of "no willpower" days | later |
| Milestones for ability ("got up from the floor without hands") | Outcomes that can be felt | later |
| Progress photos, on the device only | Useful for some, harmful for others, so off by default | later |

### Phase 5: Eating intelligence

| Feature | Why it exists | Status |
|---|---|---|
| Four eating scripts inside UNBLOCK | The moment itself is where help is needed | done |
| "I'm eating": hunger before, screen or not, fullness after. Three taps, no food names needed | Builds awareness without a food diary | later |
| One experiment at a time, for up to a week, then keep, change or drop | Small changes that survive are worth more than a plan | later |
| Patterns with counts: time of day, screens, second portions, desserts that were enjoyed or not noticed | Shows where a small change would matter | later |
| Dessert on purpose | Planned and tasted beats forbidden and then eaten standing up | later |

### Phase 6: Mental patterns

| Feature | Why it exists | Status |
|---|---|---|
| Comparison, belief, guilt and meaning scripts | Help first, analysis later | done |
| Comparison log: where it came from, about what, what was concluded. Filled in by UNBLOCK answers | The trigger is often a place or an app, and that can be changed | later |
| Belief tracker: the sentence, facts for and against, how true it feels now and in a month | Beliefs change slowly, and only a record shows it | later |
| Ambitions: what is wanted for itself, the next piece to touch, days touched next to days daydreamed | Separates wanting to do it from wanting to have been praised for it | later |
| Recovery: how long hard spells last and what shortened them | The aim is faster recovery, not fewer feelings | later |
| Patterns and guesses kept apart, each can be corrected or deleted | The person is the authority on themselves | later |

### Phase 7: Arena and achievement

| Feature | Why it exists | Status |
|---|---|---|
| Two-minute games with a number in them | Play gets a body moving when training doesn't | part |
| Personal bests and the attempt before | The only fair opponent | later |
| Match and practice log: what was fun, one skill in focus | Turns sport into something to look forward to and get better at | later |
| Achievements from recorded events, for coming back, resting on purpose, finishing badly, trying something scary | Rewards the behaviour that keeps the rest alive | later |
| Six-week chapters with one theme and a soft ending | A horizon that is near and can't be failed | later |

### Phase 8: The other coaches

Seven more agents with narrow jobs, a shared memory with evidence, and an orchestrator. See [AI_AGENT_SPECIFICATIONS.md](AI_AGENT_SPECIFICATIONS.md).

### Phase 9: Life intelligence

Weekly and monthly reviews, and relationships between sleep, movement, eating, sport and mood. Always with the number of days behind them, never as causes. The world grows with real progress.

### Phase 10: Production readiness

Security review, accessibility audit with real assistive technology, tests on real phones, monitoring, restore drills.

## 5. Screens

| Path | Now | Grows in |
|---|---|---|
| `/` Sanctuary | The lake, one line, one button. Tap the first stone to unblock, or a far place to go there | 9 |
| `/unblock` | Ways in, then: step, listening, check-in, stuck, closing, people | 6, 8 |
| `/training` Training Grounds | Two ways to start moving. Says what isn't built yet | 4 |
| `/observatory` | When you tend to come, from real sessions. Says how much more it needs before it can show anything | 4, 6, 9 |
| `/arena` | Two minutes of your own sport | 7 |
| `/archive` | What has helped, thoughts set down, every time you came back | 6, 9 |
| `/settings` | You, coach, picture and sound, your data | all |

Rooms that aren't built say so in one sentence. There is no sample data anywhere.

## 6. How UNBLOCK behaves

**Opening.** One tap from any screen. "What is happening right now?" fits a phone without scrolling: nine plain sentences and one lime button, *I can't explain it. Just help me.* The buttons are real links, so a tap works even before the scripts have loaded.

**Asking.** At most one tapped question comes before the first thing to do. *Just help me* asks nothing at all.

**A step** is one sentence in large type. Under it:

| Button | Meaning | What happens |
|---|---|---|
| The lime one, worded as done ("It's open") | Did it | Next step |
| I can't | Too much right now | A smaller step. If there is none, the engine notes that energy is lower than thought, and offers something easier. Once per session it may ask what is in the way |
| Something else | Wrong direction | Another idea, never one already used in this session |
| I need a person | | People to call, always top right |

Kinds of step: do something, read something, wait with a timer, breathe with the ring on the water, choose, write. Writing always has a way past it.

**Checking.** After an exercise that was finished: *Did that help?* Yes, A little, Not really, It's worse. Two misses in a row stop the guessing and suggest a person. "Worse" goes straight to people. Exercises that already asked don't ask again.

**Closing.** One sentence, an optional line to leave for next time, then the Sanctuary. If at least one thing was done, a light appears where the person can see it land.

**Leaving in the middle.** × puts it aside. For two hours the home screen offers to carry on. After that it's quietly let go and stays in the Archive as it was.

**Typed words.** Checked on the device first for signs of danger. If there are any, the app shows people and says nothing else. Otherwise the words go to the coach if it's on, or are used by the scripts. Half-typed words survive a reload.

**The coach.** Used only when the person writes something, chooses *I just need help thinking*, or two ideas have missed. While it thinks, the screen asks for a slow breath. If there is no usable answer within its time limit (14 seconds, or 28 inside Claude), the library continues and nothing looks broken.

**Limits.** No session can go round in circles, repeat an exercise, or need more than a few taps to reach something to do. Tests hold these.

**Keyboard.** 1 to 9 choose, 0 is *just help me*, Enter is done, Escape puts it aside.

## 7. How everything else behaves

**The line at home** is the most useful true thing, in this order: a thought that is due back, a session left in the last two hours, something that helped in the last two days, or a quiet sentence for the hour. Never a task, never a count of missed days.

**A returned thought** offers three answers: Help me start, Tomorrow, Done with it.

**Memory** can be opened, read as it happened and deleted everywhere. What the app says about the past is always a count or a quote.

**Settings.** Everything is optional. Under the coach switch, one tap shows exactly what was sent last time.

**Saving** happens on the device at each answer. The second copy follows by itself. Being offline is not an error and isn't shown as one.

**Notifications.** None exist. The first candidate is a single evening note for a thought that is due back, and only if the person asks for it.

**When something breaks,** the message says what happened and what still works. No codes and no blame.

## 8. Rules for every new feature

1. It must still be useful, or at least harmless, on the worst day.
2. It adds nothing between the person and Unblock.
3. It never asks for more than three taps of input in one go.
4. It has a small version that counts fully.
5. It says how much data is behind any statement, and stays silent when there isn't enough.
6. It works without AI, without a network and without 3D.
7. It can be exported and erased.
8. If it can't say what it is for in one sentence, it isn't built.

## 9. How we know it works

There is one user, so there is no analytics. Nothing about use leaves the device or the person's own account. These can be read from their own data, and phase 9 will show them:

| Question | Good sign |
|---|---|
| How long from opening to the first thing to do? | Two taps, under 30 seconds |
| Do sessions lead to something being done? | At least one step done in 7 of 10 sessions |
| Does it help? | "Yes" or "A little" in 6 of 10 answers, after twenty sessions |
| Is it learning? | That share rises over the first three months |
| Does recovery get quicker? | Shorter gaps between a hard spell and the next ordinary day |
| Did it ever make things worse? | Every "worse" answer is worth reading, one by one |

Not measured on purpose: daily opens, minutes spent, streaks.

The real test is a question to the person every few weeks: *did you open it when it was hard, and were you glad you did?*

## 10. Risks

| Risk | What is done about it | What remains |
|---|---|---|
| Someone in danger gets an exercise instead of help | On-device check of everything typed, in English and some Hindi and Marathi; "I need a person" always visible; coaching stops | A word list misses things. It can't read what isn't written |
| Advice that harms health | No loads, diets or medical advice now. Phase 4 progressions follow fixed rules with a pain check | A doctor's view before starting hard training is still needed, and the app should keep saying so |
| Food features feeding an unhealthy focus | Nothing is counted or judged. Eating is always allowed in every branch | If eating feels out of control often, that needs a professional. Phase 5 has to say that at the right moment |
| The app becomes another thing to be good at | No streaks, scores, targets or missed days | Lights could still turn into a number to chase. Watch for it |
| The AI says something false or cold | Short structured answers, checked by code; no claims about the past without records; the library takes over | Not yet tried with live answers. Tone needs reading by a person |
| Private words leak | On-device by default; own account only; row-level security; no analytics; coach off by default; nothing personal in the repository | The repository itself is public. A private one is recommended |
| Data loss | Second copy, backup file, restore | Someone who never signs in and never backs up can lose the phone |
| Interest fades | Beauty, short sessions, evidence that it helps | Only real use will tell |
| The scope swallows the project | Ten phases, each useful alone. Nothing starts before the one before has been used | |
| Phone gets hot or slow | The world measures itself, steps down, and gives way to the still picture | Not yet measured on real phones |
| Cost of the coach | Rarely asked, small prompts, hourly limit, one allowed address | |

## 11. Open questions

These need the person, not more design.

1. After a week of use: which ways in are never used, and which sentence is missing?
2. Is *Not really* being tapped honestly, or out of politeness?
3. Should weight be visible at all in phase 4, or only its direction?
4. Which phone should set the performance target?
5. Is there a person who should be one tap away on the *I need a person* screen?
