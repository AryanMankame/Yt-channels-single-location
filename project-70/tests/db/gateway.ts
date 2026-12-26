// Puts Auth and PostgREST behind one address, the way Supabase's own gateway
// does, so the ordinary Supabase client can be used in tests.
import { createHmac } from "node:crypto";
import { createServer, request } from "node:http";

const b64 = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
export function key(role = "anon", secret = process.env.JWT_SECRET ?? "local-test-secret-that-is-at-least-32-characters") {
  const head = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ role, iss: "local", exp: 4_000_000_000 })}`;
  return `${head}.${createHmac("sha256", secret).update(head).digest("base64url")}`;
}

const ROUTES: Record<string, number> = { "/auth/v1": 59999, "/rest/v1": 53000 };
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "access-control-expose-headers": "*" };

if (process.argv.includes("--key")) console.log(key());
else if (process.argv[1]?.endsWith("gateway.ts"))
  createServer((req, res) => {
    if (req.url === "/health") return res.writeHead(200).end("ok");
    if (req.method === "OPTIONS") return res.writeHead(204, CORS).end();
    const prefix = Object.keys(ROUTES).find((p) => req.url!.startsWith(p));
    if (!prefix) return res.writeHead(404).end();
    const headers: Record<string, string | string[] | undefined> = { ...req.headers, host: `127.0.0.1:${ROUTES[prefix]}` };
    // The new-style public key is not a token. Without a signed-in user, act as anon.
    if (!headers.authorization) headers.authorization = `Bearer ${headers.apikey ?? ""}`;
    const up = request({ host: "127.0.0.1", port: ROUTES[prefix], path: req.url!.slice(prefix.length) || "/", method: req.method, headers }, (r) => {
      res.writeHead(r.statusCode!, { ...r.headers, ...CORS });
      r.pipe(res);
    });
    up.on("error", () => res.writeHead(502).end());
    req.pipe(up);
  }).listen(54321, "127.0.0.1");
