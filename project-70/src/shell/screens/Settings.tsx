import { type ReactNode, useEffect, useRef, useState } from "react";
import { type Profile } from "@/engine";
import { STARTERS } from "@/library/play";
import { useApp } from "../app";
import { REGIONS, regionHere } from "../support";
import { Page, Part } from "../ui/Page";

export function Settings() {
  const { phase, host } = useApp();
  if (phase === "loading" || !host) return <Page path="/settings" plain />;
  return (
    <Page path="/settings" plain>
      <You />
      <Coach />
      <Look />
      <Data />
      <p className="text-[0.95rem] leading-snug text-soft">
        Project 70 is not medical or psychological care, and it doesn&apos;t diagnose. For anything about your health, or if things feel heavy for a while, a doctor or therapist can do what this can&apos;t.
      </p>
    </Page>
  );
}

/** Saved a moment after typing stops, and always when leaving the field. */
function useDraft(key: "name" | "about") {
  const saved = useApp((s) => s.profile[key] ?? "");
  const save = useApp((s) => s.saveProfile);
  const [text, setText] = useState<string | null>(null);
  const latest = useRef<string | null>(null);
  const flush = () => {
    if (latest.current === null) return;
    save({ [key]: latest.current.trim() || undefined } as Partial<Profile>);
    latest.current = null;
  };
  const out = useRef(flush);
  useEffect(() => {
    out.current = flush;
  });
  useEffect(() => {
    if (text === null) return;
    const id = setTimeout(() => out.current(), 900);
    return () => clearTimeout(id);
  }, [text]);
  useEffect(() => () => out.current(), []);
  return {
    value: text ?? saved,
    onChange: (value: string) => {
      latest.current = value;
      setText(value);
    },
    onBlur: () => {
      flush();
      setText(null);
    },
  };
}

function You() {
  const { profile, saveProfile } = useApp();
  const name = useDraft("name");
  const about = useDraft("about");
  const guess = regionHere();
  return (
    <Part title="You" note="All optional. It stays with your own data and is never sent to the coach unless it says so.">
      <div className="flex flex-col gap-5">
        <Field label="Name">
          <input className="field" autoComplete="given-name" maxLength={80} value={name.value} onChange={(e) => name.onChange(e.target.value)} onBlur={name.onBlur} />
        </Field>
        <Field label="Country" note="So “I need a person” shows numbers that work.">
          <select className="field appearance-none" value={profile.region ?? ""} onChange={(e) => saveProfile({ region: e.target.value || undefined })}>
            <option value="">{guess ? `From this device (${REGIONS[guess]!.name})` : "Not listed"}</option>
            {Object.entries(REGIONS).map(([code, r]) => (
              <option key={code} value={code}>
                {r.name}
              </option>
            ))}
          </select>
        </Field>
        <Fun />
        <Field label="What the coach should know" note="In your own words: what you're working towards, what tends to get in the way, how you like to be spoken to.">
          <textarea className="field" rows={5} maxLength={2000} value={about.value} onChange={(e) => about.onChange(e.target.value)} onBlur={about.onBlur} />
        </Field>
        <Switch on={profile.shareAbout} onChange={(shareAbout) => saveProfile({ shareAbout })} label="Share that with the coach" note="Off means it's only kept here." />
      </div>
    </Part>
  );
}

function Fun() {
  const { profile, saveProfile } = useApp();
  const [own, setOwn] = useState("");
  const chosen = profile.activities;
  const all = [...Object.keys(STARTERS), ...chosen.filter((a) => !(a in STARTERS))];
  const flip = (a: string) => saveProfile({ activities: chosen.includes(a) ? chosen.filter((x) => x !== a) : [...chosen, a] });
  const add = () => {
    const a = own.trim().toLowerCase().slice(0, 40);
    if (a && !chosen.includes(a)) saveProfile({ activities: [...chosen, a] });
    setOwn("");
  };
  return (
    <fieldset>
      <legend className="font-medium">What do you do for fun?</legend>
      <p className="mt-0.5 text-[0.95rem] text-soft">Used for two-minute games when nothing else gets you moving. The first one you pick comes up most.</p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {all.map((a) => (
          <button key={a} type="button" aria-pressed={chosen.includes(a)} className="min-h-11 rounded-full border border-line px-4 text-[1rem] text-soft transition-colors aria-pressed:border-text aria-pressed:bg-text aria-pressed:text-ink" onClick={() => flip(a)}>
            {a.charAt(0).toUpperCase() + a.slice(1)}
          </button>
        ))}
      </div>
      <div className="mt-2.5 flex gap-2.5">
        <input className="field" aria-label="Something else you do for fun" placeholder="Something else" maxLength={40} value={own} onChange={(e) => setOwn(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())} />
        <button type="button" className="btn btn-ghost" disabled={!own.trim()} onClick={add}>
          Add
        </button>
      </div>
    </fieldset>
  );
}

