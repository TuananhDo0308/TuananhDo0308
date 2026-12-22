// Handles GitHub Issue-triggered moves for the README Tic-Tac-Toe game.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { readConfig } from './check-profile.mjs';
import {
  applyPlayerMove,
  readGameState,
  renderGameMarkdown,
  renderGameSvg,
  resetGame,
  writeGameState,
} from './game-lib.mjs';

const WIDTH = 880;
const CELL = 4;
const colour = {
  void: '#0a0a09',
  surface: '#151412',
  ink: '#f2efe8',
  quiet: '#a39d91',
  rule: '#2a2723',
  signal: '#84d1af',
  dotDim: '#2b2925',
  dotMid: '#8c867b',
};

const monoWidth = size => size * 0.6;
const esc = s =>
  String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const fit = (t, width, size, advance = monoWidth) => {
  const max = Math.floor(width / advance(size));
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`;
};
const text = family => (x, y, content, { size = 13, fill = colour.ink, anchor } = {}) =>
  `<text x="${x}" y="${y}" font-family="${family}" font-size="${size}" fill="${fill}"${
    anchor ? ` text-anchor="${anchor}"` : ''
  }>${esc(content)}</text>`;
const mono = text('Geist Mono');
const sans = text('Geist');
const hline = (x1, x2, y) => `<path d="M${x1} ${y + 0.5}H${x2}" stroke="${colour.rule}"/>`;
const vline = (x, y1, y2) => `<path d="M${x + 0.5} ${y1}V${y2}" stroke="${colour.rule}"/>`;

const font = (family, file, weight) =>
  `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(
    `fonts/${file}`
  ).toString('base64')}) format('woff2')}`;
const FONTS = {
  sans: font('Geist', 'geist.woff2', '100 900'),
  mono: font('Geist Mono', 'geist-mono.woff2', '100 900'),
  pixel: font('Geist Pixel', 'geist-pixel.woff2', 400),
};

const BAYER = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36,
  14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41,
  51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23,
  61, 29, 53, 21,
].map(v => (v + 0.5) / 64);
const threshold = (x, y) => BAYER[(y & 7) * 8 + (x & 7)];

function valueNoise(seed) {
  const hash = (x, y) => {
    let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const smooth = t => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const tx = smooth(x - xi);
    const ty = smooth(y - yi);
    const a = hash(xi, yi);
    const b = hash(xi + 1, yi);
    const c = hash(xi, yi + 1);
    const d = hash(xi + 1, yi + 1);
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
}

function fieldAt(noise, x, y) {
  const n = 0.65 * noise(x / 26, y / 9) + 0.35 * noise(x / 7 + 40, y / 4 + 9);
  return Math.max(0, n - 0.5) * 0.9;
}

function dither({ x0, y0, cols, rows, sample }) {
  let d = '';
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const { field } = sample(c, r);
      if (field > threshold(c, r)) {
        d += `M${x0 + c * CELL} ${y0 + r * CELL}h${CELL - 1}v${CELL - 1}h${1 - CELL}z`;
      }
    }
  }
  return d ? `<path fill="${colour.dotDim}" d="${d}"/>` : '';
}

const config = readConfig('profile.config.json');
const title = (process.env.ISSUE_TITLE ?? '').trim();
const author = process.env.ISSUE_AUTHOR ?? 'visitor';
const issueNumber = process.env.ISSUE_NUMBER;
const repo = process.env.GITHUB_REPOSITORY;
const token = process.env.GITHUB_TOKEN;

const current = readGameState('game.state.json');
let result;

if (/^ttt:reset$/i.test(title)) {
  result = { ...resetGame(current, author), changed: true };
} else {
  const match = /^ttt:move:([A-Ca-c][1-3])$/i.exec(title);
  if (!match) {
    result = { state: current, changed: false, message: `Unrecognized command "${title}".` };
  } else {
    result = applyPlayerMove(current, match[1], author);
  }
}

if (result.changed) {
  writeGameState('game.state.json', result.state);
  const svgContent = renderGameSvg(result.state, {
    WIDTH,
    colour,
    FONTS,
    mono,
    sans,
    fit,
    hline,
    vline,
    esc,
    dither,
    valueNoise,
    fieldAt,
  });
  writeFileSync('profile/game.svg', svgContent);
  const hash = createHash('sha256').update(svgContent).digest('hex').slice(0, 10);
  const block = renderGameMarkdown(config.username, result.state, hash);
  const readme = readFileSync('README.md', 'utf8');
  const updated = readme.replace(/<!-- GAME:START -->[\s\S]*?<!-- GAME:END -->/, block);
  writeFileSync('README.md', updated);
}

// Comment & close the issue so the repo stays clean
if (token && repo && issueNumber) {
  const headers = {
    authorization: `Bearer ${token}`,
    accept: 'application/vnd.github+json',
    'user-agent': 'profile-game-bot',
    'content-type': 'application/json',
  };
  await fetch(`https://api.github.com/repos/${repo}/issues/${issueNumber}/comments`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      body: `${result.message}\n\n[← Back to @${config.username}'s profile](https://github.com/${config.username})`,
    }),
  });
  await fetch(`https://api.github.com/repos/${repo}/issues/${issueNumber}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ state: 'closed' }),
  });
}

console.log(result.message);
