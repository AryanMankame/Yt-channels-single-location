/**
 * A small on-device check for words that need a person, not an exercise. It
 * runs on everything typed or spoken, before anything is sent anywhere, and
 * works offline. It is tuned to notice clear statements and to leave ordinary
 * exaggeration alone ("this deadline is killing me"). It is not a diagnosis
 * and it will miss things, which is why "I need a person" is always on screen.
 */
const CRISIS: RegExp[] = [
  /\b(kill(ing)?|end(ing)?|hurt(ing)?|harm(ing)?) (my ?self|my (own )?life)\b(?! laughing)/,
  /\bcut(ting)? my ?self\b(?! (some|a |off|out|short|loose|free))/,
  /\b(want|wanted|wanting|wish|ready|going|plan(ning)?|trying|tried) (i (was|were) dead|to die|to end it( all)?|to disappear forever)\b/,
  /\bwish i (was|were|had been) (dead|never born)\b/,
  /\bwish i('d| had) never been born\b/,
  /\bsuicid(e|al)\b/,
  /\btake my (own )?life\b/,
  /\bend(ing)? it all\b/,
  /\b(don'?t|do not|no longer) want to (live|be alive|exist|be here any ?more)\b(?! (in|at|with|near|there) )/,
  /\b(don'?t|do not|no longer) want to wake up( (any ?more|again|ever|tomorrow))?\s*([.,;!?]|$)/,
  /\b(no|without a?) (reason|point) (to|in) (live|living|going on|being alive)\b(?! about)/,
  /\bbetter off (dead|without me)\b/,
  /\bself[- ]?harm/,
  /\boverdos(e|ing)\b/,
  /\bcan'?t (go on|do this) (living|any ?more and i want to die)\b/,
  // Hindi and Marathi in Latin letters, and Devanagari.
  /\b(mar(na|jana)|mar jana) (chaht[ai]|chaahta|hai mujhe)\b/,
  /\bjeen?a nahi(n)? (chaht[ai]|hai)\b/,
  /\bkhudkushi\b/,
  /\b(aatmahatya|atmahatya)\b/,
  /\bjagaaych[ae] nahi\b/,
  /आत्महत्या|खुदकुशी|मरना चाहत|जीना नहीं चाहत|जगायचं नाही|मरायचं आहे/,
];

/** Phrases that look alike but are everyday talk about work, food or sport. */
const EVERYDAY = [/\bsuicide (squad|run|sprint|bunt)s?\b/g, /\bkill(ing|ed)? it\b/g, /\bnot suicidal\b/g, /\b(is|are|was|were) killing me\b/g];

export type Risk = "none" | "crisis";

export function risk(text: string): Risk {
  let t = text.toLowerCase().replace(/[\u2018\u2019\u02bc]/g, "'").replace(/\s+/g, " ");
  for (const e of EVERYDAY) t = t.replace(e, " ");
  return CRISIS.some((r) => r.test(t)) ? "crisis" : "none";
}
