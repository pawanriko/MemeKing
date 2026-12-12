// Prompt deck shared by client (rendering) and Worker (room rotation).
// 20 situation prompts (college / hostel / exam / cricket / family) over
// 8 original SVG artworks. templateId stays the rendering key so artwork
// can later ship as WebP assets on Cloudflare R2 via src/templates.tsx.

import type { PromptInfo } from "./types";

export const PROMPTS: PromptInfo[] = [
  { templateId: "exam", text: "WHEN THE EXAM IS TOMORROW" },
  { templateId: "exam", text: "PAPER DEKH KE DIMAAG KHALI" },
  { templateId: "exam", text: "LAST BENCH ENERGY ON EXAM DAY" },
  { templateId: "exam", text: "SYLLABUS: START SE HI END?" },
  { templateId: "exam", text: "RESULT WAALE DIN KA DARR" },
  { templateId: "hostel", text: "HOSTEL ME 3 BAJE KA SCENE" },
  { templateId: "hostel", text: "ROOMMATE NE ALARM BAND KIYA" },
  { templateId: "canteen", text: "MESS KA KHANA VS GHAR KA KHANA" },
  { templateId: "hostel", text: "WARDEN ROUND PE AAYA!" },
  { templateId: "hostel", text: "SLEEP DEPRIVED BUT HAPPY" },
  { templateId: "library", text: "LIBRARY ME NEEND KA MAHAUL" },
  { templateId: "cricket", text: "LAST BALL PE 6 RUN CHAHTIYE" },
  { templateId: "cricket", text: "CAPTAIN NE BAT KO BOLA" },
  { templateId: "cricket", text: "UMPIRE KA FAYSALA DEKH KE" },
  { templateId: "cricket", text: "FINAL MATCH, LAST OVER DRAMA" },
  { templateId: "stadium", text: "GULLY CRICKET WORLD CUP FINAL" },
  { templateId: "family", text: "MOM KE WHATSAPP MSG DEKH KE" },
  { templateId: "family", text: "PAPA NE PHONE MAANGA" },
  { templateId: "family", text: "RISHTEDAARON KE SAWAAL" },
  { templateId: "bus", text: "BUS MISS TO EXAM MISS?" },
];

export function promptForRound(round: number): PromptInfo {
  const idx = Math.abs(round - 1) % PROMPTS.length;
  return PROMPTS[idx];
}
