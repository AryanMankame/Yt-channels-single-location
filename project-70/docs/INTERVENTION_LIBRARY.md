<!-- library:start (written by npm run library:docs, do not edit by hand) -->

### Ways in

| They tap | It opens with |
|---|---|
| I'm overthinking | What is it circling around? |
| I'm comparing myself with someone | The best match, straight away |
| I know what to do but can't start | What is it? |
| I'm struggling with food | Where are you with food? |
| I feel guilty about something | About what? |
| I'm anxious or overwhelmed | The best match, straight away |
| I feel unmotivated | Which is closest? |
| I don't know what's wrong | Which is loudest? |
| I just need help thinking | Thinking it through |
| I can't explain it. Just help me. | Four small things |

### Questions

Asked only when the answer changes what comes next.

#### What is it?

`ask-what`

1. What is it? (*Moving my body* → whatever fits best, *Work or study* → whatever fits best, *A chore or admin* → whatever fits best, *Reaching out to someone* → whatever fits best, *Something else* → whatever fits best)

#### What is it circling around?

`ask-circling`

1. What is it circling around? (*A decision* → whatever fits best, *Something that might happen* → whatever fits best, *Something that already happened* → whatever fits best, *Everything at once* → whatever fits best, *I can't tell* → whatever fits best)

#### Where are you with food?

`ask-food`

1. Where are you with food right now? (*About to eat, not sure I'm hungry* → “Hungry, or something else”, *In the middle of it* → “The halfway pause”, *I've eaten more than I wanted* → “The next meal is normal”, *I can't decide what to eat* → “Good enough to eat”, *Something else about food* → whatever fits best)

#### About what?

`ask-guilt`

1. About what? (*Something I ate* → “The next meal is normal”, *Something I did* → whatever fits best, *Something I didn't do* → “It didn't happen”, *Just guilty in general* → whatever fits best)

#### Which is loudest?

`ask-loudest`

1. That's fine. Which is loudest right now? (*My body* → whatever fits best, *My head* → whatever fits best, *A feeling* → whatever fits best, *Nothing. Just flat* → whatever fits best, *I don't know* → “Four small things”)

#### Which is closest?

`ask-flat`

1. Which is closest? (*I'm tired* → whatever fits best, *I can't see the point* → whatever fits best, *I can't get going* → whatever fits best, *There's a thing I don't want to do* → whatever fits best, *None of these* → whatever fits best)

#### What's in the way?

`ask-in-the-way`

1. What's in the way? (*I'm worn out* → whatever fits best, *I'm dreading it* → whatever fits best, *Too many things at once* → whatever fits best, *It doesn't feel worth it* → whatever fits best, *I don't know* → whatever fits best)

#### Thinking it through

`talk`

1. What's on your mind? One line is plenty. (words, or *I can't put it into words* → “Four small things”)
2. Is it more of a decision, a worry or a task? (*A decision* → whatever fits best, *A worry* → whatever fits best, *A task* → whatever fits best, *Something about me* → whatever fits best, *I can't tell* → whatever fits best)

### For the body

`src/library/body.ts`

#### Four small things

`arrive` · costs nothing · first guess: helps 55 in 100 times

**Offered when:** too loud to think, worn out, not clear what this is

**Why it might help:** For when nothing can be explained. It asks no questions: contact with the ground, a slow exhale, water, and something far away to look at. Slow exhaling is the part with direct evidence.

1. You don't have to explain anything. Put both feet flat on the floor. (*They're down*)
   - Too much? Then just rest your hands somewhere and feel the weight of them. (*They're resting* → step 2)
2. Breathe in. A second small sip of air. Then let it out as slowly as you can. (3 breaths, out longer than in. It moves on by itself)
   - Too much? One long sigh, then. That's the whole thing. (*Did it* → step 3)
3. Get some water and drink it slowly. (*Finished it*)
   - Too much? Then press your palms together hard for five seconds, and let go. (*Let go* → step 4)
4. Look at the furthest thing you can see. Stay with it until something small about it surprises you. (*Found something*)

#### Rest on purpose

`rest-on-purpose` · costs nothing · first guess: helps 60 in 100 times

**Offered when:** worn out

**Why it might help:** When a body is short of sleep, food or a break, effort feels heavier than it is and most tasks look impossible. Meeting the need is the intervention. Rest that is chosen also carries less guilt than rest that is stolen.

1. Which is closest? (*I slept badly* → step 2, *I haven't eaten properly* → (a), *I've been going all day* → (b), *None of those* → the smaller version of step 2)
2. Then today isn't a fair test of you. Lie down or lean back for ten minutes. Nothing has to come out of it. I'll keep the time. (10 minutes, then *That's enough*)
   - Too much? Sit back and let your shoulders drop. Do nothing at all for two minutes. (2 minutes, then *Okay* → the end)
- (a) Eat something ordinary first. Decide everything else after that. (*I've eaten* → the end)
   - Too much? → (f)
- (b) Would anything really go wrong if the rest waited until tomorrow? (*Not really* → (c), *One thing would* → (d), *I don't know* → (c))
- (c) Then you're finished for today. Close whatever is open. (*Closed* → the end)
- (d) Write down just that one, so it can stop circling. (words, or *I know what it is* → (e))
- (e) Do that one, or put it first tomorrow. Everything else can wait. (*Decided* → the end)
- (f) Then have some water, and put something to eat where you can see it. (*It's there* → the end)

#### Water, then a window

`water-window` · small effort · first guess: helps 50 in 100 times

**Offered when:** worn out, too loud to think, feels pointless

**Why it might help:** Changes posture, place and what the eyes are doing, in about two minutes. There is no strong trial behind this exact sequence. It is here because it is cheap and easy to say yes to.

1. Get a glass of water. Don't drink it yet. (*Got it*)
   - Too much? Then unclench your jaw and drop your shoulders. Only that. (*Did it* → (a))
2. Take it to a window or a door. Drink it while you look at the furthest thing out there. (*Finished it*)
- (a) Now look away from this screen for ten slow breaths. (*I'm back* → the end)

#### Close the day

`close-the-day` · costs nothing · first guess: helps 60 in 100 times · between 21:00 and 4:00

**Offered when:** worn out, too loud to think, not clear what this is

**Why it might help:** Unfinished things keep intruding until there is a specific plan for them (Masicampo and Baumeister, 2011). Here the plan is one line, handed back in the morning. Then the day gets an ending.

1. What are you afraid of forgetting? I'll hold it until morning. (words, or *Nothing*. Kept, and handed back in the morning)
2. Turn one light off. Most things are easier to judge after sleep. They'll still be there. (*It's off*)

#### Long breath out

`long-exhale` · costs nothing · first guess: helps 62 in 100 times

**Offered when:** too loud to think

**Why it might help:** Two breaths in and one long breath out. In a randomised trial, five minutes a day of this lifted mood and slowed breathing more than the same time spent on mindfulness (Balban and colleagues, 2023). For some people attention on breathing makes things louder, so it checks and changes course.

1. Breathe in. A second small sip of air. Then a long, slow breath out. (5 breaths, out longer than in. It moves on by itself)
   - Too much? Then just one breath out, slowly, as if you're fogging up a window. (*Did it* → step 2)
2. And now? (*A bit lower* → the end, *About the same* → “Only this hour”, *Louder* → (a), *Hard to say* → “Look outward”)
- (a) That happens. For some people breathing turns the volume up. Let's look outward instead. (*Okay* → “Look outward”)

#### Look outward

`look-outward` · costs nothing · first guess: helps 55 in 100 times

**Offered when:** too loud to think, not clear what this is

**Why it might help:** Grounding: attention is moved from the worry to the room. Widely used in clinics, with a thin direct evidence base. It costs nothing and is hard to get wrong.

1. Find five things around you that are the same colour. (*Found them*)
   - Too much? One thing, then. Pick anything and look at its edges. (*Okay* → step 2)
2. Now listen for the quietest sound you can hear. (*Got it*)
3. Press your feet into the floor for five seconds, then let go. (*Let go*)

#### Cold water

`cold-water` · small effort · first guess: helps 50 in 100 times

**Offered when:** too loud to think

**Why it might help:** A strong, harmless sensation gives the mind something real to notice. Borrowed from the skills taught for intense distress, in its mildest form.

1. Go to a tap and run cold water over your wrists. Twenty seconds. I'll count. (20 seconds, then *Done*)
   - Too much? Then hold something cool against your face. A glass, a wall, the back of your phone. (*Okay* → the end)
2. Dry your hands slowly. There's no hurry in this part. (*Dry*)

#### Only this hour

`only-this-hour` · small effort · first guess: helps 58 in 100 times

**Offered when:** too loud to think, too many decisions, not clear what this is

**Why it might help:** Overload usually means holding everything at once. Emptying it out and then shrinking the time window leaves something small enough to act on.

1. What's on you right now? Any order. Don't sort it. (words, or *Too much to list*)
2. Does any of it have to happen in the next hour? (*Yes, one thing* → step 3, *No* → (b), *More than one* → (a), *I can't tell* → (b))
3. For the next hour, that's the whole list. Do the first two minutes of it. (*Started*)
   - Too much? Then only put it in front of you, ready. (*It's there* → the end)
- (a) Take the one somebody is waiting for. If nobody is, take the shortest. (*Picked one* → step 3)
- (b) Then you're off duty for an hour. Do one thing that isn't on any list. (*Okay* → the end)

### For starting

`src/library/starting.ts`

#### Shoes on

`shoes-on` · small effort · first guess: helps 62 in 100 times · only for movement

**Offered when:** can't begin, avoiding something, feels pointless, too many decisions

**Why it might help:** Action usually comes before motivation, not after it (behavioural activation). The first physical move is made so small that it can be done without deciding anything about the rest.

1. Can you stand up and put your shoes on? Nothing after that is decided. (*They're on*)
   - Too much? Then put both feet flat on the floor and sit forward. That's all. (*I'm sitting forward* → (a))
2. Walk to the door and open it. (*It's open*)
   - Too much? Then stand where you are and roll your shoulders back ten times. (*Ten* → the end)
3. Go out for two minutes. Turn round whenever you like after that. (2 minutes, then *I've been out*)
   - Too much? Then stand in the doorway for one minute and feel the air. (*Felt it* → the end)
4. Carry on, or call it done? (*I'll carry on* → step 5, *Call it done* → the end)
5. Then put the phone away. This will still be here when you're back. (*Going*)
- (a) Now stand up. You can sit down again straight after. (*I'm up* → step 2)

#### One movement

`one-movement` · small effort · first guess: helps 58 in 100 times · only for movement

**Offered when:** can't begin, too many decisions, avoiding something, worn out

**Why it might help:** One repetition is too small to argue with, and it is a real strength movement: standing up from a chair uses the largest muscles you have. Starting is the part that needs help. Carrying on often doesn't.

1. Sit on a chair and stand up again. Once. (*Once*)
   - Too much? Then stay sitting. Press your palms together hard for ten seconds. (*Let go* → the end)
2. Four more, slowly. Use your hands if you like. (*That's five*)
   - Too much? One more, then. Two is a fine number. (*Two* → the end)
3. That was a set. Stop here, or do one more of something you like? (*Stop here* → the end, *One more set* → (a))
- (a) Pick any movement you know. One set, with two or three reps left in you at the end. (*Done* → the end)

#### Just open it

`open-it` · small effort · first guess: helps 62 in 100 times · only for work, chore, general

**Offered when:** can't begin, avoiding something, too many decisions

**Why it might help:** Starting is a separate problem from doing. Being near the task lowers the cost of the first real action, and allowing a bad version removes the reason to wait.

1. Open the thing. Don't work on it. Just have it in front of you. (*It's open*)
   - Too much? Then say out loud what it is. One sentence. (*Said it* → (a))
2. Find the smallest piece that's missing or wrong. A date, a title, one line. (*Found it*)
3. Fix only that. Badly is fine. (*Done*)
   - Too much? Then just mark the spot, so you can find it next time. (*Marked* → the end)
4. It's started now. What do you want to do? (*Two more minutes* → step 5, *Carry on by myself* → the end, *Leave it there for today* → the end)
5. Two minutes on the next small piece. I'll keep the time. (2 minutes, then *That's two*)
- (a) Now put it in front of you. Still no work. (*It's here* → step 2)

#### When and where

`first-move` · small effort · first guess: helps 60 in 100 times · only for work, chore, movement, general

**Offered when:** can't begin, not clear what this is, too many decisions

**Why it might help:** Tying one concrete action to one concrete moment makes follow-through noticeably more likely. Across 94 studies the effect was medium to large (Gollwitzer and Sheeran, 2006).

1. It doesn't have to be now. What will you have just done when you begin? (*Eaten* → step 2, *Got home* → step 2, *Woken up* → step 2, *It isn't happening soon* → (a), *Just this* → step 2)
2. What's the first physical move? The move, not the task. (words, or *I'll just stand up*)
3. Say it once, out loud: when I'm ready, I stand up. (*Said it*)
- (a) Then take it off today. It can't keep asking if it isn't on the list. (*It's off* → the end)

#### Borrowed momentum

`borrow-momentum` · small effort · first guess: helps 55 in 100 times

**Offered when:** can't begin, avoiding something, feels pointless

**Why it might help:** Finishing something tiny gets the body moving first, then the real task gets ten seconds while it still is.

1. Do one thing that takes less than a minute. Put something away, or fill a glass. (*Done*)
   - Too much? Then pick up one thing near you and put it where it lives. (*It's back* → step 2)
2. While you're still moving, do the first ten seconds of the real thing. Only ten. (*Ten seconds*)
   - Too much? Then just go and look at it for ten seconds. (*Looked* → the end)
3. Stay with it, or stop there? (*I'll stay with it* → the end, *Stop there* → the end)

#### Name the dread

`name-the-dread` · costs nothing · first guess: helps 58 in 100 times

**Offered when:** avoiding something, a harsh belief

**Why it might help:** Putting off has more to do with repairing a mood than with time (Sirois and Pychyl, 2013). Putting a feeling into words turned down the brain's response to upsetting pictures in one small study (Lieberman and colleagues, 2007), and each kind of dread needs a different way in.

1. What are you bracing for? (*Being judged* → step 2, *It's worse than I think* → (d), *It'll be boring* → (a), *Getting it wrong* → (c), *I don't know* → (d))
2. Make the first version for your eyes only. Nobody sees it until you say so. (*Starting that*)
   - Too much? Then only write its name at the top of a page. (*Written* → the end)
- (a) Then don't give it your full attention. Put something on in the background and do it at half effort. (*It's on* → (b))
- (b) Ten minutes. Stop when it ends, even in the middle. (10 minutes, then *I'm stopping* → the end)
- (c) Then get it wrong first, on purpose. A bad version is easier to fix than a blank one. (*Bad version made* → the end)
   - Too much? → (k)
- (d) Then find out, and do nothing about it. Look at it for thirty seconds. (30 seconds, then *I looked* → (e))
   - Too much? → (k)
- (e) Is it what you expected? (*Not as bad* → (f), *About the same* → (g), *Worse* → (h))
- (f) Most of the dread was in that gap. The part that's left is just the job. (*Okay* → the end)
- (g) Then it's one known thing now, with edges. Do the first two minutes of it. (*Started* → the end)
   - Too much? → (k)
- (h) Then it needs help or more time, not more courage. What would you ask for, in one line? (words, or *I know who to ask* → (i))
- (i) Send that to whoever can say yes. (*Sent* → the end)
   - Too much? → (j)
- (j) Then leave it typed and unsent. It'll be easier in an hour. (*It's typed* → the end)
- (k) Then only write its name at the top of a page. (*Written* → the end)

#### Thirty-second look

`thirty-second-look` · small effort · first guess: helps 55 in 100 times · only for work, chore, general

**Offered when:** avoiding something, can't begin

**Why it might help:** Short, deliberate contact with the avoided thing, with action forbidden. Avoidance shrinks by contact, not by argument.

1. Look at the thing you've been avoiding for thirty seconds. You're not allowed to act on it. (30 seconds, then *I've looked*)
   - Too much? Then only say its name out loud. That's the first contact. (*Said it* → the end)
2. What does it actually need? (*One reply* → step 3, *One decision* → “Can it be undone?”, *More time than I have* → (a), *Less than I thought* → (b))
3. Write it badly. Two lines. (*Written*)
- (a) Then it needs a date, not effort. Put one in your calendar and close it. (*It has a date* → the end)
- (b) Then do it now, before it grows back. (*Done* → the end)
   - Too much? → (a)

#### It didn't happen

`missed-it` · costs nothing · first guess: helps 60 in 100 times · only for movement, work, chore, general

**Offered when:** guilt, can't begin

**Why it might help:** In experiments, people who were kind to themselves after a failure put in more effort afterwards, not less (Breines and Chen, 2012). A miss is treated as information about the plan.

1. It didn't happen. That's a fact about one day. (*Okay*)
2. What got in the way? (*I forgot* → step 3, *No energy* → (a), *I didn't want to* → (c), *Life happened* → (f), *I don't know* → (f))
3. Then it needs a place. Put one thing for it where you'll trip over it. (*It's there*)
- (a) Then it was the wrong size for that day. What's the version for a bad day? (words, or *Smaller than I had it* → (b))
- (b) Keep both sizes. The small one counts as the real thing. (*Okay* → the end)
- (c) Fair enough. Does it still matter to you? (*Yes* → (d), *Not really* → (e), *I'm not sure* → “Does the reason still hold?”)
- (d) Then change it so there's one part you'd look forward to. Change only that part. (*Changed it* → the end)
- (e) Then stop owing it. Cross it off on purpose. (*Crossed off* → the end)
- (f) Then there's nothing to fix. It carries on from here, at the same size as before. (*Okay* → the end)

### For thinking

`src/library/thinking.ts`

#### Facts and forecast

`facts-and-forecast` · small effort · first guess: helps 60 in 100 times

**Offered when:** not clear what this is, a harsh belief

**Why it might help:** Separates what has happened from what is being imagined, then treats each differently: problems get an action, forecasts get a fair check. A standard tool in cognitive therapy.

1. What's the thought that keeps coming back? (words, or *I'd rather not write it*)
2. Has it happened, or might it happen? (*It has happened* → step 3, *It might happen* → (b), *Some of each* → (a))
3. Can you do anything about it in the next hour? (*Yes* → step 4, *No* → the smaller version of step 4, *Not sure* → the smaller version of step 4)
4. Do the smallest part of it now. Stop there. (*Did it*)
   - Too much? Then it isn't this hour's work. Let's put it somewhere it can't get lost. (*Okay* → “Set it down”)
- (a) Take only the part that has happened. Say it out loud in one plain sentence. That's the problem. The rest is forecast. (*Said it* → step 3)
- (b) Think of last month's worries. How many went the way you pictured? (*Hardly any* → (c), *About half* → (d), *Most of them* → (e), *I don't remember them* → (c))
- (c) Then give this one the same odds. (*Fair* → (f))
- (d) Then you've been watching one side of a coin. What's on the other side? (words, or *I can picture it* → (f))
- (e) Then take it seriously. What would make it smaller if it did happen? (words, or *I don't know yet* → (f))
- (f) What do you want to do with it now? (*Put it down for a while* → “Set it down”, *Do one small thing about it* → step 4, *Nothing. It's smaller now* → the end)

#### Set it down

`set-it-down` · costs nothing · first guess: helps 62 in 100 times

**Offered when:** not clear what this is, too loud to think, guilt

**Why it might help:** Giving a worry an appointment works better than ordering it to stop. Postponing worry to a set time reduces how often and how long people worry (Borkovec and colleagues, 1983; seven trials pooled by Dippel and colleagues, 2024). It may do less for severe, constant worry.

1. Put it here. I'll hold it, and bring it back when you say. (words, or *It has no words*. Kept, if they say when)
2. When should it come back? (*This evening* → step 3, *Tomorrow morning* → step 3, *In three days* → step 3, *It doesn't need to* → step 3)
3. It's out on the water. If it turns up early, tell it that it has an appointment. (*Okay*)

#### Someone else's problem

`say-it-to-someone` · small effort · first guess: helps 58 in 100 times

**Offered when:** guilt, a harsh belief, not clear what this is, comparison

**Why it might help:** People reason more wisely about a friend's problem than their own, and stepping back closes the gap (Grossmann and Kross, 2014). Distance also takes the edge off the feeling (Ayduk and Kross, 2010).

1. Picture someone you like, with exactly this problem, sitting across from you. (*Got them*)
   - Too much? Then picture yourself at ten years old, with the same look on your face. (*Okay* → step 2)
2. What would you tell them? (words, or *I'd just listen*)
3. Is that different from what you've been telling yourself? (*Very* → step 4, *A bit* → step 4, *Not really* → (a))
4. They got the fairer version. Use that one for the next hour. (*I'll try it*)
- (a) Then you're being fair already. It may just be a hard day. (*Okay* → the end)

#### Can it be undone?

`two-way-door` · costs nothing · first guess: helps 62 in 100 times

**Offered when:** too many decisions, not clear what this is

**Why it might help:** Most choices can be reversed and don't deserve hours. The few that can't usually need one missing fact, not more thinking.

1. If you choose wrong, can you undo it within a week? (*Yes* → step 2, *Mostly* → step 2, *No* → (a), *Not sure* → (a))
2. Then it doesn't need this much of you. Take the one you can start first. (*Taken*)
   - Too much? Then let's use a coin. Not to obey it. To hear what you hope it says. (*Go on* → “Toss a coin”)
3. Do the first minute of it now, before it opens up again. (*Started*)
- (a) Does it have to be decided today? (*No* → (b), *Yes* → “Toss a coin”)
- (b) Then today's job is one fact, not the decision. What don't you know yet? (words, or *I know what it is* → (c))
- (c) Find out only that. The decision can wait for it. (*On it* → the end)

#### Toss a coin

`coin-toss` · costs nothing · first guess: helps 58 in 100 times

**Offered when:** too many decisions

**Why it might help:** The coin doesn't decide. The half second of relief or disappointment tells you what you already preferred.

1. First option is heads. Second is tails. (*Toss it*)
2. It's heads. Before you think: what did you feel? (*Relief* → step 3, *Disappointment* → (a), *Nothing much* → (b))
3. Then go with the coin. You knew. (*Going with it*)
- (a) Then it's the other one. You knew. (*Going with the other* → the end)
- (b) Then they're close enough. Take what the coin said and stop choosing. (*Fine* → the end)

#### The thought on trial

`on-trial` · small effort · first guess: helps 56 in 100 times

**Offered when:** a harsh belief, comparison

**Why it might help:** Checking a belief against evidence on both sides, then stating the accurate version. The core move of cognitive therapy, without pretending the answer is always comforting.

1. Which one is it closest to? (*I'm falling behind* → step 2, *I'm not good enough* → step 2, *It has to be exceptional* → step 2, *It's too late for me* → step 2, *Something else* → (c))
2. Give me one fact for it. Something a camera could record. (words, or *I haven't got one*)
3. Now one fact that doesn't fit it. (words, or *Can't think of one*)
4. So is it true, partly true, or just loud? (*True* → step 5, *Partly* → (a), *Just loud* → (b))
5. Then it's information. What's the next small thing it asks for? (words, or *Nothing today*)
- (a) Say the accurate version out loud. It's usually longer and less dramatic. (*Said it* → the end)
- (b) Then let it be loud, and carry on with something small. (*Okay* → the end)
- (c) What does it say, in its own words? (words, or *Hard to put* → step 2)

#### Give it a voice

`thought-voice` · costs nothing · first guess: helps 52 in 100 times

**Offered when:** a harsh belief, guilt, not clear what this is

**Why it might help:** Hears a thought as words rather than as the truth. A close relative of this made harsh thoughts less believable and less painful in a small study (cognitive defusion, Masuda and colleagues, 2004). It feels silly. That's part of it.

1. Say the thought again, but start with: I'm having the thought that... (*Said it*)
2. Now say it like a commentator in the last over. (*Done*)
   - Too much? Then say it very slowly, one word per breath. (*Done* → step 3)
3. How's its grip? (*Looser* → the end, *The same* → the end, *Tighter* → “Someone else's problem”)

### For how you treat yourself

`src/library/self.ts`

#### Theirs and yours

`theirs-and-yours` · costs nothing · first guess: helps 60 in 100 times

**Offered when:** comparison, a harsh belief

**Why it might help:** People judge themselves against others when there's no other yardstick (Festinger, 1954). They tend to pick someone ahead of them and come away rating themselves lower (Gerber and colleagues, 2018). This separates what happened to them from what was concluded about you, then looks for anything worth keeping.

1. What did they get? (*Money, or a better offer* → step 2, *A title, or recognition* → step 2, *Further, at a younger age* → step 2, *A body I'd like* → step 2, *Something else* → step 2)
2. That's about them. What did you conclude about you? (*I'm behind* → step 3, *I'm not good enough* → step 3, *It's too late for me* → step 3, *I should be more by now* → step 3, *Nothing clear* → step 3)
3. The first part happened. The second part you added, very fast. (*Fair*)
4. Is there anything in it you actually want, apart from being seen to have it? (*Yes, something real* → step 5, *Not really* → (a), *I can't tell* → step 6)
5. Good, that's the useful part. What's the smallest piece of it you could touch this week? (words, or *I'll think about it*)
6. What would you do with the next ten minutes if nobody was ever going to see it? Go and do that. (*Going*)
   - Too much? Then put the phone in another room for ten minutes. Only that. (*It's there* → the end)
- (a) Then you've been measuring yourself with something you don't want. Worth knowing. (*Okay* → step 6)

#### Suppose it's true

`suppose-its-true` · costs nothing · first guess: helps 56 in 100 times

**Offered when:** comparison, a harsh belief

**Why it might help:** Arguing with a comparison keeps it alive. Granting it and asking what it changes about the next hour takes away its urgency. Drawn from acceptance-based therapy.

1. Let's not argue with it. Say they really are ahead. What does that change about your next hour? (*Nothing, really* → step 2, *I'd feel worse* → (a), *I'd work harder* → (e), *I don't know* → (a))
2. Then it can be true and still be no use. Go back to what you were doing before it showed up, for ten minutes. (*Going back*)
- (a) Where did it come from just now? (*Something on a screen* → (b), *A conversation* → (d), *My own head* → (d))
- (b) Close that app and leave it closed for today. Not for ever. Today. (*Closed* → the end)
   - Too much? → (c)
- (c) One hour, then. (*One hour* → the end)
- (d) Then it will fade the way it came. Do something with your hands until it does. (*Okay* → the end)
- (e) Harder at your thing, or at theirs? (*Mine* → (i), *Theirs* → (f), *I'm not sure* → (f))
- (f) You'd be signing up for their ordinary Tuesdays, not the announcement. Would you? (*Yes, honestly* → (g), *No* → (h))
- (g) Then it's an ambition, not a comparison. Give it ten minutes today. (*I will* → the end)
   - Too much? → (j)
- (h) Then you can admire it and leave it with them. (*Okay* → the end)
- (i) Good. Do the next small piece of yours for ten minutes. (*Starting* → the end)
   - Too much? → (j)
- (j) Then write one line about what you'd do first, and stop there. (*Written* → the end)

#### Your own line

`your-own-line` · small effort · first guess: helps 55 in 100 times

**Offered when:** comparison, a harsh belief

**Why it might help:** Swaps a comparison with a stranger's highlight for one with the same person at an earlier point: the only one where the starting line matches.

1. What can you do now that you couldn't six months ago? Any size. (words, or *Nothing comes to mind* → (a))
2. That's the fair comparison. Same person, same starting point. (*Okay*)
3. Ten minutes on the next small bit of it. When? (*Now* → step 4, *Tomorrow* → the end, *Not this week* → the end)
4. Go on, then. Ten minutes and stop. (*Going*)
- (a) Then something you've kept doing, even badly. (words, or *Not that either* → (b) → step 2)
- (b) A low mood hides this kind of thing. It isn't proof that there's nothing there. (*Okay* → the end)

#### If nobody was watching

`nobody-watching` · small effort · first guess: helps 58 in 100 times

**Offered when:** feels pointless, comparison

**Why it might help:** Finds the part of a goal that is wanted for itself. Motivation that comes from interest lasts longer than motivation that comes from being seen (self-determination theory, Ryan and Deci).

1. If nobody would ever find out, what would you still want to do today? (words, or *Nothing right now* → (a))
2. Do ten minutes of it. Don't tell anyone. (*Did it*)
   - Too much? Then just set it out, ready for later. (*It's ready* → the end)
3. How was it, just for itself? (*Good* → step 4, *Fine* → the end, *Flat* → the end)
4. Remember that one. It was worth doing with nobody looking. (*I will*)
- (a) Then maybe what you want is rest. That's an answer. (*Okay* → “Rest on purpose”)

#### Ordinary is allowed

`ordinary-is-allowed` · costs nothing · first guess: helps 54 in 100 times

**Offered when:** a harsh belief, comparison, feels pointless

**Why it might help:** Looks straight at the fear under the pressure to be exceptional, and asks what is really wanted from it. It doesn't argue against ambition. It loosens the link between ambition and being acceptable.

1. Suppose it never becomes extraordinary. Decent work, your games, your people. What's missing? (*Being seen* → step 2, *Proof that I'm good* → (b), *Less than I expected* → (e), *A lot* → (f))
2. Is there one person that's really about? (*Yes* → step 3, *No, everyone* → (a), *Maybe* → step 3)
3. Then tell that person one true thing about your week. It gets closer than impressing them would. (*I will*)
   - Too much? Then just think of what you'd tell them. (*Got it* → the end)
- (a) Everyone is a hard audience. They're busy worrying about being seen too. (*True* → (h))
- (b) If the proof came, would you believe it? For how long? (*A week or so* → (c), *For good* → (d), *Probably not* → (c))
- (c) Then more proof won't settle it. Go after things because you want them, and treat this question as separate. (*Okay* → (h))
- (d) Then what exactly would count? Be specific enough to notice it. (words, or *I can't say* → (h))
- (e) Then the ordinary version is already worth having. Anything bigger is extra. (*Okay* → (h))
- (f) Fair. What's first on that list? (words, or *Hard to say* → (g))
- (g) That's something you want. It isn't something wrong with you. (*Okay* → (h))
- (h) Do one ordinary thing properly now. Make tea. Fold one shirt. (*Done* → the end)

#### Repair or release

`repair-or-release` · small effort · first guess: helps 60 in 100 times · only for people, work, general, chore

**Offered when:** guilt

**Why it might help:** Guilt is useful when it points at a repair, and only then. This looks for the repair, does the smallest version, and ends the rest.

1. Can any of it be repaired? (*Yes, with someone* → step 2, *Yes, by doing something* → (b), *No, it's done* → (d), *I don't know* → (d))
2. What's one honest line you'd say to them? No explaining. (words, or *I'd rather say it in person*)
3. Send it now, or sleep on it? (*Now* → step 4, *Sleep on it* → (a))
4. Send it as it is. What they do with it is up to them. (*Sent*)
   - Too much? Then your part is ready. You don't have to keep feeling bad in the meantime. (*Okay* → the end)
- (a) Then your part is ready. You don't have to keep feeling bad in the meantime. (*Okay* → the end)
- (b) What's the smallest repair you could make today? (words, or *I know what it is* → (c))
- (c) Do that one. Then it's handled as far as today goes. (*Did it* → the end)
   - Too much? → (a)
- (d) Then there's one thing left to take from it. What would you do differently? (words, or *I already know* → (e))
- (e) Keep that part. Feeling worse for longer won't improve it. (*Okay* → the end)

#### A fair sentence

`fair-sentence` · costs nothing · first guess: helps 54 in 100 times

**Offered when:** guilt, a harsh belief

**Why it might help:** Self-criticism has no built-in end. Asking what would be fair for somebody else gives it one.

1. If someone else had done this, how long should they feel bad? (*An hour* → step 2, *A day* → step 2, *Longer* → (c), *They shouldn't* → (b))
2. And how long has it been for you? (*Longer than that* → step 3, *Not yet* → (a))
3. Then it's served. Go and do the next ordinary thing. (*Going*)
- (a) Then let it run until then, and end when it ends. (*Okay* → the end)
- (b) Then the same goes for you. Go and do the next ordinary thing. (*Going* → the end)
- (c) Then feeling bad isn't what it needs. Let's see if it can be repaired. (*Okay* → “Repair or release”)

#### Does the reason still hold?

`why-it-mattered` · small effort · first guess: helps 55 in 100 times · only for work, chore, movement, general

**Offered when:** feels pointless

**Why it might help:** Checks whether low motivation is information. Sometimes a goal needs a smaller step. Sometimes it needs dropping, and saying so frees a lot of energy.

1. Why did you want this in the first place? (words, or *I don't remember*)
2. Is that still true? (*Yes* → step 3, *Not any more* → (a), *I never chose it* → (b), *I'm not sure* → step 3)
3. Then do the part that's closest to that reason. Ten minutes. (*Doing it*)
   - Too much? Then two minutes, on the part you mind least. (*Okay* → the end)
- (a) Then take it off your list. That's a decision. (*It's off* → the end)
- (b) Who is it for, then? (*Someone I care about* → (c), *It's just part of the job* → (d), *How it looks* → (e))
- (c) Then do the version they'd actually notice. Skip the rest. (*Okay* → the end)
- (d) Then do it like washing up. Good enough, and finished. (*Okay* → the end)
- (e) Then do less of it than you were going to. See if anyone notices. (*I'll try* → the end)

#### Play first

`play-first` · small effort · first guess: helps 62 in 100 times · only for movement, general · between 7:00 and 21:00

**Offered when:** feels pointless, can't begin, comparison

**Why it might help:** How moving feels while you do it, not afterwards, is linked to whether people keep doing it (Rhodes and Kates, 2015). A small game with a number in it gets a body going without it being exercise.

1. Pick something you'd do even if it never improved you. Two minutes of it. (*Did it*)
   - Too much? Then just get it out and hold it. (*Got it* → the end)
2. Two more minutes, and this time make it slightly harder. (*Done*)
3. Stop there, or a bit longer? (*A bit longer* → the end, *Stop there* → the end)

### For eating

`src/library/eating.ts`

#### Hungry, or something else

`before-eating` · costs nothing · first guess: helps 56 in 100 times · only for eating

**Offered when:** not clear what this is, too loud to think, too many decisions, worn out

**Why it might help:** Tells hunger from boredom, stress and habit, with eating always allowed. Attention is the part with evidence: people eat more, then and later, when they eat distracted (Robinson and colleagues, 2013).

1. When did you last eat a proper meal? (*In the last two hours* → step 2, *Three or four hours ago* → (a), *Longer than that* → (a), *I don't remember* → (a))
2. What's around it? (*Bored* → step 3, *Stressed, or low* → (b), *It's just there* → (c), *Actually hungry* → step 5)
3. Do something with your hands for five minutes. You can still have it after. (5 minutes, then *That's five*)
4. Do you still want it? Either answer is fine. (*Yes* → step 5, *Not really* → the end)
5. Then have it. On a plate, sitting down. (*Sitting down*)
6. First three bites with nothing else going on. After that, carry on however you like. (*Okay*)
- (a) Then you're probably hungry. Put a proper meal on a plate and sit down with it. (*Sitting down* → step 6)
- (b) A few long breaths out first. The food stays an option. (3 breaths, out longer than in. It moves on by itself → step 4)
   - Too much? Then have it. On a plate, sitting down. (*Sitting down* → step 6)
- (c) Put it out of sight for ten minutes. If you still want it, have it on a plate. (*It's away* → the end)

#### The halfway pause

`mid-meal` · costs nothing · first guess: helps 56 in 100 times · only for eating

**Offered when:** too loud to think, not clear what this is, too many decisions

**Why it might help:** Fullness is felt late, and screens hide it. One pause gives the signal a chance to arrive while there is still a choice.

1. Put the food down for one breath. (*It's down*)
   - Too much? Then turn the sound off for the next few bites. (*It's off* → step 2)
2. Where is your stomach right now? (*Still hungry* → step 3, *Getting comfortable* → (a), *Already full* → (b), *I can't tell* → (c))
3. Then keep eating. Slowly, and ask again in a few minutes. (*Okay*)
- (a) Take a bit less than you were about to. You can always go back. (*Okay* → the end)
- (b) Then you can stop here. Put the rest away for later. (*It's away* → the end)
   - Too much? → (e)
- (c) Fullness arrives late. Push the plate back and give it five minutes. (5 minutes, then *That's five* → (d))
   - Too much? → (a)
- (d) And now? (*Still hungry* → step 3, *That's enough* → (b))
- (e) Then just move it out of reach and sit for two minutes. (*Moved it* → the end)

#### The next meal is normal

`after-eating` · costs nothing · first guess: helps 64 in 100 times · only for eating

**Offered when:** guilt

**Why it might help:** The trouble after overeating is often the reaction to it: guilt, then skipping, then the next one (what Marlatt and Gordon called the abstinence violation effect; findings for food are mixed). Treating it as over, and eating normally at the normal time, leaves nothing to react to.

1. You ate more than you wanted to. It's over, and nothing has to be paid back. (*Okay*)
2. The next meal is a normal one, at the normal time. No skipping it. (*A normal meal*)
3. What was going on just before? Only because it's useful to know. (*Tired* → step 4, *Stressed, or low* → (a), *Watching something* → (b), *It was just really good* → (c), *I don't know* → step 5)
4. Tired and hungry feel very alike. An early night may do more than trying harder. (*Noted*)
5. Now go into a different room. It helps the meal be over. (*Moved*)
   - Too much? Then just move the plate away. (*Moved it* → the end)
- (a) Then the food was doing a job. Next time something else can share it. A call, a walk, ten quiet minutes. (*Noted* → step 5)
- (b) Then you didn't decide to eat that much. The episode did. A plate instead of the packet usually fixes it. (*Noted* → step 5)
- (c) Then you enjoyed it. That's allowed. (*Okay* → step 5)

#### Good enough to eat

`good-enough-meal` · small effort · first guess: helps 60 in 100 times · only for eating

**Offered when:** too many decisions, worn out

**Why it might help:** Deciding is the tiring part, not eating. This makes the decision and leaves one small thing to notice.

1. What's already in the house? (*Something left over* → step 2, *Eggs, rice, bread, dal* → (a), *Not much* → (b), *I was going to order* → (b))
2. Eat that. Warm it up and put it on a plate. (*On a plate*)
3. Keep the screen off until you're halfway through. (*Okay*)
   - Too much? Then look up from it every few bites. (*Okay* → the end)
- (a) That's a meal. Make the plainest version of it. (*Made it* → step 3)
   - Too much? → (b)
- (b) Order one ordinary meal. The first thing that sounds fine, then close the menu. (*Ordered* → step 3)

### For company

`src/library/people.ts`

#### Just the first line

`one-line` · small effort · first guess: helps 60 in 100 times · only for people

**Offered when:** can't begin, avoiding something, too many decisions

**Why it might help:** People reliably underestimate how much others like hearing from them (Liu and colleagues, 2022). The first line is the hard part, so it's the only one asked for.

1. Open the chat and write the first line. Hello counts. (*Written*)
   - Too much? Then only open the chat and read the last few messages. (*Read them* → (a))
2. Send it as it is. You can say the rest later. (*Sent*)
   - Too much? Then leave it there, unsent. Come back to it after your next meal. (*It's there* → the end)
- (a) Answer one of them, however late it is. (*Answered* → the end)
   - Too much? → (b)
- (b) Then leave it there, unsent. Come back to it after your next meal. (*It's there* → the end)

#### One line to one person

`one-person` · small effort · first guess: helps 58 in 100 times · only for people, general, work · between 7:00 and 23:00

**Offered when:** feels pointless, too loud to think, comparison

**Why it might help:** Company is often what a bad day is missing, and people reliably underestimate how much others like hearing from them (Liu and colleagues, 2022). It doesn't have to be a conversation about how you are.

1. Who's easy to be around? Think of one person. (*Got someone*)
   - Too much? Then someone you'd be glad to hear from, however long it's been. (*Got someone* → step 2)
2. Send them one line. It doesn't have to be about this. A photo or a joke is enough. (*Sent*)
   - Too much? Then write it and leave it unsent for now. (*Written* → the end)

<!-- library:end -->
