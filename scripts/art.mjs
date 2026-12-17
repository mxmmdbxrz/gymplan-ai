// Store and launcher art, drawn as SVG and rendered to PNG with @resvg/resvg-js.
// Used by scripts/make-art.mjs. Style: the app's v3 graphic-novel look
// (night panels, ink outlines, one red, gold for rewards) with comic rays and halftone.
import { Resvg } from '@resvg/resvg-js';
import { writeFileSync } from 'node:fs';

export const FONTS = [
  'node_modules/@expo-google-fonts/oswald/700Bold/Oswald_700Bold.ttf',
  'node_modules/@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf',
];

export const C = {
  night: '#17171A',
  hatch: '#1E1E22',
  red: '#C8102E',
  redHot: '#E8233F',
  redDeep: '#7E0A1D',
  cream: '#F4EFE6',
  ink: '#0B0B0D',
  gold: '#D4A72C',
  goldLight: '#F6D77E',
  goldDeep: '#8A6A12',
  steel: '#6B6B70',
  muted: '#B9B2A6',
  paperMuted: '#5A5650',
  track: '#DDD4C4',
  skin: '#E8D2B4',
  hair: '#2B2622',
};

export const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;

export function render(svgText, width) {
  return new Resvg(svgText, { fitTo: { mode: 'width', value: width }, font: { fontFiles: FONTS, loadSystemFonts: false } })
    .render()
    .asPng();
}

export function png(svgText, width, file) {
  writeFileSync(file, render(svgText, width));
  console.log('wrote', file);
}

// ——— pieces ———

const hatch = (id, w, h) => `
  <defs><pattern id="${id}" patternUnits="userSpaceOnUse" width="26" height="26" patternTransform="rotate(35)">
    <line x1="0" y1="0" x2="0" y2="26" stroke="${C.hatch}" stroke-width="7"/></pattern></defs>
  <rect width="${w}" height="${h}" fill="${C.night}"/><rect width="${w}" height="${h}" fill="url(#${id})"/>`;

/** Comic sunburst: n wedges from (cx, cy). */
export function rays(cx, cy, R, n, fill, opacity, turn = 0) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a0 = (2 * Math.PI * i) / n + turn;
    const a1 = a0 + Math.PI / n;
    d += `M${cx} ${cy} L${(cx + R * Math.cos(a0)).toFixed(1)} ${(cy + R * Math.sin(a0)).toFixed(1)} L${(cx + R * Math.cos(a1)).toFixed(1)} ${(cy + R * Math.sin(a1)).toFixed(1)} Z `;
  }
  return `<path d="${d}" fill="${fill}" opacity="${opacity}"/>`;
}

/** Halftone dots that grow towards (fx, fy) inside the box. */
function halftone(x0, y0, w, h, step, fx, fy, reach, fill, maxR) {
  let out = '';
  for (let y = y0; y <= y0 + h; y += step) {
    for (let x = x0 + ((y / step) % 2 ? step / 2 : 0); x <= x0 + w; x += step) {
      const t = 1 - Math.hypot(x - fx, y - fy) / reach;
      if (t > 0.05) out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(maxR * t).toFixed(1)}"/>`;
    }
  }
  return `<g fill="${fill}">${out}</g>`;
}

function star(cx, cy, r, inner = 0.45, n = 5, fill = C.gold, stroke = C.ink, sw = 8) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI / n) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * inner;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
}

/** Four-point sparkle. */
const sparkle = (cx, cy, r, fill = C.goldLight) =>
  `<path d="M${cx} ${cy - r} Q${cx + r * 0.16} ${cy - r * 0.16} ${cx + r} ${cy} Q${cx + r * 0.16} ${cy + r * 0.16} ${cx} ${cy + r} Q${cx - r * 0.16} ${cy + r * 0.16} ${cx - r} ${cy} Q${cx - r * 0.16} ${cy - r * 0.16} ${cx} ${cy - r} Z" fill="${fill}"/>`;

