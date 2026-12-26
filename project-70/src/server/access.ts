import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "./env";

export type Access = { ok: true; db: SupabaseClient | null; who: string } | { ok: false; status: 401 | 403 | 503; why: string };

/**
 * Who may spend money on the coach. Closed unless opened:
 *   production   a signed-in person whose email is on the list
 *   development  this computer, when no Supabase project is set up
 */
export async function access(request: Request): Promise<Access> {
  // A page on another site must not be able to use this one, even on localhost.
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return { ok: false, status: 403, why: "cross-site" };
  if (!env.anthropic) return { ok: false, status: 503, why: "no API key" };

  if (!env.supabaseUrl || !env.supabaseKey) {
    if (env.development) return { ok: true, db: null, who: "local" };
    return { ok: false, status: 503, why: "sign-in is not set up" };
  }

  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return { ok: false, status: 401, why: "not signed in" };
  const db = createClient(env.supabaseUrl, env.supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) return { ok: false, status: 401, why: "not signed in" };
  if (!env.allowed.includes((data.user.email ?? "").toLowerCase())) return { ok: false, status: 403, why: "not on the list" };
  return { ok: true, db, who: data.user.id };
}

const local: number[] = [];

/** Calls in the last hour. Counted in the database, so it holds across servers. */
export async function overLimit(a: Extract<Access, { ok: true }>): Promise<boolean> {
  const since = Date.now() - 3_600_000;
  if (!a.db) {
    while (local.length && local[0]! < since) local.shift();
    return local.push(Date.now()) > env.hourlyLimit;
  }
  const { count, error } = await a.db.from("ai_calls").select("*", { count: "exact", head: true }).gte("created_at", new Date(since).toISOString());
  // If it can't be counted, it can't be limited, so it isn't allowed.
  return Boolean(error) || (count ?? 0) >= env.hourlyLimit;
}
