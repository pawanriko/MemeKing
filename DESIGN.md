---
version: alpha
name: MemeKing
description: "MemeKing — caption battle with friends. A phone-first meme caption party game (2-8 players, room codes, host-screen TV mode). Chunky sticker style: King Yellow primary, ink outlines, hard offset shadows, Baloo 2 / Manrope / Anton type."
colors:
  primary: "#FFD60A"
  on-primary: "#141414"
  ink: "#141414"
  purple: "#6D28D9"
  on-purple: "#FFFFFF"
  pink: "#FF4D8D"
  on-pink: "#141414"
  paper: "#FFF3C4"
  surface: "#FFFFFF"
  on-surface: "#141414"
  surface-variant: "#FFE8A3"
typography:
  display:
    fontFamily: "Baloo 2"
    fontSize: 44px
    fontWeight: "800"
    lineHeight: 52px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: "Baloo 2"
    fontSize: 32px
    fontWeight: "800"
    lineHeight: 38px
  headline-md:
    fontFamily: "Baloo 2"
    fontSize: 24px
    fontWeight: "700"
    lineHeight: 30px
  title-lg:
    fontFamily: "Manrope"
    fontSize: 20px
    fontWeight: "700"
    lineHeight: 28px
  body-lg:
    fontFamily: "Manrope"
    fontSize: 18px
    fontWeight: "400"
    lineHeight: 28px
  body-md:
    fontFamily: "Manrope"
    fontSize: 16px
    fontWeight: "400"
    lineHeight: 24px
  label-md:
    fontFamily: "Manrope"
    fontSize: 14px
    fontWeight: "700"
    lineHeight: 20px
    letterSpacing: 0.01em
  meme-text:
    fontFamily: "Anton"
    fontSize: 28px
    fontWeight: "400"
    lineHeight: 32px
    letterSpacing: 0.02em
  meme-text-sm:
    fontFamily: "Anton"
    fontSize: 18px
    fontWeight: "400"
    lineHeight: 22px
    letterSpacing: 0.02em
rounded:
  sm: 8px
  md: 16px
  lg: 20px
  xl: 28px
  full: 9999px
spacing:
  base: 8px
  xs: 4px
  sm: 12px
  md: 24px
  lg: 40px
  xl: 64px
  gutter: 16px
  margin: 24px
motion:
  pop:
    duration: 180ms
    timingFunction: cubic-bezier(0.34, 1.56, 0.64, 1)
  flip:
    duration: 450ms
    timingFunction: ease-out
  slide-up:
    duration: 260ms
    timingFunction: ease-out
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: "{spacing.sm}"
  button-primary-hover:
    backgroundColor: "{colors.surface-variant}"
    textColor: "{colors.on-primary}"
  button-purple:
    backgroundColor: "{colors.purple}"
    textColor: "{colors.on-purple}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: "{spacing.sm}"
  button-pink:
    backgroundColor: "{colors.pink}"
    textColor: "{colors.on-pink}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: "{spacing.sm}"
  card-meme:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.xl}"
    padding: "{spacing.md}"
  card-player:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: "{spacing.sm}"
  input-caption:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.lg}"
    padding: "{spacing.sm}"
  chip-starter:
    backgroundColor: "{colors.surface-variant}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: "{spacing.xs}"
  chip-starter-selected:
    backgroundColor: "{colors.purple}"
    textColor: "{colors.on-purple}"
  badge-room-code:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.primary}"
    typography: "{typography.title-lg}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm}"
  podium-first:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.ink}"
    typography: "{typography.headline-md}"
    rounded: "{rounded.xl}"
    padding: "{spacing.md}"
  reaction-button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.full}"
    padding: "{spacing.xs}"
---

## Overview

MemeKing ("caption battle with friends") is a phone-first party game: 2-8 players join a room by code, QR, or WhatsApp link — no signup — write a funny caption for a meme template against a 45s timer, then vote for the funniest one. Modes in v1 are **Classic Vote** (everyone captions, everyone votes) and **Dictator** (a rotating judge picks the winner). The same game also runs on a **Host Screen** (TV/laptop big stage) with phones as controllers.

The visual identity is a loud, friendly **sticker-book / comic** style: chunky rounded cards, thick ink outlines, hard offset shadows (no soft blur gradients), and oversized touch targets. It should feel like a game show sticker slapped on a phone, readable from a sofa across a room on the host screen. Everything is thumb-first: one primary action per screen, big type, zero free chat (reactions only).

Locked product constraints that shape the design: original SVG-drawn meme templates only (college / hostel / exam / cricket / family situations) — no movie stills or copyrighted images; strict-mode profanity filtering is default (client + server); templates are served in Phase 1 from Cloudflare R2 as WebP.

## Colors