/** A barbell centred at (cx, cy); scale 1 = 744 wide. */
export function barbell(cx, cy, scale = 1, color = C.cream, outline = C.ink, sw = 12) {
  const g = (x, y, w, h, r = 0) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}" ${outline ? `stroke="${outline}" stroke-width="${sw}"` : ''}/>`;
  return `<g transform="translate(${cx} ${cy}) scale(${scale}) translate(-512 -512)">
    ${g(140, 488, 744, 48, 10)}
    ${g(196, 318, 76, 388, 16)}${g(282, 372, 56, 280, 14)}${g(344, 462, 28, 100, 6)}
    ${g(752, 318, 76, 388, 16)}${g(686, 372, 56, 280, 14)}${g(652, 462, 28, 100, 6)}
  </g>`;
}

/**
 * The app's hero (same drawing as src/components/HeroArt.tsx, default look),
 * in its own 230 × 270 units. Place it with a transform.
 */
export function hero({ skin = C.skin, hair = C.hair, band = C.red, tank = C.ink, plate = C.ink } = {}) {
  const L = C.cream;
  const INK = C.ink;
  const o = `stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"`;
  return `
  <path d="M52 118 Q62 94 102 90 L130 90 Q170 94 180 118 L172 176 Q160 232 146 270 L86 270 Q72 232 60 176 Z" fill="${skin}" ${o}/>
  <path d="M78 120 Q116 150 154 120 L152 176 Q148 230 140 270 L92 270 Q84 230 80 176 Z" fill="${tank}"/>
  <path d="M82 121 L100 92 M150 121 L132 92" stroke="${tank}" stroke-width="8" stroke-linecap="round"/>
  <path d="M80 196 L152 182 L151 192 L81 206 Z" fill="${C.red}"/>
  <path d="M180 118 Q186 102 166 96 Q150 94 146 112 Q162 112 180 118 Z" fill="${INK}"/>
  <path d="M150 118 L172 176 Q160 232 146 270 L140 270 Q148 230 152 176 Z" fill="${INK}"/>
  <path d="M62 136 l10 -6 M64 144 l10 -6 M66 152 l10 -6 M68 160 l9 -5" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>
  <path d="M56 116 Q38 124 30 150 L44 158 Q52 138 68 132 Z" fill="${skin}" ${o}/>
  <path d="M30 150 Q26 124 30 98 L44 98 Q44 126 44 158 Z" fill="${skin}" ${o}/>
  <path d="M36 110 l6 -3 M36 118 l6 -3 M36 126 l6 -3 M37 134 l6 -3" stroke="${INK}" stroke-width="1.1" stroke-linecap="round"/>
  <path d="M176 116 Q194 124 202 150 L188 158 Q180 138 164 132 Z" fill="${INK}"/>
  <path d="M202 150 Q206 124 202 98 L188 98 Q188 126 188 158 Z" fill="${INK}"/>
  <path d="M201 146 Q204 124 201 104 M178 118 Q192 124 199 144" fill="none" stroke="${L}" stroke-width="1.3" opacity=".85"/>
  <rect x="-20" y="86" width="270" height="7" fill="${C.steel}" stroke="${INK}" stroke-width="1.5"/>
  <rect x="0" y="48" width="18" height="84" rx="2" fill="${plate}" stroke="${INK}" stroke-width="2"/>
  <rect x="5" y="54" width="8" height="72" rx="2" fill="none" stroke="${plate === INK ? C.steel : INK}" stroke-width="1.2"/>
  <rect x="212" y="48" width="18" height="84" rx="2" fill="${plate}" stroke="${INK}" stroke-width="2"/>
  <rect x="217" y="54" width="8" height="72" rx="2" fill="none" stroke="${plate === INK ? C.steel : INK}" stroke-width="1.2"/>
  <rect x="26" y="81" width="22" height="19" rx="5" fill="${skin}" stroke="${INK}" stroke-width="2.2"/>
  <path d="M32 82 v17 M38 82 v17" stroke="${INK}" stroke-width="1.1"/>
  <rect x="184" y="81" width="22" height="19" rx="5" fill="${INK}"/>
  <path d="M186 84 Q195 80 204 84" fill="none" stroke="${L}" stroke-width="1.3" opacity=".85"/>
  <path d="M105 72 L127 72 L133 92 L99 92 Z" fill="${skin}" ${o}/>
  <path d="M117 72 L127 72 L133 92 L120 92 Z" fill="${INK}"/>
  <g transform="translate(117 48) scale(0.88) translate(-117 -48)">
    <path d="M95 44 Q88 46 90 54 Q92 58 96 56" fill="${skin}" stroke="${INK}" stroke-width="2.2"/>
    <path d="M95 40 Q95 15 117 13 Q139 15 140 40 L139 56 Q136 73 118 81 Q101 77 97 61 Z" fill="${skin}" ${o}/>
    <path d="M122 22 Q140 21 140 40 L139 56 Q136 73 118 81 Q128 67 127 53 Q126 37 122 22 Z" fill="${INK}"/>
    <path d="M93 41 Q88 26 96 18 L89 7 L104 12 L108 -1 L118 9 L129 -2 L132 10 L148 4 L141 18 Q148 26 142 38 L140 41 Q132 27 116 25 Q102 26 93 41 Z" fill="${hair}" stroke="${L}" stroke-width="1.5" stroke-opacity=".9" stroke-linejoin="round"/>
    <path d="M104 16 Q116 10 130 13" fill="none" stroke="${L}" stroke-width="1.3" stroke-opacity=".45" stroke-linecap="round"/>
    <path d="M94 35 Q117 28 141 35 L141 41 Q117 34 94 41 Z" fill="${band}" stroke="${INK}" stroke-width="1.2"/>
    <path d="M141 35 L176 30 L166 40 L184 46 L141 41 Z" fill="${band}" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M99 45 L113 47" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M102 51 L111 51.5" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M124 51 L131 50" stroke="${L}" stroke-width="2" stroke-linecap="round"/>
    <path d="M117 51 L114 61 L119 62" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M109 69 L118 68" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M100 58 l6 -3 M101 63 l6 -3 M103 68 l5 -3" stroke="${INK}" stroke-width="1.1" stroke-linecap="round"/>
  </g>`;
}

