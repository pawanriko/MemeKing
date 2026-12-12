// One Durable Object per room (idFromName(roomCode)).
// Server-authoritative: phase machine, caption/vote timers (DO alarms),
// caption collection, voting, scoring and podium are all decided here.
// Clients only send ClientActions and render RoomSnapshot broadcasts.

import { DurableObject } from "cloudflare:workers";
import type {
  ClientAction,
  GameMode,
  JoinRoomResponse,
  Phase,
  PlayerInfo,
  PromptInfo,
  PublicCaption,
  RoomSettings,
  RoomSnapshot,
  RoundResult,
} from "../src/types";
import { promptForRound } from "../src/prompts";
import { containsProfanity } from "./profanity";

interface InternalCaption {
  playerId: string;
  text: string;
}

interface InternalState {
  code: string;
  mode: GameMode;
  phase: Phase;
  round: number;
  players: PlayerInfo[];
  hostPlayerId: string;
  settings: RoomSettings;
  prompt: PromptInfo | null;
  captions: InternalCaption[];
  captionOrder: string[]; // shuffled playerIds at reveal time
  votes: Record<string, string>; // voterId -> targetPlayerId
  judgeId: string | null;
  phaseEndsAt: number | null;
  results: RoundResult[] | null;
  standings: RoundResult[] | null;
}

interface CreateBody {
  code: string;
  name: string;
  mode: GameMode;
  roundsTotal?: number;
  captionSeconds?: number;
  voteSeconds?: number;
  revealSeconds?: number;
}

/** Room DO needs no bindings of its own; state lives in DO storage. */
interface RoomEnv {}

