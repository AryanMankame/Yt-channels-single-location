import { useState } from "react";
import { type Outcome, story, titleOf } from "@/engine";
import { useApp } from "../app";
import { when } from "../ui/dates";
import { Sheet } from "../ui/Sheet";
import { labelOf } from "./Archive";

const ENDED: Partial<Record<Outcome, string>> = {
  helped: "It helped.",
  a_little: "It helped a little.",
  no: "It didn't really help.",
  worse: "It made things worse.",
  cant: "It was too much just then.",
  other: "You asked for something else.",
};

/** One light, opened: what was asked, what was answered, whether it helped. */
export function Memory({ id, onClose }: { id: string; onClose: () => void }) {
  const session = useApp((s) => s.history.find((x) => x.id === id));
  const remove = useApp((s) => s.removeSession);
  const [sure, setSure] = useState(false);
  if (!session) return null;
  return (
    <Sheet title={labelOf(session)} onClose={onClose}>
      <p className="text-soft">{when(session.startedAt)}</p>
      {session.note && (
        <blockquote className="mt-4 border-l-2 border-amber pl-3.5">
          <p className="text-[0.95rem] text-soft">You left yourself this line</p>
          <p className="voice mt-0.5 text-[1.2rem] leading-snug">{session.note}</p>
        </blockquote>
      )}
      <ol className="mt-5 flex flex-col gap-6">
        {session.runs
          .filter((run) => run.steps.length > 0)
          .map((run) => (
            <li key={run.id}>
              {run.kind !== "ask" && <h3 className="mb-2 text-[1.0625rem] font-semibold">{titleOf(run.key)}</h3>}
              <dl className="flex flex-col gap-3">
                {story({ ...session, runs: [run] }).map((x, i) => (
                  <div key={i}>
                    <dt className="text-[0.97rem] leading-snug text-soft">{x.asked}</dt>
                    <dd className={x.typed ? "voice mt-0.5 text-[1.15rem] leading-snug" : "mt-0.5 font-medium leading-snug"}>{x.answered}</dd>
                  </div>
                ))}
              </dl>
              {run.kind !== "ask" && run.outcome && ENDED[run.outcome] && <p className="mt-2.5 text-[0.97rem] text-amber">{ENDED[run.outcome]}</p>}
            </li>
          ))}
      </ol>
      <div className="mt-6 border-t border-line pt-2">
        {sure ? (
          <div role="alert" className="py-2">
            <p className="text-soft">Delete this memory everywhere? It can&apos;t be brought back.</p>
            <div className="mt-2.5 flex gap-2.5">
              <button
                type="button"
                className="btn btn-ghost min-h-12 flex-1"
                onClick={() => {
                  onClose();
                  remove(id);
                }}
              >
                Delete it
              </button>
              <button type="button" className="btn btn-ghost min-h-12 flex-1" onClick={() => setSure(false)}>
                Keep it
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="btn btn-text -ml-3" onClick={() => setSure(true)}>
            Delete this memory
          </button>
        )}
      </div>
    </Sheet>
  );
}
