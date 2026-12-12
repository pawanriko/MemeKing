/* MemeKing Phase 0 prototype logic.
   Everything here is a local demo simulation — in Phase 1 the Durable Object
   room is authoritative for timer, captions, votes and podium. */
(function () {
  "use strict";
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));

  /* ---------------- demo data ---------------- */
  const PRESETS = [
    { text: "Mom ne bola tha padh le, maine bola kal pakka", author: "Priya", tmpl: "#tmpl-family" },
    { text: "Paper dekh ke laga exam bhi hostel warden hai", author: "Kabir", tmpl: "#tmpl-exam" },
    { text: "3 baje uthke padha, 3:05 pe phir so gaya", author: "Sana", tmpl: "#tmpl-hostel" },
    { text: "Answer sheet meri, confidence neighbour ka", author: "Rohit", tmpl: "#tmpl-cricket" },
  ];
  const DEFAULT_USER_CAPTION = "Exam kal hai aur maine abhi tak syllabus khola hi nahi";
  // strict-mode demo list (Phase 1: server-side list lives in the Worker, never just client)
  const BANNED = ["fuck", "shit", "bitch", "bastard", "chutiya", "bhenchod", "madarchod", "gand", "lund", "randi"];
  const SCREENS = ["landing", "lobby", "caption", "reveal", "vote", "podium", "host"];

  let userCaption = "";
  let mode = "Classic Vote";
  let round = 2;
  let winnerIdx = 0;
  let selectedVote = -1;
  let strictOn = true;
  let playerTotal = 5;

  /* ---------------- toast ---------------- */
  let toastTimer = null;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
  }

  /* ---------------- fake QR (prototype placeholder look) ---------------- */
  function drawQR(svg) {
    if (!svg) return;
    const N = 21, cell = 120 / N;
    let seed = 42;
    const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const finder = (x, y) => {
      let s = `<rect x="${x * cell}" y="${y * cell}" width="${7 * cell}" height="${7 * cell}" fill="#141414"/>`;
      s += `<rect x="${(x + 1) * cell}" y="${(y + 1) * cell}" width="${5 * cell}" height="${5 * cell}" fill="#fff"/>`;
      s += `<rect x="${(x + 2) * cell}" y="${(y + 2) * cell}" width="${3 * cell}" height="${3 * cell}" fill="#141414"/>`;
      return s;
    };
    const inFinder = (x, y) => (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9);
    let out = '<rect width="120" height="120" fill="#fff"/>';
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (inFinder(x, y) || rnd() > 0.52) continue;
      out += `<rect x="${(x * cell).toFixed(1)}" y="${(y * cell).toFixed(1)}" width="${cell.toFixed(1)}" height="${cell.toFixed(1)}" fill="#141414"/>`;
    }
    out += finder(0, 0) + finder(N - 7, 0) + finder(0, N - 7);
    svg.innerHTML = out;
  }
  drawQR($("#qrLobby"));
  drawQR($("#qrHost"));

  /* ---------------- captions model + renders ---------------- */
  function getCaptions() {
    return [
      { text: userCaption || DEFAULT_USER_CAPTION, author: "You", tmpl: "#tmpl-exam" },
      ...PRESETS,
    ];
  }
  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function renderReveal() {
    $("#flipGrid").innerHTML = getCaptions().map((c, i) => `
      <button class="flip-card" data-flip="${i}" aria-label="Flip caption ${i + 1}">
        <span class="flip-inner">
          <span class="flip-face flip-back">MemeKing<span style="font-size:12px;font-weight:700">tap to flip</span></span>
          <span class="flip-front flip-face">
            <svg class="tmpl" style="width:120px"><use href="${c.tmpl}"/></svg>
            <span class="cap">${esc(c.text)}</span>
            <span class="anon">anonymous · player ${"ABCDE"[i]}</span>
          </span>
        </span>
      </button>`).join("");
  }
  function renderVote() {
    $("#voteList").innerHTML = getCaptions().map((c, i) => `
      <button class="vote-card ${i === selectedVote ? "selected" : ""}" data-vote="${i}">
        <svg class="tmpl"><use href="${c.tmpl}"/></svg>
        <span class="cap">${esc(c.text)}</span>
        <span class="pick">${i === selectedVote ? "✓" : ""}</span>
      </button>`).join("");
    $("#castVote").disabled = selectedVote < 0;
  }
  function renderHostCards() {
    const votes = [2, 3, 0, 1, 1];
    $("#hostCards").innerHTML = getCaptions().map((c, i) => `
      <div class="host-card">
        <svg class="tmpl"><use href="${c.tmpl}"/></svg>
        <p class="cap" data-cap="${i}">${esc(c.text)}</p>
        <p class="votes">${votes[i] || 0} votes</p>
      </div>`).join("");
  }
  function syncPodium(idx) {
    const caps = getCaptions();
    const order = [idx, ...caps.map((_, i) => i).filter((i) => i !== idx)];
    const [w, second, third] = order;
    const set = (nameId, capId, i) => {
      const n = $(nameId), c = $(capId);
      if (n) n.textContent = caps[i].author;
      if (c) c.textContent = caps[i].text;
    };
    set("#pod1Name", "#pod1Cap", w); set("#pod2Name", "#pod2Cap", second); set("#pod3Name", "#pod3Cap", third);
    set("#hPod1Name", "#hPod1Cap", w); set("#hPod2Name", "#pod2Cap", second); set("#hPod3Name", "#pod3Cap", third);
    // host podium caps have no dedicated caption ids for 2nd/3rd in markup: patch by DOM order text
    const hw = $("#hPod1Cap"); if (hw) hw.textContent = caps[w].text;
    $("#winnerCaption").textContent = caps[w].text;
    $("#waWinner").href = "https://wa.me/?text=" + encodeURIComponent(`Maine MemeKing round jeeta! Caption: ${caps[w].text}`);
  }

  /* ---------------- smooth timers (rAF, not 1s steps) ---------------- */
  function formatTime(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return "0:" + String(s).padStart(2, "0");
  }
  function makeTimer(txtEl, fillEl, totalMs, onEnd) {
    let raf = null;
    return {
      start() {
        this.stop();
        const t0 = performance.now();
        const tick = (now) => {
          const left = totalMs - (now - t0);
          if (txtEl) txtEl.textContent = formatTime(left);
          if (fillEl) {
            fillEl.style.width = Math.max(0, (left / totalMs) * 100) + "%";
            fillEl.classList.toggle("low", left < 10000 && left > 0);
          }
          if (left > 0) raf = requestAnimationFrame(tick);
          else if (onEnd) onEnd();
        };
        raf = requestAnimationFrame(tick);
      },
      stop() { if (raf) cancelAnimationFrame(raf); raf = null; },
    };
  }
  const captionTimer = makeTimer($("#timerTxt"), $("#timerFill"), 45000, () =>
    toast("Time up! Caption phase khatam (demo) — submit kiya hua hi jayega."));
  const hostTimer = makeTimer($("#hostTimer"), $("#hostTimerFill"), 45000, null);

  /* ---------------- simulated other players ---------------- */
  let simTimer = null;
  function clearSim() { if (simTimer) { clearInterval(simTimer); simTimer = null; } }
  function simulateSubmits() {
    clearSim();
    let n = 1;
    const names = ["Priya", "Kabir", "Sana", "Rohit", "Aarav"];
    $("#submittedCount").textContent = "1/6 submitted";
    simTimer = setInterval(() => {
      n++;
      $("#submittedCount").textContent = n + "/6 submitted";
      const lis = $$("#hostSubmitted li");
      const li = lis[n - 2];
      if (li) { li.classList.add("done"); li.textContent = names[n - 2] + " · submitted ✓"; }
      if (n >= 6) clearSim();
    }, 650);
  }
  function simulateVoting() {
    clearSim();
    let voted = 3;
    const show = () => {
      $("#voteProgress").textContent = voted + "/6 voted";
      const h = $("#hostVoteCount"); if (h) h.textContent = voted + "/6 voted";
    };
    show();
    simTimer = setInterval(() => { if (voted < 5) { voted++; show(); } else clearSim(); }, 1500);
  }

  /* ---------------- flip stagger ---------------- */
  let flipTimers = [];
  function staggerFlips() {
    flipTimers.forEach(clearTimeout); flipTimers = [];
    $$(".flip-card").forEach((card, i) => {
      card.classList.remove("flipped");
      flipTimers.push(setTimeout(() => card.classList.add("flipped"), 380 + i * 480));
    });
  }

  /* ---------------- reactions (floating emoji) ---------------- */
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".reactions button");
    if (!btn) return;
    btn.classList.remove("burst"); void btn.offsetWidth; btn.classList.add("burst");
    const s = document.createElement("span");
    s.className = "float-emoji";
    s.textContent = btn.textContent.trim().split(" ")[0];
    btn.appendChild(s);
    setTimeout(() => s.remove(), 950);
  });

  /* ---------------- navigation ---------------- */
  function showScreen(id) {
    if (!SCREENS.includes(id)) id = "landing";
    $$(".screen").forEach((s) => s.classList.toggle("active", s.id === "screen-" + id));
    $$(".demo-nav button[data-go]").forEach((b) => b.classList.toggle("active", b.dataset.go === id));
    try { history.replaceState(null, "", "#" + id); } catch (_) {}
    window.scrollTo({ top: 0, behavior: "smooth" });
    captionTimer.stop(); hostTimer.stop(); clearSim();
    flipTimers.forEach(clearTimeout); flipTimers = [];

    if (id === "caption") captionTimer.start();
    if (id === "reveal") { renderReveal(); staggerFlips(); }
    if (id === "vote") { renderVote(); simulateVoting(); }
    if (id === "podium") {
      syncPodium(winnerIdx);
      const p = $("#screen-podium .podium");
      p.classList.remove("animate-in"); void p.offsetWidth; p.classList.add("animate-in");
    }
    if (id === "host") activateHostPanel($(".host-controls button.selected")?.dataset.hoststate || "lobby");
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-go]");
    if (t && !t.closest(".demo-bar")) { /* handled below too */ }
    if (t) showScreen(t.dataset.go);
  });

  /* flip cards (delegated, survives re-render) */
  $("#flipGrid").addEventListener("click", (e) => {
    const card = e.target.closest(".flip-card");
    if (card) card.classList.toggle("flipped");
  });

  /* ---------------- landing join ---------------- */
  $("#joinForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = $("#joinCode").value.trim().toUpperCase();
    if (v.length >= 4) { toast("Room " + v + " join ho gaya (prototype)"); showScreen("lobby"); }
    else { const i = $("#joinCode"); i.classList.remove("shake"); void i.offsetWidth; i.classList.add("shake"); toast("4-6 char ka room code daalo"); }
  });
  $("#tryCode").addEventListener("click", () => { $("#joinCode").value = "MEME42"; toast("Code MEME42 — Host Screen pe bhi yahi dikhega"); showScreen("lobby"); });

  /* ---------------- lobby ---------------- */
  $("#copyCode").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText("MEME42"); toast("Room code MEME42 copy ho gaya"); }
    catch (_) { toast("Code: MEME42 (copy manually)"); }
  });
  $("#modeToggle").addEventListener("click", (e) => {
    const b = e.target.closest(".mode-opt"); if (!b) return;
    $$(".mode-opt").forEach((x) => x.classList.remove("selected"));
    b.classList.add("selected");
    mode = b.dataset.mode;
    $("#modeHint").textContent = mode === "Dictator"
      ? "Dictator: har round ek judge ghumega — sirf wahi winner chunekha."
      : "Classic Vote: har round me sab caption likhte hain, sab vote karte hain.";
    $("#modePill").textContent = mode;
    $("#hostMode").textContent = mode;
    $("#dictatorHint").hidden = mode !== "Dictator";
    toast(mode + " mode selected");
  });
  $("#roundSeg").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    $$("#roundSeg button").forEach((x) => x.classList.remove("selected"));
    b.classList.add("selected");
  });
  $("#strictSwitch").addEventListener("click", (e) => {
    strictOn = !strictOn;
    e.currentTarget.classList.toggle("on", strictOn);
    e.currentTarget.setAttribute("aria-checked", String(strictOn));
    toast(strictOn ? "Strict mode ON — profanity filter active" : "Strict mode OFF (demo) — Phase 1 me default ON rahega");
  });
  const invitePool = [{ n: "Ishita", c: "a5" }, { n: "Dev", c: "a3" }, { n: "Meera", c: "a4" }];
  $("#addPlayer").addEventListener("click", () => {
    const slot = $(".player.empty-slot");
    const p = invitePool[playerTotal - 5];
    if (!slot || !p) return;
    const div = document.createElement("div");
    div.className = "player pop-in";
    div.innerHTML = `<span class="avatar ${p.c}">${p.n[0]}</span>${p.n}`;
    slot.replaceWith(div);
    playerTotal++;
    $("#playerCount").textContent = playerTotal + "/8";
    if (playerTotal >= 8) $("#addPlayer").hidden = true;
    toast(p.n + " room me aa gaya!");
  });

  /* ---------------- caption form + strict filter (demo) ---------------- */
  const input = $("#captionInput");
  function bannedHit(text) {
    if (!strictOn) return null;
    const low = " " + text.toLowerCase() + " ";
    return BANNED.find((w) => low.includes(w)) || null;
  }
  function refreshCaptionState() {
    const v = input.value;
    $("#charCount").textContent = v.length + "/90";
    const hit = bannedHit(v);
    $("#filterMsg").textContent = hit ? "Strict mode: ye word allowed nahi hai" : "";
    $("#submitCaption").disabled = !v.trim() || !!hit;
  }
  input.addEventListener("input", refreshCaptionState);
  $("#starterChips").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    $$("#starterChips button").forEach((x) => x.classList.remove("selected"));
    b.classList.add("selected");
    const starter = b.textContent.trim();
    input.value = input.value.trim() ? input.value.replace(/\s+$/, "") + " " + starter : starter;
    if (input.value.length > 90) input.value = input.value.slice(0, 90);
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
    refreshCaptionState();
  });
  $("#submitCaption").addEventListener("click", () => {
    userCaption = input.value.trim();
    winnerIdx = 0;
    $("#yourCaptionShown").textContent = "“" + userCaption + "”";
    $("#captionForm").hidden = true;
    $("#captionDone").hidden = false;
    captionTimer.stop();
    renderReveal(); renderVote(); renderHostCards();
    simulateSubmits();
    toast("Caption submit! Baaki log bhi likh rahe hain…");
  });
  $("#everyoneInBtn").addEventListener("click", () => showScreen("reveal"));

  /* ---------------- vote ---------------- */
  $("#voteList").addEventListener("click", (e) => {
    const card = e.target.closest(".vote-card"); if (!card) return;
    selectedVote = Number(card.dataset.vote);
    renderVote();
  });
  $("#castVote").addEventListener("click", () => {
    if (selectedVote < 0) return;
    winnerIdx = selectedVote;
    syncPodium(winnerIdx);
    showScreen("podium");
  });

  /* ---------------- winner image (Canvas) ---------------- */
  $("#downloadWinner").addEventListener("click", async () => {
    const caps = getCaptions();
    const win = caps[winnerIdx];
    try { await document.fonts.ready; } catch (_) {}
    const cv = document.createElement("canvas");
    cv.width = cv.height = 1080;
    const x = cv.getContext("2d");
    x.fillStyle = "#FFD60A"; x.fillRect(0, 0, 1080, 1080);
    x.strokeStyle = "#141414"; x.lineWidth = 18; x.strokeRect(24, 24, 1032, 1032);
    // template panel
    x.fillStyle = "#FFE8A3"; x.fillRect(80, 90, 920, 520);
    x.strokeStyle = "#141414"; x.lineWidth = 12; x.strokeRect(80, 90, 920, 520);
    // crown
    x.fillStyle = "#FFD60A"; x.beginPath();
    x.moveTo(430, 300); x.lineTo(460, 180); x.lineTo(520, 250); x.lineTo(560, 160); x.lineTo(610, 250); x.lineTo(660, 180); x.lineTo(680, 300);
    x.closePath(); x.lineWidth = 12; x.stroke();
    x.fillRect(430, 290, 250, 44); x.strokeRect(430, 290, 250, 44);
    // prompt + winning caption in Anton
    x.fillStyle = "#141414"; x.textAlign = "center";
    x.font = "64px Anton, Impact, sans-serif";
    x.fillText("WHEN THE EXAM IS TOMORROW", 540, 700);
    const wrap = (text, maxW, lh, y0) => {
      const words = text.split(/\s+/); let line = "", y = y0;
      for (const w of words) {
        if (x.measureText(line + " " + w).width > maxW && line) { x.fillText(line.trim(), 540, y); y += lh; line = ""; }
        line += " " + w;
      }
      x.fillText(line.trim(), 540, y);
    };
    x.font = "46px Anton, Impact, sans-serif";
    wrap(("“" + win.text + "”").toUpperCase(), 880, 58, 790);
    x.font = "700 34px Manrope, sans-serif";
    x.fillText("MemeKing · caption battle with friends · " + win.author, 540, 1010);
    cv.toBlob((blob) => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "memeking-winner.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast("Winner image download ho gayi!");
    });
  });

  /* ---------------- next round ---------------- */
  $("#nextRound").addEventListener("click", () => {
    round = round >= 5 ? 1 : round + 1;
    $("#roundPill").textContent = "Round " + round + " / 5";
    userCaption = "";
    selectedVote = -1;
    input.value = ""; refreshCaptionState();
    $$("#starterChips button").forEach((b) => b.classList.remove("selected"));
    $("#captionDone").hidden = true;
    $("#captionForm").hidden = false;
    $$("#hostSubmitted li").forEach((li, i) => {
      li.classList.remove("done");
      li.textContent = ["Aarav", "Priya", "Kabir", "Sana"][i] + " · waiting";
    });
    renderReveal(); renderVote(); renderHostCards();
    showScreen("caption");
    toast("Round " + round + " — naya meme, naya caption!");
  });

  /* ---------------- host screen states ---------------- */
  function activateHostPanel(state) {
    $$(".host-controls button").forEach((b) => b.classList.toggle("selected", b.dataset.hoststate === state));
    $$(".host-panel").forEach((p) => p.classList.toggle("active", p.dataset.panel === state));
    hostTimer.stop();
    if (state === "caption") hostTimer.start();
    if (state === "reveal") renderHostCards();
    if (state === "podium") syncPodium(winnerIdx);
  }
  $(".host-controls").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-hoststate]");
    if (b) activateHostPanel(b.dataset.hoststate);
  });

  /* ---------------- init (hash deep-link helps screenshots + 3-tab tests) ---------------- */
  renderReveal(); renderVote(); renderHostCards(); syncPodium(0); refreshCaptionState();
  const initial = location.hash.replace("#", "");
  showScreen(SCREENS.includes(initial) ? initial : "landing");
})();