/** Flame in a 40 × 50 box (for the streak). */
const flame = (id) => `
  <defs>
    <linearGradient id="${id}o" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="${C.red}"/><stop offset=".55" stop-color="#F0592A"/><stop offset="1" stop-color="${C.gold}"/>
    </linearGradient>
    <linearGradient id="${id}i" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="${C.goldLight}"/><stop offset="1" stop-color="#FFF4D6"/>
    </linearGradient>
  </defs>
  <path d="M20 0 C24 10 36 16 37 30 C38 42 29 50 20 50 C11 50 3 42 3 31 C3 23 8 18 12 14 C13 20 15 22 18 23 C16 16 16 8 20 0 Z" fill="url(#${id}o)" stroke="${C.ink}" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M20 25 C24 31 28 34 28 40 C28 45 24 48 20 48 C16 48 12 45 12 40 C12 36 15 33 17 30 C18 34 19 35 21 36 C20 32 19 28 20 25 Z" fill="url(#${id}i)"/>`;

// ——— icons (1024 × 1024, full-bleed: stores and launchers round the corners) ———
// Each icon has a background (`bg`) and the main art (`fg`), so the Android
// adaptive icon can use them as separate layers.

/** A. The hero lifting, on a red sun with comic rays. */
const iconHero = {
  label: 'A · Hero',
  bg: () => `
    <defs>
      <radialGradient id="sun" cx="42%" cy="36%" r="70%">
        <stop offset="0" stop-color="${C.redHot}"/><stop offset=".6" stop-color="${C.red}"/><stop offset="1" stop-color="${C.redDeep}"/>
      </radialGradient>
    </defs>
    ${hatch('hA', 1024, 1024)}
    ${rays(512, 430, 1100, 30, C.cream, 0.05)}
    <circle cx="512" cy="440" r="372" fill="url(#sun)"/>
    ${rays(512, 440, 372, 22, '#FFFFFF', 0.06, 0.05)}
    <circle cx="512" cy="440" r="372" fill="none" stroke="${C.ink}" stroke-width="16"/>`,
  fg: () => `
    <defs>
      <radialGradient id="vig" cx="50%" cy="45%" r="75%">
        <stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/>
      </radialGradient>
    </defs>
    <g transform="translate(98 168) scale(3.6)">${hero()}</g>
    <rect width="1024" height="1024" fill="url(#vig)"/>
    ${star(842, 178, 70)}
    ${sparkle(176, 206, 34)}
    ${sparkle(900, 360, 22)}`,
  adaptiveBg: () => `
    <defs><radialGradient id="sunBg" cx="45%" cy="40%" r="65%">
      <stop offset="0" stop-color="${C.redHot}"/><stop offset=".6" stop-color="${C.red}"/><stop offset="1" stop-color="${C.redDeep}"/>
    </radialGradient></defs>
    <rect width="1024" height="1024" fill="url(#sunBg)"/>
    ${rays(512, 470, 1100, 26, '#FFFFFF', 0.07)}`,
  adaptiveFg: () => `<g transform="translate(${512 - 115 * 2.3} ${300 - 5 * 2.3}) scale(2.3)">${hero()}</g>`,
};

