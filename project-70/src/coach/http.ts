import type { CoachProvider } from "./provider";

/** The coach behind this app's own server, where the API key lives. */
export function httpCoach(token: () => Promise<string | null>, base = "/api/coach"): CoachProvider {
  const headers = async (): Promise<Record<string, string>> => {
    const t = await token();
    return { "content-type": "application/json", ...(t ? { authorization: `Bearer ${t}` } : {}) };
  };
  return {
    name: "server",
    async ready() {
      try {
        const r = await fetch(base, { headers: await headers(), signal: AbortSignal.timeout(6000) });
        return r.ok && ((await r.json()) as { ready?: boolean }).ready === true;
      } catch {
        return false;
      }
    },
    async turn(brief, signal) {
      const r = await fetch(base, { method: "POST", headers: await headers(), body: JSON.stringify(brief), signal });
      if (!r.ok) throw new Error(`coach ${r.status}`);
      return ((await r.json()) as { turn: unknown }).turn;
    },
  };
}
