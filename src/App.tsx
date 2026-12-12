import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  clearSession,
  createRoom,
  joinAsHostScreen,
  joinRoom,
  loadSession,
  saveSession,
  useRoomSocket,
  type StoredSession,
} from "./api";
import { playSound, useSoundEnabled } from "./sound";
import QRCode from "qrcode";
import { CrownLogo, TemplateArt } from "./templates";
import type {
  ClientAction,
  GameMode,
  RoomSnapshot,
} from "./types";

/* ---------------- helpers ---------------- */

const AVATARS = ["a1", "a2", "a3", "a4", "a5"];
const REACTIONS = ["😂", "🔥", "👑", "💀"];
interface ReactionFloat { id: number; emoji: string; left: number }
const STARTERS = ["POV:", "Me at 3 AM before…", "Exam tomorrow aur…", "Mom be like:", "Kal pakka…"];

function formatClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function phaseTotalMs(state: RoomSnapshot): number | null {
  if (state.phase === "caption") return state.settings.captionSeconds * 1000;
  if (state.phase === "reveal") return state.settings.revealSeconds * 1000;
  if (state.phase === "vote") return state.settings.voteSeconds * 1000;
  return null;
}

function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

function TimerBar({ endsAt, totalMs, now }: { endsAt: number | null; totalMs: number | null; now: number }) {
  if (!endsAt || !totalMs) return <div className="timer-track"><div className="timer-fill" style={{ width: "100%" }} /></div>;
  const left = Math.max(0, endsAt - now);
  const pct = Math.min(100, (left / totalMs) * 100);
  return (
    <div className="timer-track big" aria-hidden="true">
      <div className={`timer-fill${left < 10000 ? " low" : ""}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

function RoomQR({ seedText }: { seedText: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(seedText, {
      width: 440,
      margin: 2,
      color: { dark: "#141414", light: "#ffffff" },
    })
      .then((u) => { if (alive) setSrc(u); })
      .catch(() => { /* placeholder stays */ });
    return () => { alive = false; };
  }, [seedText]);
  if (!src) return <div aria-hidden="true" style={{ width: 92, height: 92, border: "3px solid #141414", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800 }}>QR…</div>;
  return <img src={src} alt={`Scan to join room ${seedText}`} />;
}

function SoundToggle() {
  const [on, setOn] = useSoundEnabled();
  return (
    <button type="button" className="pill sound-toggle" data-no-pop="1" aria-pressed={on} onClick={() => setOn(!on)}>
      {on ? "🔊 Sound ON" : "🔇 Sound OFF"}
    </button>
  );
}

function Confetti({ count = 26 }: { count?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: 4 + ((i * 37) % 92),
        bg: ["#FFD60A", "#FF4D8D", "#6D28D9", "#FFFFFF"][i % 4],
        dl: `${(i % 10) * 0.09}s`,
        dur: `${1.1 + ((i * 13) % 10) / 10}s`,
      })),
    [count],
  );
  return (
    <>
      {pieces.map((p, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={{ left: `${p.left}%`, background: p.bg, "--dl": p.dl, "--dur": p.dur } as React.CSSProperties}
        />
      ))}
    </>
  );
}

function ReactionLayer({ floats }: { floats: ReactionFloat[] }) {
  return (
    <div className="reaction-layer" aria-hidden="true">
      {floats.map((f) => (
        <span key={f.id} className="reaction-float" style={{ left: `${f.left}%` }}>{f.emoji}</span>
      ))}
    </div>
  );
}

function ReactionsRow({ onReact }: { onReact: (emoji: string) => void }) {
  return (
    <div className="reactions" aria-label="Send a reaction">
      {REACTIONS.map((e) => (
        <button key={e} type="button" onClick={() => onReact(e)}>{e}</button>
      ))}
    </div>
  );
}

function downloadWinnerImage(state: RoomSnapshot): void {
  const winner = (state.results ?? state.standings ?? [])[0];
  if (!winner) return;
  void (async () => {
    try { await document.fonts.ready; } catch { /* fallback fonts */ }
    const cv = document.createElement("canvas");
    cv.width = cv.height = 1080;
    const x = cv.getContext("2d");
    if (!x) return;
    x.fillStyle = "#FFD60A"; x.fillRect(0, 0, 1080, 1080);
    x.strokeStyle = "#141414"; x.lineWidth = 18; x.strokeRect(24, 24, 1032, 1032);
    x.fillStyle = "#FFE8A3"; x.fillRect(80, 80, 920, 480);
    x.strokeStyle = "#141414"; x.lineWidth = 12; x.strokeRect(80, 80, 920, 480);
    x.fillStyle = "#FFD60A"; x.beginPath();
    x.moveTo(430, 300); x.lineTo(460, 180); x.lineTo(520, 250); x.lineTo(560, 160); x.lineTo(610, 250); x.lineTo(660, 180); x.lineTo(680, 300);
    x.closePath(); x.lineWidth = 12; x.stroke();
    x.fillRect(430, 290, 250, 44); x.strokeRect(430, 290, 250, 44);
    x.fillStyle = "#141414"; x.textAlign = "center";
    x.font = "64px Anton, Impact, sans-serif";
    x.fillText(state.prompt?.text ?? "MEMEKING", 540, 660);
    const wrap = (text: string, maxW: number, lh: number, y0: number) => {
      const words = text.split(/\s+/); let line = ""; let y = y0;
      for (const w of words) {
        if (x.measureText(`${line} ${w}`).width > maxW && line) { x.fillText(line.trim(), 540, y); y += lh; line = ""; }
        line += ` ${w}`;
      }
      x.fillText(line.trim(), 540, y);
    };
    x.font = "46px Anton, Impact, sans-serif";
    wrap(`“${winner.text}”`.toUpperCase(), 880, 58, 750);
    x.font = "700 34px Manrope, sans-serif";
    x.fillText(`MemeKing · ${winner.name} · room ${state.code}`, 540, 1010);
    cv.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "memeking-winner.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    });
  })();
}

/* ---------------- App root: landing or room ---------------- */

export default function App() {
  const params = useMemo(() => new URLSearchParams(location.search), []);
  const urlRoom = params.get("room")?.toUpperCase() ?? undefined;
  const [session, setSession] = useState<StoredSession | null>(() =>
    urlRoom ? loadSession(urlRoom) : loadSession(),
  );
  const autoTried = useRef(false);

  // Funky pop on every button/tab interaction (phase sounds layer on top).
  useEffect(() => {
    const handler = (e: Event) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest?.("button, a.btn") && !t.closest("[data-no-pop]")) playSound("pop");
    };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, []);

  // Deep-link flows: /?host=1&room=CODE (host screen), /?room=CODE&name=X (QR join)
  useEffect(() => {
    if (session || autoTried.current || !urlRoom) return;
    autoTried.current = true;
    const name = params.get("name")?.trim();
    const isHost = params.get("host") === "1";
    if (!isHost && !name) return;
    (async () => {
      try {
        const s = isHost ? await joinAsHostScreen(urlRoom) : await joinRoom(urlRoom, name!);
        saveSession(s);
        setSession(s);
      } catch {
        autoTried.current = false; // let the landing form show its own error
      }
    })();
  }, [session, urlRoom, params]);

  if (session) {
    return (
      <RoomApp
        key={`${session.code}:${session.playerId}`}
        session={session}
        onLeave={() => { clearSession(session.code); setSession(null); }}
      />
    );
  }
  return <Landing onSession={(s) => { saveSession(s); setSession(s); }} initialName={params.get("name") ?? ""} initialRoom={urlRoom ?? ""} />;
}

/* ---------------- Landing ---------------- */

function Landing({ onSession, initialName, initialRoom }: { onSession: (s: StoredSession) => void; initialName: string; initialRoom: string }) {
  const [name, setName] = useState(initialName);
  const [mode, setMode] = useState<GameMode>("classic");
  const [rounds, setRounds] = useState(5);
  const [captionSec, setCaptionSec] = useState(45);
  const [joinCode, setJoinCode] = useState(initialRoom);
  const [hostCode, setHostCode] = useState(initialRoom);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const yourName = () => (name.trim() || "Player").slice(0, 24);
  const run = async (fn: () => Promise<StoredSession>) => {
    setBusy(true); setError("");
    try { onSession(await fn()); }
    catch (e) { setError(e instanceof Error ? e.message : "Kuch gadbad ho gayi"); }
    finally { setBusy(false); }
  };

  return (
    <>
      <header className="topbar">
        <div className="brand"><CrownLogo width={40} /> MemeKing</div>
        <span className="pill pink">caption battle with friends</span>
        <SoundToggle />
      </header>
      <main className="app-main">
        {error && <div className="error-banner" role="alert">{error}</div>}
        <div className="landing-grid">
          <div className="landing-copy">
            <span className="pill pink">2-8 players · no signup · Host Screen mode</span>
            <h1>Caption battle<br />with <span className="hl">friends.</span></h1>
            <p className="lede">Ek meme. 45 seconds. Sab apna caption likho, sab vote karo — aur sabse funny ko do <strong>MemeKing ka taaj</strong>. Live multiplayer abhi: room banao, doston ko code/QR bhejo.</p>
            <form
              className="cta-row join-form"
              onSubmit={(e) => { e.preventDefault(); if (joinCode.trim().length >= 4) void run(() => joinRoom(joinCode, yourName())); else setError("Sahi room code daalo (4+ characters)"); }}
            >
              <button type="button" className="btn btn-yellow btn-lg" onClick={() => document.getElementById("createCard")?.scrollIntoView({ behavior: "smooth" })}>Create a room →</button>
              <input data-testid="join-name-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" aria-label="Your name" maxLength={24} />
              <input data-testid="join-code-input" value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} placeholder="ROOM CODE" aria-label="Room code" maxLength={8} />
              <button type="submit" className="btn btn-purple btn-lg" data-testid="join-btn" disabled={busy}>Join</button>
            </form>
            <div className="mode-cards">
              <div className="mode-card"><h3>Classic Vote</h3><p>Sab caption, sab vote. Sabse zyada votes = taaj.</p></div>
              <div className="mode-card purple"><h3>Dictator</h3><p>Ek judge ghum-ghum ke chune winner. Power trip included.</p></div>
            </div>
            <ol className="steps">
              <li><b>1</b> Room banao, code/QR doston ko bhejo</li>
              <li><b>2</b> Meme dekho, timer se pehle caption thoko</li>
              <li><b>3</b> Vote karo, podium pe crown lo</li>
            </ol>
          </div>

          <div className="landing-phone phone-frame" aria-hidden="true">
            <div className="phone-notch" />
            <div className="mini-head"><span className="pill yellow">Round 2/5</span><span className="timer-mini">0:45</span></div>
            <div className="timer-track"><div className="timer-fill" style={{ width: "82%" }} /></div>
            <div className="meme-card">
              <div className="tmpl-art"><TemplateArt templateId="exam" /></div>
              <p className="meme-text">WHEN THE EXAM IS TOMORROW</p>
            </div>
            <div className="chips"><span>POV:</span><span>Me at 3 AM…</span><span>Mom be like</span></div>
            <div className="mini-input">Exam kal hai aur maine…</div>
            <button className="btn btn-yellow btn-block" onClick={() => document.getElementById("createCard")?.scrollIntoView({ behavior: "smooth" })}>Submit caption (live)</button>
          </div>
        </div>

        <div className="two-col">
          <section className="form-card" id="createCard">
            <h3>Room banao</h3>
            <label className="field"><span>Your name</span>
              <input data-testid="create-name-input" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Aarav" maxLength={24} />
            </label>
            <div className="field"><span>Mode</span>
              <div className="seg-row">
                <button type="button" className={`btn ${mode === "classic" ? "btn-purple" : "btn-yellow"}`} data-testid="create-mode-classic" onClick={() => setMode("classic")}>Classic Vote</button>
                <button type="button" className={`btn ${mode === "dictator" ? "btn-purple" : "btn-yellow"}`} data-testid="create-mode-dictator" onClick={() => setMode("dictator")}>Dictator</button>
              </div>
            </div>
            <div className="field"><span>Rounds</span>
              <div className="seg-row"><div className="seg">{[3, 5, 8, 10].map((r) => (
                <button key={r} type="button" className={rounds === r ? "selected" : ""} onClick={() => setRounds(r)}>{r}</button>))}
              </div></div>
            </div>
            <div className="field"><span>Caption time</span>
              <div className="seg-row"><div className="seg">{[15, 30, 45].map((r) => (
                <button key={r} type="button" className={captionSec === r ? "selected" : ""} onClick={() => setCaptionSec(r)}>{r}s</button>))}
              </div></div>
            </div>
            <button className="btn btn-yellow btn-block btn-lg" data-testid="create-room-btn" disabled={busy}
              onClick={() => void run(() => createRoom({ name: yourName(), mode, roundsTotal: rounds, captionSeconds: captionSec }))}>
              {busy ? "Room ban raha hai…" : "Create room →"}
            </button>
            <p className="hint">Strict mode (profanity filter) default ON hai — server pe bhi check hoga.</p>
          </section>

          <section className="form-card">
            <h3>Host Screen (TV / laptop stage)</h3>
            <p className="hint">Bada stage kholo, room code dikhega — sab phones se join karenge aur ye screen live sync hogi.</p>
            <label className="field"><span>Room code</span>
              <input data-testid="host-code-input" type="text" value={hostCode} onChange={(e) => setHostCode(e.target.value.toUpperCase())} placeholder="MEME42" maxLength={8} />
            </label>
            <button className="btn btn-pink btn-block btn-lg" data-testid="open-host-btn" disabled={busy}
              onClick={() => { if (hostCode.trim().length >= 4) void run(() => joinAsHostScreen(hostCode)); else setError("Host screen ke liye room code daalo"); }}>
              Open Host Screen →
            </button>
          </section>
        </div>

        <div className="tmpl-strip">
          <h2>Original templates — college, hostel, exam, cricket, family</h2>
          <div className="tmpl-row">
            {([
              ["exam", "Exam hall"], ["hostel", "Hostel night"], ["cricket", "Last-ball chase"], ["family", "Family WhatsApp"],
              ["library", "Library nap"], ["canteen", "Mess food"], ["bus", "College bus"], ["stadium", "Trophy night"],
            ] as const).map(([id, label]) => (
              <figure key={id}><div className="tmpl-art"><TemplateArt templateId={id} /></div><figcaption>{label}</figcaption></figure>
            ))}
            <figure className="tmpl-more"><span>20</span><figcaption>prompts rotating live</figcaption></figure>
          </div>
        </div>
      </main>
      <footer className="foot">MemeKing · live multiplayer — server (Durable Object) timer/votes ka boss hai. Design: DESIGN.md</footer>
    </>
  );
}

/* ---------------- Room (phone controller / host screen) ---------------- */

function RoomApp({ session, onLeave }: { session: StoredSession; onLeave: () => void }) {
  const [toastMsg, setToastMsg] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(""), 2800);
  }, []);
  const [floats, setFloats] = useState<ReactionFloat[]>([]);
  const [armLeave, setArmLeave] = useState(false);
  const addFloat = useCallback((emoji: string) => {
    const id = Date.now() + Math.random();
    setFloats((f) => [...f.slice(-14), { id, emoji, left: 12 + Math.random() * 68 }]);
    setTimeout(() => setFloats((f) => f.filter((x) => x.id !== id)), 2300);
  }, []);
  const { state, status, send } = useRoomSocket(
    session,
    (m) => { playSound("error"); showToast(m); },
    (emoji) => addFloat(emoji),
  );
  const now = useNow(Boolean(state?.phaseEndsAt));

  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    setDraft(""); setEditing(true); setSelected(null);
  }, [state?.phase, state?.round, state?.code]);

  // Funky sound per phase switch (all tabs: lobby -> caption -> reveal -> vote -> podium).
  const prevPhaseRef = useRef<string | null>(null);
  useEffect(() => {
    const phase = state?.phase;
    if (!phase || prevPhaseRef.current === phase) return;
    const prev = prevPhaseRef.current;
    const first = prev === null;
    prevPhaseRef.current = phase;
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (first) { playSound("join"); return; }
    if (phase === "caption") playSound("roundStart");
    else if (phase === "reveal") {
      playSound("flip");
      if (prev === "caption" && state && !state.myCaption) {
        showToast("Time up! Caption miss ho gaya — agla round pakka likhna");
      }
    }
    else if (phase === "vote") playSound("voteStart");
    else if (phase === "podium") playSound("fanfare");
    else if (phase === "ended") playSound("fanfareBig");
    else playSound("whoosh");
  }, [state?.phase]);

  // Countdown ticks in the last 3 seconds of caption/vote phases.
  const lastTickRef = useRef(-1);
  useEffect(() => {
    if (!state?.phaseEndsAt || (state.phase !== "caption" && state.phase !== "vote")) return;
    const sec = Math.ceil(Math.max(0, state.phaseEndsAt - now) / 1000);
    if (sec > 3) { lastTickRef.current = -1; return; }
    if (sec > 0 && sec <= 3 && lastTickRef.current !== sec) {
      lastTickRef.current = sec;
      playSound("tick");
    }
  }, [now, state?.phaseEndsAt, state?.phase]);

  if (!state) {
    return (
      <main className="app-main">
        <div className="loading-center">Room se connect ho raha hai…<br />
          <span className="hint">{status === "closed" ? "Connection retry ho raha hai — server chalu hai na? (npm run worker:dev)" : "Live state aa rahi hai…"}</span>
        </div>
      </main>
    );
  }

  const isControl = Boolean(state.you?.isHost);
  const totalMs = phaseTotalMs(state);
  const leftMs = state.phaseEndsAt ? Math.max(0, state.phaseEndsAt - now) : 0;
  const judge = state.judgeId ? state.players.find((p) => p.id === state.judgeId) : undefined;
  const sendReaction = (emoji: string) => { addFloat(emoji); send({ type: "reaction", emoji }); };
  const leftRoom = () => {
    if (!armLeave) {
      setArmLeave(true);
      showToast("Room chhodna hai? Leave dobara tap karo");
      window.setTimeout(() => setArmLeave(false), 3000);
      return;
    }
    onLeave();
  };

  return (
    <>
      {state.you?.role === "hostscreen" ? (
        <HostScreen state={state} now={now} send={send} onLeave={leftRoom} floats={floats} leaveArmed={armLeave} />
      ) : (
        <main className="app-main">
          <div className={`phone-frame${state.phase === "lobby" ? " wide" : ""}`}>
            <div className="phone-notch" />
            <div className="game-top">
              <span className={`pill conn-pill${status !== "open" ? " off" : ""}`}>{status === "open" ? "LIVE" : "reconnect…"}</span>
              <SoundToggle />
              <button type="button" className={`code-link leave-link${armLeave ? " armed" : ""}`} style={{ marginLeft: "auto" }} onClick={leftRoom}>{armLeave ? "Pakka leave karo?" : "Leave room"}</button>
            </div>
            <ReactionLayer floats={floats} />
            {(state.phase === "caption" || state.phase === "reveal" || state.phase === "vote") && (
              <ReactionsRow onReact={sendReaction} />
            )}

            <div key={`${state.phase}:${state.round}`} className="phase-enter">
            {state.phase === "lobby" && (
              <LobbyBody state={state} send={send} isControl={isControl} showToast={showToast} />
            )}

            {state.phase === "caption" && state.prompt && (
              <>
                <div className="game-top" style={{ marginTop: 8 }}>
                  <span className="pill yellow">Round {state.round}/{state.settings.roundsTotal}</span>
                  <span className="pill">{state.mode === "dictator" ? "Dictator" : "Classic Vote"}</span>
                  {judge && <span className="pill pink">Judge: {judge.name}</span>}
                  <span className="timer-txt">{formatClock(leftMs)}</span>
                </div>
                <TimerBar endsAt={state.phaseEndsAt} totalMs={totalMs} now={now} />
                <div className="meme-card">
                  <div className="tmpl-art"><TemplateArt templateId={state.prompt.templateId} /></div>
                  <p className="meme-text">{state.prompt.text}</p>
                </div>
                {state.myCaption && !editing ? (
                  <div className="done-card">
                    <div className="crown-big">👑</div>
                    <h3>Caption locked!</h3>
                    <p className="your-caption">“{state.myCaption}”</p>
                    <p className="hint">{state.submittedCount}/{state.players.length} submitted — timer khatam hone se pehle badal sakte ho.</p>
                    <button className="btn btn-purple" onClick={() => { setDraft(state.myCaption ?? ""); setEditing(true); }}>Caption badlo</button>
                  </div>
                ) : (
                  <>
                    <h3 className="phone-h">Apna caption likho <span className="submitted-count">{state.submittedCount}/{state.players.length} submitted</span></h3>
                    <div className="chips">
                      {STARTERS.map((s) => (
                        <button key={s} type="button" onClick={() => { setDraft((d) => (d.trim() ? `${d.replace(/\s+$/, "")} ${s}` : s).slice(0, 90)); }}>{s}</button>
                      ))}
                    </div>
                    <label className="sr" htmlFor="captionInput">Your caption</label>
                    <textarea
                      id="captionInput" data-testid="caption-input" className="caption-input" maxLength={90} rows={2}
                      placeholder="Sabse funny line… (max 90 chars)" value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                    />
                    <div className="input-meta"><span>{state.settings.strict ? "Strict mode ON (server check bhi hoga)" : ""}</span><span>{draft.length}/90</span></div>
                    <button className="btn btn-yellow btn-block btn-lg" data-testid="submit-caption-btn" disabled={!draft.trim()}
                      onClick={() => { playSound("submit"); send({ type: "submitCaption", text: draft }); setEditing(false); }}>
                      {state.myCaption ? "Caption update karo" : "Submit caption"}
                    </button>
                  </>
                )}
              </>
            )}

            {(state.phase === "reveal" || state.phase === "vote") && state.prompt && (
              <>
                <span className="pill pink">{state.phase === "reveal" ? "Flip reveal" : "Voting"}</span>
                <h2 className="phone-title">{state.phase === "reveal" ? "Kaun likha kya?" : "Sabse funny kaun?"}</h2>
                <p className="hint">
                  {state.phase === "reveal"
                    ? `Captions anonymous hain — voting ${formatClock(leftMs)} me shuru hogi.`
                    : state.mode === "dictator"
                      ? (state.judgeId === state.you?.playerId ? "Tum judge ho — winner tum chuno!" : `Judge ${judge?.name ?? ""} chun raha hai… ${state.voteCount}/${state.eligibleVoters}`)
                      : `${state.voteCount}/${state.eligibleVoters} voted · apne caption ko vote nahi de sakte`}
                </p>
                <TimerBar endsAt={state.phaseEndsAt} totalMs={totalMs} now={now} />
                {state.phase === "reveal" ? (
                  <div className="flip-grid">
                    {state.captions.map((c, i) => (
                      <div className="reveal-card" key={c.key} style={{ animationDelay: `${i * 140}ms` }}>
                        <span className="key">Caption {c.key}</span>
                        <div className="tmpl-art" style={{ marginTop: 6 }}><TemplateArt templateId={state.prompt!.templateId} /></div>
                        <p className="cap">{c.text}</p>
                        {c.mine && <span className="my-badge">Tumhara caption</span>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <>
                    <div className="vote-list">
                      {state.captions.map((c) => {
                        const canVote = !c.mine && (state.mode === "classic" || state.judgeId === state.you?.playerId);
                        return (
                          <button
                            key={c.key} className={`vote-card${selected === c.playerId ? " selected" : ""}`}
                            disabled={!canVote} data-testid={`vote-card-${c.key}`}
                            onClick={() => setSelected(c.playerId)}
                          >
                            <span className="tmpl-art"><TemplateArt templateId={state.prompt!.templateId} /></span>
                            <span><span className="cap">{c.text}</span>{c.mine && <span className="mine-note">Tumhara caption</span>}</span>
                            <span className="pick">{selected === c.playerId ? "✓" : ""}</span>
                          </button>
                        );
                      })}
                    </div>
                    <button className="btn btn-yellow btn-block btn-lg" data-testid="cast-vote-btn" disabled={!selected}
                      onClick={() => selected && send({ type: "vote", targetPlayerId: selected })}>
                      Vote karo
                    </button>
                    {state.mode === "dictator" && state.judgeId !== state.you?.playerId && (
                      <p className="hint center">Dictator mode me sirf judge vote karta hai — judge: <b>{judge?.name}</b></p>
                    )}
                  </>
                )}
                {state.phase === "reveal" && isControl && (
                  <button className="btn btn-purple btn-block" onClick={() => send({ type: "skipReveal" })}>Vote shuru karo →</button>
                )}
              </>
            )}

            {state.phase === "podium" && state.prompt && (
              <PodiumBody state={state} isControl={isControl} send={send} showToast={showToast} />
            )}

            {state.phase === "ended" && (
              <>
                <span className="pill pink">Final standings</span>
                <h2 className="phone-title">Game khatam 👑</h2>
                <div className="standings">
                  {(state.standings ?? []).map((r, i) => (
                    <div className={`stand-row${i === 0 ? " first" : ""}`} key={r.playerId} style={{ animationDelay: `${i * 90}ms` }}>
                      <span className="rank">{i === 0 ? "👑" : i + 1}</span>
                      <span>{r.name}{r.text && <span className="cap" style={{ display: "block" }}>“{r.text}”</span>}</span>
                      <span className="pts">{r.score} pts</span>
                    </div>
                  ))}
                </div>
                {isControl ? (
                  <button className="btn btn-yellow btn-block btn-lg" data-testid="play-again-btn" onClick={() => send({ type: "playAgain" })}>Play again →</button>
                ) : (
                  <p className="hint center">Host “Play again” dabayega — scores reset honge.</p>
                )}
              </>
            )}
            </div>
          </div>
        </main>
      )}
      <div className={`toast${toastMsg ? " show" : ""}`} role="status">{toastMsg}</div>
    </>
  );
}

/* ---------------- Lobby ---------------- */

function LobbyBody({ state, send, isControl, showToast }: {
  state: RoomSnapshot;
  send: (a: ClientAction) => void;
  isControl: boolean;
  showToast: (m: string) => void;
}) {
  const joinUrl = `${location.origin}/?room=${state.code}`;
  const waText = encodeURIComponent(`Join my MemeKing room ${state.code} — caption battle with friends! ${joinUrl}`);
  const copyCode = async () => {
    try { await navigator.clipboard.writeText(state.code); showToast(`Room code ${state.code} copy ho gaya`); }
    catch { showToast(`Code: ${state.code}`); }
  };
  const segBtns = (values: number[], current: number, apply: (v: number) => void) => (
    <div className="seg">{values.map((v) => (
      <button key={v} type="button" className={current === v ? "selected" : ""} disabled={!isControl} onClick={() => apply(v)}>{v}</button>
    ))}</div>
  );

  return (
    <>
      <h2 className="phone-title">Your room is live</h2>
      <div className="room-row">
        <div className="room-code">{state.code}</div>
        <button className="btn btn-purple" onClick={copyCode}>Copy code</button>
      </div>
      <div className="join-methods">
        <div className="qr-box"><RoomQR seedText={joinUrl} /><small>Scan to join<br />(camera → browser)</small></div>
        <div className="join-actions">
          <a className="btn btn-pink btn-block" href={`https://wa.me/?text=${waText}`} target="_blank" rel="noreferrer">Share on WhatsApp</a>
          <p className="hint">Doston ko code bhejo — signup nahi chahiye.</p>
          <a className="btn btn-purple btn-block" href={`/?host=1&room=${state.code}`} target="_blank" rel="noreferrer">Host Screen kholo (TV)</a>
        </div>
      </div>

      <h3 className="phone-h">Game mode</h3>
      <div className="mode-toggle">
        <button type="button" className={`mode-opt${state.mode === "classic" ? " selected" : ""}`} disabled={!isControl} onClick={() => send({ type: "setMode", mode: "classic" })}>Classic Vote<small>everyone votes</small></button>
        <button type="button" className={`mode-opt${state.mode === "dictator" ? " selected" : ""}`} disabled={!isControl} onClick={() => send({ type: "setMode", mode: "dictator" })}>Dictator<small>rotating judge</small></button>
      </div>
      <p className="hint">{state.mode === "dictator" ? "Dictator: har round ek judge ghumega — sirf wahi winner chunekha." : "Classic Vote: har round me sab caption likhte hain, sab vote karte hain."}</p>

      <h3 className="phone-h">Settings</h3>
      <div className="setting-row"><span>Rounds</span>{segBtns([3, 5, 8, 10], state.settings.roundsTotal, (v) => send({ type: "updateSettings", settings: { roundsTotal: v } }))}</div>
      <div className="setting-row"><span>Caption time</span>{segBtns([15, 30, 45], state.settings.captionSeconds, (v) => send({ type: "updateSettings", settings: { captionSeconds: v } }))}</div>
      <div className="setting-row"><span>Strict mode <small>(profanity filter)</small></span>
        <button type="button" className={`switch${state.settings.strict ? " on" : ""}`} role="switch" aria-checked={state.settings.strict} aria-label="Strict mode" disabled={!isControl}
          onClick={() => send({ type: "updateSettings", settings: { strict: !state.settings.strict } })}><span /></button>
      </div>

      <h3 className="phone-h">Players <span className="count">{state.players.length}/8</span></h3>
      <div className="player-grid">
        {state.players.map((p, i) => (
          <div className="player" key={p.id}>
            <span className={`avatar ${AVATARS[i % AVATARS.length]}`}>{p.name[0]?.toUpperCase()}</span>
            {p.name}
            {p.isHost && <em className="tag">HOST</em>}
            {!p.connected && <em className="tag pink">OFFLINE</em>}
            {p.id === state.you?.playerId && <em className="tag" style={{ marginLeft: 4, background: "#FFD60A", color: "#141414" }}>YOU</em>}
          </div>
        ))}
        {Array.from({ length: Math.max(0, 8 - state.players.length) }).map((_, i) => (
          <div className="player empty-slot" key={i}>Empty slot</div>
        ))}
      </div>
      <button className="btn btn-yellow btn-block btn-lg" data-testid="start-btn" disabled={!isControl || state.players.length < 2}
        onClick={() => send({ type: "startGame" })}>
        Start game →
      </button>
      <p className="hint center">
        {!isControl ? "Host game start karega — apna naam sahi hai na check kar lo." : state.players.length < 2 ? "Game ke liye kam se kam 2 players chahiye — doston ko code bhejo!" : `${state.players.length} players ready hain — start dabao!`}
      </p>
    </>
  );
}

/* ---------------- Podium (phone) ---------------- */

function PodiumBody({ state, isControl, send, showToast }: {
  state: RoomSnapshot;
  isControl: boolean;
  send: (a: { type: "nextRound" }) => void;
  showToast: (m: string) => void;
}) {
  const results = state.results ?? [];
  const [first, second, third] = results;
  if (!first) return <div className="empty-note">Is round me koi caption nahi aaya.</div>;
  const lastRound = state.round >= state.settings.roundsTotal;
  const pod = (r: (typeof results)[number], cls: string, step: string) => (
    <div className={`pod ${cls}`}>
      {cls === "pod-1" && <span className="pod-crown">👑</span>}
      <span className="pod-name">{r.name}{r.playerId === state.you?.playerId ? " (you)" : ""}</span>
      <span className="pod-cap meme-text-sm">“{r.text}”</span>
      <span className="pod-step s1">{step}</span>
    </div>
  );
  return (
    <>
      <Confetti />
      <span className="pill pink">Winner</span>
      <h2 className="phone-title">Round ka MemeKing 👑</h2>
      <div className="podium animate-in">
        {second && pod(second, "pod-2", "2")}
        {pod(first, "pod-1", "1")}
        {third && pod(third, "pod-3", "3")}
      </div>
      <div className="winner-card">
        {state.prompt && <div className="tmpl-art"><TemplateArt templateId={state.prompt.templateId} /></div>}
        <p className="meme-text">{state.prompt?.text}</p>
        <p className="winner-caption">“{first.text}” — {first.name} · {first.votes} votes · {first.score} pts</p>
      </div>
      {results.length > 3 && (
        <div className="standings">
          {results.slice(3).map((r, i) => (
            <div className="stand-row" key={r.playerId}>
              <span className="rank">{i + 4}</span><span>{r.name}<span className="cap" style={{ display: "block" }}>“{r.text}”</span></span><span className="pts">{r.votes} votes</span>
            </div>
          ))}
        </div>
      )}
      <div className="share-row">
        <a className="btn btn-purple" target="_blank" rel="noreferrer"
          href={`https://wa.me/?text=${encodeURIComponent(`MemeKing round jeeta ${first.name} ne! Caption: ${first.text}`)}`}>Share WhatsApp</a>
        <button className="btn btn-pink" onClick={() => { downloadWinnerImage(state); showToast("Winner image download ho gayi!"); }}>Download image</button>
      </div>
      {isControl ? (
        <button className="btn btn-yellow btn-block btn-lg" data-testid="next-round-btn" onClick={() => send({ type: "nextRound" })}>
          {lastRound ? "Final results →" : "Agla round →"}
        </button>
      ) : (
        <p className="hint center">Host agla round kholega…</p>
      )}
    </>
  );
}

/* ---------------- Host Screen (TV stage) ---------------- */

function HostScreen({ state, now, send, onLeave, floats, leaveArmed }: {
  state: RoomSnapshot;
  now: number;
  send: (a: { type: "startGame" | "nextRound" | "skipReveal" | "playAgain" }) => void;
  onLeave: () => void;
  floats: ReactionFloat[];
  leaveArmed: boolean;
}) {
  const totalMs = phaseTotalMs(state);
  const leftMs = state.phaseEndsAt ? Math.max(0, state.phaseEndsAt - now) : 0;
  const placed = state.phase === "ended" ? state.standings ?? [] : state.results ?? [];
  const [first, second, third] = placed;
  const judge = state.judgeId ? state.players.find((p) => p.id === state.judgeId) : undefined;

  return (
    <main className="app-main">
      <div className="host-stage" style={{ position: "relative" }}>
        <ReactionLayer floats={floats} />
        <div className="host-top">
          <div className="host-brand"><CrownLogo width={44} /><span>MemeKing</span><span className="pill pink">LIVE</span></div>
          <div className="host-code">Room <b>{state.code}</b></div>
          <div className="host-meta">
            <span className="pill yellow">{state.mode === "dictator" ? "Dictator" : "Classic Vote"}</span>
            <span className="pill">{state.players.length}/8 players</span>
            <SoundToggle />
            <button type="button" className={`code-link leave-link${leaveArmed ? " armed" : ""}`} onClick={onLeave}>{leaveArmed ? "Pakka leave?" : "Leave"}</button>
          </div>
        </div>

        <div className="host-controls">
          {state.phase === "lobby" && (
            <button data-testid="host-start-btn" disabled={state.players.length < 2} onClick={() => send({ type: "startGame" })}>Start game</button>
          )}
          {state.phase === "reveal" && <button onClick={() => send({ type: "skipReveal" })}>Vote shuru karo</button>}
          {state.phase === "podium" && (
            <button data-testid="host-next-btn" onClick={() => send({ type: "nextRound" })}>
              {state.round >= state.settings.roundsTotal ? "Final results" : "Agla round"}
            </button>
          )}
          {state.phase === "ended" && <button onClick={() => send({ type: "playAgain" })}>Play again</button>}
          <span className="spacer" />
          <span className="pill yellow">Round {state.round}/{state.settings.roundsTotal}</span>
          {judge && <span className="pill pink">Judge: {judge.name}</span>}
        </div>

        {state.phase === "lobby" && (
          <div className="host-panel active">
            <div className="host-lobby-grid">
              <div>
                <h2 className="host-big">Doston, phone uthao<br />aur join karo!</h2>
                <div className="host-players">
                  {state.players.map((p, i) => (
                    <span key={p.id}><i className={`avatar ${AVATARS[i % AVATARS.length]}`}>{p.name[0]?.toUpperCase()}</i>{p.name}{p.isHost ? " 👑" : ""}{!p.connected ? " ·" : ""}</span>
                  ))}
                  <span className="dim"><i className="avatar empty-av">+</i>{8 - state.players.length} slots khaali</span>
                </div>
                <p className="host-note">Host game start karega — ye screen sirf stage hai, khel phones pe hoga.</p>
              </div>
              <div className="host-qr"><RoomQR seedText={`${location.origin}/?room=${state.code}`} /><b>{location.host}</b><span>code: {state.code}</span></div>
            </div>
          </div>
        )}

        {state.phase === "caption" && state.prompt && (
          <div className="host-panel active">
            <div className="host-caption-grid">
              <div className="meme-card host-meme">
                <div className="tmpl-art"><TemplateArt templateId={state.prompt.templateId} /></div>
                <p className="meme-text">{state.prompt.text}</p>
              </div>
              <div className="host-side">
                <div className="host-timer">{formatClock(leftMs)}</div>
                <TimerBar endsAt={state.phaseEndsAt} totalMs={totalMs} now={now} />
                <h3>Phones pe likho…</h3>
                <ul className="host-submitted">
                  {state.players.map((p) => {
                    const done = state.submittedBy.includes(p.id);
                    return <li key={p.id} className={done ? "done" : ""}>{p.name} · {done ? "submitted ✓" : "likh raha hai…"}</li>;
                  })}
                </ul>
              </div>
            </div>
          </div>
        )}

        {(state.phase === "reveal" || state.phase === "vote") && state.prompt && (
          <div className="host-panel active">
            <h2 className="host-big small-grid-title">{state.phase === "reveal" ? "Captions aa gaye!" : "Sabse funny caption kaunsi?"}</h2>
            <p className="host-note">
              {state.phase === "reveal" ? `Voting ${formatClock(leftMs)} me shuru hogi — phones pe dekho.` : `Voting chal rahi hai · ${state.voteCount}/${state.eligibleVoters} voted`}
            </p>
            <div className="host-cards">
              {state.captions.map((c) => (
                <div className="host-card" key={c.key}>
                  <div className="tmpl-art"><TemplateArt templateId={state.prompt!.templateId} /></div>
                  <p className="cap">“{c.text}”</p>
                  <p className="votes">Caption {c.key}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {(state.phase === "podium" || state.phase === "ended") && first && (
          <div className="host-panel active">
            <Confetti count={34} />
            <div className="podium host-podium animate-in">
              {second && (
                <div className="pod pod-2"><span className="pod-name">{second.name}</span><span className="pod-cap meme-text-sm">“{second.text}”</span><span className="pod-step s2">2</span></div>
              )}
              <div className="pod pod-1"><span className="pod-crown">👑</span><span className="pod-name">{first.name}</span><span className="pod-cap meme-text-sm">“{first.text}”</span><span className="pod-step s1">1</span></div>
              {third && (
                <div className="pod pod-3"><span className="pod-name">{third.name}</span><span className="pod-cap meme-text-sm">“{third.text}”</span><span className="pod-step s3">3</span></div>
              )}
            </div>
            <p className="host-note center">{state.phase === "ended" ? "Final MemeKing ka taaj mil gaya — host Play again dabayega to naya game lobby me khulega." : "Agla round phones pe ready rakho."}</p>
          </div>
        )}
      </div>
      <p className="hint center host-foot">Host Screen mode — TV/laptop bada stage, phones controller. Timer/votes server (Durable Object) se live sync hote hain.</p>
    </main>
  );
}
