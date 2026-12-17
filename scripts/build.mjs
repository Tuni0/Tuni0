// Draws every card of the profile as an animated SVG, in a dark and a light version.
// No dependencies: node scripts/build.mjs   (data comes from scripts/fetch.mjs)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => JSON.parse(readFileSync(new URL(p, root)));
const cfg = read('profile.config.json');
const portrait = read('assets/portrait.json');
const icons = read('assets/icons.json');
const widths = {}; // monospace: every letter is 0.6em wide
if (!existsSync(new URL('data/github.json', root))) {
  console.error('data/github.json is missing: run scripts/fetch.mjs first (needs GITHUB_TOKEN).');
  process.exit(1);
}
const data = read('data/github.json');
mkdirSync(new URL('cards/', root), { recursive: true });

// ---------- fonts: embedded, so the cards look the same on every computer ----------
const font64 = (f) => readFileSync(new URL(`assets/fonts/${f}.woff2`, root)).toString('base64');
const FACES = {
  display: [],
  mono: [[400, 'mono-400'], [700, 'mono-700']],
};
const fontCss = (families) => families.flatMap((fam) => FACES[fam].map(([w, f]) =>
  `@font-face{font-family:'${fam === 'display' ? 'SG' : 'JBM'}';font-weight:${w};src:url(data:font/woff2;base64,${font64(f)}) format('woff2')}`)).join('');
const DISPLAY = "'JBM', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const MONO = "'JBM', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

// ---------- look ----------
const T = 12; // seconds in one build → hold → clear cycle
const W = 900;
const THEMES = {
  // Neutrals are GitHub's own colours so the cards sit on the page; green phosphor is the accent.
  dark: {
    name: 'dark', page: '#0d1117', text: '#e6edf3', muted: '#9198a1', border: '#3d444d', tileOp: '.04',
    accent: '#39d353', accent2: '#26a641', glow: '#39d353', shine: ['#d2ffdc', '#39d353', '#1f8a3c'], onAccent: '#04140a',
    levels: ['#151b23', '#0e4429', '#006d32', '#26a641', '#39d353', '#7ee787'],
    face: ['#151b23', '#0b2e17', '#11522a', '#1f8a3c', '#39d353', '#a6f5b6'],
    langs: ['#7ee787', '#39d353', '#26a641', '#c6f6d0', '#006d32', '#5a6b60'],
  },
  light: {
    name: 'light', page: '#ffffff', text: '#1f2328', muted: '#59636e', border: '#d1d9e0', tileOp: '.035',
    accent: '#1a7f37', accent2: '#116329', glow: '#4ac26b', shine: ['#0a3d1b', '#1a7f37', '#4ac26b'], onAccent: '#ffffff',
    levels: ['#eff2f5', '#aceebb', '#4ac26b', '#2da44e', '#116329', '#0a3d1b'],
    face: ['#eff2f5', '#0a3d1b', '#116329', '#2da44e', '#4ac26b', '#aceebb'],
    langs: ['#116329', '#2da44e', '#4ac26b', '#0a3d1b', '#aceebb', '#8c959f'],
  },
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r2 = (n) => Math.round(n * 100) / 100;
let seed = 1;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const hash7 = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(16).padStart(8, '0').slice(0, 7); };
const d = (s) => `animation-delay:${r2(s)}s`;
const shade = (hex, f) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');

