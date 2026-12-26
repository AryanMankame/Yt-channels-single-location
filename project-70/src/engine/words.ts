/**
 * What this app never says, whoever is writing: slogans, praise, diagnoses,
 * and food as something to pay for. The library is tested against this list
 * and the coach is checked against it on every turn.
 */
export const NEVER =
  /calorie|burn (it )?off|work (it|that) off|make up for (it|what you ate)|cheat (day|meal)|\bdiet|weigh yourself|punish|earn (your|it back)|no excuses|you('ve| have)? got this|believe in yourself|never give up|crush(ing)? it|\bjourney\b|unleash|best version|stay strong|push through|just do it|positive vibes|proud of you|\bamazing\b|\bawesome\b|depress|disorder|\bsymptom|\btherapy\b|diagnos|everyone has their own (path|pace)|everything happens for a reason|it could be worse/i;

/** Fill "{name|fallback}". Words that came from the person are fitted into the sentence. */
export function fill(text: string, slots: Record<string, string>): string {
  return text.replace(/\{(\w+)\|([^}]*)\}/g, (_, name: string, fallback: string) => {
    const value = slots[name]?.trim();
    if (!value) return fallback;
    if (/^(play|again|hold|coin)$/.test(name)) return value;
    const fitted = value.replace(/[.!?\s]+$/, "").slice(0, 70);
    return /^I\b/.test(fitted) ? fitted : fitted.charAt(0).toLowerCase() + fitted.slice(1);
  });
}
