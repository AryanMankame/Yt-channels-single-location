import { type ReactNode, useEffect, useState } from "react";
import type { Event, Screen, Session } from "@/engine";
import { useApp } from "../app";
import { say, useArrival } from "../hooks";
import { useNav } from "../nav";
import { Breath } from "../ui/Breath";
import { Timer } from "../ui/Timer";
import { Words } from "../ui/Words";
import { Support } from "./Support";

/** One screen of a session. It draws what `present` worded and sends back what was tapped. */
export function Step({ screen, session }: { screen: Screen; session: Session }) {
  const send = useApp((s) => s.send);
  const aloud = useApp((s) => s.prefs.speak);
  const { go } = useNav();

  useEffect(() => {
    if (aloud && screen.say) say([screen.lead, screen.say, screen.more].filter(Boolean).join(" "));
  }, [aloud, screen.id, screen.lead, screen.say, screen.more]);

  const finish = (note?: string) => {
    send({ type: "enough", note });
    // Unless the last line was one that needs a person. Then there is still something to show.
    if (!useApp.getState().open) go("/");
  };

  if (screen.kind === "support") {
    const crisis = screen.reason === "crisis";
    return <Support say={screen.say} crisis={crisis} back={crisis ? "I'm safe. Go back" : "Go back"} onBack={() => send({ type: "resume" })} />;
  }
  return (
    <div key={screen.id} data-screen={screen.kind}>
      <Said screen={screen} />
      <Answers screen={screen} session={session} send={send} finish={finish} />
    </div>
  );
}

function Said({ screen }: { screen: Screen }) {
  const heading = useArrival<HTMLHeadingElement>(screen.id);
  const { pattern, cycles } = screen;
  const send = useApp((s) => s.send);
  const long = screen.say.length > 90;
  return (
    <div className="settle">
      {pattern && <Breath pattern={pattern} cycles={cycles ?? 1} count={screen.kind === "breathe"} onDone={screen.kind === "breathe" ? () => send({ type: "done" }) : undefined} />}
      {screen.echo && (
        <blockquote className="mb-5 border-l-2 border-amber pl-3.5">
          <p className="text-[0.9rem] text-soft">You, last time</p>
          <p className="voice mt-0.5 text-[1.2rem] leading-snug">{screen.echo}</p>
        </blockquote>
      )}
      {screen.lead && <p className="mb-2.5 text-[1.0625rem] leading-snug text-soft">{screen.lead}</p>}
      <h1 ref={heading} tabIndex={-1} className={`voice leading-[1.2] ${long ? "text-[1.7rem]" : "text-[1.95rem]"}`}>
        {screen.say}
      </h1>
      {screen.more && <p className="mt-3 text-[1.0625rem] leading-snug text-soft">{screen.more}</p>}
      {screen.why && (
        <p className="mt-3 flex items-center gap-2 text-[0.95rem] text-soft">
          <span className="size-2 rounded-full bg-amber" aria-hidden />
          {screen.why}
        </p>
      )}
    </div>
  );
}

interface AnswersProps {
  screen: Screen;
  session: Session;
  send: (e: Event) => void;
  finish: (note?: string) => void;
}

