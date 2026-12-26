const PARTS: [number, string][] = [[5, "night"], [12, "morning"], [17, "afternoon"], [21, "evening"], [24, "night"]];
export const partOf = (hour: number) => PARTS.find(([until]) => hour < until)![1];

/** "Sat 26 Dec, evening". Close enough to remember by, and no stopwatch. */
export function when(t: number, now = Date.now()): string {
  const d = new Date(t);
  const days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 86_400_000);
  const part = partOf(d.getHours());
  if (days === 0) return part === "night" && d.getHours() < 5 ? "Last night" : `This ${part === "night" ? "evening" : part}`;
  if (days === 1) return part === "night" ? "Last night" : `Yesterday ${part}`;
  const day = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short", ...(days > 300 ? { year: "numeric" } : {}) }).format(d);
  return `${day}, ${part}`;
}

/** When a thought comes back: "tomorrow morning", "this evening", "on Tuesday". */
export function until(t: number, now = Date.now()): string {
  const d = new Date(t);
  const days = Math.round((new Date(t).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 86_400_000);
  const part = partOf(d.getHours());
  if (t <= now) return "now";
  if (days === 0) return `this ${part === "night" ? "evening" : part}`;
  if (days === 1) return `tomorrow ${part}`;
  return `on ${new Intl.DateTimeFormat(undefined, { weekday: "long" }).format(d)}`;
}