/** B. An RPG rank crest: gold shield, barbell, level-up chevrons. */
const SHIELD = 'M512 92 L842 190 Q846 560 764 724 Q682 870 512 944 Q342 870 260 724 Q178 560 182 190 Z';
const chevron = (y, fill) =>
  `<path d="M352 ${y + 70} L512 ${y} L672 ${y + 70} L672 ${y + 122} L512 ${y + 52} L352 ${y + 122} Z" fill="${fill}" stroke="${C.ink}" stroke-width="12" stroke-linejoin="round"/>`;
const iconCrest = {
  label: 'B · Crest',
  bg: () => `
    <defs>
      <radialGradient id="glowB" cx="50%" cy="48%" r="55%">
        <stop offset="0" stop-color="${C.red}" stop-opacity=".55"/><stop offset="1" stop-color="${C.red}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    ${hatch('hB', 1024, 1024)}
    <rect width="1024" height="1024" fill="url(#glowB)"/>
    ${rays(512, 500, 1100, 30, C.cream, 0.04)}`,
  fg: () => `
    <defs>
      <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${C.goldLight}"/><stop offset=".45" stop-color="${C.gold}"/><stop offset="1" stop-color="${C.goldDeep}"/>
      </linearGradient>
      <linearGradient id="field" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${C.redHot}"/><stop offset="1" stop-color="${C.redDeep}"/>
      </linearGradient>
      <clipPath id="inner"><path d="${SHIELD}" transform="translate(512 520) scale(.84) translate(-512 -520)"/></clipPath>
    </defs>
    <path d="${SHIELD}" transform="translate(14 18)" fill="${C.ink}"/>
    <path d="${SHIELD}" fill="url(#gold)" stroke="${C.ink}" stroke-width="16" stroke-linejoin="round"/>
    <path d="${SHIELD}" transform="translate(512 520) scale(.84) translate(-512 -520)" fill="url(#field)" stroke="${C.ink}" stroke-width="12" stroke-linejoin="round"/>
    <g clip-path="url(#inner)">
      ${rays(512, 400, 700, 18, '#FFFFFF', 0.07)}
      <path d="M0 0 L512 0 L512 1024 L0 1024 Z" fill="#FFFFFF" opacity=".06"/>
    </g>
    ${barbell(512, 410, 0.74)}
    ${chevron(560, 'url(#gold)')}
    ${chevron(668, 'url(#gold)')}
    ${star(512, 160, 62)}`,
};

