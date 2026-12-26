import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { Brief } from "@/coach/brief";
import { message, SYSTEM, TurnSchema } from "@/coach/prompt";
import { env } from "./env";

export type CallOutcome = "ok" | "refused" | "invalid" | "timeout" | "error";
export interface Call {
  raw: unknown;
  outcome: CallOutcome;
  model: string;
  ms: number;
  usage?: { input: number; output: number; cached: number };
}

let client: Anthropic | undefined;

/**
 * One turn from Claude. Low effort, because someone is waiting and the task is
 * small. If the model declines, the API retries once on its recommended
 * fallback inside the same call.
 */
export async function claudeTurn(brief: Brief, signal: AbortSignal): Promise<Call> {
  client ??= new Anthropic({ maxRetries: 1, timeout: 12_000 });
  const started = Date.now();
  const done = (outcome: CallOutcome, raw: unknown = null, model = env.model, usage?: Call["usage"]): Call => ({ raw, outcome, model, ms: Date.now() - started, usage });
  try {
    const r = await client.beta.messages.create(
      {
        model: env.model,
        // Room for thinking as well as the answer, which is about 150 tokens.
        max_tokens: 3000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
        messages: [{ role: "user", content: message(brief) }],
        output_config: { effort: env.effort, format: zodOutputFormat(TurnSchema) },
      },
      { signal },
    );
    const usage = { input: r.usage.input_tokens, output: r.usage.output_tokens, cached: r.usage.cache_read_input_tokens ?? 0 };
    if (r.stop_reason === "refusal") return done("refused", null, r.model, usage);
    if (r.stop_reason !== "end_turn") return done("invalid", null, r.model, usage);
    const text = r.content.findLast((b) => b.type === "text")?.text ?? "";
    try {
      return done("ok", JSON.parse(text), r.model, usage);
    } catch {
      return done("invalid", null, r.model, usage);
    }
  } catch (error) {
    if (error instanceof Anthropic.APIConnectionTimeoutError || error instanceof Anthropic.APIUserAbortError) return done("timeout");
    // Say what went wrong in the server log, never what the person wrote.
    if (error instanceof Anthropic.APIError) console.error(`coach: ${error.status ?? "network"} ${error.name}`);
    else console.error("coach: unexpected", error instanceof Error ? error.name : typeof error);
    return done("error");
  }
}
