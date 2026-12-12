// HTTP + WebSocket client for the room Durable Object.
// Identity lives in sessionStorage (per-tab) so one browser can run
// host-screen + phone tabs for testing without identity collisions.

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ClientAction,
  CreateRoomRequest,
  GameMode,
  JoinRoomResponse,
  RoomSnapshot,
  ServerMessage,
} from "./types";

const SESSION_PREFIX = "memeking:session:";

// Web build: same origin ("" ). Capacitor native build: set VITE_API_BASE
// to the deployed Worker origin, e.g. https://memeking.<account>.workers.dev
const API_BASE: string = (import.meta.env.VITE_API_BASE as string | undefined) ?? "";

export interface StoredSession extends JoinRoomResponse {}

export function loadSession(code?: string): StoredSession | null {
  try {
    const keys = code
      ? [SESSION_PREFIX + code.toUpperCase()]
      : Object.keys(sessionStorage).filter((k) => k.startsWith(SESSION_PREFIX));
    for (const k of keys) {
      const raw = sessionStorage.getItem(k);
      if (raw) return JSON.parse(raw) as StoredSession;
    }
  } catch {
    /* storage unavailable */
  }
  return null;
}

export function saveSession(s: StoredSession): void {
  try {
    sessionStorage.setItem(SESSION_PREFIX + s.code.toUpperCase(), JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

export function clearSession(code?: string): void {
  try {
    if (code) sessionStorage.removeItem(SESSION_PREFIX + code.toUpperCase());
    else
      Object.keys(sessionStorage)
        .filter((k) => k.startsWith(SESSION_PREFIX))
        .forEach((k) => sessionStorage.removeItem(k));
  } catch {
    /* ignore */
  }
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data;
}

export function createRoom(req: CreateRoomRequest): Promise<JoinRoomResponse> {
  return postJson<JoinRoomResponse>("/api/rooms", req);
}

export function joinRoom(code: string, name: string): Promise<JoinRoomResponse> {
  return postJson<JoinRoomResponse>(`/api/rooms/${encodeURIComponent(code.toUpperCase())}/join`, { name });
}

export function joinAsHostScreen(code: string): Promise<JoinRoomResponse> {
  return postJson<JoinRoomResponse>(`/api/rooms/${encodeURIComponent(code.toUpperCase())}/host`, {});
}

export type ConnStatus = "connecting" | "open" | "closed";

export function useRoomSocket(
  session: StoredSession | null,
  onError: (msg: string) => void,
  onReaction?: (emoji: string, fromName: string) => void,
) {
  const [state, setState] = useState<RoomSnapshot | null>(null);
  const [status, setStatus] = useState<ConnStatus>("closed");
  const wsRef = useRef<WebSocket | null>(null);
  const errorRef = useRef(onError);
  errorRef.current = onError;
  const reactionRef = useRef(onReaction);
  reactionRef.current = onReaction;

  useEffect(() => {
    if (!session) {
      setState(null);
      setStatus("closed");
      return;
    }
    let disposed = false;
    let retry: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      const base = API_BASE ? new URL(API_BASE) : null;
      const proto = base ? (base.protocol === "https:" ? "wss:" : "ws:") : location.protocol === "https:" ? "wss:" : "ws:";
      const host = base ? base.host : location.host;
      const url = `${proto}//${host}/api/rooms/${session.code}/ws?playerId=${encodeURIComponent(session.playerId)}`;
      setStatus("connecting");
      const ws = new WebSocket(url);
      wsRef.current = ws;
      ws.onopen = () => {
        if (!disposed) setStatus("open");
      };
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data as string) as ServerMessage;
          if (msg.type === "state") setState(msg.state);
          else if (msg.type === "error") errorRef.current(msg.message);
          else if (msg.type === "reaction") reactionRef.current?.(msg.emoji, msg.fromName);
        } catch {
          /* ignore malformed frames */
        }
      };
      ws.onclose = () => {
        if (disposed) return;
        setStatus("closed");
        retry = setTimeout(connect, 1200);
      };
      ws.onerror = () => {
        try {
          ws.close();
        } catch {
          /* ignore */
        }
      };
    };
    connect();
    return () => {
      disposed = true;
      if (retry) clearTimeout(retry);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [session?.code, session?.playerId]);

  const send = useCallback((action: ClientAction) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(action));
    } else {
      errorRef.current("Connection abhi ready nahi hai — ek second ruko");
    }
  }, []);

  return { state, status, send };
}

export type { GameMode };