/** C. The day streak: a flame rising behind a barbell. */
const FLAME = 'M512 96 C552 206 650 262 704 360 C780 494 774 640 706 738 C652 816 584 852 512 852 C440 852 372 816 318 738 C252 642 260 508 326 410 C348 476 380 504 424 516 C400 420 432 292 512 96 Z';
const iconFlame = {
  label: 'C · Streak flame',
  bg: () => `
    <defs>
      <radialGradient id="glowC" cx="50%" cy="62%" r="55%">
        <stop offset="0" stop-color="#F0592A" stop-opacity=".6"/><stop offset=".6" stop-color="${C.red}" stop-opacity=".25"/><stop offset="1" stop-color="${C.red}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    ${hatch('hC', 1024, 1024)}
    <rect width="1024" height="1024" fill="url(#glowC)"/>
    ${rays(512, 600, 1100, 30, C.cream, 0.05)}
    ${halftone(0, 700, 1024, 330, 30, 512, 1024, 620, C.red, 9)}`,
  fg: () => `
    <defs>
      <linearGradient id="fo" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color="${C.red}"/><stop offset=".5" stop-color="#F0592A"/><stop offset="1" stop-color="${C.gold}"/>
      </linearGradient>
      <linearGradient id="fi" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color="${C.goldLight}"/><stop offset="1" stop-color="#FFF6DC"/>
      </linearGradient>
    </defs>
    <path d="${FLAME}" transform="translate(12 16)" fill="${C.ink}"/>
    <path d="${FLAME}" fill="url(#fo)" stroke="${C.ink}" stroke-width="16" stroke-linejoin="round"/>
    <path d="M512 420 C562 500 628 560 628 660 C628 752 574 806 512 806 C450 806 396 752 396 660 C396 598 432 562 466 522 C478 574 500 596 522 604 C508 544 498 480 512 420 Z" fill="url(#fi)"/>
    ${barbell(512, 650, 0.86)}
    ${sparkle(206, 236, 36)}
    ${sparkle(830, 210, 26)}
    ${sparkle(866, 470, 18)}`,
};

export const ICONS = { hero: iconHero, crest: iconCrest, flame: iconFlame };

export const iconSvg = (name) => svg(1024, 1024, ICONS[name].bg() + ICONS[name].fg());

/** White silhouette of some art, for Android themed (monochrome) icons. */
const silhouette = (art) => `
  <defs><filter id="w"><feFlood flood-color="#FFFFFF"/><feComposite in2="SourceAlpha" operator="in"/></filter></defs>
  <g filter="url(#w)">${art}</g>`;

/** Android adaptive icon layers. The important parts stay inside the middle ~61%. */
export function adaptiveLayers(name) {
  const icon = ICONS[name];
  const fg = icon.adaptiveFg ? icon.adaptiveFg() : `<g transform="translate(512 512) scale(.6) translate(-512 -512)">${icon.fg()}</g>`;
  // White shape with the barbell cut out (Android only uses the alpha of this layer).
  const knockout = (shape, cut) => `
    <defs><mask id="ko" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
      <rect width="1024" height="1024" fill="#FFFFFF"/>${cut}</mask></defs>
    <g transform="translate(512 512) scale(.6) translate(-512 -512)"><path d="${shape}" fill="#FFFFFF" mask="url(#ko)"/></g>`;
  const mono =
    name === 'hero'
      ? silhouette(icon.adaptiveFg())
      : name === 'crest'
        ? knockout(SHIELD, barbell(512, 410, 0.74, '#000000', '#000000', 28))
        : knockout(FLAME, barbell(512, 650, 0.86, '#000000', '#000000', 70)) +
          `<g transform="translate(512 512) scale(.6) translate(-512 -512)">${barbell(512, 650, 0.86, '#FFFFFF', null)}</g>`;
  return {
    background: svg(1024, 1024, icon.adaptiveBg ? icon.adaptiveBg() : icon.bg()),
    foreground: svg(1024, 1024, fg),
    monochrome: svg(1024, 1024, mono),
  };
}

// ——— feature graphic 1024 × 500 ———

const card = (x, y, w, h, rot, inner) => `
  <g transform="translate(${x} ${y}) rotate(${rot})">
    <rect x="7" y="7" width="${w}" height="${h}" rx="12" fill="${C.ink}"/>
    <rect width="${w}" height="${h}" rx="12" fill="${C.cream}" stroke="${C.ink}" stroke-width="3.5"/>
    ${inner}
  </g>`;

function chip(x, y, text) {
  const w = Math.round(text.length * 10.6 + 34);
  return {
    w,
    svg: `<g transform="translate(${x} ${y})">
      <rect width="${w}" height="40" rx="20" fill="#232327" stroke="#45454B" stroke-width="2"/>
      <text x="${w / 2}" y="27" text-anchor="middle" font-family="Inter" font-weight="600" font-size="19" fill="${C.cream}">${text}</text>
    </g>`,
  };
}