function Answers({ screen, session, send, finish }: AnswersProps) {
  const [over, setOver] = useState(false);
  const { choices, primary, cant, other, unsure } = screen;

  // On a keyboard: Enter for the step, a number for a choice, Escape to put it aside.
  const { go } = useNav();
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      const at = e.target as HTMLElement;
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) {
        useApp.getState().putAside();
        return go("/");
      }
      if (e.metaKey || e.ctrlKey || e.altKey || /^(TEXTAREA|INPUT|SELECT)$/.test(at.tagName)) return;
      const n = Number(e.key);
      if (choices && n >= 1 && n <= choices.length) send(screen.kind === "checkin" ? { type: "rate", rating: choices[n - 1]!.key as never } : { type: "choose", key: choices[n - 1]!.key });
      else if (e.key === "Enter" && primary && !/^(BUTTON|A)$/.test(at.tagName) && (screen.kind === "do" || screen.kind === "tell" || screen.kind === "wait")) send({ type: "done" });
    };
    addEventListener("keydown", keys);
    return () => removeEventListener("keydown", keys);
  }, [choices, primary, screen.kind, send, go]);

  switch (screen.kind) {
    case "do":
    case "tell":
      return (
        <Buttons>
          <Primary onClick={() => send({ type: "done" })}>{primary}</Primary>
          <Outs {...{ cant, other, send }} />
          {screen.person && <Person send={send} />}
        </Buttons>
      );

    case "wait":
      return (
        <>
          <Timer since={session.updatedAt} seconds={screen.seconds!} onOver={() => setOver(true)} />
          <Buttons>
            {over ? (
              <Primary onClick={() => send({ type: "done" })}>{primary}</Primary>
            ) : (
              <button type="button" className="btn btn-ghost" onClick={() => send({ type: "done" })}>
                I&apos;m done early
              </button>
            )}
            <Outs {...{ cant, other, send }} />
          </Buttons>
        </>
      );

    case "breathe":
      // Nothing to press while breathing. It moves on by itself at the end.
      return (
        <div className="settle-2 mt-6 flex justify-between gap-1">
          <button type="button" className="btn btn-text" onClick={() => send({ type: "done" })}>
            That&apos;s enough
          </button>
          {cant && (
            <button type="button" className="btn btn-text" onClick={() => send({ type: "cant" })}>
              I can&apos;t
            </button>
          )}
          {other && <Other send={send} />}
        </div>
      );

    case "listening":
      return (
        <Buttons>
          <button type="button" className="btn btn-text" onClick={() => send({ type: "skip" })}>
            {screen.skip}
          </button>
        </Buttons>
      );

    case "choose":
      return (
        <Buttons>
          {choices!.map((c) => (
            <button key={c.key} type="button" className="choice" onClick={() => send({ type: "choose", key: c.key })}>
              {c.label}
            </button>
          ))}
          {screen.speak && <Own on={screen.id} open={choices!.length === 0} onSay={(text) => send({ type: "say", text })} />}
          {(unsure || other) && (
            <div className={`flex gap-2 ${unsure && other ? "justify-between" : "justify-center"}`}>
              {unsure && (
                <button type="button" className="btn btn-text" onClick={() => send({ type: "choose", key: "unsure" })}>
                  {unsure}
                </button>
              )}
              {other && <Other send={send} />}
            </div>
          )}
          {screen.person && <Person send={send} />}
        </Buttons>
      );

    case "write":
      return <Write screen={screen} send={send} />;

    case "checkin":
      return (
        <div className="settle-2 mt-7 grid grid-cols-2 gap-2.5" role="group" aria-label="Did that help?">
          {choices!.map((c) => (
            <button key={c.key} type="button" className="choice min-h-16 justify-center text-center" onClick={() => send({ type: "rate", rating: c.key as never })}>
              {c.label}
            </button>
          ))}
        </div>
      );

    case "stuck":
      return (
        <Buttons>
          <Primary onClick={() => send({ type: "support" })}>Talk to a person</Primary>
          {screen.more_left && (
            <button type="button" className="btn btn-ghost" onClick={() => send({ type: "more" })}>
              Try one more thing
            </button>
          )}
          <Own on={screen.id} onSay={(text) => send({ type: "say", text })} />
          <button type="button" className="btn btn-text" onClick={() => finish()}>
            Stop here for now
          </button>
        </Buttons>
      );

    case "close":
      return <Ending on={screen.id} more={screen.more_left} onMore={() => send({ type: "more" })} onDone={finish} />;

    default:
      return null;
  }
}

const Buttons = ({ children }: { children: ReactNode }) => <div className="settle-2 mt-7 flex flex-col gap-2.5">{children}</div>;

