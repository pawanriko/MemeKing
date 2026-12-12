// Original SVG-drawn meme artwork (college / hostel / exam / cricket / family).
// No movie stills or copyrighted images. 8 distinct scenes ship in Phase 1;
// the full template set can later be exported to WebP on R2 behind the same
// templateId switch (see src/prompts.ts).

const INK = "#141414";

export function CrownLogo({ width = 34 }: { width?: number }) {
  return (
    <svg width={width} viewBox="0 0 48 36" aria-hidden="true">
      <path
        d="M4 30 L8 10 L18 20 L24 6 L30 20 L40 10 L44 30Z"
        fill="#FFD60A"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <rect x="4" y="28" width="40" height="6" rx="3" fill="#FF4D8D" stroke={INK} strokeWidth="3" />
    </svg>
  );
}

function ExamArt() {
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="Exam hall illustration">
      <rect width="400" height="300" fill="#FFE8A3" />
      <rect x="24" y="24" width="70" height="52" rx="8" fill="#6D28D9" stroke={INK} strokeWidth="6" />
      <rect x="36" y="38" width="46" height="8" rx="4" fill="#FFD60A" />
      <rect x="36" y="54" width="46" height="8" rx="4" fill="#FF4D8D" />
      <circle cx="338" cy="56" r="30" fill="#fff" stroke={INK} strokeWidth="6" />
      <path d="M338 56 L338 38 M338 56 L352 62" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <rect x="296" y="190" width="84" height="18" rx="6" fill="#FF4D8D" stroke={INK} strokeWidth="5" />
      <rect x="304" y="172" width="68" height="18" rx="6" fill="#fff" stroke={INK} strokeWidth="5" />
      <circle cx="200" cy="118" r="48" fill="#FFD9B3" stroke={INK} strokeWidth="6" />
      <path d="M152 108 Q200 62 248 108 Q224 84 200 88 Q176 84 152 108Z" fill={INK} />
      <circle cx="182" cy="118" r="5" fill={INK} />
      <circle cx="218" cy="118" r="5" fill={INK} />
      <path d="M186 146 Q200 138 214 146" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M242 92 Q254 108 242 118 Q230 108 242 92Z" fill="#7DD3FC" stroke={INK} strokeWidth="4" />
      <path d="M150 166 L250 166 L262 210 L138 210Z" fill="#6D28D9" stroke={INK} strokeWidth="6" />
      <rect x="162" y="178" width="76" height="44" rx="6" fill="#fff" stroke={INK} strokeWidth="5" transform="rotate(-3 200 200)" />
      <path d="M174 192 L226 190 M174 202 L220 200 M174 212 L210 210" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <rect x="70" y="232" width="260" height="22" rx="8" fill="#FFD60A" stroke={INK} strokeWidth="6" />
      <rect x="100" y="254" width="16" height="34" fill={INK} />
      <rect x="284" y="254" width="16" height="34" fill={INK} />
    </svg>
  );
}