- **King Yellow (`primary` #FFD60A)** — the brand color and the default primary action (Create Room, Start, Submit Caption). Always paired with ink text (`on-primary`), never white text (contrast fails and yellow-on-white looks washed out).
- **Ink (`ink` #141414)** — outlines, sticker borders, hard shadows, and headline text on yellow/paper. Ink is a drawing tool as much as a text color: meme cards, buttons, and phone frames get a 3px ink border.
- **Royal Purple (`purple` #6D28D9)** — secondary actions and emphasis: selected states, Dictator/judge badges, links. White text only (`on-purple`).
- **Bubblegum Pink (`pink` #FF4D8D)** — celebratory accents: LIVE/round badges, podium highlights, reaction bursts. Use ink text on pink (`on-pink`); white on pink fails contrast.
- **Paper (`paper` #FFF3C4)** — proposed warm cream page background (derived from King Yellow; confirm in Phase 0 review). Keeps yellow cards readable without a stark white void.
- **Surface (`surface` #FFFFFF)** — meme cards, inputs, voting cards.
- **Surface Variant (`surface-variant` #FFE8A3)** — suggestion chips, subtle fills, hover wash on the primary button.

Rule of thumb: yellow = "do this", purple = "selected/judge", pink = "celebrate/live", white/paper = the stage everything sits on. Do not introduce new hues without updating this file first.

## Typography

Three locked voices, loaded from Google Fonts (Baloo 2, Manrope, Anton):

- **Baloo 2** (`display`, `headline-lg`, `headline-md`) — headings, logo, podium numbers. Chunky and rounded; this is the game's "voice". Use 700-800 weights only.
- **Manrope** (`title-lg`, `body-lg`, `body-md`, `label-md`) — all UI/body text, inputs, lobby lists. Generous line-height (1.5-1.6) for fast phone reading.
- **Anton** (`meme-text`, `meme-text-sm`) — caption text burned onto meme templates and the shared winner image. Uppercase, letter-spacing 0.02em, line-height ~1.15. Anton is *only* for meme text, never for buttons or body copy — that restraint is what keeps meme text feeling like a meme.

Host-screen sizes scale up from these tokens (display type on TV), they do not introduce new fonts.

## Layout & Spacing

Phone-first, single column, max content width ~430px on phones; the host screen uses the full viewport as a stage (big template center, captions grid below, timer as a top bar). Spacing follows the 8px-based scale in the tokens (`xs` for chip padding up to `xl` for hero sections). One primary action per phone screen, pinned near the thumb (bottom bar where it makes sense). Lobby player chips wrap in a grid — never a cramped list — because 8 players is the max and each must feel like a sticker, not a row.

## Elevation & Depth

No soft drop shadows. Depth comes from **hard offset shadows**: cards and primary buttons use `box-shadow: 5px 5px 0 #141414` (6-8px on host screen) behind a 3px ink border, and pressable elements translate by the shadow size on tap (the `pop` motion) so they feel physically pressed like a sticker. Hover/selected states lift the card and grow the shadow; they never blur it.

## Shapes

Chunky and rounded everywhere: `xl` (28px) for meme/voting cards, `lg` (20px) for inputs and player cards, `full` for buttons, chips, and reaction pills. Avatars are circles with ink borders and initial letters (no photo uploads in v1). The crown logo mark is a simple chunky SVG crown in King Yellow with an ink outline — it must stay legible at 24px (bottom nav) and at 200px (host screen).

## Motion & Micro-interaction

Small, snappy, physical — never slow fades:

- **`pop` (180ms, springy cubic-bezier)** — button presses, chip selection, vote confirmation, reaction bursts.
- **`flip` (450ms ease-out)** — anonymous captions flip-reveal on their templates after the caption timer ends. The flip is the game's drumroll; keep it once the caption phase ends, staggered per card.
- **`slide-up` (260ms ease-out)** — new screens, podium steps rising.

Timer bar drains linearly (server-authoritative in Phase 1; the prototype simulates it). Respect `prefers-reduced-motion`: disable flip/confetti travel, keep instant state changes.

## Voice & Content Strategy

Playful, Hinglish-friendly, never cringe-corporate. Short Indian-context lines: "POV:", "Me at 3 AM before the exam…", "Mom be like". UI copy is imperative and tiny ("Create Room", "Join with code", "Submit caption"). Starter chips on the caption screen exist so blank-page paralysis never happens — every prompt ships with 3-4 starter chips.

Rating safety is part of the voice: strict mode is default, profanity is filtered client + server, there is no free chat (reactions only), and captions are anonymous during voting so nobody games the vote by name. Template prompts stay college/hostel/exam/cricket/family situations — original SVG scenes, no copyrighted stills.

## Components

Tokens above are normative; key usages:

- **Buttons** — `button-primary` (King Yellow, ink text, pill, hard shadow) is the one main action per screen. `button-purple` for secondary/selected emphasis (Dictator mode, judge actions). `button-pink` sparingly for celebratory CTAs (share winner). Hover swaps yellow to `surface-variant`; press translates into its shadow.
- **`card-meme`** — voting/reveal cards: white, `xl` radius, ink border + hard shadow, Anton caption over/under the template art.
- **`card-player`** — lobby roster chips on paper fill with initial-letter avatars; host/judge gets a purple crown badge.
- **`input-caption`** — large Manrope input (min 56px tall) above the starter chips; the caption field is the hero of the phone screen, never a small text box.
- **`chip-starter` / `chip-starter-selected`** — tappable caption starters; selected flips to purple/white.
- **`badge-room-code`** — ink chip, King Yellow title type: the room code must be readable across the room on the host screen (large variant on TV).
- **`podium-first`** — King Yellow winner block, Baloo headline type; 2nd/3rd reuse `card-meme` styling on purple/paper.
- **`reaction-button`** — pill reaction buttons (no free chat): emoji glyphs are content here, UI icons elsewhere are SVG/text.

Prose/asset references (resolve from repo root, reserve ids for later phases): `@prototype/index.html`

## Do's and Don'ts

- **Do** give every interactive element an ink border + hard shadow and a ≥48px touch target.
- **Do** keep exactly one yellow primary action per phone screen.
- **Do** use Anton only for meme/caption text, Baloo 2 only for headings, Manrope for everything else.
- **Don't** use soft blurred shadows, gradients, thin 1px borders, or white text on yellow/pink.
- **Don't** put captions, votes, or the timer under client-only control in Phase 1 — server (Durable Object) is authoritative; the prototype's local state is a demo stand-in.
- **Don't** add free-text chat, photo avatars, or copyrighted meme images in v1.
- **Don't** introduce new colors/fonts without updating this file and re-running the lint.
