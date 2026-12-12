<h1 align="center">👑 MemeKing</h1>

<p align="center"><b>Caption battle with friends</b> — ek meme, 45 seconds, sabse funny caption ko MemeKing ka taaj.</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite">
  <img src="https://img.shields.io/badge/Cloudflare_Workers-F38020?style=for-the-badge&logo=cloudflare&logoColor=white" alt="Cloudflare Workers">
  <img src="https://img.shields.io/badge/Durable_Objects-FF4D8D?style=for-the-badge" alt="Durable Objects">
</p>

<p align="center">
  <a href="#run-locally">Run locally</a> · <a href="#game-flow">Game flow</a> · <a href="#tests">Tests</a> · <a href="#prototype-phase-0">Prototype</a> · <a href="DESIGN.md">DESIGN.md</a>
</p>

<p align="center">
  <img src=".github/images/animated-header.svg" alt="MemeKing animated banner — bouncing crown, floating meme cards and sparkles" width="100%" />
</p>

<p align="center">
  <img src=".github/images/typing.svg" alt="Rotating taglines: 45 seconds one meme zero chill — sab caption likho sab vote karo — crown the funniest caption" width="620" />
</p>

<img src="screenshots/host-lobby.png" alt="MemeKing host screen lobby — room code KT3B45, QR to join, Aarav and Priya waiting on phones" width="100%" />

<table>
  <tr>
    <td width="33%" valign="top"><b>👑 Classic Vote &amp; Dictator</b><br/><sub>Sab caption, sab vote — ya har round ghumta hua judge winner chune.</sub></td>
    <td width="33%" valign="top"><b>📱 Phone-first, no signup</b><br/><sub>Room code, QR ya WhatsApp link se 2-8 players join karte hain. Koi account nahi.</sub></td>
    <td width="33%" valign="top"><b>📺 Host Screen mode</b><br/><sub>TV/laptop par bada stage, phones controller — sab screens server se live sync.</sub></td>
  </tr>
  <tr>
    <td valign="top"><b>🎨 Original templates</b><br/><sub>College, hostel, exam, cricket, family situations par 8 original SVG artworks — 20 rotating prompts. Koi movie stills nahi.</sub></td>
    <td valign="top"><b>🔒 Server-authoritative</b><br/><sub>Timer, captions, votes aur scoring Durable Object me decide hote hain. Strict-mode profanity filter client + server dono par.</sub></td>
    <td valign="top"><b>🏆 Podium &amp; share image</b><br/><sub>Winner meme Canvas se PNG ban ke download/share hota hai — WhatsApp ready.</sub></td>
  </tr>
</table>

A phone-first meme caption party game. React 19 + TypeScript + Vite frontend, Cloudflare Workers + Durable Objects backend (1 room = 1 DO, SQLite storage + alarms). Design tokens in [DESIGN.md](DESIGN.md) — Baloo 2, Manrope, Anton; King Yellow `#FFD60A`, ink `#141414`, purple `#6D28D9`, pink `#FF4D8D`.

> Name note: "MemeKing" is close to an existing "Hilarious Meme King" puzzle game — clash risk accepted; store listing subtitle is **"caption battle with friends"**.

## Live

- **Frontend (Vercel production):** https://memeking-olive.vercel.app
- **Backend (Cloudflare Worker + Durable Objects):** https://memeking.almond-shoemaker.workers.dev (`/api/health` check)

Frontend aur backend alag origins par hain: Vercel static Vite build serve karta hai, `VITE_API_BASE` env var usko Cloudflare Worker par point karta hai (CORS + WebSocket cross-origin kaam karte hain, live test se verified). Redeploy: backend `npm run build && npx wrangler deploy` (manual), frontend `npx vercel deploy --prod` — ya bas GitHub par push karo, Vercel git integration connected hai isliye frontend auto-deploy ho jata hai.

## How it fits together

