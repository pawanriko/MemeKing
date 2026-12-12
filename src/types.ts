// Shared client/server contract for MemeKing rooms.
// The Durable Object is authoritative; clients only render RoomSnapshot
// and send ClientActions over the room WebSocket.

export type GameMode = "classic" | "dictator";
export type Role = "player" | "hostscreen";
export type Phase = "lobby" | "caption" | "reveal" | "vote" | "podium" | "ended";

export interface PlayerInfo {
  id: string;
  name: string;
  role: Role;
  isHost: boolean;
  connected: boolean;
  score: number;
}

export interface PromptInfo {
  templateId: string;
  text: string;
}

/** A caption as shown during reveal/vote. Author stays hidden until podium. */
export interface PublicCaption {
  key: string; // "A", "B", ... stable within the round
  playerId: string;
  text: string;
  mine: boolean;
}

export interface RoundResult {
  playerId: string;
  name: string;
  text: string;
  votes: number;
  score: number;
}

export interface RoomSettings {
  roundsTotal: number;
  captionSeconds: number;
  voteSeconds: number;
  revealSeconds: number;
  strict: boolean;
}

export interface RoomSnapshot {
  code: string;
  mode: GameMode;
  phase: Phase;
  round: number; // 1-based
  players: PlayerInfo[]; // real players only (hostscreen viewers excluded)
  judgeId: string | null;
  prompt: PromptInfo | null;
  captions: PublicCaption[];
  myCaption: string | null;
  submittedCount: number;
  submittedBy: string[]; // playerIds who submitted (names only, no caption text)
  voteCount: number;
  eligibleVoters: number;
  phaseEndsAt: number | null; // epoch ms, server-set
  settings: RoomSettings;
  results: RoundResult[] | null; // podium order when phase === podium
  standings: RoundResult[] | null; // final order when phase === ended
  you: { playerId: string; name: string; role: Role; isHost: boolean } | null;
}

export type ClientAction =
  | { type: "startGame" }
  | { type: "submitCaption"; text: string }
  | { type: "vote"; targetPlayerId: string }
  | { type: "nextRound" }
  | { type: "playAgain" }
  | { type: "reaction"; emoji: string }
  | { type: "setMode"; mode: GameMode }
  | { type: "updateSettings"; settings: Partial<RoomSettings> }
  | { type: "skipReveal" };

export interface CreateRoomRequest {
  name: string;
  mode: GameMode;
  roundsTotal?: number;
  captionSeconds?: number;
}

export interface JoinRoomRequest {
  name: string;
}

export interface JoinRoomResponse {
  code: string;
  playerId: string;
  name: string;
  role: Role;
  isHost: boolean;
}

export type ServerMessage =
  | { type: "state"; state: RoomSnapshot }
  | { type: "error"; message: string }
  | { type: "reaction"; emoji: string; fromName: string };
