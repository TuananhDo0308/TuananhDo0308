// Living pixel-art night skyline animation in Ink & Dither style.
// Pure SVG + CSS @keyframes (zero JS) so it loops smoothly inside GitHub READMEs.

const PX = 4;

const hash = (a, b) => {
  let h = Math.imul((a * 374761393) ^ (b * 668265263), 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967295;
};

const rect = (x, y, w, h, fill, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra}/>`;

function pixelCloud(ox, oy, fill) {
  const shape = [
    [3, 0, 6],
    [1, 1, 10],
    [0, 2, 12],
    [2, 3, 7],
  ];
  return shape.map(([dx, dy, len]) => rect(ox + dx * PX, oy + dy * PX, len * PX, PX, fill)).join('');
}

function pixelMoon(ox, oy, ink, quiet) {
  const rows = [
    '  ####  ',
    ' #####  ',
    '####    ',
    '###     ',
    '###     ',
    '####    ',
    ' #####  ',
    '  ####  ',
  ];
  let out = '';
  // Subtle halo dots
  const halo = [
    [1, -1], [6, 0], [-1, 3], [-1, 5], [1, 8], [6, 7],
  ];
  halo.forEach(([c, r]) => {
    out += rect(ox + c * PX, oy + r * PX, PX - 1, PX - 1, quiet, ' opacity="0.35"');
  });
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c += 1) {
      if (row[c] === '#') {
        out += rect(ox + c * PX, oy + r * PX, PX, PX, ink);
      }
    }
  });
  return out;
}

export function renderPixelScene({ WIDTH, colour, FONTS, mono, hline, esc }) {
  const BAR = 34;
  const SCENE_H = 164;
  const height = BAR + SCENE_H;
  const horizonY = BAR + 122; // base of buildings / top of bridge
  const bridgeY = BAR + 124;
  const waterY = BAR + 136;

  let body = `<rect x="0" y="0" width="${WIDTH}" height="${BAR}" fill="${colour.surface}"/>`;
  body += `<rect x="16" y="14" width="6" height="6" fill="${colour.signal}" class="beacon"/>`;
  body += mono(30, 21, 'PIXEL LOOP · SAIGON NIGHT', { size: 12, fill: colour.ink });
  body += mono(WIDTH - 16, 21, 'INK & DITHER · 60HZ', { size: 11, fill: colour.quiet, anchor: 'end' });
  body += hline(0, WIDTH, BAR);

  let scene = '';

  // 1. Subtle dithered sky texture
  let skyDots = '';
  for (let y = BAR + 4; y < horizonY - 8; y += PX * 2) {
    for (let x = 4; x < WIDTH - 4; x += PX * 2) {
      const h = hash(x, y);
      const altitude = 1 - (y - BAR) / (horizonY - BAR);
      if (h > 0.94 - altitude * 0.03) {
        skyDots += `M${x} ${y}h2v2h-2z`;
      }
    }
  }
  scene += `<path fill="${colour.dotDim}" d="${skyDots}"/>`;

  // 2. Twinkling pixel stars (3 asynchronous groups)
  const starGroups = ['', '', ''];
  for (let i = 0; i < 42; i += 1) {
    const sx = Math.floor(hash(i + 3, 19) * ((WIDTH - 24) / PX)) * PX + 12;
    const sy = BAR + 8 + Math.floor(hash(i + 17, 7) * 16) * PX;
    const size = i % 5 === 0 ? 3 : 2;
    starGroups[i % 3] += `M${sx} ${sy}h${size}v${size}h-${size}z`;
  }
  scene += `<path class="st0" fill="${colour.ink}" d="${starGroups[0]}"/>`;
  scene += `<path class="st1" fill="${colour.dotMid}" d="${starGroups[1]}"/>`;
  scene += `<path class="st2" fill="${colour.signal}" d="${starGroups[2]}"/>`;

  // 3. Crescent moon
  scene += pixelMoon(WIDTH - 116, BAR + 14, colour.ink, colour.dotMid);

  // 4. Shooting stars (mint streaks)
  scene += `<g class="meteor1">${rect(0, 0, 12, 2, colour.signal)}${rect(-10, -4, 10, 2, colour.signal, ' opacity="0.55"')}${rect(-18, -8, 8, 2, colour.signal, ' opacity="0.25"')}</g>`;
  scene += `<g class="meteor2">${rect(0, 0, 10, 2, colour.ink)}${rect(-8, -3, 8, 2, colour.dotMid, ' opacity="0.5"')}</g>`;

  // 5. Drifting pixel clouds
  scene += `<g class="cl1">${pixelCloud(0, BAR + 20, '#181715')}</g>`;
  scene += `<g class="cl2">${pixelCloud(0, BAR + 38, '#141311')}</g>`;
  scene += `<g class="cl3">${pixelCloud(0, BAR + 14, '#161513')}</g>`;

  // 6. Distant skyline silhouette
  const backBuildings = [
    [0, 42, 40], [36, 54, 48], [80, 38, 36], [112, 64, 52], [160, 48, 44],
    [200, 74, 48], [244, 52, 40], [280, 68, 56], [332, 44, 44], [372, 60, 52],
    [420, 82, 48], [464, 56, 44], [504, 70, 56], [556, 46, 40], [592, 62, 52],
    [640, 50, 44], [680, 76, 56], [732, 48, 44], [772, 66, 52], [820, 44, 60],
  ];
  backBuildings.forEach(([x, h, w]) => {
    scene += rect(x, horizonY - h, w, h, '#131210');
  });

  // 7. Foreground detailed skyline (including Landmark-81-inspired stepped spire!)
  const frontBuildings = [
    { x: 16, w: 48, h: 52 },
    { x: 72, w: 56, h: 68, antenna: true },
    { x: 140, w: 44, h: 44 },
    { x: 196, w: 64, h: 78, antenna: true },
    { x: 276, w: 52, h: 56 },
    { x: 344, w: 48, h: 64 },
    // Landmark-style stepped tower in center-right
    { x: 408, w: 56, h: 60 },
    { x: 416, w: 40, h: 82 },
    { x: 424, w: 24, h: 98 },
    { x: 432, w: 8, h: 110, spire: true },
    { x: 484, w: 52, h: 66 },
    { x: 548, w: 60, h: 76, antenna: true },
    { x: 620, w: 44, h: 48 },
    { x: 676, w: 56, h: 68 },
    { x: 744, w: 48, h: 54 },
    { x: 804, w: 56, h: 64, antenna: true },
  ];

  const winGroups = ['', '', '', ''];
  let mintWins = '';
  let antennas = '';

  frontBuildings.forEach((b, bi) => {
    const topY = horizonY - b.h;
    scene += rect(b.x, topY, b.w, b.h, colour.surface);
    // Crisp rooftop pixel highlight
    scene += rect(b.x, topY, b.w, 2, colour.rule);
    scene += rect(b.x, topY, 1, b.h, colour.rule);
    scene += rect(b.x + b.w - 1, topY, 1, b.h, colour.rule);

    if (b.antenna) {
      const ax = b.x + Math.floor(b.w / 2);
      scene += rect(ax, topY - 12, 2, 12, colour.dotMid);
      antennas += `M${ax - 1} ${topY - 15}h4v4h-4z`;
    }
    if (b.spire) {
      const ax = b.x + 3;
      scene += rect(ax, topY - 14, 2, 14, colour.signal);
      antennas += `M${ax - 1} ${topY - 17}h4v4h-4z`;
    }

    // Pixel windows
    for (let wy = topY + 6; wy < horizonY - 8; wy += 8) {
      for (let wx = b.x + 6; wx < b.x + b.w - 8; wx += 8) {
        const r = hash(wx + bi * 13, wy);
        if (r > 0.56) {
          if (r > 0.91) {
            mintWins += `M${wx} ${wy}h4v4h-4z`;
          } else {
            winGroups[(wx + wy + bi) % 4] += `M${wx} ${wy}h4v4h-4z`;
          }
        }
      }
    }
  });

  scene += `<path fill="${colour.dotMid}" opacity="0.55" d="${winGroups[0]}"/>`;
  scene += `<path class="w1" fill="${colour.ink}" d="${winGroups[1]}"/>`;
  scene += `<path class="w2" fill="${colour.ink}" d="${winGroups[2]}"/>`;
  scene += `<path class="w3" fill="${colour.dotMid}" d="${winGroups[3]}"/>`;
  scene += `<path class="w4" fill="${colour.signal}" d="${mintWins}"/>`;
  scene += `<path class="beacon" fill="${colour.signal}" d="${antennas}"/>`;

  // 8. Elevated metro bridge + gliding pixel train
  scene += rect(0, bridgeY, WIDTH, 12, colour.void);
  scene += rect(0, bridgeY, WIDTH, 2, colour.rule);
  scene += rect(0, bridgeY + 10, WIDTH, 2, colour.rule);
  // Bridge pillars
  for (let px = 28; px < WIDTH; px += 72) {
    scene += rect(px, bridgeY + 12, 6, height - (bridgeY + 12), '#12110f');
  }

  // Pixel train (3 sleek cars + glowing mint headlight)
  let train = '';
  for (let car = 0; car < 3; car += 1) {
    const cx = car * 44;
    train += rect(cx, bridgeY - 8, 40, 8, '#1e1c19');
    train += rect(cx, bridgeY - 8, 40, 1, colour.dotMid);
    // Lit passenger windows
    for (let wx = cx + 4; wx <= cx + 30; wx += 8) {
      train += rect(wx, bridgeY - 6, 5, 3, colour.ink);
    }
    if (car < 2) train += rect(cx + 40, bridgeY - 4, 4, 2, colour.rule);
  }
  // Headlight + mint trail
  train += rect(128, bridgeY - 5, 4, 3, colour.signal);
  train += rect(132, bridgeY - 4, 18, 2, colour.signal, ' opacity="0.35"');
  train += rect(-12, bridgeY - 4, 12, 2, colour.signal, ' opacity="0.22"');
  scene += `<g class="train">${train}</g>`;

  // 9. Shimmering pixel water reflection
  scene += rect(0, waterY, WIDTH, height - waterY, '#0d0c0b');
  scene += hline(0, WIDTH, waterY);
  let ref1 = '';
  let ref2 = '';
  let refMint = '';
  for (let ry = waterY + 4; ry < height - 2; ry += 5) {
    for (let rx = 8; rx < WIDTH - 16; rx += 14) {
      const r = hash(rx, ry * 7);
      if (r > 0.72) {
        const len = 6 + Math.floor(r * 14);
        if (r > 0.93) refMint += `M${rx} ${ry}h${len}v2h-${len}z`;
        else if ((rx + ry) % 2 === 0) ref1 += `M${rx} ${ry}h${len}v2h-${len}z`;
        else ref2 += `M${rx} ${ry}h${len}v2h-${len}z`;
      }
    }
  }
  scene += `<path class="rf1" fill="${colour.dotMid}" d="${ref1}"/>`;
  scene += `<path class="rf2" fill="${colour.dotDim}" d="${ref2}"/>`;
  scene += `<path class="rf3" fill="${colour.signal}" d="${refMint}"/>`;

  const css = [
    '@keyframes tw0{0%,100%{opacity:0.25}50%{opacity:1}}',
    '@keyframes tw1{0%,100%{opacity:0.85}50%{opacity:0.2}}',
    '@keyframes tw2{0%,100%{opacity:0.35}50%{opacity:0.95}}',
    '@keyframes beacon{0%,45%,100%{opacity:0.2}55%,85%{opacity:1}}',
    '@keyframes winA{0%,70%,100%{opacity:0.85}75%,90%{opacity:0.15}}',
    '@keyframes winB{0%,40%,100%{opacity:0.2}50%,80%{opacity:0.9}}',
    `@keyframes trainMove{0%{transform:translateX(-160px)}100%{transform:translateX(${WIDTH + 40}px)}}`,
    `@keyframes cloudA{0%{transform:translateX(-80px)}100%{transform:translateX(${WIDTH + 40}px)}}`,
    `@keyframes cloudB{0%{transform:translateX(${WIDTH + 40}px)}100%{transform:translateX(-80px)}}`,
    `@keyframes meteorA{0%,72%{transform:translate(180px,${BAR + 8}px);opacity:0}75%{opacity:1}88%{transform:translate(420px,${BAR + 76}px);opacity:0}100%{opacity:0}}`,
    `@keyframes meteorB{0%,32%{transform:translate(560px,${BAR + 6}px);opacity:0}35%{opacity:0.9}47%{transform:translate(760px,${BAR + 66}px);opacity:0}100%{opacity:0}}`,
    '@keyframes shimmerA{0%,100%{opacity:0.2;transform:translateX(0)}50%{opacity:0.65;transform:translateX(3px)}}',
    '@keyframes shimmerB{0%,100%{opacity:0.5;transform:translateX(2px)}50%{opacity:0.15;transform:translateX(-2px)}}',
    '.st0{animation:tw0 3.7s ease-in-out infinite}',
    '.st1{animation:tw1 5.3s ease-in-out infinite}',
    '.st2{animation:tw2 4.3s ease-in-out infinite}',
    '.beacon{animation:beacon 2.4s steps(2,end) infinite}',
    '.w1{animation:winA 9.7s steps(2,end) infinite}',
    '.w2{animation:winB 11.3s steps(2,end) infinite}',
    '.w3{animation:winA 7.1s steps(2,end) -2.5s infinite}',
    '.w4{animation:tw2 6.1s ease-in-out infinite}',
    '.train{animation:trainMove 13s linear infinite}',
    '.cl1{animation:cloudA 46s linear -12s infinite}',
    '.cl2{animation:cloudA 64s linear -34s infinite}',
    '.cl3{animation:cloudB 54s linear -20s infinite}',
    '.meteor1{animation:meteorA 11s linear infinite}',
    '.meteor2{animation:meteorB 15s linear infinite}',
    '.rf1{animation:shimmerA 4.1s ease-in-out infinite}',
    '.rf2{animation:shimmerB 5.7s ease-in-out infinite}',
    '.rf3{animation:shimmerA 3.3s ease-in-out -1s infinite}',
    '@media (prefers-reduced-motion:reduce){*{animation:none!important}}',
  ].join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}" role="img"><title>${esc(
    'Animated pixel-art Saigon night skyline with moving metro train, twinkling stars, and shooting stars'
  )}</title><defs><clipPath id="sceneClip"><rect x="0" y="${BAR}" width="${WIDTH}" height="${SCENE_H}"/></clipPath></defs><style>${FONTS.mono}${css}</style><rect width="${WIDTH}" height="${height}" fill="${colour.void}"/>${body}<g clip-path="url(#sceneClip)">${scene}</g><rect x=".5" y=".5" width="${WIDTH - 1}" height="${height - 1}" fill="none" stroke="${colour.rule}"/></svg>`;
}
