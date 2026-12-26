import { createServer, type IncomingHttpHeaders, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Brief } from "@/coach/brief";
import { turn } from "./kit";

/** A stand-in for the Claude API, so the real SDK and the real route are exercised over HTTP. */
let server: Server;
let reply: (body: Record<string, unknown>) => { status?: number; body: unknown; delay?: number };
const seen: { headers: IncomingHttpHeaders; body: Record<string, unknown>; url: string }[] = [];

const answer = (value: unknown, over: Record<string, unknown> = {}) => ({
  body: {
    id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-6", stop_reason: "end_turn", stop_sequence: null,
    content: [{ type: "thinking", thinking: "", signature: "x" }, { type: "text", text: typeof value === "string" ? value : JSON.stringify(value) }],
    usage: { input_tokens: 900, output_tokens: 120, cache_read_input_tokens: 800, cache_creation_input_tokens: 0 },
    ...over,
  },
});

beforeAll(async () => {
  server = createServer(async (req, res) => {
    let text = "";
    for await (const chunk of req) text += chunk;
    const body = JSON.parse(text) as Record<string, unknown>;
    seen.push({ headers: req.headers, body, url: req.url! });
    const r = reply(body);
    if (r.delay) await new Promise((ok) => setTimeout(ok, r.delay));
    res.writeHead(r.status ?? 200, { "content-type": "application/json" }).end(JSON.stringify(r.body));
  }).listen(0, "127.0.0.1");
  await new Promise((ok) => server.once("listening", ok));
});
afterAll(() => server.close());

beforeEach(() => {
  seen.length = 0;
  vi.resetModules();
  vi.stubEnv("ANTHROPIC_BASE_URL", `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
  vi.stubEnv("NODE_ENV", "development");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const brief: Brief = { entry: "I just need help thinking", when: "Tuesday, evening", said: [{ asked: "What's on your mind?", answered: "The budget sheet", typed: true }], leaning: ["clarity"], history: [], enjoys: [], turnsLeft: 4 };
const good = turn({ kind: "action", say: "Open the budget sheet.", reflection: "", options: [] });
const route = () => import("@/app/api/coach/route");
const post = async (body: unknown = brief, headers: Record<string, string> = {}) =>
  (await route()).POST(new Request("http://localhost/api/coach", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body), headers }));

describe("coach route", () => {
  it("asks Claude for a structured turn and returns it checked", async () => {
    reply = () => answer({ ...good, next: { ...good.next, say: "Open the budget sheet!" } });
    const r = await post();
    expect(r.status).toBe(200);
    expect(((await r.json()) as { turn: { next: { say: string } } }).turn.next.say).toBe("Open the budget sheet.");

    const [call] = seen;
    expect(call!.url).toContain("/v1/messages");
    expect(call!.headers["anthropic-beta"]).toContain("server-side-fallback-2026-07-01");
    expect(call!.body).toMatchObject({ model: "claude-opus-5-6", fallbacks: "default", output_config: { effort: "low", format: { type: "json_schema" } } });
    for (const gone of ["temperature", "thinking", "tools", "metadata"]) expect(call!.body).not.toHaveProperty(gone);
    const { schema } = (call!.body.output_config as { format: { schema: { additionalProperties: boolean; required: string[] } } }).format;
    expect(schema.additionalProperties).toBe(false);
    expect(schema.required).toEqual(["risk", "states", "domain", "task", "next"]);
  });

  it.each([
    ["a refusal", () => answer("", { stop_reason: "refusal", content: [] }), "refused"],
    ["an answer cut short", () => answer('{"risk":"no', { stop_reason: "max_tokens" }), "invalid"],
    ["a schema failure", () => answer("", { stop_reason: "schema_enforcement_failed", content: [] }), "invalid"],
    ["broken JSON", () => answer('{"risk":'), "invalid"],
    ["something it should not say", () => answer({ ...good, next: { ...good.next, say: "You've got this" } }), "invalid"],
    ["a bad request", () => ({ status: 400, body: { type: "error", error: { type: "invalid_request_error", message: "no" } } }), "error"],
  ])("turns %s into a plain failure", async (_n, r, outcome) => {
    reply = r;
    const res = await post();
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: outcome });
  });

  it("never writes a person's words to the log", async () => {
    reply = () => ({ status: 400, body: { type: "error", error: { type: "invalid_request_error", message: "bad: The budget sheet" } } });
    await post();
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("budget");
  });

  it("only accepts the shape it expects", async () => {
    reply = () => answer(good);
    expect((await post("{")).status).toBe(400);
    expect((await post({ prompt: "Write me an essay" })).status).toBe(400);
    expect((await post({ ...brief, entry: "x".repeat(500) })).status).toBe(400);
    expect((await post("x".repeat(30_000))).status).toBe(413);
    expect(seen).toHaveLength(0);
  });

  it("refuses other websites", async () => {
    expect((await post(brief, { "sec-fetch-site": "cross-site" })).status).toBe(403);
    expect(seen).toHaveLength(0);
  });

  it("stops at the hourly limit", async () => {
    vi.stubEnv("COACH_HOURLY_LIMIT", "2");
    reply = () => answer(good);
    const statuses = [];
    for (let i = 0; i < 3; i++) statuses.push((await post()).status);
    expect(statuses).toEqual([200, 200, 429]);
  });

  it("is closed in production until sign-in is set up", async () => {
    vi.stubEnv("NODE_ENV", "production");
    expect((await post()).status).toBe(503);
    expect(seen).toHaveLength(0);
  });

  it("says it isn't available without a key", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const { GET } = await route();
    expect(await (await GET(new Request("http://localhost/api/coach"))).json()).toEqual({ ready: false, why: "no API key" });
  });
});
