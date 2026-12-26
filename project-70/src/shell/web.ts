import type { SupabaseClient } from "@supabase/supabase-js";
import { httpCoach } from "@/coach/http";
import { supabaseRemote } from "@/data/supabase";
import type { Account, Dictation, Host, Who } from "./host";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** The app on its own server. Without Supabase settings it runs on the device alone. */
export async function webHost(): Promise<Host> {
  let client: SupabaseClient | null = null;
  if (URL_ && KEY) {
    const { createClient } = await import("@supabase/supabase-js");
    client = createClient(URL_, KEY);
  }
  const token = async () => (client ? ((await client.auth.getSession()).data.session?.access_token ?? null) : null);
  return { kind: "web", coach: httpCoach(token), account: client && account(client), dictation: Promise.resolve(speech()), saveFile };
}

function account(client: SupabaseClient): Account {
  const fail = ({ error }: { error: unknown }) => {
    if (error) throw error;
  };
  return {
    place: "your own Supabase project",
    watch(on) {
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        const who: Who | null = session ? { id: session.user.id, label: session.user.email ?? "your account" } : null;
        // Supabase holds a lock during this callback. Anything that calls it back has to wait a turn.
        setTimeout(() => on(who), 0);
      });
      return () => data.subscription.unsubscribe();
    },
    remote: (who) => supabaseRemote(client, who.id),
    signIn: {
      send: async (email) => fail(await client.auth.signInWithOtp({ email, options: { emailRedirectTo: `${location.origin}/settings` } })),
      confirm: async (email, token) => fail(await client.auth.verifyOtp({ email, token, type: "email" })),
      out: async () => fail(await client.auth.signOut({ scope: "local" })),
    },
  };
}

async function saveFile(name: string, text: string): Promise<void> {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

// ------------------------------------------------------------------- speech

interface Heard {
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}
interface Recogniser {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: Heard) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

/** The browser's own speech recognition, where it has one. */
function speech(): Dictation | null {
  const w = window as unknown as { SpeechRecognition?: new () => Recogniser; webkitSpeechRecognition?: new () => Recogniser };
  const Recognition = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  if (!Recognition) return null;
  return {
    note: "Your browser may send the sound to its maker to turn it into text.",
    async start(onText, onEnd) {
      const r = new Recognition();
      let problem: string | undefined;
      r.continuous = true;
      r.interimResults = true;
      r.lang = navigator.language || "en";
      r.onresult = (e) => {
        const parts = Array.from(e.results);
        onText(parts.map((p) => p[0]!.transcript).join("").trim(), parts.every((p) => p.isFinal));
      };
      r.onerror = (e) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") problem = "The microphone is blocked for this app. Typing works.";
        else if (e.error !== "aborted" && e.error !== "no-speech") problem = "I couldn't hear that. Typing works.";
      };
      r.onend = () => onEnd(problem);
      r.start();
      return { stop: () => r.stop() };
    },
  };
}