function HostelArt() {
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="Hostel night illustration">
      <rect width="400" height="300" fill="#6D28D9" />
      <circle cx="332" cy="52" r="26" fill="#FFD60A" stroke={INK} strokeWidth="6" />
      <circle cx="344" cy="44" r="20" fill="#6D28D9" />
      <rect x="60" y="60" width="230" height="16" rx="8" fill="#FFD60A" stroke={INK} strokeWidth="6" />
      <rect x="60" y="150" width="230" height="16" rx="8" fill="#FFD60A" stroke={INK} strokeWidth="6" />
      <rect x="60" y="60" width="14" height="190" fill={INK} />
      <rect x="276" y="60" width="14" height="190" fill={INK} />
      <rect x="74" y="76" width="202" height="26" rx="12" fill="#fff" stroke={INK} strokeWidth="5" />
      <rect x="74" y="166" width="202" height="26" rx="12" fill="#FF4D8D" stroke={INK} strokeWidth="5" />
      <circle cx="140" cy="138" r="26" fill="#FFD9B3" stroke={INK} strokeWidth="5" />
      <path d="M120 132 Q140 112 160 132" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M172 128 Q252 118 266 142 Q200 156 172 128Z" fill="#FFD60A" stroke={INK} strokeWidth="5" />
      <text x="292" y="118" fontFamily="Anton, sans-serif" fontSize="30" fill="#fff">Z</text>
      <text x="318" y="96" fontFamily="Anton, sans-serif" fontSize="22" fill="#FFD60A">z</text>
      <circle cx="92" cy="262" r="20" fill="#FF4D8D" stroke={INK} strokeWidth="5" />
      <path d="M92 262 L92 248 M92 262 L102 268" stroke={INK} strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

function CricketArt() {
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="Cricket chase illustration">
      <rect width="400" height="300" fill="#FFF3C4" />
      <rect x="150" y="228" width="190" height="34" rx="8" fill="#6D28D9" stroke={INK} strokeWidth="6" />
      <rect x="52" y="200" width="14" height="62" rx="6" fill="#FFD60A" stroke={INK} strokeWidth="5" />
      <rect x="76" y="200" width="14" height="62" rx="6" fill="#FFD60A" stroke={INK} strokeWidth="5" />
      <rect x="100" y="200" width="14" height="62" rx="6" fill="#FFD60A" stroke={INK} strokeWidth="5" />
      <circle cx="318" cy="84" r="17" fill="#FF4D8D" stroke={INK} strokeWidth="5" />
      <path d="M284 62 Q250 74 238 98" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeDasharray="2 12" />
      <circle cx="198" cy="70" r="24" fill="#FFD9B3" stroke={INK} strokeWidth="6" />
      <path d="M174 64 Q198 42 222 64 L222 54 Q198 38 174 54Z" fill="#6D28D9" stroke={INK} strokeWidth="4" />
      <path d="M198 94 L196 150 M196 118 L244 104 M196 150 L168 202 M196 150 L226 196" stroke={INK} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="238" y="78" width="18" height="74" rx="8" fill="#FFD60A" stroke={INK} strokeWidth="5" transform="rotate(38 247 115)" />
      <path d="M188 96 Q176 60 198 46" fill="none" stroke={INK} strokeWidth="12" strokeLinecap="round" />
    </svg>
  );
}

