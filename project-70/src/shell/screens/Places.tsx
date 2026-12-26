import type { ReactNode } from "react";
import { type EntryKey, lights } from "@/engine";
import { hourOf, useApp } from "../app";
import { type Path, useNav } from "../nav";
import { partOf } from "../ui/dates";
import { Page, Part } from "../ui/Page";

/**
 * Three places whose rooms are built in later phases. They say so plainly,
 * and each already has one real thing in it. No sample charts, no mock data.
 */
export function Training() {
  return (
    <Page path="/training" say="Strength, starting from where you are.">
      <Today title="One movement" text="A chair, and about two minutes. It gets smaller if you need it to." entry="cant_start" opener="run:one-movement" />
      <Today title="Shoes on" text="For a walk you keep not starting. Only the first bit is decided." entry="cant_start" opener="run:shoes-on" />
      <Coming phase={4}>Home strength sessions that adjust to the day, walking, mobility, and a record of what your body learns to do.</Coming>
    </Page>
  );
}

export function Arena() {
  const play = useApp((s) => s.profile.activities[0]);
  return (
    <Page path="/arena" say="For the fun of it.">
      <Today title={play ? `Two minutes of ${play}` : "Two minutes of play"} text="One small game with a number in it. The only score to beat is your own." entry="unmotivated" opener="run:play-first" />
      <Coming phase={7}>Matches and sessions you played, skills you&apos;re working on, personal bests, and small challenges against your own past.</Coming>
    </Page>
  );
}

export function Observatory() {
  const { phase, history } = useApp();
  const times = phase === "ready" ? lights(history) : [];
  return (
    <Page path="/observatory" say="The long view, once there is one.">
      <Part title="When you came here" note={times.length ? undefined : "Once you've used Unblock, the times of day appear here. Nothing is guessed before then."}>
        {times.length > 0 && <Clock hours={times.map((s) => hourOf(s.startedAt))} />}
      </Part>
      <Coming phase={4}>Weight as a slow trend instead of a daily verdict, measurements, strength and activity.</Coming>
      <Coming phase={9}>What tends to go together in your own records, always with the records shown.</Coming>
    </Page>
  );
}

function Today({ title, text, entry, opener }: { title: string; text: string; entry: EntryKey; opener: string }) {
  const start = useApp((s) => s.start);
  const { go } = useNav();
  return (
    <section className="card -mb-5 flex items-center gap-4 py-4 pl-4 pr-3.5">
      <div className="min-w-0 flex-1">
        <h2 className="text-[1.125rem] font-semibold leading-tight">{title}</h2>
        <p className="mt-1 text-[0.97rem] leading-snug text-soft">{text}</p>
      </div>
      <button
        type="button"
        className="btn btn-ghost min-h-12 shrink-0 px-5"
        aria-label={`Start: ${title}`}
        onClick={() => {
          start(entry, [], opener);
          go("/unblock");
        }}
      >
        Start
      </button>
    </section>
  );
}

const Coming = ({ phase, children }: { phase: number; children: ReactNode }) => (
  <section className="mt-4 border-l border-edge pl-4 [&+section]:-mt-4">
    <h2 className="text-[0.97rem] text-soft">Not built yet. Comes in phase {phase}</h2>
    <p className="mt-1 leading-snug">{children}</p>
  </section>
);

/** One light per visit, along a single day. The words underneath say the same thing. */
function Clock({ hours }: { hours: number[] }) {
  const W = 336;
  const x = (h: number) => 8 + (h / 24) * (W - 16);
  const rows = new Map<number, number>();
  const dots = [...hours]
    .sort((a, b) => a - b)
    .map((h) => {
      // Visits at nearly the same time stack up instead of hiding each other.
      const slot = Math.floor(h * 1.5);
      const row = rows.get(slot) ?? 0;
      rows.set(slot, row + 1);
      return { x: x((slot + 0.5) / 1.5), row: Math.min(row, 5) };
    });
  const top = Math.max(...dots.map((d) => d.row)) * 9 + 14;
  const parts = new Map<string, number>();
  for (const h of hours) parts.set(partOf(h), (parts.get(partOf(h)) ?? 0) + 1);
  const [most, count] = [...parts].sort((a, b) => b[1] - a[1])[0]!;
  const words = hours.length === 1 ? `Once so far, in the ${most}.` : `${hours.length} times. ${count === hours.length ? "Every time" : `${count} of them`} in the ${most}.`.replace("in the night", "at night");
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${top + 24}`} className="w-full max-w-[34rem]" role="img" aria-label={words}>
        <line x1={8} x2={W - 8} y1={top + 1} y2={top + 1} className="stroke-edge" strokeWidth={1} />
        {[0, 6, 12, 18, 24].map((h) => (
          <g key={h}>
            <line x1={x(h)} x2={x(h)} y1={top + 1} y2={top + 5} className="stroke-edge" strokeWidth={1} />
            <text x={x(h)} y={top + 18} textAnchor={h === 0 ? "start" : h === 24 ? "end" : "middle"} className="fill-quiet text-[11px]">
              {["Midnight", "6 am", "Noon", "6 pm", "Midnight"][h / 6]}
            </text>
          </g>
        ))}
        {dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={top - 7 - d.row * 9} r={4} className="fill-amber" />
        ))}
      </svg>
      <figcaption className="mt-1.5 text-soft">{words}</figcaption>
    </figure>
  );
}

export const PLACES: Partial<Record<Path, () => ReactNode>> = { "/training": Training, "/arena": Arena, "/observatory": Observatory };