const Primary = ({ onClick, children, disabled }: { onClick: () => void; children: ReactNode; disabled?: boolean }) => (
  <button type="button" className="btn btn-step" onClick={onClick} disabled={disabled}>
    {children}
  </button>
);

/** "I can't" is the same size as "done", because it is just as good an answer. */
function Outs({ cant, other, send }: { cant: boolean; other: boolean; send: (e: Event) => void }) {
  return (
    <>
      {cant && (
        <button type="button" className="btn btn-ghost" onClick={() => send({ type: "cant" })}>
          I can&apos;t
        </button>
      )}
      {other && (
        <div className="flex justify-center">
          <Other send={send} />
        </div>
      )}
    </>
  );
}

const Other = ({ send }: { send: (e: Event) => void }) => (
  <button type="button" className="btn btn-text" onClick={() => send({ type: "other" })}>
    Something else
  </button>
);

const Person = ({ send }: { send: (e: Event) => void }) => (
  <p className="mt-1 text-[0.97rem] text-soft">
    This sounds like a lot to carry alone.{" "}
    <button type="button" className="text-text underline underline-offset-4" onClick={() => send({ type: "support" })}>
      See who you could talk to
    </button>
  </p>
);

/** What is being typed on this screen. It comes back if the phone drops the page halfway through. */
function useUnsent(on: string) {
  const text = useApp((s) => (s.unsent?.on === on ? s.unsent.text : ""));
  const type = useApp((s) => s.type);
  return [text, (text: string) => type(on, text)] as const;
}

function Own({ on, open = false, onSay }: { on: string; open?: boolean; onSay: (text: string) => void }) {
  const [text, setText] = useUnsent(on);
  const [writing, setWriting] = useState(open || text !== "");
  if (!writing) {
    return (
      <button type="button" className="choice text-soft" onClick={() => setWriting(true)}>
        In my own words
      </button>
    );
  }
  return (
    <div className="flex flex-col gap-2.5">
      <Words label="In your own words" placeholder="One line is plenty" value={text} onChange={setText} onEnter={() => onSay(text)} rows={2} />
      <Primary disabled={!text.trim()} onClick={() => onSay(text)}>
        Go on
      </Primary>
    </div>
  );
}

function Write({ screen, send }: { screen: Screen; send: (e: Event) => void }) {
  const [text, setText] = useUnsent(screen.id);
  const done = () => send({ type: "done", text });
  return (
    <div className="settle-2 mt-6 flex flex-col gap-2.5">
      <Words label={screen.say} placeholder={screen.placeholder} value={text} onChange={setText} onEnter={done} />
      <Primary disabled={!text.trim()} onClick={done}>
        {screen.primary}
      </Primary>
      <button type="button" className="btn btn-ghost" onClick={() => send({ type: "skip" })}>
        {screen.skip}
      </button>
      {screen.other && (
        <div className="flex justify-center">
          <Other send={send} />
        </div>
      )}
    </div>
  );
}

function Ending({ on, more, onMore, onDone }: { on: string; more?: boolean; onMore: () => void; onDone: (note?: string) => void }) {
  const [text, setText] = useUnsent(on);
  const [writing, setWriting] = useState(text !== "");
  return (
    <Buttons>
      {writing && <Words label="Something to tell yourself next time" placeholder="What would you tell yourself next time?" value={text} onChange={setText} onEnter={() => onDone(text)} rows={2} />}
      <Primary onClick={() => onDone(text)}>{writing && text.trim() ? "Keep it" : "Done"}</Primary>
      <div className="flex justify-between gap-2">
        {writing ? (
          <span />
        ) : (
          <button type="button" className="btn btn-text" onClick={() => setWriting(true)}>
            Leave a line for next time
          </button>
        )}
        {more && (
          <button type="button" className="btn btn-text" onClick={onMore}>
            Keep going
          </button>
        )}
      </div>
    </Buttons>
  );
}
