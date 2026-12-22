// Playable Ink & Dither Tic-Tac-Toe vs AI for GitHub Profile README.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

export const CELLS = ['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1', 'C2', 'C3'];
const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function defaultGameState() {
  return {
    board: Array(9).fill(''),
    status: 'playing', // 'playing' | 'player_won' | 'bot_won' | 'draw'
    winner: null,
    winLine: null,
    lastMove: null,
    stats: { playerWins: 0, botWins: 0, draws: 0 },
    history: ['Ready — click any square below to challenge the AI.'],
  };
}

export function readGameState(path = 'game.state.json') {
  if (!existsSync(path)) return defaultGameState();
  try {
    const parsed = JSON.parse(readFileSync(path, 'utf8'));
    return { ...defaultGameState(), ...parsed };
  } catch {
    return defaultGameState();
  }
}

export function writeGameState(path, state) {
  writeFileSync(path, `${JSON.stringify(state, null, 2)}\n`);
}

function checkWinner(board) {
  for (const line of LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  return null;
}

function pickBotMove(board) {
  const empty = board.map((v, i) => (v === '' ? i : -1)).filter(i => i >= 0);
  if (empty.length === 0) return -1;

  // 1. Take immediate win for O
  for (const idx of empty) {
    const next = [...board];
    next[idx] = 'O';
    if (checkWinner(next)?.winner === 'O') return idx;
  }
  // 2. Block immediate win for X
  for (const idx of empty) {
    const next = [...board];
    next[idx] = 'X';
    if (checkWinner(next)?.winner === 'X') return idx;
  }
  // 3. Prefer center, then corners, then edges (strong yet fun)
  if (board[4] === '') return 4;
  const corners = [0, 2, 6, 8].filter(i => board[i] === '');
  if (corners.length > 0) return corners[Math.floor(Math.random() * corners.length)];
  return empty[Math.floor(Math.random() * empty.length)];
}

export function resetGame(state, actor = 'visitor') {
  const next = defaultGameState();
  next.stats = { ...state.stats };
  next.history = [`@${actor} started a new game. Your move (X)!`];
  return { state: next, message: `Started a new game! Your turn (X).` };
}

export function applyPlayerMove(state, cellLabel, actor = 'visitor') {
  const label = String(cellLabel).toUpperCase().trim();
  const idx = CELLS.indexOf(label);
  if (idx === -1) {
    return { state, changed: false, message: `Invalid square "${cellLabel}". Use A1..C3.` };
  }
  if (state.status !== 'playing') {
    return { state, changed: false, message: `Game is already over. Click "New Game" to start a fresh board!` };
  }
  if (state.board[idx] !== '') {
    return { state, changed: false, message: `Square ${label} is already taken. Pick an empty square!` };
  }

  const next = {
    ...state,
    board: [...state.board],
    stats: { ...state.stats },
    history: [...(state.history ?? [])],
  };

  next.board[idx] = 'X';
  next.lastMove = idx;

  const afterPlayer = checkWinner(next.board);
  if (afterPlayer) {
    next.status = 'player_won';
    next.winner = 'X';
    next.winLine = afterPlayer.line;
    next.stats.playerWins += 1;
    const entry = `@${actor} played ${label} and WON!`;
    next.history = [entry, ...next.history].slice(0, 3);
    return { state: next, changed: true, message: `${entry} 🎉` };
  }

  if (next.board.every(c => c !== '')) {
    next.status = 'draw';
    next.winner = null;
    next.winLine = null;
    next.stats.draws += 1;
    const entry = `@${actor} played ${label} — Draw!`;
    next.history = [entry, ...next.history].slice(0, 3);
    return { state: next, changed: true, message: `${entry} 🤝` };
  }

  const botIdx = pickBotMove(next.board);
  const botLabel = CELLS[botIdx];
  next.board[botIdx] = 'O';
  next.lastMove = botIdx;

  const afterBot = checkWinner(next.board);
  if (afterBot) {
    next.status = 'bot_won';
    next.winner = 'O';
    next.winLine = afterBot.line;
    next.stats.botWins += 1;
    const entry = `@${actor} played ${label} · AI played ${botLabel} and won.`;
    next.history = [entry, ...next.history].slice(0, 3);
    return { state: next, changed: true, message: `${entry} Click New Game for a rematch!` };
  }

  if (next.board.every(c => c !== '')) {
    next.status = 'draw';
    next.winner = null;
    next.winLine = null;
    next.stats.draws += 1;
    const entry = `@${actor} played ${label} · AI played ${botLabel} — Draw!`;
    next.history = [entry, ...next.history].slice(0, 3);
    return { state: next, changed: true, message: `${entry} 🤝` };
  }

  const entry = `@${actor} played ${label} · AI replied ${botLabel}`;
  next.history = [entry, ...next.history].slice(0, 3);
  return { state: next, changed: true, message: `${entry}. Your turn!` };
}

// 5x5 pixel art glyphs for X and O
const GLYPH_X = [
  [1, 0, 0, 0, 1],
  [0, 1, 0, 1, 0],
  [0, 0, 1, 0, 0],
  [0, 1, 0, 1, 0],
  [1, 0, 0, 0, 1],
];
const GLYPH_O = [
  [0, 1, 1, 1, 0],
  [1, 0, 0, 0, 1],
  [1, 0, 0, 0, 1],
  [1, 0, 0, 0, 1],
  [0, 1, 1, 1, 0],
];

function drawPixelGlyph(glyph, ox, oy, px, fill, cls = '') {
  let d = '';
  for (let r = 0; r < 5; r += 1) {
    for (let c = 0; c < 5; c += 1) {
      if (glyph[r][c]) {
        d += `M${ox + c * px} ${oy + r * px}h${px - 1}v${px - 1}h${1 - px}z`;
      }
    }
  }
  return `<path${cls ? ` class="${cls}"` : ''} fill="${fill}" d="${d}"/>`;
}

export function renderGameSvg(state, { WIDTH, colour, FONTS, mono, sans, fit, hline, vline, esc, dither, valueNoise, fieldAt }) {
  const BAR = 36;
  const BODY = 204;
  const height = BAR + BODY;
  const splitX = 280;

  let body = `<rect x="0" y="0" width="${WIDTH}" height="${BAR}" fill="${colour.surface}"/>`;
  body += mono(16, 23, 'TIC-TAC-TOE · VS AI');
  const scoreText = `W ${state.stats.playerWins} · D ${state.stats.draws} · L ${state.stats.botWins}`;
  body += mono(WIDTH - 16, 23, scoreText, { size: 12, fill: colour.quiet, anchor: 'end' });
  body += hline(0, WIDTH, BAR);

  // Subtle dither background on the right panel
  const noise = valueNoise(42);
  body += dither({
    x0: splitX,
    y0: BAR,
    cols: (WIDTH - splitX) / 4,
    rows: BODY / 4,
    sample: (c, r) => ({ data: 0, field: fieldAt(noise, c, r) * 0.75 }),
  });

  // Left panel: 3x3 pixel board
  const cellSize = 52;
  const boardSize = cellSize * 3;
  const bx = 66;
  const by = BAR + 30;

  // Row & col labels
  ['1', '2', '3'].forEach((col, c) => {
    body += mono(bx + c * cellSize + cellSize / 2, by - 9, col, { size: 10, fill: colour.quiet, anchor: 'middle' });
  });
  ['A', 'B', 'C'].forEach((row, r) => {
    body += mono(bx - 16, by + r * cellSize + cellSize / 2 + 4, row, { size: 10, fill: colour.quiet, anchor: 'middle' });
  });

  body += `<rect x="${bx}" y="${by}" width="${boardSize}" height="${boardSize}" fill="${colour.surface}" stroke="${colour.rule}"/>`;
  for (let i = 1; i < 3; i += 1) {
    body += hline(bx, bx + boardSize, by + i * cellSize);
    body += vline(bx + i * cellSize, by, by + boardSize);
  }

  state.board.forEach((mark, idx) => {
    const r = Math.floor(idx / 3);
    const c = idx % 3;
    const cx = bx + c * cellSize;
    const cy = by + r * cellSize;
    const isWin = state.winLine?.includes(idx);
    const isLast = state.lastMove === idx;

    if (isWin) {
      body += `<rect x="${cx + 1}" y="${cy + 1}" width="${cellSize - 2}" height="${cellSize - 2}" fill="${colour.signal}" opacity="0.14"/>`;
    }

    if (mark === 'X') {
      body += drawPixelGlyph(GLYPH_X, cx + 11, cy + 11, 6, colour.signal, isWin || isLast ? 'pulse' : '');
    } else if (mark === 'O') {
      body += drawPixelGlyph(GLYPH_O, cx + 11, cy + 11, 6, colour.ink, isWin || isLast ? 'pulse' : '');
    } else {
      body += mono(cx + cellSize / 2, cy + cellSize / 2 + 4, CELLS[idx], {
        size: 10,
        fill: colour.dotDim,
        anchor: 'middle',
      });
    }
  });

  body += vline(splitX, BAR, height);

  // Right panel: status & move log
  const rx = splitX + 28;
  const statusMap = {
    playing: { title: 'Your turn (X)', sub: 'Click any square below to submit a move via GitHub Issues (~15s).' },
    player_won: { title: 'You won!', sub: 'Nice move. Click "New Game" below to play another round.' },
    bot_won: { title: 'AI won!', sub: 'Tough round. Click "New Game" below for a rematch.' },
    draw: { title: 'Draw!', sub: 'Evenly matched. Click "New Game" below to break the tie.' },
  };
  const info = statusMap[state.status] ?? statusMap.playing;

  // Live indicator dot
  body += `<rect x="${rx}" y="${BAR + 31}" width="7" height="7" fill="${colour.signal}" class="pulse"/>`;
  body += `<text x="${rx + 16}" y="${BAR + 40}" font-family="Geist Pixel" font-size="13" fill="${colour.signal}">${
    state.status === 'playing' ? 'LIVE BOARD' : 'GAME OVER'
  }</text>`;

  body += `<text x="${rx}" y="${BAR + 76}" font-family="Geist" font-weight="500" font-size="26" fill="${colour.ink}">${esc(
    info.title
  )}</text>`;
  body += sans(rx, BAR + 102, info.sub, { size: 13, fill: colour.quiet });

  body += hline(rx, WIDTH - 24, BAR + 120);
  body += mono(rx, BAR + 140, 'RECENT MOVES', { size: 10, fill: colour.quiet });

  (state.history ?? []).slice(0, 3).forEach((line, i) => {
    body += mono(rx, BAR + 160 + i * 16, fit(`> ${line}`, WIDTH - rx - 24, 11), {
      size: 11,
      fill: i === 0 ? colour.ink : colour.quiet,
    });
  });

  const css = '@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.45}}.pulse{animation:pulse 2.2s ease-in-out infinite}@media (prefers-reduced-motion:reduce){.pulse{animation:none!important}}';
  const fonts = ['sans', 'mono', 'pixel'];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}" role="img"><title>${esc(
    `Tic-Tac-Toe vs AI: ${info.title}`
  )}</title><style>${fonts.map(f => FONTS[f]).join('')}${css}</style><rect width="${WIDTH}" height="${height}" fill="${colour.void}"/>${body}<rect x=".5" y=".5" width="${WIDTH - 1}" height="${height - 1}" fill="none" stroke="${colour.rule}"/></svg>`;
}

export function renderGameMarkdown(username, state, hash) {
  const base = `https://github.com/${username}/${username}/issues/new`;
  const cellLink = label =>
    `[${label}](${base}?title=${encodeURIComponent(`ttt:move:${label}`)}&body=${encodeURIComponent(
      `Just click **Create** to place **X** on **${label}** — GitHub Actions will update the board in ~15 seconds!`
    )})`;
  const resetLink = `[↺ New Game](${base}?title=${encodeURIComponent('ttt:reset')}&body=${encodeURIComponent(
    'Just click **Create** to reset the Tic-Tac-Toe board!'
  )})`;

  const renderCell = idx => {
    const v = state.board[idx];
    if (v === 'X') return '**X**';
    if (v === 'O') return '**O**';
    if (state.status !== 'playing') return '·';
    return cellLink(CELLS[idx]);
  };

  const rows = [
    `| **A** | ${renderCell(0)} | ${renderCell(1)} | ${renderCell(2)} |`,
    `| **B** | ${renderCell(3)} | ${renderCell(4)} | ${renderCell(5)} |`,
    `| **C** | ${renderCell(6)} | ${renderCell(7)} | ${renderCell(8)} |`,
  ];

  return [
    '<!-- GAME:START -->',
    `<p align="center"><picture><img src="./profile/game.svg?v=${hash}" width="100%" alt="Playable Tic-Tac-Toe vs AI"></picture></p>`,
    '',
    '<div align="center">',
    '',
    '| | **1** | **2** | **3** |',
    '| :---: | :---: | :---: | :---: |',
    ...rows,
    '',
    `${state.status === 'playing' ? 'Click any square above to play' : 'Round finished!'} · ${resetLink}`,
    '',
    '</div>',
    '<!-- GAME:END -->',
  ].join('\n');
}