export function featureGraphic() {
  const heroScale = 1.72;
  const hx = 775 - 115 * heroScale;
  const hy = 500 - 262 * heroScale;
  let chipsSvg = '';
  let cx = 58;
  for (const t of ['32 programs', 'Strength levels', 'Food diary']) {
    const c = chip(cx, 392, t);
    chipsSvg += c.svg;
    cx += c.w + 12;
  }
  const burst = `<g transform="translate(578 84) rotate(-10)">
      ${star(0, 0, 74, 0.72, 14, C.gold, C.ink, 4)}
      <text x="0" y="-6" text-anchor="middle" font-family="Oswald" font-weight="700" font-size="25" fill="${C.ink}">LEVEL</text>
      <text x="0" y="27" text-anchor="middle" font-family="Oswald" font-weight="700" font-size="32" fill="${C.ink}">UP!</text>
    </g>`;
  return svg(
    1024,
    500,
    `
    <defs>
      <radialGradient id="fgGlow" cx="76%" cy="46%" r="52%">
        <stop offset="0" stop-color="${C.redHot}" stop-opacity=".85"/><stop offset=".45" stop-color="${C.red}" stop-opacity=".45"/><stop offset="1" stop-color="${C.red}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="fgFade" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${C.night}" stop-opacity=".92"/><stop offset=".42" stop-color="${C.night}" stop-opacity=".6"/><stop offset=".6" stop-color="${C.night}" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="bar" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${C.goldDeep}"/><stop offset="1" stop-color="${C.gold}"/>
      </linearGradient>
    </defs>
    ${hatch('hF', 1024, 500)}
    <rect width="1024" height="500" fill="url(#fgGlow)"/>
    ${rays(780, 210, 900, 34, C.cream, 0.06)}
    ${halftone(560, 330, 470, 180, 18, 1024, 500, 380, C.ink, 7)}
    <rect width="1024" height="500" fill="url(#fgFade)"/>
    <g transform="translate(${hx.toFixed(1)} ${hy.toFixed(1)}) scale(${heroScale})">${hero()}</g>
    ${burst}
    ${card(
      828,
      18,
      184,
      92,
      3,
      `<text x="16" y="28" font-family="Inter" font-weight="600" font-size="14" letter-spacing="1.5" fill="${C.paperMuted}">BENCH PRESS</text>
       <text x="16" y="60" font-family="Oswald" font-weight="700" font-size="26" fill="${C.ink}">INTERMEDIATE</text>
       <rect x="16" y="70" width="152" height="10" rx="5" fill="${C.track}"/>
       <rect x="16" y="70" width="108" height="10" rx="5" fill="url(#bar)"/>`,
    )}
    ${card(
      858,
      330,
      150,
      104,
      -4,
      `<g transform="translate(14 14) scale(1.05)">${flame('fl')}</g>
       <text x="62" y="58" font-family="Oswald" font-weight="700" font-size="46" fill="${C.ink}">12</text>
       <text x="16" y="88" font-family="Inter" font-weight="600" font-size="14" letter-spacing="1.5" fill="${C.paperMuted}">DAY STREAK</text>`,
    )}
    <text x="60" y="92" font-family="Oswald" font-weight="700" font-size="22" letter-spacing="5" fill="${C.red}">WORKOUT PLANNER · TRACKER</text>
    <text x="56" y="196" font-family="Oswald" font-weight="700" font-size="108" letter-spacing="2" fill="${C.cream}">GYMPLAN</text>
    <text x="56" y="300" font-family="Oswald" font-weight="700" font-size="108" letter-spacing="2" fill="${C.red}" stroke="${C.ink}" stroke-width="2">AI</text>
    <text x="60" y="352" font-family="Inter" font-weight="600" font-size="25" fill="${C.muted}">Lift. Level up. Keep the streak.</text>
    ${chipsSvg}`,
  );
}

/** Splash: the chosen icon in a rounded square. */
export const splashSvg = (name) =>
  svg(1024, 1024, `<clipPath id="sc"><rect width="1024" height="1024" rx="220"/></clipPath><g clip-path="url(#sc)">${ICONS[name].bg()}${ICONS[name].fg()}</g>`);
