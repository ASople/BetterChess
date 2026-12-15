export function resolveBotAvatarUrl(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  if (typeof chrome !== 'undefined' && typeof chrome.runtime?.getURL === 'function') {
    return chrome.runtime.getURL(clean);
  }
  return `/${clean}`;
}

export function createAvatarSvg(
  initials: string,
  bgFrom: string,
  bgTo: string,
  accent: string,
  badgeEmoji = '',
): string {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bgFrom}"/>
          <stop offset="100%" stop-color="${bgTo}"/>
        </linearGradient>
      </defs>
      <rect width="96" height="96" rx="22" fill="url(#g)"/>
      <rect x="3" y="3" width="90" height="90" rx="19" fill="none" stroke="${accent}" stroke-width="3" stroke-opacity="0.75"/>
      <text x="48" y="56" text-anchor="middle" font-family="system-ui,Segoe UI,sans-serif" font-size="32" font-weight="700" fill="#F8FAFC">${initials}</text>
      ${badgeEmoji ? `<text x="75" y="28" text-anchor="middle" font-size="18">${badgeEmoji}</text>` : ''}
    </svg>
  `.trim();
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export type BotAvatarKind =
  | 'cat-scaredy'
  | 'cat-angry'
  | 'cat-grumpers'
  | 'cat-catspurrov'
  | 'cat-mittens'
  | 'pumpkin'
  | 'snowman'
  | 'hal-eye'
  | 'cyber-visor'
  | 'queen-gambit'
  | 'cookie-mom'
  | 'investor';

function catBase(
  fur: string,
  innerEar: string,
  nose: string,
  extras: string,
  earStyle: 'normal' | 'folded' | 'pointed' = 'normal',
): string {
  const ears =
    earStyle === 'folded'
      ? `<path d="M22 44 L16 26 L36 33 Z" fill="${fur}" stroke="#1f2937" stroke-width="2"/><path d="M74 44 L80 26 L60 33 Z" fill="${fur}" stroke="#1f2937" stroke-width="2"/>`
      : `<path d="M24 44 L22 18 L42 32 Z" fill="${fur}" stroke="#1f2937" stroke-width="2"/><path d="M26 40 L25 23 L38 33 Z" fill="${innerEar}"/><path d="M72 44 L74 18 L54 32 Z" fill="${fur}" stroke="#1f2937" stroke-width="2"/><path d="M70 40 L71 23 L58 33 Z" fill="${innerEar}"/>`;

  return `
    ${ears}
    <ellipse cx="48" cy="54" rx="28" ry="25" fill="${fur}" stroke="#1f2937" stroke-width="2.2"/>
    <path d="M20 56 L11 54 M20 60 L12 62 M76 56 L85 54 M76 60 L84 62" stroke="#1f2937" stroke-width="1.6" stroke-linecap="round" opacity="0.65"/>
    <polygon points="48,57 44,53 52,53" fill="${nose}"/>
    ${extras}
  `;
}

const PORTRAIT_LAYERS: Record<BotAvatarKind, (accent: string) => string> = {
  'cat-scaredy': () =>
    catBase(
      '#d1fae5',
      '#fda4af',
      '#fb7185',
      `
      <circle cx="37" cy="48" r="6.5" fill="#fff" stroke="#1f2937" stroke-width="1.6"/>
      <circle cx="59" cy="48" r="6.5" fill="#fff" stroke="#1f2937" stroke-width="1.6"/>
      <circle cx="37" cy="48" r="2.6" fill="#0f172a"/>
      <circle cx="59" cy="48" r="2.6" fill="#0f172a"/>
      <path d="M40 65 Q44 61 48 64 Q52 61 56 65" fill="none" stroke="#1f2937" stroke-width="2" stroke-linecap="round"/>
      <path d="M68 25 Q72 30 68 34 Q64 30 68 25 Z" fill="#38bdf8"/>
      `,
      'folded',
    ),
  'cat-angry': () =>
    catBase(
      '#fb923c',
      '#fed7aa',
      '#991b1b',
      `
      <path d="M30 39 L43 44 M66 39 L53 44" stroke="#1f2937" stroke-width="3" stroke-linecap="round"/>
      <circle cx="37" cy="48" r="4.5" fill="#fef08a" stroke="#1f2937" stroke-width="1.5"/>
      <circle cx="59" cy="48" r="4.5" fill="#fef08a" stroke="#1f2937" stroke-width="1.5"/>
      <ellipse cx="37" cy="48" rx="1.6" ry="3.4" fill="#0f172a"/>
      <ellipse cx="59" cy="48" rx="1.6" ry="3.4" fill="#0f172a"/>
      <path d="M39 65 Q48 59 57 65" fill="none" stroke="#1f2937" stroke-width="2.2" stroke-linecap="round"/>
      <polygon points="43,63 45,67 47,63" fill="#fff"/>
      <polygon points="49,63 51,67 53,63" fill="#fff"/>
      `,
    ),
  'cat-grumpers': () =>
    catBase(
      '#cbd5e1',
      '#fda4af',
      '#64748b',
      `
      <path d="M29 41 L43 43 M67 41 L53 43" stroke="#1f2937" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="37" cy="48" r="4.8" fill="#fef3c7" stroke="#1f2937" stroke-width="1.5"/>
      <circle cx="59" cy="48" r="4.8" fill="#fef3c7" stroke="#1f2937" stroke-width="1.5"/>
      <circle cx="37" cy="49" r="2.2" fill="#0f172a"/>
      <circle cx="59" cy="49" r="2.2" fill="#0f172a"/>
      <path d="M38 66 Q48 61 58 66" fill="none" stroke="#1f2937" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M30 60 Q36 66 44 62 M66 60 Q60 66 52 62" fill="none" stroke="#94a3b8" stroke-width="2"/>
      `,
    ),
  'cat-catspurrov': (accent) =>
    catBase(
      '#94a3b8',
      '#f9a8d4',
      '#0f172a',
      `
      <rect x="27" y="41" width="17" height="12" rx="4" fill="#0f172a" fill-opacity="0.35" stroke="${accent}" stroke-width="2.2"/>
      <rect x="52" y="41" width="17" height="12" rx="4" fill="#0f172a" fill-opacity="0.35" stroke="${accent}" stroke-width="2.2"/>
      <line x1="44" y1="47" x2="52" y2="47" stroke="${accent}" stroke-width="2.2"/>
      <circle cx="35.5" cy="47" r="2.3" fill="#f8fafc"/>
      <circle cx="60.5" cy="47" r="2.3" fill="#f8fafc"/>
      <path d="M42 63 Q49 67 56 61" fill="none" stroke="#0f172a" stroke-width="2.2" stroke-linecap="round"/>
      `,
    ),
  'cat-mittens': () =>
    catBase(
      '#f8fafc',
      '#fbcfe8',
      '#f472b6',
      `
      <path d="M44 29 L48 37 L52 29" fill="none" stroke="#cbd5e1" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="36" cy="48" r="7" fill="#0f172a"/>
      <circle cx="60" cy="48" r="7" fill="#0f172a"/>
      <circle cx="33.5" cy="45.5" r="2.6" fill="#ffffff"/>
      <circle cx="57.5" cy="45.5" r="2.6" fill="#ffffff"/>
      <circle cx="38.5" cy="50.5" r="1.2" fill="#e9d5ff"/>
      <circle cx="62.5" cy="50.5" r="1.2" fill="#e9d5ff"/>
      <path d="M42 62 Q45 66 48 62 Q51 66 54 62" fill="none" stroke="#1f2937" stroke-width="2" stroke-linecap="round"/>
      `,
    ),
  pumpkin: () => `
    <path d="M45 20 C45 14, 52 13, 54 21 L51 27 L45 27 Z" fill="#15803d" stroke="#0f172a" stroke-width="1.8"/>
    <ellipse cx="48" cy="54" rx="30" ry="26" fill="#ea580c" stroke="#1c1917" stroke-width="2.2"/>
    <ellipse cx="48" cy="54" rx="18" ry="26" fill="#f97316" stroke="#c2410c" stroke-width="1.5"/>
    <polygon points="32,48 41,42 40,51" fill="#fef08a"/>
    <polygon points="64,48 55,42 56,51" fill="#fef08a"/>
    <polygon points="48,52 44,57 52,57" fill="#fef08a"/>
    <path d="M31 64 L38 68 L43 64 L48 69 L53 64 L58 68 L65 64 Q48 76 31 64 Z" fill="#fef08a"/>
  `,
  snowman: () => `
    <rect x="33" y="16" width="30" height="16" rx="3" fill="#1e293b"/>
    <rect x="26" y="30" width="44" height="5" rx="2.5" fill="#0f172a"/>
    <rect x="33" y="27" width="30" height="4" fill="#ef4444"/>
    <circle cx="48" cy="56" r="24" fill="#f8fafc" stroke="#94a3b8" stroke-width="2"/>
    <circle cx="39" cy="50" r="3" fill="#0f172a"/>
    <circle cx="57" cy="50" r="3" fill="#0f172a"/>
    <polygon points="48,54 48,60 64,57" fill="#f97316"/>
    <circle cx="38" cy="66" r="1.8" fill="#0f172a"/>
    <circle cx="44" cy="68" r="1.8" fill="#0f172a"/>
    <circle cx="52" cy="68" r="1.8" fill="#0f172a"/>
    <circle cx="58" cy="66" r="1.8" fill="#0f172a"/>
    <path d="M29 73 Q48 82 67 73 L64 81 Q48 88 32 81 Z" fill="#ef4444"/>
  `,
  'hal-eye': () => `
    <circle cx="48" cy="48" r="32" fill="#18181b" stroke="#71717a" stroke-width="4"/>
    <circle cx="48" cy="48" r="24" fill="#450a0a"/>
    <circle cx="48" cy="48" r="16" fill="#dc2626"/>
    <circle cx="48" cy="48" r="8" fill="#fef08a"/>
    <circle cx="38" cy="38" r="4" fill="#ffffff" fill-opacity="0.75"/>
  `,
  'cyber-visor': (accent) => `
    <path d="M24 52 C24 30, 72 30, 72 52 L68 74 C56 80, 40 80, 28 74 Z" fill="#1e293b" stroke="${accent}" stroke-width="2.2"/>
    <rect x="26" y="42" width="44" height="14" rx="6" fill="#083344" stroke="${accent}" stroke-width="2"/>
    <line x1="31" y1="49" x2="65" y2="49" stroke="#22d3ee" stroke-width="3" stroke-linecap="round"/>
    <path d="M40 66 L56 66" stroke="#94a3b8" stroke-width="2.4" stroke-linecap="round"/>
  `,
  'queen-gambit': (accent) => `
    <path d="M24 58 C22 30, 74 30, 72 58 L70 76 L26 76 Z" fill="#7c2d12"/>
    <circle cx="48" cy="51" r="19" fill="#fed7aa"/>
    <path d="M29 45 Q48 31 67 45" fill="#9a3412"/>
    <circle cx="41" cy="50" r="2.4" fill="#0f172a"/>
    <circle cx="55" cy="50" r="2.4" fill="#0f172a"/>
    <path d="M42 60 Q48 64 54 60" fill="none" stroke="#be123c" stroke-width="2.2" stroke-linecap="round"/>
    <polygon points="35,28 40,18 48,25 56,18 61,28" fill="${accent}" stroke="#0f172a" stroke-width="1.5"/>
  `,
  'cookie-mom': () => `
    <circle cx="48" cy="46" r="23" fill="#78350f"/>
    <circle cx="48" cy="49" r="19" fill="#fde68a"/>
    <circle cx="41" cy="47" r="2.3" fill="#0f172a"/>
    <circle cx="55" cy="47" r="2.3" fill="#0f172a"/>
    <path d="M40 56 Q48 63 56 56" fill="none" stroke="#be123c" stroke-width="2.3" stroke-linecap="round"/>
    <circle cx="71" cy="70" r="12" fill="#d97706" stroke="#78350f" stroke-width="1.8"/>
    <circle cx="67" cy="67" r="2" fill="#451a03"/>
    <circle cx="74" cy="73" r="2" fill="#451a03"/>
    <circle cx="73" cy="66" r="1.6" fill="#451a03"/>
  `,
  investor: (accent) => `
    <path d="M22 82 C24 66, 72 66, 74 82 Z" fill="#0f172a"/>
    <polygon points="48,66 43,80 53,80" fill="${accent}"/>
    <circle cx="48" cy="44" r="19" fill="#fed7aa"/>
    <path d="M29 40 Q48 24 67 40" fill="#e2e8f0"/>
    <rect x="35" y="40" width="10" height="7" rx="2" fill="none" stroke="#0f172a" stroke-width="1.8"/>
    <rect x="51" y="40" width="10" height="7" rx="2" fill="none" stroke="#0f172a" stroke-width="1.8"/>
    <line x1="45" y1="43" x2="51" y2="43" stroke="#0f172a" stroke-width="1.8"/>
    <path d="M42 54 Q48 58 54 54" fill="none" stroke="#0f172a" stroke-width="2" stroke-linecap="round"/>
  `,
};

export function createIllustratedBotAvatar(
  kind: BotAvatarKind,
  bgFrom: string,
  bgTo: string,
  accent: string,
): string {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bgFrom}"/>
          <stop offset="100%" stop-color="${bgTo}"/>
        </linearGradient>
      </defs>
      <rect width="96" height="96" rx="18" fill="url(#bg)"/>
      ${PORTRAIT_LAYERS[kind](accent)}
      <rect x="2" y="2" width="92" height="92" rx="16" fill="none" stroke="${accent}" stroke-width="2.5" stroke-opacity="0.7"/>
    </svg>
  `.trim();
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
