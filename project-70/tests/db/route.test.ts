import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { turn } from "../unit/kit";
import { key } from "./gateway";

const URL = "http://127.0.0.1:54321";
const good = turn({ kind: "action", say: "Open the budget sheet.", reflection: "", options: [] });
const brief = { entry: "I just need help thinking", when: "Tuesday, evening", said: [{ asked: "", answered: "The budget sheet", typed: true }], leaning: ["clarity"], history: [], enjoys: [], turnsLeft: 4 };
let claude: Server;
let calls = 0;

beforeAll(async () => {
  claude = createServer((req, res) => {
    calls++;
    req.resume();
    res.writeHead(200, { "content-type": "application/json" }).end(
      JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-opus-5-6", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(good) }], usage: { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 0 } }),
    );
  }).listen(0, "127.0.0.1");
  await new Promise((ok) => claude.once("listening", ok));
  vi.stubEnv("ANTHROPIC_BASE_URL", `http://127.0.0.1:${(claude.address() as AddressInfo).port}`);
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", URL);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", key());
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("COACH_HOURLY_LIMIT", "3");
});
afterAll(() => {
  vi.unstubAllEnvs();
  claude.close();
});

async function signedIn() {
  const email = `${crypto.randomUUID()}@example.com`;
  const client = createClient(URL, key(), { auth: { persistSession: false, autoRefreshToken: false } });
  const { data } = await client.auth.signUp({ email, password: "a-long-test-password" });
  return { email, client, token: data.session!.access_token };
}
const post = async (token?: string) =>
  (await import("@/app/api/coach/route")).POST(new Request("http://localhost/api/coach", { method: "POST", body: JSON.stringify(brief), headers: token ? { authorization: `Bearer ${token}` } : {} }));

describe("coach route in production", () => {
  it("answers nobody who isn't signed in and on the list", async () => {
    const me = await signedIn();
    vi.stubEnv("COACH_ALLOWED_EMAILS", "");
    expect((await post()).status).toBe(401);
    expect((await post("not-a-token")).status).toBe(401);
    expect((await post(key())).status).toBe(401);
    expect((await post(me.token)).status).toBe(403);
    vi.stubEnv("COACH_ALLOWED_EMAILS", "someone@example.com");
    expect((await post(me.token)).status).toBe(403);
    expect(calls).toBe(0);
  });

  it("answers the person on the list, records the call without the words, and stops at the limit", async () => {
    const me = await signedIn();
    vi.stubEnv("COACH_ALLOWED_EMAILS", `other@example.com, ${me.email.toUpperCase()}`);
    const statuses = [];
    for (let i = 0; i < 4; i++) statuses.push((await post(me.token)).status);
    expect(statuses).toEqual([200, 200, 200, 429]);
    const { data } = await me.client.from("ai_calls").select("*");
    expect(data).toHaveLength(3);
    expect(data![0]).toMatchObject({ purpose: "unblock", outcome: "ok", input_tokens: 10, model: "claude-opus-5-6" });
    expect(JSON.stringify(data)).not.toContain("budget");
  });
});
