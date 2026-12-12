# MemeKing — caption battle with friends

A phone-first meme caption party game. 2-8 players, join by room code / QR /
WhatsApp link, **no signup**. Someone's meme template pops up, everyone writes
the funniest caption in 45 seconds, everyone votes, a crown is awarded.

> Name note: "MemeKing" is close to an existing "Hilarious Meme King" puzzle
> game — clash risk accepted. Store listing subtitle: **"caption battle with
> friends"**.

## Locked plan

- **Modes (v1):** Classic Vote (all caption, all vote) + Dictator (rotating judge).
  Later: Daily Meme DLE, bots practice mode.
- **Platforms (v1):** Web PWA + Android app (Capacitor wrap of the same codebase,
  APK sideload first) + Host Screen mode (big TV/laptop stage, phones as controllers).
- **Stack:** React + TypeScript + Vite frontend · Cloudflare Workers + Durable
  Objects backend (1 room = 1 DO, server-authoritative timer/votes) · templates on
  Cloudflare R2 as WebP.
- **Design:** see [DESIGN.md](DESIGN.md) — Baloo 2 headings, Manrope body, Anton
  meme text; King Yellow `#FFD60A`, ink `#141414`, purple `#6D28D9`, pink `#FF4D8D`;
  chunky rounded cards, hard shadows, sticker style.
- **Templates:** 20 original SVG-drawn meme templates (college / hostel / exam /
  cricket / family situations). No movie stills or copyrighted images.
- **Round flow:** lobby → prompt reveal → 45s caption timer (starter chips) →
  flip reveal → voting → podium + winner meme share image (Canvas-generated).
- **Moderation:** profanity filter client + server, strict mode default,
  no free chat — reactions only.

## Phases

- **Phase 0 (now):** `DESIGN.md` + clickable HTML prototype
  (`prototype/` — landing, lobby, phone controller, host screen). Awaiting approval.
- **Phase 1:** MVP backend (Workers + Durable Objects room) + React frontend.
  Multiplayer test in browser: 3 tabs (1 host screen + 2 phones), screenshots verified.
- **Later:** Capacitor Android wrap, R2 template set (20), share image, PWA polish.

## Prototype (Phase 0)

Open `prototype/index.html` in a browser (no build step). Use the top demo bar
to jump between Landing / Lobby / Caption / Reveal / Vote / Podium / Host Screen,
or click through the flow inside each screen.
