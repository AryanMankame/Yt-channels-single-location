/**
 * People who answer. Checked against official pages on 2026-12-26 (sources in
 * docs/INTERVENTION_LIBRARY.md). Check again at least once a year: a wrong
 * number here is the worst bug this app can have.
 */
export interface Line {
  name: string;
  note: string;
  call?: string;
  text?: string;
  web?: string;
}
export interface Region {
  name: string;
  emergency: string;
  lines: Line[];
}

export const REGIONS: Record<string, Region> = {
  IN: { name: "India", emergency: "112", lines: [{ name: "Tele-MANAS", note: "Free, day and night, in many Indian languages", call: "14416" }] },
  US: { name: "United States", emergency: "911", lines: [{ name: "988 Suicide & Crisis Lifeline", note: "Free, day and night", call: "988", text: "988" }] },
  CA: { name: "Canada", emergency: "911", lines: [{ name: "9-8-8 Suicide Crisis Helpline", note: "Free, day and night, English and French", call: "988", text: "988" }] },
  GB: { name: "United Kingdom", emergency: "999", lines: [{ name: "Samaritans", note: "Free, day and night", call: "116123" }, { name: "Shout", note: "Free text line, day and night", text: "85258" }] },
  IE: { name: "Ireland", emergency: "112", lines: [{ name: "Samaritans", note: "Free, day and night", call: "116123" }] },
  AU: { name: "Australia", emergency: "000", lines: [{ name: "Lifeline", note: "Day and night", call: "131114", text: "0477131114" }] },
  NZ: { name: "New Zealand", emergency: "111", lines: [{ name: "1737, need to talk?", note: "Free, day and night", call: "1737", text: "1737" }] },
};
export const ANYWHERE: Line = { name: "findahelpline.com", note: "Free helplines in your country, checked by people", web: "https://findahelpline.com" };

/** How a number is read aloud and printed. */
export const spoken = (n: string) => ({ "116123": "116 123", "131114": "13 11 14", "0477131114": "0477 13 11 14" })[n] ?? n;

const ZONES: [RegExp, string][] = [
  [/^Asia\/(Kolkata|Calcutta)$/, "IN"],
  [/^Europe\/London$|^GB$/, "GB"],
  [/^Europe\/Dublin$/, "IE"],
  [/^Australia\//, "AU"],
  [/^Pacific\/Auckland$|^NZ$/, "NZ"],
  [/^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Moncton|Whitehorse|Iqaluit|Yellowknife|Montreal)$/, "CA"],
  [/^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Juneau|Indiana\/.*|Kentucky\/.*)$|^Pacific\/Honolulu$|^US\//, "US"],
];

/** Where someone probably is, from the clock on their device. Settings can correct it. */
export function regionHere(): string | undefined {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return ZONES.find(([test]) => test.test(zone))?.[1];
  } catch {
    return undefined;
  }
}
