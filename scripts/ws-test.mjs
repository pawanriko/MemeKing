// Headless multiplayer protocol test (no browser needed).
// Creates a 1-round room with fast timers, connects 3 phone clients +
// 1 host-screen client over WebSocket, plays a full round
// (lobby -> caption -> reveal -> vote -> podium -> ended) and asserts
// server-authoritative behaviour incl. the profanity rejection.
//
// Usage: npm run worker:dev   (in another terminal, :8787)
//        npm run test:ws
// Optional: MEMEKING_BASE=http://localhost:8787 node scripts/ws-test.mjs

const BASE = process.env.MEMEKING_BASE ?? "http://localhost:8787";

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERT FAILED: ${msg}`);
  console.log(`  ok - ${msg}`);
}

async function post(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`POST ${path} -> ${res.status}: ${data.error ?? "?"}`);
  return data;
}

class Client {
  constructor(code, playerId, label) {
    this.label = label;
    this.url = `${BASE.replace(/^http/, "ws")}/api/rooms/${code}/ws?playerId=${playerId}`;
    this.state = null;
    this.errors = [];
    this.reactions = [];
    this.waiters = [];
  }
  connect() {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.url);
      this.ws = ws;
      ws.onopen = () => resolve();
      ws.onerror = (e) => reject(new Error(`${this.label} ws error ${e.message ?? ""}`));
      ws.onmessage = (ev) => {
        let msg;
        try { msg = JSON.parse(ev.data); } catch { return; }
        if (msg.type === "state") this.state = msg.state;
        if (msg.type === "error") this.errors.push(msg.message);
        if (msg.type === "reaction") this.reactions.push(msg);
        this.waiters = this.waiters.filter((w) => !w());
      };
    });
  }
  waitFor(pred, label, timeoutMs = 15000) {
    return new Promise((resolve, reject) => {
      const check = () => {
        try { if (pred(this)) { resolve(this.state); return true; } } catch { /* keep waiting */ }
        return false;
      };
      if (check()) return;
      const timer = setTimeout(() => reject(new Error(`${this.label}: timeout waiting for ${label}`)), timeoutMs);
      this.waiters.push(() => {
        if (check()) { clearTimeout(timer); return true; }
        return false;
      });
    });
  }
  send(obj) { this.ws.send(JSON.stringify(obj)); }
  close() { try { this.ws.close(); } catch { /* ignore */ } }
}

async function main() {
  console.log(`MemeKing ws-test against ${BASE}`);
  const health = await fetch(`${BASE}/api/health`).then((r) => r.json()).catch(() => null);
  assert(health?.ok, "worker /api/health is up (wrangler dev chal raha hai?)");

  const host = await post("/api/rooms", {
    name: "Aarav", mode: "classic", roundsTotal: 1,
    captionSeconds: 5, voteSeconds: 10, revealSeconds: 3,
  });
  console.log(`Room ${host.code} created by Aarav (${host.playerId.slice(0, 8)}…)`);
  const priya = await post(`/api/rooms/${host.code}/join`, { name: "Priya" });
  const kabir = await post(`/api/rooms/${host.code}/join`, { name: "Kabir" });
  const screen = await post(`/api/rooms/${host.code}/host`, {});

  const aarav = new Client(host.code, host.playerId, "Aarav(phone)");
  const priyaC = new Client(host.code, priya.playerId, "Priya(phone)");
  const kabirC = new Client(host.code, kabir.playerId, "Kabir(phone)");
  const hostC = new Client(host.code, screen.playerId, "HostScreen");
  const clients = [aarav, priyaC, kabirC, hostC];
  try {
    await Promise.all(clients.map((c) => c.connect()));
    for (const c of clients) {
      await c.waitFor((s) => s.state?.phase === "lobby" && s.state.players.length === 3, "lobby with 3 players");
    }
    assert(true, "all 4 clients in lobby, 3 players (host screen excluded from count)");

    aarav.send({ type: "startGame" });
    for (const c of clients) await c.waitFor((s) => s.state?.phase === "caption", "caption phase");
    assert(aarav.state.prompt?.text, `caption phase prompt: "${aarav.state.prompt.text}"`);
    assert(aarav.state.phaseEndsAt > Date.now(), "server set caption deadline");

    // Reactions: allow-listed emoji broadcasts to others (not sender),
    // non-allow-listed emoji is dropped by the server.
    priyaC.send({ type: "reaction", emoji: "😂" });
    await aarav.waitFor((c) => c.reactions.some((r) => r.emoji === "😂"), "reaction broadcast");
    assert(aarav.reactions[0].fromName === "Priya", "reaction broadcast carries sender name");
    assert(priyaC.reactions.length === 0, "sender does not receive own reaction");
    priyaC.send({ type: "reaction", emoji: "💩" });
    await new Promise((r) => setTimeout(r, 700));
    assert(aarav.reactions.length === 1, "non-allow-listed emoji was dropped by server");

    // Profanity must be rejected by the server (strict mode default on).
    priyaC.send({ type: "submitCaption", text: "ye fuck wala caption" });
    await priyaC.waitFor((s) => s.errors.length > 0, "profanity error");
    assert(priyaC.errors.some((m) => /Strict mode/.test(m)), "server rejected profane caption");
    assert(priyaC.state.myCaption === null, "profane caption was not stored");

    aarav.send({ type: "submitCaption", text: "Exam kal hai, syllabus abhi WhatsApp pe hai" });
    priyaC.send({ type: "submitCaption", text: "Mom ne bola tha padh le, maine bola kal pakka" });
    kabirC.send({ type: "submitCaption", text: "3 baje uthke padha, 3:05 pe phir so gaya" });

    for (const c of clients) await c.waitFor((s) => s.state?.phase === "reveal", "reveal after all submitted");
    assert(aarav.state.captions.length === 3, "reveal shows 3 anonymous captions");
    assert(aarav.state.captions.every((c) => !c.name), "reveal captions carry no author name");
    assert(aarav.state.captions.filter((c) => c.mine).length === 1, "own caption flagged only for its author");

    hostC.send({ type: "skipReveal" });
    for (const c of clients) await c.waitFor((s) => s.state?.phase === "vote", "vote phase");

    aarav.send({ type: "vote", targetPlayerId: priya.playerId });
    priyaC.send({ type: "vote", targetPlayerId: host.playerId });
    kabirC.send({ type: "vote", targetPlayerId: priya.playerId });

    for (const c of clients) await c.waitFor((s) => s.state?.phase === "podium", "podium after all votes");
    const results = aarav.state.results;
    assert(results?.[0]?.name === "Priya" && results[0].votes === 2, `podium winner Priya with 2 votes (got ${results?.[0]?.name}/${results?.[0]?.votes})`);
    assert(results[0].score === 14, `winner score 2*2+10 bonus = 14 (got ${results[0].score})`);
    assert(hostC.state.results?.[0]?.name === "Priya", "host screen sees same podium");

    hostC.send({ type: "nextRound" });
    for (const c of clients) await c.waitFor((s) => s.state?.phase === "ended", "ended after final round");
    assert(aarav.state.standings?.[0]?.name === "Priya", "final standings winner is Priya");

    // ---- Dictator mode: only the rotating judge may vote ----
    const dHost = await post("/api/rooms", {
      name: "JudgeJoe", mode: "dictator", roundsTotal: 1,
      captionSeconds: 5, voteSeconds: 10, revealSeconds: 3,
    });
    const diya = await post(`/api/rooms/${dHost.code}/join`, { name: "Diya" });
    const dev = await post(`/api/rooms/${dHost.code}/join`, { name: "Dev" });
    const dScreen = await post(`/api/rooms/${dHost.code}/host`, {});
    const d1 = new Client(dHost.code, dHost.playerId, "JudgeJoe(phone)");
    const d2 = new Client(dHost.code, diya.playerId, "Diya(phone)");
    const d3 = new Client(dHost.code, dev.playerId, "Dev(phone)");
    const ds = new Client(dHost.code, dScreen.playerId, "HostScreen(dictator)");
    const dClients = [d1, d2, d3, ds];
    try {
      await Promise.all(dClients.map((c) => c.connect()));
      for (const c of dClients) await c.waitFor((s) => s.state?.phase === "lobby" && s.state.mode === "dictator", "dictator lobby");
      d1.send({ type: "startGame" });
      for (const c of dClients) await c.waitFor((s) => s.state?.phase === "caption", "dictator caption");
      assert(d1.state.judgeId === dHost.playerId, "round 1 judge is the first player (rotating)");
      d1.send({ type: "submitCaption", text: "Judge sahab, ye caption best hai" });
      d2.send({ type: "submitCaption", text: "Mera wala zyada funny hai pakka" });
      d3.send({ type: "submitCaption", text: "Hostel warden ko caption dikhao" });
      for (const c of dClients) await c.waitFor((s) => s.state?.phase === "reveal", "dictator reveal");
      ds.send({ type: "skipReveal" });
      for (const c of dClients) await c.waitFor((s) => s.state?.phase === "vote", "dictator vote");
      d2.send({ type: "vote", targetPlayerId: dHost.playerId });
      await d2.waitFor((s) => s.errors.length > 0, "non-judge vote error");
      assert(d2.errors.some((m) => /judge/.test(m)), "server rejected non-judge vote in dictator mode");
      d1.send({ type: "vote", targetPlayerId: diya.playerId });
      for (const c of dClients) await c.waitFor((s) => s.state?.phase === "podium", "dictator podium");
      assert(ds.state.results?.[0]?.name === "Diya", "dictator judge pick wins the round");
      console.log("  ok - dictator mode verified (judge-only vote, judge pick wins)");
    } finally {
      dClients.forEach((c) => c.close());
    }
    console.log("\nALL WS TESTS PASSED");
  } finally {
    clients.forEach((c) => c.close());
  }
}

main().catch((e) => {
  console.error(`\nTEST FAILED: ${e.message}`);
  process.exit(1);
});
