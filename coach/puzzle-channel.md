# Puzzle channel (new, separate from Learn Things Fast): managed by Max

**Status (2026-12-21):** ideas only. Nothing built, no channel created, pilot not approved. Launch after the Dec 26 review as a 10-Short experiment. Learn Things Fast stays the priority.
**The user's rules:** original content, no cloning; each puzzle has a hidden skill; give ideas first and wait for an OK before building.
**Format:** each puzzle is a story you can follow in one breath. The hidden skill is named only after the reveal. Classic puzzle types get new stories and new constraints. Every answer is verified by code before it ships.

## How each Short works
1. A 15-25s story and puzzle. 2. A timer. 3. The animated answer. 4. Closing card "This practised: <skill>". 5. A callback in a later Short so the same skill returns.
Say "practised", never "improved": the evidence supports practising a technique with spacing, not broad brain boosts.

## Ideas
### Reason (planning and deduction)
- **The Night Ferry:** a courier crosses a river with 4-5 awkward items, boat fits one, new "can't be left together" rules each time. BFS proves the minimum crossings. Skill: planning backward, accepting a step back (bringing something back).
- **The Liar's Ledger:** three villagers each make a statement, exactly one is the thief. Code tries every truth/lie combination for a single answer. Skill: case-by-case deduction.
- **The One Oven:** three dishes with prep and bake times, one oven; fastest total? Code checks every ordering. Skill: overlapping tasks.
### Compute (hidden maths idea)
- **The Staircase:** 8 steps, 1 or 2 at a time, how many ways? 34. Hidden idea: Fibonacci; animate paths counting up.
- **The Stamp Shop:** only Rs 3 and Rs 5 stamps; largest postage you can't make? 7. Hidden idea: the coin problem.
- **The Locker Hallway:** 30 lockers, student n flips every n-th; how many open? 5 (1, 4, 9, 16, 25). Only squares have an odd number of divisors.
### Remember (hidden memory technique)
- **The Shopkeeper's Order:** five customers order two items each; what did customer 3 order second? Technique: places along a familiar route (reveal shows it).
- **The Keypad Glimpse:** a spy sees a keypad flash a sequence; repeat it. Technique: chunk into one shape (reveal draws it).
- **The Room Changed:** a room shown twice with one object different. Skill: attention to change.
### Imagine (mental simulation)
- **The Folded Cloth:** folded twice, one corner snipped; how many holes? Code simulates; reveal unfolds.
- **The Cake Slice:** one flat cut through marked points of a cube; what shape is the face? Code computes the cross-section; 3D reveal.
- **The Rolling Die:** die rolls along a grid path; which face is on top?
- Creativity prompts: keep out of batch 1 (code can't score invented ideas).

## Proposed pilot (awaiting the user's OK)
Night Ferry (Reason), Staircase (Compute), Keypad Glimpse (Remember), Cake Slice (Imagine).

## Open
- Channel name (Hidden Skill, Four Minds, Puzzle With a Purpose, Think in Four), description, banner.
- The user creates the channel as a Brand Account and connects it on uplika.com.
- Puzzle rules, numbers and solver code are not written yet (only the Staircase, Stamp Shop and Locker answers were checked, on 2026-12-21).

## Batch 1: five voiceover scripts (2026-12-22; the user records all five with Mike Mills, Max builds the videos)
Answers checked by code; never shown in the videos. Add a 4s countdown before the "Comment" line.
1. **ferry** (Reason, answer 9): This looks easy. It isn't. / A courier must cross a river with a cat, a fish, a parrot, and a melon. / His boat holds him, and one item. / Left alone, the cat eats the fish. Or the parrot. / Every trip counts. Even coming back. / What's the fewest trips to get everything across? / And no. It's not seven. / Comment your number. I'll like every correct one. / Like, follow, and share this with a friend who'd let the cat drive.
2. **thief** (Reason, answer Cleo): One of these three stole the gold. / Ava says, it was Ben. / Ben says, it wasn't me. / Cleo says, it wasn't me either. / But only one of them is telling the truth. / The other two are lying. / So, who took the gold? / Be careful. The loudest one isn't always guilty. / Comment the name. I'll like every correct one. / Like, follow, and share this with your most suspicious friend.
3. **oven** (Compute, answer 70 minutes: pie, cake, bread): One baker. One oven. Three orders. / The pie takes ten minutes to prepare, and thirty to bake. / The bread takes twenty to prepare, and ten to bake. / The cake takes thirty to prepare, and twenty to bake. / He prepares one at a time. The oven bakes one at a time. / But he can prepare one while another bakes. / What's the fastest he can finish all three? / Comment the minutes. I'll like every correct one. / Like, follow, and share this with someone who burns toast.
4. **shop** (Remember, answer honey): Your memory has one chance. Don't pause. / Four customers walk into a shop. / The first wants bread, and milk. / The second wants eggs, and soap. / The third wants rice, and honey. / The fourth wants tea, and candles. / Now, the shelves are empty. / What did the third customer ask for second? / No replays. / Comment the item. I'll like every correct one. / Like, follow, and share this, before you forget.
5. **cake** (Imagine, answer 5 sides, a pentagon): Picture a cake, shaped like a perfect cube. / Two top edges meet at the front corner. Mark the middle of each one. / Now mark the bottom corner, diagonally opposite. / One flat slice goes through all three marks. / Look at the face you just cut. / How many sides does it have? / Most people say three. It isn't three. / Comment your number. I'll like every correct one. / Like, follow, and share this with someone who always takes the bigger slice.

## Batch 2: five voiceover scripts (2026-12-24; the user records all five with Mike Mills, Max builds the videos)
Answers proven by `production/videos/puzzle-kit/solvers/batch2.py`; never shown in the videos. Add a 4s countdown before the "Comment" line. New: small on-screen tag "PUZZLE 7" etc. Teaser chain: coins > hotel > choco > tunnel > bus. Suggested dates Jan 2 to 6, 8:30 PM IST.
1. **coins** (Short 7, Reason, answer 2 weighings; common wrong answer: 3 (splitting in halves)). Hidden skill: testing in thirds: the coins you leave off the scale also tell you something. Picture: the gold from Short 3 is back; big balance scale tips; nine coins on red velvet. / Script: One of these nine gold coins is fake. / It looks real. It's just a tiny bit lighter. / You have an old balance scale. You can put as many coins as you like on each side. / What's the fewest weighings to find the fake, every single time? / Getting lucky doesn't count. / Comment your number. I'll like every correct one. / Like, follow, and share this with the friend who still owes you money. (`production/videos/fake-coin/`)
2. **hotel** (Short 8, Compute, answer 4 lights (rooms 1, 4, 9, 16); common wrong answer: 10). Hidden skill: square numbers have an odd number of divisors. Picture: spooky-cute hotel front at night, windows switching as little ghosts fly past; show only ghosts 1 to 3, then a blur, NEVER the final pattern. / Script: Twenty ghosts haunt a hotel with twenty rooms. / Every light is off. / The first ghost flips every switch. Now they're all on. / The second ghost flips rooms two, four, six, and so on. / The third flips three, six, nine. / It goes on like this, until ghost twenty flips only room twenty. / Then, silence. / How many lights are still on? / Comment your number. I'll like every correct one. / Like, follow, and share this with someone who sleeps with the light on. (`production/videos/haunted-hotel/`)
3. **choco** (Short 9, Imagine, answer 12 pieces; common wrong answer: 8 (forgets the dry bottom)). Hidden skill: seeing the inside of a solid. Picture: marshmallow cube, glossy chocolate pour, grid lines cut it; pieces must not separate enough to show clean ones. / Script: This looks too easy. / Take a big marshmallow, shaped like a cube. / Pour chocolate over it. It covers the top, and all four sides. / But the bottom stays clean. / Now cut it into sixty four equal cubes. Four by four by four. / How many pieces have no chocolate at all? / The obvious answer is eight. It isn't eight. / Comment your number. I'll like every correct one. / Like, follow, and share this with someone who'd steal the middle piece. (`production/videos/chocolate-cube/`)
4. **tunnel** (Short 10, Reason, answer 16 minutes; common wrong answer: 20 (Ava walks everyone through)). Hidden skill: pairing the slow ones. Picture: dark tunnel, warm torch light, four friends with minute badges; show the rule once, never a full plan. / Script: Four friends. One dark tunnel. One torch. / At most two can walk together, and never without the torch. / Ava takes one minute. Ben takes two. / Cleo takes seven. And Dan takes nine. / Two people walk at the slower one's speed. / How fast can all four get through? / The obvious answer is twenty minutes. You can beat it. / Comment your time. I'll like every correct one. / Like, follow, and share this with your slowest friend. (`production/videos/dark-tunnel/`)
5. **bus** (Short 11, Remember, answer 5 stops; common wrong answer: people report the passengers (1)). Hidden skill: noticing what nobody told you to notice. Picture: toy bus passes named places; NEVER number the stops on screen; passengers hop on and off on their word. / Script: Count the passengers. Don't lose track. / An empty bus leaves the station. / At the bakery, five get on. / At the market, two get off, and four get on. / At the school, the doors open, but nobody moves. / At the park, three get off, and one gets on. / At the beach, four get off. / Got your number? Forget it. / How many stops did the bus make, after the station? / Comment your answer. I'll like every correct one. / Like, follow, and share this with someone who always misses their stop. (`production/videos/lost-count/`)

## Results of Shorts 1 to 5 (read 2026-12-28, 9:10 PM IST)
| Puzzle | YouTube views | Stayed | Avg viewed | Instagram views | IG likes / comments / shares / saves / follows |
|---|---|---|---|---|---|
| 1 Stairs | 48 | 78.6% (tiny sample) | 71.5% | 1,991 | 23 / 13 / 2 / 7 / 0 |
| 2 River | 1,247 | 49.5% | 68.8% | 1,618 | 23 / 6 / 0 / 4 / 0 |
| 3 Gold | 1,317 | 57.4% | 90.0% | 2,333 | 20 / 8 / 8 / 2 / 1 |
| 4 Oven | 1,213 | 43.6% | 72.9% | 33,376 | 444 / 79 / 21 / 43 / 12 |
| 5 Memory | 20 (22 h) | 73.3% (tiny sample) | 101.2% | 1,819 | 26 / 14 / 0 / 2 / 0 |

- YouTube: 2, 3 and 4 each got about 1,000 to 1,150 views in 4 to 7 hours, then stopped. 1 and 5 barely entered the Shorts feed.
- Instagram: Oven is the one outlier. Its like and comment rates are not higher than the others, so the cause is unknown; watch time and skip rate are only in the phone app.
- Idea to test, not proven: everyday "what's the fastest time" puzzles. `dark-tunnel` is the closest match in batch 2.
- Batch 2 keeps its order (numbers and teasers are in the picture).
