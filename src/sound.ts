// Funky synthesized sound effects via WebAudio — no audio assets needed.
// Sounds unlock on the first pointer/key interaction (browser autoplay
// policy) and can be muted with the Sound toggle (preference persists).

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "memeking:sound";
const listeners = new Set<() => void>();

let enabled: boolean = (() => {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
})();

function notify() {
  listeners.forEach((fn) => fn());
}

export function isSoundEnabled(): boolean {
  return enabled;
}

export function setSoundEnabled(v: boolean): void {
  enabled = v;
  try {
    localStorage.setItem(STORAGE_KEY, v ? "on" : "off");
  } catch {
    /* storage unavailable */
  }
  notify();
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useSoundEnabled(): [boolean, (v: boolean) => void] {
  const on = useSyncExternalStore(subscribe, isSoundEnabled, () => true);
  return [on, setSoundEnabled];
}

/* ---------------- WebAudio engine ---------------- */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

function ensureCtx(): AudioContext | null {
  if (!enabled) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.45;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

// Unlock audio on first interaction anywhere (autoplay policy friendly).
if (typeof window !== "undefined") {
  const unlock = () => {
    ensureCtx();
  };
  window.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);
}

interface ToneOpts {
  f: number;
  f2?: number;
  type?: OscillatorType;
  dur?: number;
  delay?: number;
  vol?: number;
}

function tone({ f, f2, type = "sine", dur = 0.12, delay = 0, vol = 0.5 }: ToneOpts): void {
  const ac = ctx;
  if (!ac || !master) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, t0);
  if (f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(opts: { dur?: number; delay?: number; f1?: number; f2?: number; vol?: number } = {}): void {
  const ac = ctx;
  if (!ac || !master) return;
  const { dur = 0.25, delay = 0, f1 = 500, f2 = 2200, vol = 0.4 } = opts;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 1.1;
  filter.frequency.setValueAtTime(f1, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, f2), t0 + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export type SoundName =
  | "pop"
  | "whoosh"
  | "flip"
  | "voteStart"
  | "submit"
  | "roundStart"
  | "fanfare"
  | "fanfareBig"
  | "error"
  | "tick"
  | "join";

export function playSound(name: SoundName): void {
  if (!enabled) return;
  if (!ensureCtx()) return;
  try {
    switch (name) {
      case "pop":
        tone({ f: 520, f2: 880, dur: 0.08, vol: 0.45 });
        tone({ f: 1320, dur: 0.04, delay: 0.02, vol: 0.15 });
        break;
      case "whoosh":
        noise({ dur: 0.28, f1: 500, f2: 2200, vol: 0.5 });
        tone({ f: 300, f2: 620, type: "triangle", dur: 0.14, delay: 0.05, vol: 0.2 });
        break;
      case "flip":
        noise({ dur: 0.18, f1: 1400, f2: 320, vol: 0.45 });
        tone({ f: 700, f2: 340, type: "square", dur: 0.09, delay: 0.03, vol: 0.16 });
        tone({ f: 900, f2: 440, type: "square", dur: 0.09, delay: 0.12, vol: 0.14 });
        break;
      case "voteStart":
        tone({ f: 880, dur: 0.12, vol: 0.45 });
        tone({ f: 1174, dur: 0.2, delay: 0.1, vol: 0.45 });
        break;
      case "submit":
        tone({ f: 660, f2: 990, dur: 0.09, vol: 0.45 });
        tone({ f: 1320, dur: 0.14, delay: 0.07, vol: 0.4 });
        break;
      case "roundStart":
        noise({ dur: 0.25, f1: 400, f2: 2000, vol: 0.4 });
        [523, 659, 784].forEach((f, i) =>
          tone({ f, type: "triangle", dur: 0.14, delay: i * 0.07, vol: 0.45 }),
        );
        break;
      case "fanfare":
        [523, 659, 784, 1047].forEach((f, i) =>
          tone({ f, type: "triangle", dur: i === 3 ? 0.5 : 0.22, delay: i * 0.09, vol: 0.5 }),
        );
        tone({ f: 262, dur: 0.35, vol: 0.35 });
        noise({ dur: 0.4, delay: 0.15, f1: 2800, f2: 4200, vol: 0.12 });
        break;
      case "fanfareBig":
        [523, 659, 784, 1047].forEach((f, i) =>
          tone({ f, type: "triangle", dur: 0.22, delay: i * 0.09, vol: 0.5 }),
        );
        [784, 1047, 1319, 1568].forEach((f, i) =>
          tone({ f, type: "triangle", dur: 0.45, delay: 0.42 + i * 0.09, vol: 0.5 }),
        );
        noise({ dur: 0.6, delay: 0.2, f1: 2600, f2: 4600, vol: 0.14 });
        break;
      case "error":
        tone({ f: 170, f2: 105, type: "sawtooth", dur: 0.22, vol: 0.32 });
        tone({ f: 95, type: "square", dur: 0.16, delay: 0.02, vol: 0.2 });
        break;
      case "tick":
        tone({ f: 1400, type: "square", dur: 0.035, vol: 0.12 });
        break;
      case "join":
        tone({ f: 740, f2: 1100, dur: 0.1, vol: 0.4 });
        break;
    }
  } catch {
    /* audio is decorative — never break the game */
  }
}
