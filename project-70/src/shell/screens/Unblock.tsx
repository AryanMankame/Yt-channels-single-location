import { type ReactNode, useEffect } from "react";
import { ENTRIES, type EntryKey, type Screen } from "@/engine";
import { JUST_HELP, WAYS_IN } from "@/library";
import { useApp } from "../app";
import { hush } from "../hooks";
import { useNav } from "../nav";
import { Close } from "../ui/icons";
import { Step } from "./Step";
import { Support } from "./Support";

/** Real addresses behind the buttons here, so a tap counts even before the page has woken up. */
const early = (what: string) => `?with=${what}`;

/**
 * The way in, then one step at a time. While this is open there is nothing
 * else on screen: no tabs, no progress, no menu.
 */
export function Unblock({ screen }: { screen: Screen | null }) {
  const { phase, open, aside, person, start, putAside, needPerson } = useApp();
  const { go } = useNav();
  const session = aside ? null : open;

  // A tap that came before the scripts did is in the address. Honour it.
  useEffect(() => {
    if (phase !== "ready") return;
    const early = new URLSearchParams(location.search).get("with");
    if (!early) return;
    history.replaceState(null, "", location.pathname);
    if (early === "person") needPerson(true);
    else if ((ENTRIES as readonly string[]).includes(early)) start(early as EntryKey);
  }, [phase, start, needPerson]);
  useEffect(
    () => () => {
      hush();
      needPerson(false);
    },
    [needPerson],
  );

  const leave = () => {
    putAside();
    go("/");
  };

  if (session && screen) {
    return (
      <Frame onClose={leave} onPerson={screen.kind === "support" ? undefined : () => useApp.getState().send({ type: "support" })}>
        <Step screen={screen} session={session} />
      </Frame>
    );
  }
  if (person) {
    return (
      <Frame onClose={() => go("/")}>
        <Support say="Here are people who will pick up." back="Go back" onBack={() => needPerson(false)} />
      </Frame>
    );
  }
  return <WaysIn onPerson={() => needPerson(true)} />;
}

/** Words sit in the lower part of a phone, and on the left of a wide screen. */
function Frame({ onClose, onPerson, foot, children }: { onClose: () => void; onPerson?: () => void; foot?: ReactNode; children: ReactNode }) {
  const column = "pad-x mx-auto w-full max-w-[38rem] wide:mx-0 wide:max-w-[36rem] wide:pl-[max(2.5rem,6vw)] wide:pr-4";
  return (
    <main className="fixed inset-x-0 top-0 z-10 flex h-dvh flex-col">
      <Top onClose={onClose} onPerson={onPerson} />
      <div className={`flex min-h-0 flex-1 flex-col ${foot ? "wide:justify-center wide:pb-10" : ""}`}>
        <div className={`flex-1 overflow-y-auto overflow-x-clip overscroll-contain ${foot ? "wide:flex-none" : ""}`}>
          <div className="flex min-h-full flex-col justify-end pt-4 wide:justify-center">
            <div className={`${column} ${foot ? "" : "words pb-[max(1rem,env(safe-area-inset-bottom))] wide:pb-20"}`}>{children}</div>
          </div>
        </div>
        {foot && <div className={`${column} pb-[max(1rem,env(safe-area-inset-bottom))] pt-3`}>{foot}</div>}
      </div>
    </main>
  );
}

function Top({ onClose, onPerson }: { onClose: () => void; onPerson?: () => void }) {
  return (
    <header className="flex items-center justify-between pl-[max(0.6rem,env(safe-area-inset-left))] pr-[max(0.8rem,env(safe-area-inset-right))] pt-[max(0.6rem,env(safe-area-inset-top))] wide:px-6 wide:pt-5">
      <button type="button" className="grid size-12 place-items-center rounded-full text-soft hover:text-text" onClick={onClose} aria-label="Close">
        <Close />
      </button>
      {onPerson && (
        <a
          className="btn btn-text text-[0.95rem]"
          role="button"
          href={early("person")}
          onClick={(e) => {
            e.preventDefault();
            onPerson();
          }}
          onKeyDown={(e) => {
            if (e.key !== " ") return;
            e.preventDefault();
            onPerson();
          }}
        >
          I need a person
        </a>
      )}
    </header>
  );
}

function WaysIn({ onPerson }: { onPerson: () => void }) {
  const { open, aside, pickUp, start } = useApp();
  const { go } = useNav();

  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") go("/");
      else if (e.key === "0") start("just_help");
      else if (/^[1-9]$/.test(e.key)) start(WAYS_IN[Number(e.key) - 1]!.key);
    };
    addEventListener("keydown", keys);
    return () => removeEventListener("keydown", keys);
  }, [go, start]);

  const way = (key: EntryKey, label: string, className: string) => (
    <a
      className={className}
      role="button"
      href={early(key)}
      onClick={(e) => {
        e.preventDefault();
        start(key);
      }}
      onKeyDown={(e) => {
        if (e.key !== " ") return;
        e.preventDefault();
        start(key);
      }}
    >
      {label}
    </a>
  );

  return (
    <Frame onClose={() => go("/")} onPerson={onPerson} foot={way(JUST_HELP.key, JUST_HELP.label, "btn btn-step w-full settle-3")}>
      <h1 className="voice settle text-[2rem] leading-[1.15]">What is happening right now?</h1>
      {open && aside && (
        <button type="button" className="choice settle mt-4" onClick={pickUp}>
          Carry on where I was
        </button>
      )}
      <ul className="settle-2 mt-3">
        {WAYS_IN.map(({ key, label }) => (
          <li key={key}>{way(key, label, "way")}</li>
        ))}
      </ul>
    </Frame>
  );
}