function Coach() {
  const { coach, coachHere, host, lastBrief, who, switchCoach } = useApp();
  const [refused, setRefused] = useState(false);
  const [asking, setAsking] = useState(false);
  const provider = host?.coach;
  const status = !provider
    ? "This version runs without the AI coach. Everything still works; the steps come from the built-in library."
    : coachHere
      ? `It's asked only when you write something, choose “I just need help thinking”, or the usual steps haven't landed. ${provider.note ?? ""}`
      : host?.account?.signIn && !who
        ? "Off until you sign in below. Until then the steps come from the built-in library, and everything works."
        : "Not reachable right now. The steps come from the built-in library, and everything works.";
  return (
    <Part title="AI coach" note={status}>
      {provider && coachHere && (
        <div className="mb-4">
          <Switch
            on={coach}
            disabled={asking}
            label="Use the coach"
            note={asking ? "Waiting for your answer to Claude's question…" : coach ? "Without a connection, the built-in library carries on." : "Off. The steps come from the built-in library, and everything works."}
            onChange={async (on) => {
              setAsking(on && !!provider.ask);
              setRefused(!(await switchCoach(on)));
              setAsking(false);
            }}
          />
          {refused && (
            <p role="status" className="mt-2 text-soft">
              Claude wasn&apos;t allowed for this page, so the coach stays off. You can change that in the page&apos;s permissions.
            </p>
          )}
        </div>
      )}
      {provider && (
        <details className="card px-4 py-1">
          <summary className="flex min-h-12 cursor-pointer items-center font-medium">What gets sent</summary>
          <div className="pb-3.5 text-[0.97rem] leading-snug text-soft">
            <p>The current session: what was asked and what you answered. What has helped before when you were stuck in a similar way. The day and part of the day. What you do for fun. And the text above, if you share it.</p>
            <p className="mt-2">Never sent: your name, dates, other sessions, or anything from the other places.</p>
            {lastBrief ? (
              <>
                <p className="mt-3 text-text">The last thing sent, exactly:</p>
                <pre tabIndex={0} className="mt-1.5 max-h-72 overflow-auto rounded-xl bg-ink p-3 text-[0.8125rem] leading-relaxed whitespace-pre-wrap">{JSON.stringify(lastBrief, null, 2)}</pre>
              </>
            ) : (
              <p className="mt-2">Nothing has been sent since you opened the app.</p>
            )}
          </div>
        </details>
      )}
    </Part>
  );
}

function Look() {
  const { prefs, savePrefs, durable, who } = useApp();
  return (
    <Part title="On this device">
      <div className="flex flex-col gap-5">
        <Pick label="Picture" value={prefs.world} options={{ auto: "Living 3D", still: "Still" }} onPick={(world) => savePrefs({ world, slow: false })} />
        {prefs.slow && <p className="-mt-3 text-[0.95rem] leading-snug text-soft">The living world was too much for this device, so I switched to the still picture. You can always try it again.</p>}
        <Pick label="Movement" value={prefs.motion} options={{ auto: "Full", calm: "Calm" }} onPick={(motion) => savePrefs({ motion })} />
        {prefs.world === "auto" && <Pick label="Detail" value={prefs.quality} options={{ auto: "Automatic", low: "Lighter", high: "Finer" }} onPick={(quality) => savePrefs({ quality })} />}
        <Switch on={prefs.speak} onChange={(speak) => savePrefs({ speak })} label="Read each step aloud" />
        {!durable && !who && <p className="text-soft">This browser isn&apos;t keeping anything after you close it.</p>}
      </div>
    </Part>
  );
}