function FamilyArt() {
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="Family WhatsApp illustration">
      <rect width="400" height="300" fill="#FFE8A3" />
      <rect x="286" y="34" width="86" height="62" rx="14" fill="#fff" stroke={INK} strokeWidth="6" />
      <path d="M314 96 L304 118 L334 96Z" fill="#fff" stroke={INK} strokeWidth="5" />
      <circle cx="306" cy="58" r="5" fill={INK} />
      <circle cx="329" cy="58" r="5" fill={INK} />
      <circle cx="352" cy="58" r="5" fill={INK} />
      <circle cx="128" cy="92" r="34" fill="#FFD9B3" stroke={INK} strokeWidth="6" />
      <path d="M94 88 Q128 48 162 88 Q150 66 128 66 Q106 66 94 88Z" fill={INK} />
      <path d="M100 126 L156 126 L168 210 L88 210Z" fill="#FF4D8D" stroke={INK} strokeWidth="6" />
      <rect x="158" y="138" width="30" height="52" rx="8" fill="#FFD60A" stroke={INK} strokeWidth="5" transform="rotate(18 173 164)" />
      <rect x="48" y="208" width="240" height="56" rx="22" fill="#6D28D9" stroke={INK} strokeWidth="6" />
      <rect x="36" y="226" width="264" height="40" rx="18" fill="#6D28D9" stroke={INK} strokeWidth="6" />
      <circle cx="326" cy="150" r="30" fill="#FFD9B3" stroke={INK} strokeWidth="6" />
      <path d="M296 144 Q326 116 356 144" fill="none" stroke={INK} strokeWidth="10" strokeLinecap="round" />
      <circle cx="316" cy="150" r="4" fill={INK} />
      <circle cx="336" cy="150" r="4" fill={INK} />
      <path d="M316 168 Q326 162 336 168" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function LibraryArt() {
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="Library illustration">
      <rect width="400" height="300" fill="#FFE8A3" />
      <rect x="30" y="52" width="340" height="14" rx="6" fill="#6D28D9" stroke={INK} strokeWidth="5" />
      <rect x="42" y="14" width="22" height="38" rx="4" fill="#FF4D8D" stroke={INK} strokeWidth="4" />
      <rect x="70" y="20" width="20" height="32" rx="4" fill="#FFD60A" stroke={INK} strokeWidth="4" />
      <rect x="96" y="12" width="24" height="40" rx="4" fill="#fff" stroke={INK} strokeWidth="4" />
      <rect x="150" y="18" width="20" height="34" rx="4" fill="#7DD3FC" stroke={INK} strokeWidth="4" />
      <rect x="200" y="14" width="22" height="38" rx="4" fill="#FF4D8D" stroke={INK} strokeWidth="4" />
      <rect x="240" y="22" width="20" height="30" rx="4" fill="#FFD60A" stroke={INK} strokeWidth="4" />
      <rect x="300" y="16" width="24" height="36" rx="4" fill="#6D28D9" stroke={INK} strokeWidth="4" />
      <rect x="30" y="140" width="340" height="14" rx="6" fill="#6D28D9" stroke={INK} strokeWidth="5" />
      <rect x="56" y="106" width="20" height="34" rx="4" fill="#FFD60A" stroke={INK} strokeWidth="4" />
      <rect x="88" y="112" width="22" height="28" rx="4" fill="#fff" stroke={INK} strokeWidth="4" />
      <rect x="160" y="108" width="20" height="32" rx="4" fill="#FF4D8D" stroke={INK} strokeWidth="4" />
      <rect x="250" y="104" width="24" height="36" rx="4" fill="#7DD3FC" stroke={INK} strokeWidth="4" />
      <rect x="316" y="110" width="20" height="30" rx="4" fill="#FFD60A" stroke={INK} strokeWidth="4" />
      <circle cx="200" cy="196" r="27" fill="#FFD9B3" stroke={INK} strokeWidth="5" />
      <path d="M173 190 Q200 166 227 190" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M184 200 Q200 206 216 200" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path d="M150 226 Q200 208 250 226 L242 262 Q200 246 158 262 Z" fill="#fff" stroke={INK} strokeWidth="5" />
      <path d="M200 218 L200 252" stroke={INK} strokeWidth="4" />
      <rect x="110" y="262" width="180" height="16" rx="8" fill="#FF4D8D" stroke={INK} strokeWidth="5" />
    </svg>
  );
}

function CanteenArt() {
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="Canteen illustration">
      <rect width="400" height="300" fill="#FFF3C4" />
      <circle cx="86" cy="104" r="30" fill="#FFD9B3" stroke={INK} strokeWidth="5" />
      <path d="M58 98 Q86 70 114 98" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      <path d="M62 140 L110 140 L122 200 L50 200Z" fill="#6D28D9" stroke={INK} strokeWidth="5" />
      <circle cx="314" cy="104" r="30" fill="#FFD9B3" stroke={INK} strokeWidth="5" />
      <path d="M286 98 Q314 70 342 98" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      <path d="M290 140 L338 140 L350 200 L278 200Z" fill="#FF4D8D" stroke={INK} strokeWidth="5" />
      <path d="M176 108 Q186 92 176 76 M200 108 Q210 92 200 76 M224 108 Q234 92 224 76" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="200" cy="196" rx="74" ry="20" fill="#fff" stroke={INK} strokeWidth="5" />
      <circle cx="172" cy="188" r="17" fill="#FFD60A" stroke={INK} strokeWidth="4" />
      <circle cx="208" cy="184" r="15" fill="#FF4D8D" stroke={INK} strokeWidth="4" />
      <circle cx="236" cy="190" r="13" fill="#6D28D9" stroke={INK} strokeWidth="4" />
      <rect x="66" y="222" width="268" height="20" rx="9" fill="#FFD60A" stroke={INK} strokeWidth="6" />
      <rect x="92" y="242" width="14" height="30" fill={INK} />
      <rect x="294" y="242" width="14" height="30" fill={INK} />
      <rect x="268" y="176" width="24" height="38" rx="6" fill="#fff" stroke={INK} strokeWidth="4" />
      <rect x="108" y="176" width="24" height="38" rx="6" fill="#FF4D8D" stroke={INK} strokeWidth="4" />
    </svg>
  );
}

