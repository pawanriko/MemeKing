// Server-side strict-mode filter. The client mirrors this only for instant
// UX feedback — the Durable Object check in worker/room.ts is authoritative
// and rejects the caption regardless of what any client sends.

const BANNED_WORDS = [
  "fuck", "fucker", "fucking", "shit", "shitty", "bitch", "bastard",
  "asshole", "dick", "pussy", "whore", "slut",
  "chutiya", "bhenchod", "madarchod", "behenchod", "gand", "gaand",
  "lund", "lawda", "randi", "harami", "kaminey", "kamina",
];

const PATTERNS = BANNED_WORDS.map(
  (w) => new RegExp(`(^|[^a-z])${w}([^a-z]|$)`),
);

export function containsProfanity(text: string): boolean {
  const low = ` ${text.toLowerCase()} `;
  return PATTERNS.some((re) => re.test(low));
}