function Data() {
  const { host, who, durable, sync, exportAll, importAll, eraseAll } = useApp();
  const [said, setSaid] = useState<string>();
  const [sure, setSure] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const account = host?.account ?? null;
  const place = !who || !account ? "Everything is kept in this browser, on this device, and nowhere else. If you clear the browser's data, it's gone." : durable ? `Everything is kept on this device, with a private copy in ${account.place}.` : `Everything is kept in ${account.place}.`;
  const state = !who
    ? undefined
    : sync.status === "synced"
      ? "Up to date."
      : sync.status === "working"
        ? "Saving the copy…"
        : sync.status === "waiting"
          ? sync.reason === "offline"
            ? "You're offline. The copy is updated when you're back."
            : "The copy couldn't be updated. It's safe here, and I'll keep trying."
          : undefined;
  return (
    <Part title="Your data" note={place}>
      {state && (
        <p role="status" className="-mt-1 mb-4 text-soft">
          {state}
        </p>
      )}
      {account?.signIn && <SignIn />}
      <div className="flex flex-col gap-2.5">
        <button type="button" className="btn btn-ghost" onClick={() => void exportAll().then(() => setSaid("Saved to a file. It's plain text, readable by anyone who opens it."), () => setSaid("The file couldn't be saved here."))}>
          Save a copy to a file
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => file.current?.click()}>
          Add from a file
        </button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-label="Choose a Project 70 file"
          onChange={async (e) => {
            const picked = e.target.files?.[0];
            e.target.value = "";
            if (!picked) return;
            const r = await importAll(await picked.text());
            setSaid(!r.ok ? "That file isn't from Project 70, or it's damaged. Nothing was changed." : r.added ? `Added. ${r.added} ${r.added === 1 ? "thing was" : "things were"} new.` : "Everything in that file was already here.");
          }}
        />
        {sure ? (
          <div role="alert" className="card px-4 py-4">
            <p className="leading-snug">Erase everything: every session, note, light and setting{who ? ", here and in the copy" : ""}. It can&apos;t be undone, and a file you saved is the only way back.</p>
            <div className="mt-3 flex gap-2.5">
              <button
                type="button"
                className="btn btn-ghost min-h-12 flex-1"
                onClick={async () => {
                  const r = await eraseAll();
                  setSure(false);
                  setSaid(r.ok ? "Erased. Nothing is left." : r.why);
                }}
              >
                Erase it all
              </button>
              <button type="button" className="btn btn-ghost min-h-12 flex-1" onClick={() => setSure(false)}>
                Keep it
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="btn btn-text self-start -ml-3" onClick={() => setSure(true)}>
            Erase everything
          </button>
        )}
        {said && (
          <p role="status" className="text-soft">
            {said}
          </p>
        )}
      </div>
    </Part>
  );
}

function SignIn() {
  const { host, who } = useApp();
  const signIn = host!.account!.signIn!;
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const attempt = async (work: () => Promise<void>, wrong: string) => {
    setBusy(true);
    setProblem(undefined);
    await work().catch(() => setProblem(wrong));
    setBusy(false);
  };
  if (who) {
    return (
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="min-w-0 truncate">Signed in as {who.label}</p>
        <button type="button" className="btn btn-text shrink-0" onClick={() => void signIn.out()}>
          Sign out
        </button>
      </div>
    );
  }
  return (
    <form
      className="card mb-4 px-4 py-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!sent) void attempt(() => signIn.send(email.trim()).then(() => setSent(true)), "The code couldn't be sent. Check the address and try again.");
        else void attempt(() => signIn.confirm(email.trim(), code.trim()), "That code didn't work. It may have run out.");
      }}
    >
      <Field label={sent ? "Code from the email" : "Sign in to keep a second copy"} note={sent ? `Sent to ${email.trim()}. Tapping the link in it works too.` : "You get a code by email. No password."}>
        {sent ? (
          <input key="code" className="field" inputMode="numeric" autoComplete="one-time-code" maxLength={10} required value={code} onChange={(e) => setCode(e.target.value)} />
        ) : (
          <input key="email" className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        )}
      </Field>
      {problem && (
        <p role="alert" className="mt-2 text-soft">
          {problem}
        </p>
      )}
      <div className="mt-3 flex gap-2.5">
        <button type="submit" className="btn btn-ghost min-h-12 flex-1" disabled={busy}>
          {busy ? "One moment…" : sent ? "Sign in" : "Send me a code"}
        </button>
        {sent && (
          <button type="button" className="btn btn-text" onClick={() => setSent(false)}>
            Use another address
          </button>
        )}
      </div>
    </form>
  );
}

// ----------------------------------------------------------------- controls

function Field({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="font-medium">{label}</span>
      {note && <span className="mt-0.5 block text-[0.95rem] leading-snug text-soft">{note}</span>}
      <span className="mt-2 block">{children}</span>
    </label>
  );
}

function Switch({ on, onChange, label, note, disabled }: { on: boolean; onChange: (on: boolean) => void; label: string; note?: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={disabled} className="flex min-h-12 w-full items-center justify-between gap-4 text-left" onClick={() => onChange(!on)}>
      <span>
        <span className="font-medium">{label}</span>
        {note && <span className="block text-[0.95rem] text-soft">{note}</span>}
      </span>
      <span className="switch" aria-hidden />
    </button>
  );
}

function Pick<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: Record<T, string>; onPick: (value: T) => void }) {
  return (
    <fieldset className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <legend className="float-left py-2.5 font-medium">{label}</legend>
      <div className="flex rounded-full border border-line p-1">
        {(Object.entries(options) as [T, string][]).map(([key, text]) => (
          <label key={key} className="relative flex min-h-10 cursor-pointer items-center rounded-full px-4 text-[0.97rem] text-soft has-checked:bg-text has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-lime">
            <input type="radio" name={label} className="absolute inset-0 cursor-pointer opacity-0" checked={value === key} onChange={() => onPick(key)} />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
