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