// Shared CSS: every animated element uses one of these cycles plus its own delay.
const baseCss = (t, extra = '') => `
  text { font-family: ${MONO}; }
  .disp { font-family: ${DISPLAY}; }
  .a { animation-duration: ${T}s; animation-iteration-count: infinite; animation-fill-mode: both; animation-timing-function: cubic-bezier(.2,.8,.2,1); }
  .in { animation-name: in; }
  .up { animation-name: up; }
  .drop { animation-name: drop; transform-box: fill-box; }
  .flip { animation-name: flip; transform-box: fill-box; transform-origin: center; }
  .grow { animation-name: grow; transform-box: fill-box; transform-origin: 50% 100%; }
  .draw { animation-name: draw; stroke-dasharray: 1; }
  .flash { animation-name: flash; animation-timing-function: linear; opacity: 0; }
  .glow { animation-name: glow; }
  .pulse { animation: pulse 6s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
  @keyframes in { 0% { opacity: 0 } 5% { opacity: 1 } 86% { opacity: 1 } 94%, 100% { opacity: 0 } }
  @keyframes up { 0% { opacity: 0; transform: translateY(14px) } 6% { opacity: 1; transform: none } 86% { opacity: 1; transform: none } 94%, 100% { opacity: 0; transform: translateY(-6px) } }
  @keyframes drop { 0% { opacity: 0; transform: translateY(-40px) } 5% { opacity: 1; transform: none } 86% { opacity: 1; transform: none } 94%, 100% { opacity: 0 } }
  @keyframes flip { 0% { opacity: 0; transform: perspective(200px) rotateY(90deg) } 6% { opacity: 1; transform: none } 86% { opacity: 1; transform: none } 94%, 100% { opacity: 0; transform: scale(.6) } }
  @keyframes grow { 0% { transform: scaleY(0) } 7% { transform: scaleY(1) } 86% { transform: scaleY(1) } 95%, 100% { transform: scaleY(0) } }
  @keyframes draw { 0% { stroke-dashoffset: 1 } 22% { stroke-dashoffset: 0 } 86% { stroke-dashoffset: 0 } 94%, 100% { stroke-dashoffset: 1 } }
  @keyframes flash { 0% { opacity: 0 } .01% { opacity: 1 } .7% { opacity: 1 } .71%, 100% { opacity: 0 } }
  @keyframes glow { 0%, 2% { opacity: 0 } 5% { opacity: 1 } 86% { opacity: 1 } 94%, 100% { opacity: 0 } }
  @keyframes pulse { 0%, 100% { opacity: .55; transform: scale(1) } 50% { opacity: .9; transform: scale(1.08) } }
  ${extra}
  @media (prefers-reduced-motion: reduce) { .a, .pulse, .fly { animation: none !important; } .flash { opacity: 0; } }
`;

// No background of its own: the card is transparent and uses GitHub's page colour.
// Small cards (projects, links) get a hairline outline like GitHub's own pinned repos.
const shell = (t, w, h, frame) => frame ? `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="12" fill="${t.text}" fill-opacity="${t.tileOp}" stroke="${t.border}"/>` : '';