function BusArt() {
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="College bus illustration">
      <rect width="400" height="300" fill="#FFE8A3" />
      <path d="M18 118 L58 118 M26 142 L62 142 M18 166 L58 166" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <rect x="70" y="58" width="270" height="176" rx="26" fill="#FFD60A" stroke={INK} strokeWidth="6" />
      <rect x="92" y="102" width="226" height="64" rx="14" fill="#BFE8FF" stroke={INK} strokeWidth="5" />
      <path d="M205 102 L205 166" stroke={INK} strokeWidth="5" />
      <circle cx="130" cy="132" r="14" fill="#FFD9B3" stroke={INK} strokeWidth="4" />
      <circle cx="170" cy="132" r="14" fill="#FFD9B3" stroke={INK} strokeWidth="4" />
      <circle cx="250" cy="132" r="14" fill="#FFD9B3" stroke={INK} strokeWidth="4" />
      <circle cx="292" cy="132" r="14" fill="#FFD9B3" stroke={INK} strokeWidth="4" />
      <rect x="150" y="70" width="110" height="24" rx="8" fill="#6D28D9" stroke={INK} strokeWidth="4" />
      <circle cx="104" cy="196" r="11" fill="#fff" stroke={INK} strokeWidth="4" />
      <circle cx="306" cy="196" r="11" fill="#fff" stroke={INK} strokeWidth="4" />
      <rect x="92" y="188" width="226" height="18" rx="8" fill="#FF4D8D" stroke={INK} strokeWidth="4" />
      <circle cx="118" cy="242" r="22" fill={INK} />
      <circle cx="296" cy="242" r="22" fill={INK} />
      <circle cx="118" cy="242" r="9" fill="#fff" />
      <circle cx="296" cy="242" r="9" fill="#fff" />
      <rect x="30" y="262" width="340" height="10" rx="5" fill={INK} />
    </svg>
  );
}

function StadiumArt() {
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="Stadium trophy illustration">
      <rect width="400" height="300" fill="#6D28D9" />
      <rect x="34" y="36" width="10" height="150" fill={INK} />
      <rect x="16" y="24" width="46" height="18" rx="6" fill="#FFD60A" stroke={INK} strokeWidth="4" />
      <path d="M39 42 L120 190 L210 190 Z" fill="#fff" opacity="0.28" />
      <rect x="356" y="36" width="10" height="150" fill={INK} />
      <rect x="338" y="24" width="46" height="18" rx="6" fill="#FFD60A" stroke={INK} strokeWidth="4" />
      <path d="M361 42 L190 190 L280 190 Z" fill="#fff" opacity="0.28" />
      <rect x="0" y="196" width="400" height="104" fill="#4ADE80" stroke={INK} strokeWidth="5" />
      <path d="M170 96 L230 96 L224 150 L176 150Z" fill="#FFD60A" stroke={INK} strokeWidth="6" />
      <path d="M170 106 Q138 112 144 134 Q148 150 174 148" fill="none" stroke={INK} strokeWidth="6" />
      <path d="M230 106 Q262 112 256 134 Q252 150 226 148" fill="none" stroke={INK} strokeWidth="6" />
      <rect x="188" y="150" width="24" height="18" fill="#FFD60A" stroke={INK} strokeWidth="5" />
      <rect x="168" y="168" width="64" height="16" rx="6" fill="#FF4D8D" stroke={INK} strokeWidth="5" />
      <circle cx="200" cy="122" r="9" fill="#fff" stroke={INK} strokeWidth="4" />
    </svg>
  );
}

export function TemplateArt({ templateId }: { templateId: string }) {
  switch (templateId) {
    case "hostel":
      return <HostelArt />;
    case "cricket":
      return <CricketArt />;
    case "family":
      return <FamilyArt />;
    case "library":
      return <LibraryArt />;
    case "canteen":
      return <CanteenArt />;
    case "bus":
      return <BusArt />;
    case "stadium":
      return <StadiumArt />;
    case "exam":
    default:
      return <ExamArt />;
  }
}
