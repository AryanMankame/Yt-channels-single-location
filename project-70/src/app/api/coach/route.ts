import { guardTurn } from "@/coach/guard";
import { BriefSchema, PROMPT_VERSION } from "@/coach/prompt";
import { access, overLimit } from "@/server/access";
import { claudeTurn } from "@/server/claude";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const say = (body: object, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

/** Is the coach available to this person? Costs nothing to ask. */
export async function GET(request: Request) {
  const a = await access(request);
  return say(a.ok ? { ready: true } : { ready: false, why: a.why });
}

/** One turn. Only counts, times and outcomes are recorded, never words. */
export async function POST(request: Request) {
  const a = await access(request);
  if (!a.ok) return say({ error: a.why }, a.status);

  const text = await request.text();
  if (text.length > 20_000) return say({ error: "too large" }, 413);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return say({ error: "not JSON" }, 400);
  }
  const brief = BriefSchema.safeParse(body);
  if (!brief.success) return say({ error: "unexpected shape" }, 400);
  if (await overLimit(a)) return say({ error: "hourly limit reached" }, 429);

  const call = await claudeTurn(brief.data, request.signal);
  const turn = call.outcome === "ok" ? guardTurn(call.raw, brief.data) : null;
  const outcome = call.outcome === "ok" && !turn ? "invalid" : call.outcome;
  if (a.db) {
    const { error } = await a.db.from("ai_calls").insert({
      purpose: "unblock",
      model: call.model,
      prompt_version: PROMPT_VERSION,
      outcome,
      latency_ms: call.ms,
      input_tokens: call.usage?.input ?? null,
      output_tokens: call.usage?.output ?? null,
      cached_tokens: call.usage?.cached ?? null,
    });
    if (error) console.error("coach: could not record the call", error.code);
  }
  return turn ? say({ turn }) : say({ error: outcome }, 502);
}