const svg = (t, h, body, title, { fonts = ['mono'], css = '', w = W, defs = '', frame = false } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>${fontCss(fonts)}${baseCss(t, css)}</style>
${shell(t, w, h, frame)}${defs}
${body}
</svg>`;

const label = (t, name, cmd, x = 36, y = 42) => `<rect x="${x}" y="${y - 9}" width="9" height="9" rx="1.5" fill="${t.accent}"/>
<text x="${x + 18}" y="${y}" font-size="14" font-weight="700" fill="${t.text}">${esc(name)}</text>
<text x="${x + 18 + name.length * 8.4 + 12}" y="${y}" font-size="13" fill="${t.muted}">${esc(cmd)}</text>`;

// ---------- 1. hero ----------
function hero(t) {
  seed = 11;
  const H = 440;
  let out = '';
  // breathing glow behind the portrait
  out += `<circle class="pulse" cx="205" cy="232" r="190" fill="url(#halo)"/>`;
  // portrait: 1,600 squares fly in from all over the card and settle into a face
  const N = portrait.length, P = r2(336 / N), S = r2(P * 0.84), px = 38, py = 64;
  portrait.forEach((row, y) => [...row].forEach((c, x) => {
    const v = +c;
    if (!v) { out += `<rect x="${r2(px + x * P)}" y="${r2(py + y * P)}" width="${S}" height="${S}" rx="${r2(S / 5)}" fill="${t.face[0]}" opacity=".45"/>`; return; }
    const dx = Math.round((rand() - 0.5) * 760), dy = Math.round((rand() - 0.5) * 520), rot = Math.round((rand() - 0.5) * 360);
    const delay = r2(0.05 + rand() * 0.55 + (y / N) * 0.5);
    out += `<rect class="fly" style="--x:${dx}px;--y:${dy}px;--r:${rot}deg;animation-delay:${delay}s" x="${r2(px + x * P)}" y="${r2(py + y * P)}" width="${S}" height="${S}" rx="${r2(S / 5)}" fill="${t.face[v]}"/>`;
  }));
  // a scanline passes over the finished face
  out += `<rect class="a scan" x="${px - 6}" y="${py}" width="${N * P + 12}" height="3" rx="1.5" fill="${t.accent}" opacity="0"/>`;

  // top bar
  out += `<text class="a in" x="388" y="64" font-size="14" fill="${t.muted}"><tspan fill="${t.accent}">${esc(cfg.login.toLowerCase())}@github</tspan>:<tspan fill="${t.text}">~</tspan>$ whoami</text>`;

  // name: every letter scrambles through random glyphs, then locks in, with a light sweep across it
  const glyphs = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789#$%&@';
  const one = cfg.nameLines.length === 1;
  const sizes = one ? 104 : 80, lh = 88, nx = 382, y0 = one ? 196 : 160;
  cfg.nameLines.forEach((line, li) => {
    let x = nx;
    const y = y0 + li * lh;
    [...line.toUpperCase()].forEach((ch, ci) => {
      const adv = (widths[ch] ?? 0.6);
      const base = 0.5 + li * 0.35 + ci * 0.09;
      for (let k = 0; k < 4; k++) {
        const g = glyphs[Math.floor(rand() * glyphs.length)];
        out += `<text class="a flash disp" style="${d(base + k * 0.085)}" x="${r2(x)}" y="${y}" font-size="${sizes}" font-weight="700" fill="${t.accent}" opacity="0">${esc(g)}</text>`;
      }
      out += `<text class="a in disp" style="${d(base + 0.34)}" x="${r2(x)}" y="${y}" font-size="${sizes}" font-weight="700" fill="url(#nameFill)" letter-spacing="-2">${esc(ch)}</text>`;
      x += adv * sizes;
    });
    if (li === cfg.nameLines.length - 1) out += `<rect class="a blink" style="${d(1.4)}" x="${r2(x + 6)}" y="${y - sizes * 0.72}" width="${r2(sizes * 0.36)}" height="${r2(sizes * 0.74)}" fill="${t.accent}"/>`;
  });

  // role + typed tagline with a caret
  const tY = y0 + (cfg.nameLines.length - 1) * lh + (one ? 58 : 62);
  out += `<text class="a up disp" style="${d(1.9)}" x="${nx}" y="${tY}" font-size="22" font-weight="500" fill="${t.text}">${esc(cfg.role)}</text>`;
  const tag = cfg.tagline.length > 52 ? cfg.tagline.replace(/^.*? who /, '') : cfg.tagline;
  const tagW = tag.length * 8.43;
  out += `<g clip-path="url(#typeClip)"><text x="${nx}" y="${tY + 30}" font-size="14" fill="${t.muted}">${esc(tag)}</text></g>`;
  out += `<rect class="a caret" x="${nx}" y="${tY + 18}" width="8" height="16" fill="${t.accent}"/>`;

  // chips
  let cx = nx;
  const chips = [...cfg.chips, `${data.contributions} contributions this year`];
  const cy = tY + 62;
  chips.forEach((c, i) => {
    const w = c.length * 7.3 + 30;
    if (cx + w > W - 30) return;
    out += `<g class="a up" style="${d(3 + i * 0.18)}"><rect x="${cx}" y="${cy}" width="${r2(w)}" height="30" rx="15" fill="${t.text}" fill-opacity="${t.tileOp}" stroke="${t.border}"/>`;
    out += `<rect x="${cx + 13}" y="${cy + 12}" width="6" height="6" rx="1" fill="${t.accent}"/><text x="${cx + 26}" y="${cy + 19.5}" font-size="12" fill="${t.text}">${esc(c)}</text></g>`;
    cx += w + 10;
  });

  const defs = `<defs>
<radialGradient id="halo"><stop offset="0" stop-color="${t.glow}" stop-opacity="${t.name === 'dark' ? '.22' : '.28'}"/><stop offset="1" stop-color="${t.glow}" stop-opacity="0"/></radialGradient>
<linearGradient id="nameFill" gradientUnits="userSpaceOnUse" x1="380" y1="0" x2="860" y2="0">
<stop offset="0" stop-color="${t.shine[1]}"/><stop offset=".45" stop-color="${t.shine[2]}"/>
<stop offset=".5" stop-color="${t.shine[0]}"><animate attributeName="offset" values="-0.2;1.2;1.2" keyTimes="0;.25;1" dur="${T}s" begin="2.6s" repeatCount="indefinite"/></stop>
<stop offset=".55" stop-color="${t.shine[2]}"/><stop offset="1" stop-color="${t.shine[1]}"/></linearGradient>
<pattern id="crt" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.3" fill="${t.name === 'dark' ? '#000' : '#0a3d1b'}" opacity="${t.name === 'dark' ? '.12' : '.04'}"/></pattern>
<clipPath id="typeClip"><rect class="a type" x="${nx}" y="${tY + 14}" width="${r2(tagW + 4)}" height="24"/></clipPath>
</defs>`;
  const css = `
  .fly { animation: fly ${T}s cubic-bezier(.16,.84,.24,1) infinite both; transform-box: fill-box; transform-origin: center; }
  @keyframes fly { 0% { opacity: 0; transform: translate(var(--x), var(--y)) rotate(var(--r)) scale(.3) } 9% { opacity: 1; transform: none } 86% { opacity: 1; transform: none } 95%, 100% { opacity: 0; transform: translate(0, 24px) } }
  .blink { animation-name: blink; animation-timing-function: steps(1); }
  @keyframes blink { 0%, 4% { opacity: 0 } 5%, 9%, 17%, 25%, 33%, 41%, 49%, 57%, 65%, 73%, 81% { opacity: 1 } 13%, 21%, 29%, 37%, 45%, 53%, 61%, 69%, 77%, 85%, 100% { opacity: 0 } }
  .scan { animation-name: scan; }
  @keyframes scan { 0%, 15% { opacity: 0; transform: translateY(0) } 16% { opacity: .9 } 27% { opacity: .9; transform: translateY(${N * P}px) } 28%, 100% { opacity: 0; transform: translateY(${N * P}px) } }
  .type { animation-name: type; animation-timing-function: steps(${tag.length}); transform-box: fill-box; transform-origin: left; }
  @keyframes type { 0%, 19% { transform: scaleX(0) } 33% { transform: scaleX(1) } 86% { transform: scaleX(1) } 94%, 100% { transform: scaleX(0) } }
  .caret { animation-name: caret; animation-timing-function: linear; }
  @keyframes caret { 0%, 19% { opacity: 0; transform: translateX(0) } 19.1% { opacity: 1 } 33% { transform: translateX(${r2(tagW + 4)}px) } 36%, 40%, 44%, 48%, 52%, 56%, 60%, 64%, 68%, 72%, 76%, 80%, 84% { opacity: 1 } 38%, 42%, 46%, 50%, 54%, 58%, 62%, 66%, 70%, 74%, 78%, 82%, 86%, 100% { opacity: 0; transform: translateX(${r2(tagW + 4)}px) } }
  @media (prefers-reduced-motion: reduce) { .type { transform: none } .caret, .scan { display: none } }`;
  out += `<rect x="${px - 4}" y="${py - 4}" width="${N * P + 8}" height="${N * P + 8}" fill="url(#crt)" pointer-events="none"/>`;
  return svg(t, H, out, `${cfg.nameLines.join(' ')} — ${cfg.role}: ${cfg.tagline}`, { fonts: ['display', 'mono'], css, defs });
}

// ---------- 2. about: git log --graph ----------
function about(t) {
  const rows = cfg.about, top = 86, gap = 36;
  let out = label(t, 'about', 'git log --graph --oneline');
  out += `<line class="a draw" x1="50" y1="${top + 4}" x2="50" y2="${top + (rows.length - 1) * gap - 5}" pathLength="1" stroke="${t.accent}" stroke-width="2.5"/>`;
  rows.forEach((r, i) => {
    const y = top + i * gap, dl = 0.25 + i * 0.3;
    out += `<g class="a up" style="${d(dl)}">`;
    out += r.head
      ? `<rect x="43" y="${y - 12}" width="14" height="14" rx="2" fill="none" stroke="${t.accent}" stroke-width="2.5"/>`
      : `<rect x="44" y="${y - 11}" width="12" height="12" rx="2" fill="${t.accent}"/>`;
    let x = 76;
    out += `<text x="${x}" y="${y}" font-size="13" fill="${t.muted}">${hash7(r.msg + (r.head ? '' : i))}</text>`;
    x += 74;
    if (r.head) { out += `<text x="${x}" y="${y}" font-size="13" font-weight="700" fill="${t.accent}">(HEAD → main)</text>`; x += 122; }
    out += `<text x="${x}" y="${y}" font-size="13.5" font-weight="700" fill="${t.text}">${esc(r.msg)}</text>`;
    out += `<text x="${W - 36}" y="${y}" font-size="12" text-anchor="end" fill="${t.muted}">${esc(r.when)}</text></g>`;
  });
  return svg(t, top + rows.length * gap + 12, out, 'About: ' + rows.map((r) => r.msg).join('; '));
}

// ---------- 3. stack ----------
function luminance(hex) {
  const n = parseInt(hex, 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// Brands without a logo in the icon set get a monogram tile instead.
const MONO_TILES = { aws: ['AWS', 'AWS'], sqlserver: ['SQL', 'SQL Server'], matplotlib: ['plt', 'Matplotlib'], seaborn: ['sns', 'Seaborn'], matlab: ['M', 'MATLAB'], csharp: ['C#', 'C#'], firebird: ['FB', 'Firebird'] };
function stack(t) {
  const groups = Array.isArray(cfg.stack) ? { stack: cfg.stack } : cfg.stack;
  const total = Object.values(groups).flat().length;
  let out = label(t, 'stack', `ls ~/stack | wc -l  →  ${total}`);
  const tw = 60, th = 72, gap = 7, x0 = 36 + 150, y0 = 66, rowGap = 14;
  const perRow = Math.floor((W - 36 - x0 + gap) / (tw + gap));
  let y = y0, n = 0;
  for (const [name, keys] of Object.entries(groups)) {
    out += `<text class="a in" style="${d(0.1 + n * 0.05)}" x="36" y="${y + th / 2 + 4}" font-size="12" fill="${t.muted}"><tspan fill="${t.accent}">./</tspan>${esc(name)}</text>`;
    keys.forEach((k, i) => {
      const x = x0 + (i % perRow) * (tw + gap), yy = y + Math.floor(i / perRow) * (th + gap);
      const ic = icons[k], mono = MONO_TILES[k];
      const title = mono ? mono[1] : ic ? ic.title : k;
      out += `<g class="a flip" style="${d(0.1 + n++ * 0.05)}"><rect x="${x}" y="${yy}" width="${tw}" height="${th}" rx="10" fill="${t.text}" fill-opacity="${t.tileOp}" stroke="${t.border}"/>`;
      if (mono || !ic) out += `<text x="${x + tw / 2}" y="${yy + 36}" font-size="${(mono ? mono[0] : k).length > 2 ? 14 : 18}" font-weight="700" text-anchor="middle" fill="${t.accent}">${esc(mono ? mono[0] : k.slice(0, 3))}</text>`;
      else {
        const col = contrast(ic.hex, t.page.slice(1)) >= 2.2 ? '#' + ic.hex : t.text;
        out += `<svg x="${x + tw / 2 - 12}" y="${yy + 14}" width="24" height="24" viewBox="0 0 24 24"><path d="${ic.path}" fill="${col}"/></svg>`;
      }
      const short = title.replace('Tailwind CSS', 'Tailwind').replace('scikit-learn', 'sklearn').replace('shadcn/ui', 'shadcn').replace('Material UI', 'MUI').replace('Google Cloud', 'GCP');
      out += `<text x="${x + tw / 2}" y="${yy + 60}" font-size="${short.length > 9 ? 8.5 : 10}" text-anchor="middle" fill="${t.text}">${esc(short.length > 11 ? short.split(/[ .]/)[0] : short)}</text></g>`;
    });
    y += Math.ceil(keys.length / perRow) * (th + gap) - gap + rowGap;
    out += `<line x1="36" y1="${y - rowGap / 2}" x2="${W - 36}" y2="${y - rowGap / 2}" stroke="${t.border}" stroke-opacity=".5"/>`;
  }
  return svg(t, y + 6, out, 'Stack: ' + Object.entries(groups).map(([g, ks]) => `${g}: ${ks.map((k) => (MONO_TILES[k] || [0, icons[k]?.title || k])[1]).join(', ')}`).join('; '));
}

// ---------- 4. stats: odometer counters ----------
function stats(t) {
  const s = data.stats;
  const metrics = [['commits', s.commits], ['pull requests', s.prs], ['issues', s.issues], ['stars', s.stars], ['repos', s.repos]];
  let out = label(t, 'stats', 'git shortlog -s --since="1 year ago"');
  let css = '';
  const LH = 52, top = 78, colW = 828 / metrics.length;
  const keys = new Set();
  metrics.forEach(([name, v], i) => {
    const digits = String(v).split('');
    const cw = 30, cx0 = 36 + i * colW + colW / 2 - (digits.length * cw) / 2;
    out += `<rect x="${36 + i * colW + 8}" y="${top - 8}" width="${colW - 16}" height="118" rx="14" fill="${t.text}" fill-opacity="${t.tileOp}" stroke="${t.border}"/>`;
    digits.forEach((dg, j) => {
      const n = +dg + 10 * (2 + j); // spin a couple of full turns, more for later digits
      const key = `r${n}`;
      if (!keys.has(key)) { keys.add(key); css += `@keyframes ${key}{0%{transform:translateY(0)}14%{transform:translateY(-${n * LH}px)}86%{transform:translateY(-${n * LH}px)}95%,100%{transform:translateY(0)}}`; }
      let col = '';
      for (let k = 0; k <= n; k++) col += `<text x="${r2(cx0 + j * cw + cw / 2)}" y="${top + 44 + k * LH}" font-size="46" font-weight="700" text-anchor="middle" class="disp" fill="${k === n ? t.text : t.muted}">${k % 10}</text>`;
      out += `<g clip-path="url(#win)"><g class="a" style="animation-name:${key};${d(0.2 + i * 0.15)};animation-timing-function:cubic-bezier(.2,.9,.25,1)">${col}</g></g>`;
    });
    out += `<text x="${r2(36 + i * colW + colW / 2)}" y="${top + 90}" font-size="12" text-anchor="middle" fill="${t.muted}">${name}</text>`;
  });
  const defs = `<defs><clipPath id="win"><rect x="0" y="${top}" width="${W}" height="${LH}"/></clipPath></defs>`;
  return svg(t, top + 136, out, metrics.map(([n, v]) => `${v} ${n}`).join(', '), { fonts: ['display', 'mono'], css: css + ' @media (prefers-reduced-motion: reduce){g.a{transform:translateY(0)}}', defs });
}

// ---------- 5. languages ----------
function languages(t) {
  const entries = Object.entries(data.languages).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((s, e) => s + e[1], 0) || 1;
  const top = entries.slice(0, 5).map(([n, b]) => [n, (b / total) * 100]);
  const rest = 100 - top.reduce((s, e) => s + e[1], 0);
  if (rest > 0.5) top.push(['Other', rest]);
  const cells = top.map(([n, p]) => [n, Math.floor(p), p - Math.floor(p)]);
  const left = 100 - cells.reduce((s, c) => s + c[1], 0);
  [...cells].sort((a, b) => b[2] - a[2]).slice(0, left).forEach((c) => c[1]++);
  let out = label(t, 'languages', '1 square = 1% of my code');
  const P = 22, S = 19, x0 = 36, y0 = 66;
  let i = 0;
  cells.forEach(([, n], li) => { for (let k = 0; k < n; k++, i++) {
    const x = i % 10, y = Math.floor(i / 10);
    out += `<rect x="${x0 + x * P}" y="${y0 + y * P}" width="${S}" height="${S}" rx="4" fill="${t.levels[0]}"/>`;
    out += `<rect class="a flip" style="${d(0.1 + i * 0.02)}" x="${x0 + x * P}" y="${y0 + y * P}" width="${S}" height="${S}" rx="4" fill="${t.langs[li]}"/>`;
  } });
  cells.forEach(([name, n], li) => {
    const y = y0 + 8 + li * 35;
    out += `<g class="a up" style="${d(0.3 + li * 0.25)}"><rect x="300" y="${y}" width="14" height="14" rx="3" fill="${t.langs[li]}"/>`;
    out += `<text x="326" y="${y + 12}" font-size="15" font-weight="700" fill="${t.text}">${esc(name)}</text>`;
    out += `<rect x="480" y="${y + 3}" width="300" height="8" rx="4" fill="${t.levels[0]}"/>`;
    out += `<rect class="a grow" style="${d(0.5 + li * 0.25)};transform-origin:0 50%;animation-name:widen" x="480" y="${y + 3}" width="${r2(Math.max(3, n * 3))}" height="8" rx="4" fill="${t.langs[li]}"/>`;
    out += `<text x="${W - 36}" y="${y + 12}" font-size="14" text-anchor="end" fill="${t.muted}">${n}%</text></g>`;
  });
  const css = `@keyframes widen { 0% { transform: scaleX(0) } 8% { transform: scaleX(1) } 86% { transform: scaleX(1) } 95%, 100% { transform: scaleX(0) } }`;
  return svg(t, y0 + 10 * P + 28, out, 'Languages: ' + cells.map(([n, p]) => `${n} ${p}%`).join(', '), { css });
}

// ---------- 6. the year as a city ----------
function streaks(days) {
  let best = { len: 0, start: -1 }, run = 0;
  days.forEach((dd, i) => { if (dd.count > 0) { run++; if (run > best.len) best = { len: run, start: i - run + 1 }; } else run = 0; });
  let cur = 0;
  for (let i = days.length - 1; i >= 0; i--) { if (days[i].count > 0) cur++; else if (i === days.length - 1) continue; else break; }
  return { best, cur };
}
function city(t) {
  const days = data.days;
  const { best, cur } = streaks(days);
  const H = 470;
  let out = label(t, 'year', `${data.contributions} contributions, one building per day`);
  const firstDow = new Date(days[0].date + 'T00:00:00Z').getUTCDay();
  // dimetric axes: weeks run right and slightly down, weekdays run left and down
  const ux = [12.2, 2.6], uy = [-7.6, 4.4], ox = 150, oy = 158;
  const maxC = Math.max(...days.map((x) => x.count), 1);
  const cells = days.map((dd, i) => {
    const k = i + firstDow, w = Math.floor(k / 7), wd = k % 7;
    return { ...dd, i, w, wd, depth: w * ux[1] + wd * uy[1] };
  }).sort((a, b) => a.depth - b.depth || a.w - b.w);
  const pt = (w, wd) => [ox + w * ux[0] + wd * uy[0], oy + w * ux[1] + wd * uy[1]];
  const inBest = (i) => best.len > 1 && i >= best.start && i < best.start + best.len;
  for (const c of cells) {
    const [x0, y0] = pt(c.w, c.wd), [x1, y1] = pt(c.w + 0.86, c.wd), [x2, y2] = pt(c.w + 0.86, c.wd + 0.86), [x3, y3] = pt(c.w, c.wd + 0.86);
    const h = c.count ? 6 + Math.sqrt(c.count / maxC) * 70 : 2;
    const base = c.count ? t.levels[Math.max(1, c.level)] : t.levels[0];
    const top = `${r2(x0)},${r2(y0 - h)} ${r2(x1)},${r2(y1 - h)} ${r2(x2)},${r2(y2 - h)} ${r2(x3)},${r2(y3 - h)}`;
    const left = `${r2(x3)},${r2(y3 - h)} ${r2(x2)},${r2(y2 - h)} ${r2(x2)},${r2(y2)} ${r2(x3)},${r2(y3)}`;
    const right = `${r2(x2)},${r2(y2 - h)} ${r2(x1)},${r2(y1 - h)} ${r2(x1)},${r2(y1)} ${r2(x2)},${r2(y2)}`;
    const dl = 0.15 + c.w * 0.035 + c.wd * 0.02;
    const shadeF = t.name === 'dark' ? [0.62, 0.42] : [0.82, 0.68];
    out += `<g class="a grow" style="${d(dl)}"><polygon points="${left}" fill="${shade(base, shadeF[0])}"/><polygon points="${right}" fill="${shade(base, shadeF[1])}"/><polygon points="${top}" fill="${base}"/>`;
    if (inBest(c.i)) out += `<polygon class="a glow" style="${d(2.2 + (c.i - best.start) * 0.09)}" points="${top}" fill="${t.shine[0]}" stroke="${t.accent}" stroke-width="1"/>`;
    out += `</g>`;
  }
  // numbers
  const fmt = (i) => new Date(days[i].date + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const range = (a, b) => { const [m1, d1] = fmt(a).split(' '), [m2, d2] = fmt(b).split(' '); return m1 === m2 ? `${m1} ${d1}–${d2}` : `${fmt(a)} – ${fmt(b)}`; };
  const bestDay = days.reduce((m, x, i) => (x.count > days[m].count ? i : m), 0);
  const facts = [
    [`${data.contributions}`, 'contributions'],
    [`${best.len}d`, best.len ? `longest streak (${range(best.start, best.start + best.len - 1)})` : 'longest streak'],
    [`${cur}d`, 'current streak'],
    [`${days[bestDay].count}`, `best day (${fmt(bestDay)})`],
  ];
  const factX = [36, 200, 480, 660];
  facts.forEach(([big, small], i) => {
    const x = factX[i], y = H - 64;
    out += `<g class="a up" style="${d(1.2 + i * 0.2)}"><text x="${x}" y="${y}" class="disp" font-size="30" font-weight="700" fill="${i === 1 ? t.accent : t.text}">${esc(big)}</text>`;
    out += `<text x="${x}" y="${y + 22}" font-size="11.5" fill="${t.muted}">${esc(small)}</text></g>`;
  });
  return svg(t, H, out, `${data.contributions} contributions in the last year, drawn as a 3D city. Longest streak ${best.len} days, current streak ${cur} days.`, { fonts: ['display', 'mono'] });
}

// ---------- 7. projects (each its own image so it can be a link) ----------
function project(t, p, idx) {
  const PW = 440, PH = 168;
  const info = data.repos[p.repo] || {};
  seed = 100 + idx * 31;
  let out = '';
  for (let i = 0; i < 24; i++) {
    const lvl = rand() < 0.3 ? 0 : 1 + Math.floor(rand() * 5);
    out += `<rect class="a flip" style="${d(i * 0.035)}" x="${26 + i * 16}" y="28" width="12" height="12" rx="2.5" fill="${t.levels[lvl]}"/>`;
  }
  out += `<text class="disp" x="26" y="86" font-size="24" font-weight="700" fill="${t.text}">${esc(p.title)}</text>`;
  out += `<text x="${PW - 26}" y="84" font-size="18" text-anchor="end" fill="${t.accent}">↗</text>`;
  out += `<text x="26" y="112" font-size="12.5" fill="${t.muted}">${esc(p.desc)}</text>`;
  out += `<rect x="26" y="134" width="9" height="9" rx="2" fill="${t.accent}"/><text x="42" y="143" font-size="12" fill="${t.text}">${esc(info.language || '—')}</text>`;
  out += `<text x="${PW - 26}" y="143" font-size="12" text-anchor="end" fill="${t.muted}">★ ${info.stars ?? 0}  ·  ${esc(p.repo)}</text>`;
  return svg(t, PH, out, `${p.title}: ${p.desc}`, { fonts: ['display', 'mono'], w: PW, frame: true });
}

const LINK_ICONS = {
  portfolio: 'M3 3h18v18H3zM3 9h18M9 21V9',
  github: 'M9 19c-4 1.5-4-2-6-2.5m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6 0C6.8 2.3 5.8 2.6 5.8 2.6a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4.4 9c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21',
  linkedin: 'M4 9h4v12H4zM6 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM12 9h4v2c.6-1.1 2-2.2 4-2.2 3.2 0 4 2 4 5V21h-4v-6c0-1.5-.3-2.8-2-2.8S16 13.5 16 15v6h-4z',
  email: 'M3 5h18v14H3zM3 6l9 7 9-7',
  instagram: 'M4 4h16v16H4zM12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM17 6.5h.01',
};
function linkBtn(t, l, i) {
  const BW = 214, BH = 58;
  const body = `<g class="a up" style="${d(i * 0.15)}"><rect x="14" y="15" width="28" height="28" rx="8" fill="${t.accent}"/>
<svg x="19" y="20" width="18" height="18" viewBox="0 0 24 24"><path d="${LINK_ICONS[l.id] || LINK_ICONS.portfolio}" fill="none" stroke="${t.onAccent}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
<text x="56" y="35" font-size="15" font-weight="700" fill="${t.text}">${esc(l.label)}</text>
<text x="${BW - 18}" y="35" font-size="14" text-anchor="end" fill="${t.muted}">↗</text></g>`;
  return svg(t, BH, body, l.label, { w: BW, frame: true });
}

// ---------- 8. footer ----------
function footer(t) {
  let out = `<text class="a in" x="36" y="48" font-size="14" fill="${t.text}"><tspan fill="${t.accent}">$</tspan> git push origin main</text>`;
  const n = 40, P = 15;
  for (let i = 0; i < n; i++) {
    out += `<rect x="${36 + i * P}" y="66" width="12" height="12" rx="2.5" fill="${t.levels[0]}"/>`;
    out += `<rect class="a flip" style="${d(0.6 + i * 0.05)}" x="${36 + i * P}" y="66" width="12" height="12" rx="2.5" fill="${t.levels[1 + Math.floor((i / n) * 5)]}"/>`;
  }
  out += `<text class="a in" style="${d(2.6)}" x="${36 + n * P + 12}" y="77" font-size="13" fill="${t.muted}">100%</text>`;
  out += `<text class="a up" style="${d(2.9)}" x="36" y="112" font-size="14" font-weight="700" fill="${t.accent}">Everything up-to-date</text>`;
  out += `<text x="${W - 36}" y="112" font-size="12" text-anchor="end" fill="${t.muted}">auto-updated ${new Date(data.updatedAt).toISOString().slice(0, 10)}</text>`;
  return svg(t, 138, out, 'git push origin main — Everything up-to-date');
}

// ---------- write ----------
const write = (name, s) => writeFileSync(new URL(`cards/${name}.svg`, root), s);
for (const [mode, t] of Object.entries(THEMES)) {
  write(`hero-${mode}`, hero(t));
  write(`about-${mode}`, about(t));
  write(`stack-${mode}`, stack(t));
  write(`stats-${mode}`, stats(t));
  write(`languages-${mode}`, languages(t));
  write(`year-${mode}`, city(t));
  cfg.projects.forEach((p, i) => write(`project-${i + 1}-${mode}`, project(t, p, i)));
  cfg.links.forEach((l, i) => write(`link-${l.id}-${mode}`, linkBtn(t, l, i)));
  write(`footer-${mode}`, footer(t));
}

// ---------- README ----------
const pic = (name, alt, width = '100%') => `<picture><source media="(prefers-color-scheme: dark)" srcset="cards/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="cards/${name}-light.svg"><img src="cards/${name}-dark.svg" alt="${esc(alt)}" width="${width}"></picture>`;
const repoUrl = (p) => data.repos[p.repo]?.url || `https://github.com/${cfg.login}/${p.repo}`;
const projects = cfg.projects.map((p, i) => `<a href="${repoUrl(p)}">${pic(`project-${i + 1}`, p.title, '49%')}</a>`);
const readme = `<!-- Generated by scripts/build.mjs — edit profile.config.json instead of this file. -->
<div align="center">

${pic('hero', `${cfg.nameLines.join(' ')} – ${cfg.role}`)}

${pic('about', 'About me')}

${pic('year', 'My year of contributions as a 3D city')}

${pic('stats', 'GitHub stats')}

${pic('stack', 'My stack')}

${pic('languages', 'Languages')}

${projects[0]} ${projects[1]}

${projects[2]} ${projects[3]}

${cfg.links.map((l) => `<a href="${l.url}">${pic(`link-${l.id}`, l.label, '32%')}</a>`).join(' ')}

<picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/${cfg.login}/${cfg.login}/output/snake-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/${cfg.login}/${cfg.login}/output/snake-light.svg"><img src="https://raw.githubusercontent.com/${cfg.login}/${cfg.login}/output/snake-dark.svg" alt="Snake eating my contribution graph" width="100%"></picture>

${pic('footer', 'Everything up-to-date')}

</div>
`;
writeFileSync(new URL('README.md', root), readme);
console.log('Built cards + README.md');