<p align="center">
  <img src=".github/images/architecture.svg" alt="Animated architecture diagram: phones and host screen talk to the Cloudflare Worker, which routes to one Room Durable Object per room code; packets flow both ways and the timer badge pulses on the Durable Object" width="100%" />
</p>

```
Phones / browser tabs (React + Vite)
  |  HTTP: create/join room     WebSocket: actions + live snapshots
  v                             v
Cloudflare Worker  ──►  Room Durable Object (one per room code)
                        ├─ phase machine: lobby → caption → reveal → vote → podium → ended
                        ├─ timers via DO alarms (server-set phaseEndsAt)
                        ├─ captions, votes, dictator judge rotation, scoring
                        └─ strict-mode profanity check on every caption
Host Screen tab = same room socket, big-stage rendering. Templates: 8 original SVG artworks
with 20 rotating prompts (Phase 1); the same templateIds can later ship as WebP on R2.
```

## Run locally

Use Node.js 20+ and npm. Two terminals:

```sh
# terminal 1 - Worker + Durable Objects (API + built frontend on :8787)
npm ci
npm run build
npm run worker:dev
```

```sh
# terminal 2 - Vite dev server with live reload (optional, proxies /api to :8787)
npm run dev
```

Open http://127.0.0.1:8787 (or http://localhost:5173 in Vite mode):

1. **Phone 1:** enter a name → *Create room* (mode, rounds, caption timer choose karo) — room code milega.
2. **Phone 2:** dusre tab/browser me code + name → *Join*.
3. **Host Screen:** teesre tab me `/?host=1&room=YOURCODE` kholo — bada stage, QR aur room code dikhega.
4. Host player (ya host screen) *Start* dabayega — 45s caption timer, flip reveal, voting, podium. Sab tabs live sync honge.

Same-origin production deploy (Cloudflare account login ke baad): `npm run build && npm run worker:deploy` — ek hi Worker origin frontend bhi serve karta hai.

### PWA

Production build installable PWA hai: `public/manifest.webmanifest`, crown icons (192/512) aur service worker (`public/sw.js`, app-shell cache — `/api/` traffic hamesha live network se). Chrome me install prompt / phone browser me "Add to Home Screen" aayega.

### Android (Capacitor)

```sh
npm run cap:sync   # build + web assets android project me sync
npm run cap:open   # Android Studio me kholo
# ya CLI se (Android SDK installed ho to):
# cd android && gradlew assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk (sideload)
```

Native build ko deployed Worker se baat karni hai — `.env.local` me `VITE_API_BASE=https://memeking.<account>.workers.dev` set karke `cap:sync` chalao (see `.env.example`). Is dev machine par Android SDK installed nahi hai, isliye APK yahan compile nahi hua — SDK/Android Studio install karke upar wali command se debug APK banega. Project scaffold, config (`capacitor.config.ts`, appId `com.memeking.app`) aur `cap sync` verified hain.

## Game flow

<p align="center">
  <img src=".github/images/workflow.svg" alt="Animated workflow: create room, share code or QR, caption in 45 seconds, flip reveal, vote, podium — packets travel along the flow" width="100%" />
</p>

<p align="center">
  <img src=".github/images/demo.svg" alt="Animated phone demo cycling through lobby, caption, vote and podium screens with synced explanations" width="720" />
</p>

- **Lobby:** room code copy, QR scan, WhatsApp share; mode (Classic/Dictator), rounds (3/5/8/10), caption time (15/30/45s) aur strict mode host set karta hai. 2-8 players.
- **Caption:** meme prompt + starter chips; har player ek caption (max 90 chars), timer khatam hone se pehle update bhi kar sakta hai. Sab submit karte hi phase aage badhta hai, warna server timer pe reveal.
- **Reveal:** captions anonymous flip-in hote hain (naam podium tak chhupa).
- **Vote:** Classic me sab vote karte hain (apne caption ko nahi); Dictator me sirf rotating judge. Sab votes aate hi podium.
- **Podium:** votes × 2 points + winner ko +10 bonus; winner meme share image (Canvas PNG) + WhatsApp share. Host agla round kholta hai; last round ke baad final standings.

