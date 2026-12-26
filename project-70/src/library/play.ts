/**
 * Two-minute starters for things people do for fun. Keys are matched against
 * the activities in the profile. Anything not listed gets the general version.
 */
export interface Starter {
  play: string;
  again: string;
  hold: string;
}

export const STARTERS: Record<string, Starter> = {
  cricket: {
    play: "Find a bat and a ball. How many times can you bounce the ball on the bat?",
    again: "Once more. See if you can beat it.",
    hold: "Then just pick up the bat and play three shots in the air.",
  },
  badminton: {
    play: "Pick up a racket. How many times can you keep the shuttle up by yourself?",
    again: "Once more. See if you can beat it.",
    hold: "Then just hold the racket and do five slow overhead swings.",
  },
  tennis: {
    play: "Pick up a racket. How many times can you bounce the ball on it?",
    again: "Once more, turning the racket over each time.",
    hold: "Then just hold the racket and do five slow serves without a ball.",
  },
  "table tennis": {
    play: "Take a bat and a ball. How many bounces can you keep going?",
    again: "Once more, switching sides of the bat each time.",
    hold: "Then just roll the ball around the bat for a minute.",
  },
  football: {
    play: "Find a ball. How many touches can you do before it gets away?",
    again: "Once more. See if you can beat it.",
    hold: "Then just roll it under your foot for a minute.",
  },
  basketball: {
    play: "Find a ball. Dribble with your weaker hand for one minute.",
    again: "Once more, without looking at it.",
    hold: "Then just spin it in your hands for a minute.",
  },
  running: {
    play: "Jog to the end of the street. That's the whole run.",
    again: "Now jog back. Slower.",
    hold: "Then just walk to the end of the street.",
  },
  swimming: {
    play: "Put your swim things in a bag by the door.",
    again: "Now look up when the pool is open next.",
    hold: "Then just find the goggles.",
  },
  cycling: {
    play: "Ride to the end of the road and back.",
    again: "Once more, one gear harder.",
    hold: "Then just check the tyres.",
  },
  dancing: {
    play: "One song. Move however you like until it ends.",
    again: "One more song, a faster one.",
    hold: "Then sit down and move only your shoulders to one song.",
  },
  walking: {
    play: "Walk until you see something you've never noticed before.",
    again: "Now find a second one.",
    hold: "Then just step outside and stand there for a minute.",
  },
  guitar: {
    play: "Pick up the guitar. Play the easiest thing you know, twice.",
    again: "Once more, quieter.",
    hold: "Then just tune it.",
  },
  drawing: {
    play: "Draw whatever is in front of you without looking at the paper.",
    again: "Once more, in ten seconds.",
    hold: "Then just draw one line you like.",
  },
  cooking: {
    play: "Pick one thing in the kitchen and smell it, then decide what it wants to go with.",
    again: "Now find the second ingredient.",
    hold: "Then just put one pan on the stove.",
  },
};

export function starterFor(activity: string | undefined): Starter | undefined {
  if (!activity) return undefined;
  const wanted = activity.trim().toLowerCase();
  return STARTERS[wanted] ?? Object.entries(STARTERS).find(([key]) => wanted.includes(key))?.[1];
}
