import type { Tally } from "@/engine";

type Mark = Tally["marks"][number];
const WORDS: Record<Mark, string> = { helped: "Helped", a_little: "A little", no: "Not really", worse: "Made it worse" };

/** One shape per answer. The shape says it; the colour only agrees. */
function Dot({ mark, x }: { mark: Mark; x: number }) {
  const at = { cx: x, cy: 7, r: 4 };
  switch (mark) {
    case "helped":
      return <circle {...at} r={5} className="fill-amber" />;
    case "a_little":
      return (
        <g className="stroke-amber">
          <circle {...at} fill="none" strokeWidth={1.75} />
          <path d={`M${x - 4} 7a4 4 0 0 0 8 0z`} className="fill-amber" strokeWidth={0} />
        </g>
      );
    case "no":
      return <circle {...at} fill="none" className="stroke-soft" strokeWidth={1.75} />;
    case "worse":
      return <path d={`M${x - 3.6} 3.4l7.200 7.200M${x + 3.6} 3.4l-7.200 7.200`} className="stroke-soft" strokeWidth={1.75} strokeLinecap="round" />;
  }
}

const STEP = 15;
/** The last twelve answers, oldest first. */
export function Marks({ marks }: { marks: Mark[] }) {
  const shown = marks.slice(-12);
  return (
    <svg width={shown.length * STEP} height={14} aria-hidden className="shrink-0">
      {shown.map((m, i) => (
        <Dot key={i} mark={m} x={i * STEP + 7} />
      ))}
    </svg>
  );
}

export function MarksKey() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[0.875rem] text-soft">
      {(["helped", "a_little", "no", "worse"] as const).map((m) => (
        <li key={m} className="flex items-center gap-1.5">
          <svg width={14} height={14} aria-hidden>
            <Dot mark={m} x={7} />
          </svg>
          {WORDS[m]}
        </li>
      ))}
    </ul>
  );
}

/** The same thing in words. Never a percentage: these are a handful of answers. */
export function counted(t: Tally): string {
  const good = t.helped + t.little;
  if (t.rated === 1) return t.helped ? "Helped the one time" : t.little ? "Helped a little, once" : t.worse ? "Made it worse, once" : "Didn't help, once";
  return good === 0 ? `Hasn't helped in ${t.rated} tries` : good === t.rated ? `Helped ${good} of ${t.rated} times` : `Helped ${good} of ${t.rated} times`;
}