<img src="screenshots/phone-caption.png" alt="MemeKing phone caption screen — exam template, starter chips, 45 second timer" width="42%" />

## Tests

```sh
npm run typecheck   # app + worker TypeScript
npm run build       # tsc + vite production build
npm run test:ws     # headless multiplayer protocol test (worker:dev chal raha ho)
```

`test:ws` (`scripts/ws-test.mjs`) ek 1-round room bana ke 3 phone clients + 1 host-screen client connect karta hai aur pura round assert karta hai: profane caption server reject karega, reactions sirf allow-listed emoji broadcast honge (sender ko apna nahi milega), reveal anonymous rahega, winner/score sahi hoga, final standings sahi honge. Dusra scenario Dictator mode verify karta hai: sirf rotating judge vote kar sakta hai, judge ki pick jeetti hai.

Browser verification bhi ki gayi hai: Chrome DevTools se **3 tabs ek saath** (1 host screen + 2 phones) chala ke lobby → caption → reveal → vote → podium screenshots liye gaye hain (`screenshots/`). Phase 0 prototype bhi screenshots se verify hua tha.

## Project map

```
worker/
  index.ts        Worker entry — /api routing, room-code minting, static assets
  room.ts         Room Durable Object — phases, DO-alarm timers, votes, scoring
  profanity.ts    server-side strict-mode word filter
src/
  App.tsx         landing, lobby, phone flow (caption/reveal/vote/podium), host screen
  api.ts          HTTP create/join + reconnecting room WebSocket hook (per-tab session)
  templates.tsx   original SVG meme artwork (8 scenes: exam/hostel/cricket/family/library/canteen/bus/stadium)
  prompts.ts      20-prompt deck (shared by client + Worker)
  types.ts        shared client/server room contract
  sound.ts        synthesized WebAudio SFX (pop/whoosh/flip/fanfare) + mute pref
  styles.css      sticker design system styles (tokens mirrored from DESIGN.md)
public/           PWA manifest, icons (svg/192/512), service worker
android/          generated Capacitor Android project (com.memeking.app)
capacitor.config.ts  appId/appName/webDir for the native shell
prototype/        Phase 0 clickable HTML prototype (no backend)
screenshots/      verified browser screenshots (host lobby, phone caption)
DESIGN.md         design tokens + rationale (single source of truth for look & feel)
wrangler.toml     Worker + Room DO (SQLite) + assets config
```

## Prototype (Phase 0)

Open `prototype/index.html` in a browser (no build step). The top demo bar jumps between Landing / Lobby / Caption / Reveal / Vote / Podium / Host Screen, or click through the flow inside each screen. It is a static simulation — the real multiplayer game is the React app above.

## Status

- **Phase 0 — done:** `DESIGN.md` + clickable prototype, approved.
- **Phase 1 — done locally:** React frontend + Workers/Durable Objects MVP (rooms, realtime phases, Classic + Dictator, host screen, server reactions, real QR join, winner share image), funky phase animations + synthesized sound effects, typecheck/build pass, `test:ws` full-round + dictator + reactions pass, 3-tab browser test passed with screenshots.
- **PWA — done:** manifest, icons, service worker (production build installable).
- **Android — scaffold done:** Capacitor config + generated `android/` project, `cap sync`/`doctor` pass. APK compile pending Android SDK install on the dev machine (see Run locally).
- **Deploy — live:** backend Cloudflare par (claimed permanent account, `memeking.almond-shoemaker.workers.dev`), frontend Vercel production par (`memeking-olive.vercel.app`, project `memeking`). Live end-to-end browser test (create/join/host/caption/vote/podium) cross-origin pass hai.
- **Later:** Android SDK se APK build + sideload, templates ko WebP export karke R2 par, Daily Meme DLE, bots practice mode.
