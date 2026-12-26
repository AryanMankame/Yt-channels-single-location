import { useState } from "react";
import { lights, type Session, whatHelps } from "@/engine";
import { JUST_HELP, WAYS_IN } from "@/library";
import { titleOf } from "@/engine";
import { useApp } from "../app";
import { until, when } from "../ui/dates";
import { counted, Marks, MarksKey } from "../ui/Marks";
import { Page, Part } from "../ui/Page";

export const labelOf = (s: Session) => [...WAYS_IN, JUST_HELP].find((w) => w.key === s.entry)?.label ?? "Something else";

/** Records, in three kinds: what helped, what was set down, and every time. */
export function Archive({ onLook }: { onLook: (id: string) => void }) {
  const { phase, history, setDowns } = useApp();
  if (phase === "loading") return <Page path="/archive" say="Everything here happened." />;
  const helps = whatHelps(history);
  const held = setDowns.filter((d) => d.status === "held").sort((a, b) => (a.returnsAt ?? Infinity) - (b.returnsAt ?? Infinity));
  const times = [...lights(history)].reverse();
  return (
    <Page path="/archive" say={times.length ? "Everything here happened." : "Nothing here yet. That's fine."}>
      <Part
        title="What has helped"
        note={helps.length ? "Counted from your own answers. The next hard day starts with what is at the top." : "After something is tried, I ask if it helped. The answers collect here, so the next hard day starts with what works for you."}
      >
        {helps.length > 0 && <Helped helps={helps} />}
      </Part>
      {held.length > 0 && (
        <Part title="Set down" note="Thoughts I'm holding, so you don't have to.">
          <ul className="flex flex-col gap-2.5">
            {held.map((d) => (
              <Held key={d.id} id={d.id} text={d.text} back={d.returnsAt} />
            ))}
          </ul>
        </Part>
      )}
      <Part title="Every time you came back" note={times.length ? undefined : "Each one becomes a light on the water, and a line here."}>
        {times.length > 0 && <Times times={times} onLook={onLook} />}
      </Part>
    </Page>
  );
}

function Helped({ helps }: { helps: ReturnType<typeof whatHelps> }) {
  const [all, setAll] = useState(false);
  const shown = all ? helps : helps.slice(0, 5);
  return (
    <>
      <MarksKey />
      <ul className="card mt-3 divide-y divide-line px-4">
        {shown.map((t) => (
          <li key={t.key} className="py-3.5">
            <p className="text-[1.0625rem] font-medium leading-snug">{t.title}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-1">
              <Marks marks={t.marks} />
              <span className="text-[0.95rem] text-soft">{counted(t)}</span>
            </div>
          </li>
        ))}
      </ul>
      {helps.length > shown.length && <More onClick={() => setAll(true)}>{`Show all ${helps.length}`}</More>}
    </>
  );
}

function Held({ id, text, back }: { id: string; text: string; back: number | null }) {
  const answer = useApp((s) => s.answerSetDown);
  return (
    <li className="card px-4 pt-3.5 pb-1.5">
      <p className="voice text-[1.2rem] leading-snug">{text}</p>
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <span className="text-[0.95rem] text-soft">{back === null ? "Set down for good" : `Comes back ${until(back)}`}</span>
        <button type="button" className="btn btn-text -mr-3" onClick={() => answer(id, "close")}>
          Let it go
        </button>
      </div>
    </li>
  );
}

function Times({ times, onLook }: { times: Session[]; onLook: (id: string) => void }) {
  const [count, setCount] = useState(12);
  return (
    <>
      <ul className="card divide-y divide-line px-4">
        {times.slice(0, count).map((s) => {
          const good = s.runs.findLast((r) => r.outcome === "helped") ?? s.runs.findLast((r) => r.outcome === "a_little");
          return (
            <li key={s.id}>
              <button type="button" className="flex w-full flex-col py-3.5 text-left" onClick={() => onLook(s.id)}>
                <span className="text-[0.95rem] text-soft">{when(s.startedAt)}</span>
                <span className="mt-0.5 text-[1.0625rem] font-medium leading-snug">{labelOf(s)}</span>
                {good && (
                  <span className="mt-1 flex items-center gap-2 text-[0.95rem] text-soft">
                    <Marks marks={[good.outcome as "helped" | "a_little"]} />
                    {titleOf(good.key)}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {times.length > count && <More onClick={() => setCount(count + 24)}>Show earlier</More>}
    </>
  );
}

const More = ({ onClick, children }: { onClick: () => void; children: string }) => (
  <button type="button" className="btn btn-text -ml-3 mt-1" onClick={onClick}>
    {children}
  </button>
);
