// Worker entry: routes /api/rooms/* to the per-room Durable Object and
// serves the built frontend (Static Assets) for everything else.
// Deploy target: a single Worker origin, no separate hosting needed.

import { Room } from "./room";

export { Room };

export interface Env {
  ROOMS: DurableObjectNamespace<Room>;
  ASSETS?: Fetcher;
}

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no confusing 0/O/1/L

function makeCode(): string {
  const buf = new Uint8Array(6);
  crypto.getRandomValues(buf);
  return Array.from(buf, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "x-content-type-options": "nosniff" },
  });
}

/**
 * The web frontend may be served from a different origin (Vercel) than
 * this Worker (workers.dev). The API is public (no cookies/credentials),
 * so a wildcard CORS policy is safe here. WebSocket upgrades pass through
 * untouched (101 responses cannot be reconstructed).
 */
function withCors(res: Response): Response {
  const headers = new Headers(res.headers);
  headers.set("access-control-allow-origin", "*");
  headers.set("access-control-allow-methods", "GET, POST, OPTIONS");
  headers.set("access-control-allow-headers", "content-type");
  headers.set("access-control-max-age", "86400");
  headers.set("x-content-type-options", "nosniff");
  headers.set("referrer-policy", "strict-origin-when-cross-origin");
  return new Response(res.body, { status: res.status, headers });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return withCors(new Response(null, { status: 204 }));
    }

    if (url.pathname === "/api/health") {
      return withCors(json({ ok: true, service: "memeking" }));
    }

    // Create room: mint a code, let the DO claim it (409 = retry new code).
    if (url.pathname === "/api/rooms" && request.method === "POST") {
      const body = await request.json().catch(() => null);
      if (!body || typeof body !== "object") return json({ error: "Invalid body" }, 400);
      for (let attempt = 0; attempt < 8; attempt++) {
        const code = makeCode();
        const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
        const res = await stub.fetch("https://room/do/create", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ...(body as object), code }),
        });
        if (res.status === 201) return withCors(res);
        if (res.status !== 409) return withCors(res);
      }
      return withCors(json({ error: "Could not allocate a room code, try again" }, 503));
    }

    // Everything room-scoped goes to that room's Durable Object:
    // POST /join, POST /host, GET /state, WS /ws
    const roomMatch = url.pathname.match(/^\/api\/rooms\/([A-Z0-9]{4,8})(\/.*)?$/);
    if (roomMatch && url.pathname.startsWith("/api/rooms/")) {
      const code = roomMatch[1];
      const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
      const res = await stub.fetch(request);
      // WebSocket upgrades (101) must pass through untouched.
      if (request.headers.get("Upgrade") === "websocket") return res;
      return withCors(res);
    }

    if (url.pathname.startsWith("/api/")) {
      return withCors(json({ error: "Not found" }, 404));
    }

    // Frontend (production) / helpful hint (local dev without a build).
    if (env.ASSETS) {
      const asset = await env.ASSETS.fetch(request).catch(() => null);
      if (asset && asset.status !== 404) return asset;
      if (asset) {
        const index = await env.ASSETS.fetch(new Request(new URL("/", url).toString())).catch(() => null);
        if (index) return index;
      }
    }
    return json(
      {
        error: "Frontend not built. Run `npm run build` (production) or `npm run dev` (Vite, :5173).",
      },
      404,
    );
  },
} satisfies ExportedHandler<Env>;
