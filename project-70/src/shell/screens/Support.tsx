import { useApp } from "../app";
import { ANYWHERE, type Line, REGIONS, regionHere, spoken } from "../support";
import { useArrival } from "../hooks";

/** Real people, with numbers that dial. Shown at once, never behind a question. */
export function Support({ say, crisis, back, onBack }: { say: string; crisis?: boolean; back: string; onBack: () => void }) {
  const chosen = useApp((s) => s.profile.region);
  const region = REGIONS[chosen ?? regionHere() ?? ""];
  const heading = useArrival<HTMLHeadingElement>(say);
  return (
    <div className="flex flex-col gap-3">
      <h1 ref={heading} tabIndex={-1} className="voice settle text-[1.85rem] leading-[1.2]">
        {say}
      </h1>
      <div className="settle-2 mt-3 flex flex-col gap-2.5">
        {region?.lines.map((l) => <Row key={l.name} line={l} />)}
        <a className="choice justify-between" href="sms:?&body=Can%20you%20talk%3F">
          <span>
            Text someone who knows you
            <span className="mt-0.5 block text-[0.95rem] text-soft">It opens with “Can you talk?” That&apos;s enough.</span>
          </span>
        </a>
        <Row line={ANYWHERE} />
        <p className={crisis ? "mt-1 text-[1.0625rem] font-medium" : "mt-1 text-soft"}>
          If you or someone else is in danger right now, call {region ? <a className="underline underline-offset-4" href={`tel:${region.emergency}`}>{region.emergency}</a> : "your local emergency number"}.
        </p>
      </div>
      <button type="button" className="btn btn-ghost settle-3 mt-3" onClick={onBack}>
        {back}
      </button>
    </div>
  );
}

export function Row({ line }: { line: Line }) {
  return (
    <div className="card px-4 py-3.5">
      <p className="text-[1.0625rem] font-medium">{line.name}</p>
      <p className="mt-0.5 text-[0.95rem] text-soft">{line.note}</p>
      <div className="mt-3 flex gap-2.5">
        {line.call && (
          <a className="btn btn-ghost min-h-12 flex-1" href={`tel:${line.call}`}>
            Call {spoken(line.call)}
          </a>
        )}
        {line.text && (
          <a className="btn btn-ghost min-h-12 flex-1" href={`sms:${line.text}`}>
            Text {spoken(line.text)}
          </a>
        )}
        {line.web && (
          <a className="btn btn-ghost min-h-12 flex-1" href={line.web} target="_blank" rel="noopener noreferrer">
            Open the list
          </a>
        )}
      </div>
    </div>
  );
}