const HOSTSCREEN_ID = "hostscreen";
export const ALLOWED_REACTIONS = ["😂", "🔥", "👑", "💀"];
const MAX_PLAYERS = 8;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function clampInt(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === "number" ? Math.floor(v) : NaN;
  if (Number.isNaN(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export class Room extends DurableObject {
  private state: InternalState | null = null;
  private queue: Promise<void> = Promise.resolve();

  constructor(ctx: DurableObjectState, env: RoomEnv) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.state = (await ctx.storage.get<InternalState>("room")) ?? null;
    });
  }

  /* ---------------- plumbing ---------------- */

  private enqueue<T>(fn: () => Promise<T> | T): Promise<T> {
    const run = this.queue.then(fn, fn);
    this.queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  private async persist(): Promise<void> {
    if (this.state) await this.ctx.storage.put("room", this.state);
  }

  private async scheduleAlarm(): Promise<void> {
    if (this.state?.phaseEndsAt) {
      await this.ctx.storage.setAlarm(this.state.phaseEndsAt);
    } else {
      await this.ctx.storage.deleteAlarm().catch(() => undefined);
    }
  }

  private connectedIds(): Set<string> {
    const ids = new Set<string>();
    try {
      for (const ws of this.ctx.getWebSockets()) {
        const att = ws.deserializeAttachment() as { playerId?: string } | null;
        if (att?.playerId) ids.add(att.playerId);
      }
    } catch {
      /* no sockets attached */
    }
    return ids;
  }

  private canControl(playerId: string): boolean {
    if (playerId === HOSTSCREEN_ID) return true;
    return this.state?.players.some((p) => p.id === playerId && p.isHost) ?? false;
  }

  private snapshotFor(viewerId: string | null): RoomSnapshot | null {
    const s = this.state;
    if (!s) return null;
    const connected = this.connectedIds();
    const viewer = viewerId
      ? s.players.find((p) => p.id === viewerId)
      : undefined;

    let captions: PublicCaption[] = [];
    if (s.phase === "reveal" || s.phase === "vote") {
      captions = s.captionOrder
        .map((pid, i) => {
          const c = s.captions.find((x) => x.playerId === pid);
          return c
            ? {
                key: String.fromCharCode(65 + i),
                playerId: pid,
                text: c.text,
                mine: pid === viewerId,
              }
            : null;
        })
        .filter((c): c is PublicCaption => c !== null);
    } else if (s.phase === "podium" || s.phase === "ended") {
      captions = s.captions.map((c, i) => ({
        key: String.fromCharCode(65 + i),
        playerId: c.playerId,
        text: c.text,
        mine: c.playerId === viewerId,
      }));
    }

    const eligibleVoters =
      s.mode === "dictator" ? (s.judgeId ? 1 : 0) : s.players.length;
    const voteCount =
      s.mode === "dictator"
        ? s.judgeId && s.votes[s.judgeId] ? 1 : 0
        : Object.keys(s.votes).length;

    return {
      code: s.code,
      mode: s.mode,
      phase: s.phase,
      round: s.round,
      players: s.players.map((p) => ({
        ...p,
        connected: connected.has(p.id),
      })),
      judgeId: s.judgeId,
      prompt: s.prompt,
      captions,
      myCaption: viewerId
        ? (s.captions.find((c) => c.playerId === viewerId)?.text ?? null)
        : null,
      submittedCount: s.captions.length,
      submittedBy: s.captions.map((c) => c.playerId),
      voteCount,
      eligibleVoters,
      phaseEndsAt: s.phaseEndsAt,
      settings: { ...s.settings },
      results: s.phase === "podium" ? s.results : null,
      standings: s.phase === "ended" ? s.standings : null,
      you: viewer
        ? { playerId: viewer.id, name: viewer.name, role: viewer.role, isHost: viewer.isHost }
        : viewerId === HOSTSCREEN_ID
          ? { playerId: HOSTSCREEN_ID, name: "Host Screen", role: "hostscreen", isHost: true }
          : null,
    };
  }

  private broadcast(): void {
    if (!this.state) return;
    for (const ws of this.ctx.getWebSockets()) {
      try {
        const att = ws.deserializeAttachment() as { playerId?: string } | null;
        const snap = this.snapshotFor(att?.playerId ?? null);
        if (snap) ws.send(JSON.stringify({ type: "state", state: snap }));
      } catch {
        /* socket closing */
      }
    }
  }

  private broadcastReaction(emoji: string, fromName: string, excludeId: string): void {
    const payload = JSON.stringify({ type: "reaction", emoji, fromName });
    for (const ws of this.ctx.getWebSockets()) {
      try {
        const att = ws.deserializeAttachment() as { playerId?: string } | null;
        if (att?.playerId !== excludeId) ws.send(payload);
      } catch {
        /* socket closing */
      }
    }
  }

  private sendError(ws: WebSocket, message: string): void {
    try {
      ws.send(JSON.stringify({ type: "error", message }));
    } catch {
      /* ignore */
    }
  }

  /* ---------------- phase transitions (caller holds queue) ---------------- */

  private beginRound(): void {
    const s = this.state!;
    s.captions = [];
    s.votes = {};
    s.captionOrder = [];
    s.results = null;
    s.standings = null;
    s.prompt = promptForRound(s.round);
    s.judgeId =
      s.mode === "dictator" && s.players.length > 0
        ? s.players[(s.round - 1) % s.players.length].id
        : null;
    s.phase = "caption";
    s.phaseEndsAt = Date.now() + s.settings.captionSeconds * 1000;
  }

  private toReveal(): void {
    const s = this.state!;
    if (s.captions.length === 0) {
      this.toPodium();
      return;
    }
    s.captionOrder = shuffle(s.captions.map((c) => c.playerId));
    s.phase = "reveal";
    s.phaseEndsAt = Date.now() + s.settings.revealSeconds * 1000;
  }

  private toVote(): void {
    const s = this.state!;
    s.phase = "vote";
    s.phaseEndsAt = Date.now() + s.settings.voteSeconds * 1000;
  }

  private toPodium(): void {
    const s = this.state!;
    const tally = new Map<string, number>();
    for (const target of Object.values(s.votes)) {
      tally.set(target, (tally.get(target) ?? 0) + 1);
    }
    // Winner bonus goes to the earliest caption in reveal order on ties.
    let winnerId: string | null = null;
    let best = -1;
    for (const pid of s.captionOrder.length ? s.captionOrder : s.captions.map((c) => c.playerId)) {
      const v = tally.get(pid) ?? 0;
      if (v > best) { best = v; winnerId = pid; }
    }
    const results: RoundResult[] = s.captions.map((c) => {
      const player = s.players.find((p) => p.id === c.playerId);
      const votes = tally.get(c.playerId) ?? 0;
      const gained = votes * 2 + (c.playerId === winnerId && votes > 0 ? 10 : 0);
      if (player) player.score += gained;
      return {
        playerId: c.playerId,
        name: player?.name ?? "Unknown",
        text: c.text,
        votes,
        score: player?.score ?? 0,
      };
    });
    results.sort((a, b) => b.votes - a.votes || b.score - a.score);
    s.results = results;
    s.phase = "podium";
    s.phaseEndsAt = null;
  }

  private toEnded(): void {
    const s = this.state!;
    const byId = new Map((s.results ?? []).map((r) => [r.playerId, r]));
    s.standings = [...s.players]
      .sort((a, b) => b.score - a.score)
      .map((p) => ({
        playerId: p.id,
        name: p.name,
        text: byId.get(p.id)?.text ?? "",
        votes: byId.get(p.id)?.votes ?? 0,
        score: p.score,
      }));
    s.phase = "ended";
    s.phaseEndsAt = null;
  }

  /* ---------------- actions (caller holds queue) ---------------- */

  private async applyAction(actorId: string, action: ClientAction, ws?: WebSocket): Promise<void> {
    const s = this.state;
    if (!s) return;
    const fail = (m: string) => { if (ws) this.sendError(ws, m); };

    switch (action.type) {
      case "startGame": {
        if (s.phase !== "lobby") return fail("Game already started hai");
        if (!this.canControl(actorId)) return fail("Sirf host game start kar sakta hai");
        if (s.players.length < 2) return fail("Game ke liye kam se kam 2 players chahiye");
        s.round = 1;
        for (const p of s.players) p.score = 0;
        this.beginRound();
        break;
      }
      case "submitCaption": {
        if (s.phase !== "caption") return fail("Caption phase khatam ho gaya");
        if (!s.players.some((p) => p.id === actorId)) return fail("Sirf players caption likh sakte hain");
        const text = action.text.trim().slice(0, 90);
        if (!text) return fail("Caption khaali nahi ho sakta");
        if (s.settings.strict && containsProfanity(text)) {
          return fail("Strict mode: ye caption allowed nahi hai");
        }
        const existing = s.captions.find((c) => c.playerId === actorId);
        if (existing) existing.text = text;
        else s.captions.push({ playerId: actorId, text });
        if (s.captions.length >= s.players.length) this.toReveal();
        break;
      }
      case "skipReveal": {
        if (s.phase !== "reveal") return;
        if (!this.canControl(actorId)) return fail("Sirf host/host screen vote shuru kar sakta hai");
        this.toVote();
        break;
      }
      case "vote": {
        if (s.phase !== "vote") return fail("Voting phase nahi chal rahi");
        if (!s.players.some((p) => p.id === actorId)) return fail("Sirf players vote kar sakte hain");
        if (s.mode === "dictator" && actorId !== s.judgeId) return fail("Dictator mode me sirf judge vote karta hai");
        if (!s.captions.some((c) => c.playerId === action.targetPlayerId)) return fail("Ye caption exist nahi karta");
        if (s.mode === "classic" && action.targetPlayerId === actorId) return fail("Apne caption ko vote nahi de sakte");
        s.votes[actorId] = action.targetPlayerId;
        const eligible =
          s.mode === "dictator"
            ? s.judgeId
              ? [s.judgeId]
              : []
            : s.players.map((p) => p.id);
        if (eligible.length > 0 && eligible.every((id) => s.votes[id])) this.toPodium();
        break;
      }
      case "nextRound": {
        if (s.phase !== "podium") return fail("Agla round podium se hi khulta hai");
        if (!this.canControl(actorId)) return fail("Sirf host/host screen agla round khol sakta hai");
        if (s.round >= s.settings.roundsTotal) this.toEnded();
        else {
          s.round += 1;
          this.beginRound();
        }
        break;
      }
      case "playAgain": {
        if (s.phase !== "ended") return fail("Play again sirf final screen se");
        if (!this.canControl(actorId)) return fail("Sirf host play again kar sakta hai");
        for (const p of s.players) p.score = 0;
        s.round = 1;
        s.phase = "lobby";
        s.prompt = null;
        s.captions = [];
        s.votes = {};
        s.captionOrder = [];
        s.judgeId = null;
        s.results = null;
        s.standings = null;
        s.phaseEndsAt = null;
        break;
      }
      case "reaction": {
        // Ephemeral only: never persisted, never in snapshots. The sender
        // renders its own float locally; everyone else gets the broadcast.
        if (s.phase !== "caption" && s.phase !== "reveal" && s.phase !== "vote") return;
        if (!ALLOWED_REACTIONS.includes(action.emoji)) return;
        const sender = s.players.find((p) => p.id === actorId);
        const fromName = sender?.name ?? "Host Screen";
        this.broadcastReaction(action.emoji, fromName, actorId);
        return;
      }
      case "setMode": {
        if (s.phase !== "lobby") return fail("Mode sirf lobby me badalta hai");
        if (!this.canControl(actorId)) return fail("Sirf host mode badal sakta hai");
        if (action.mode !== "classic" && action.mode !== "dictator") return fail("Invalid mode");
        s.mode = action.mode;
        break;
      }
      case "updateSettings": {
        if (s.phase !== "lobby") return fail("Settings sirf lobby me badalti hain");
        if (!this.canControl(actorId)) return fail("Sirf host settings badal sakta hai");
        const p = action.settings;
        if (p.roundsTotal !== undefined) s.settings.roundsTotal = clampInt(p.roundsTotal, 1, 10, s.settings.roundsTotal);
        if (p.captionSeconds !== undefined) s.settings.captionSeconds = clampInt(p.captionSeconds, 5, 60, s.settings.captionSeconds);
        if (p.voteSeconds !== undefined) s.settings.voteSeconds = clampInt(p.voteSeconds, 5, 60, s.settings.voteSeconds);
        if (p.revealSeconds !== undefined) s.settings.revealSeconds = clampInt(p.revealSeconds, 2, 30, s.settings.revealSeconds);
        if (p.strict !== undefined) s.settings.strict = Boolean(p.strict);
        break;
      }
    }
    await this.persist();
    await this.scheduleAlarm();
    this.broadcast();
  }

  /* ---------------- alarms / websocket events ---------------- */

  async alarm(): Promise<void> {
    await this.enqueue(async () => {
      const s = this.state;
      if (!s) return;
      if (s.phase === "caption") this.toReveal();
      else if (s.phase === "reveal") this.toVote();
      else if (s.phase === "vote") this.toPodium();
      else return;
      await this.persist();
      await this.scheduleAlarm();
      this.broadcast();
    });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    const att = ws.deserializeAttachment() as { playerId?: string } | null;
    const playerId = att?.playerId;
    if (!playerId || typeof message !== "string") return;
    let action: ClientAction;
    try {
      action = JSON.parse(message) as ClientAction;
    } catch {
      this.sendError(ws, "Invalid message");
      return;
    }
    await this.enqueue(() => this.applyAction(playerId, action, ws));
  }

  async webSocketClose(): Promise<void> {
    // Presence is derived from live attachments; just re-broadcast snapshots.
    this.broadcast();
  }

  /* ---------------- HTTP surface (forwarded by worker/index.ts) ---------------- */

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/do/create" && request.method === "POST") {
      return this.enqueue(async () => {
        if (this.state) return json({ error: "Room already exists" }, 409);
        const body = (await request.json().catch(() => null)) as CreateBody | null;
        if (!body?.code || !body.name?.trim()) return json({ error: "code and name required" }, 400);
        const player: PlayerInfo = {
          id: crypto.randomUUID(),
          name: body.name.trim().slice(0, 24),
          role: "player",
          isHost: true,
          connected: false,
          score: 0,
        };
        this.state = {
          code: body.code,
          mode: body.mode === "dictator" ? "dictator" : "classic",
          phase: "lobby",
          round: 1,
          players: [player],
          hostPlayerId: player.id,
          settings: {
            roundsTotal: clampInt(body.roundsTotal, 1, 10, 5),
            captionSeconds: clampInt(body.captionSeconds, 5, 60, 45),
            voteSeconds: clampInt(body.voteSeconds, 5, 60, 20),
            revealSeconds: clampInt(body.revealSeconds, 2, 30, 8),
            strict: true,
          },
          prompt: null,
          captions: [],
          captionOrder: [],
          votes: {},
          judgeId: null,
          phaseEndsAt: null,
          results: null,
          standings: null,
        };
        await this.persist();
        const res: JoinRoomResponse = {
          code: body.code,
          playerId: player.id,
          name: player.name,
          role: "player",
          isHost: true,
        };
        return json(res, 201);
      });
    }

    if (url.pathname.endsWith("/join") && request.method === "POST") {
      return this.enqueue(async () => {
        const s = this.state;
        if (!s) return json({ error: "Room nahi mila" }, 404);
        if (s.phase !== "lobby") return json({ error: "Game already started hai" }, 409);
        if (s.players.length >= MAX_PLAYERS) return json({ error: "Room full hai (max 8 players)" }, 409);
        const body = (await request.json().catch(() => null)) as { name?: string } | null;
        const name = body?.name?.trim().slice(0, 24);
        if (!name) return json({ error: "Name required hai" }, 400);
        const player: PlayerInfo = {
          id: crypto.randomUUID(),
          name,
          role: "player",
          isHost: false,
          connected: false,
          score: 0,
        };
        s.players.push(player);
        await this.persist();
        this.broadcast();
        const res: JoinRoomResponse = {
          code: s.code,
          playerId: player.id,
          name: player.name,
          role: "player",
          isHost: false,
        };
        return json(res, 201);
      });
    }

    if (url.pathname.endsWith("/host") && request.method === "POST") {
      if (!this.state) return json({ error: "Room nahi mila" }, 404);
      const res: JoinRoomResponse = {
        code: this.state.code,
        playerId: HOSTSCREEN_ID,
        name: "Host Screen",
        role: "hostscreen",
        isHost: true,
      };
      return json(res, 200);
    }

    if (url.pathname.endsWith("/ws") && request.headers.get("Upgrade") === "websocket") {
      const playerId = url.searchParams.get("playerId");
      if (!this.state || !playerId) return json({ error: "Room/player nahi mila" }, 404);
      const known =
        playerId === HOSTSCREEN_ID || this.state.players.some((p) => p.id === playerId);
      if (!known) return json({ error: "Unknown player" }, 403);
      const pair = new WebSocketPair();
      const client = pair[0];
      const server = pair[1];
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({ playerId });
      const snap = this.snapshotFor(playerId);
      if (snap) server.send(JSON.stringify({ type: "state", state: snap }));
      this.broadcast();
      return new Response(null, { status: 101, webSocket: client });
    }

    if (url.pathname.endsWith("/state") && request.method === "GET") {
      const snap = this.snapshotFor(url.searchParams.get("playerId") ?? HOSTSCREEN_ID);
      if (!snap) return json({ error: "Room nahi mila" }, 404);
      return json(snap);
    }

    return json({ error: "Not found" }, 404);
  }
}
