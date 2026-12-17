export const ROWS = 17; // 12 игровых + 5 рядов земли снизу под кнопки
export const GROUND_Y = 12;

function createGrid(w) {
  const g = Array.from({ length: ROWS }, () => Array(w).fill('.'));
  for (let x = 0; x < w; x++) {
    for (let y = GROUND_Y; y < ROWS; y++) g[y][x] = 'G';
  }
  return g;
}

function pit(g, x1, x2) {
  for (let x = x1; x <= x2; x++)
    for (let y = GROUND_Y; y < ROWS; y++) g[y][x] = '.';
}

function pipe(g, x, h, pipes, hasPiranha = false) {
  for (let y = GROUND_Y - h; y < GROUND_Y; y++) {
    g[y][x] = 'P'; g[y][x + 1] = 'P';
  }
  pipes.push({ x, topY: GROUND_Y - h, hasPiranha });
}

function stairs(g, x, h, dir = 1) {
  for (let i = 0; i < h; i++) {
    const col = dir > 0 ? x + i : x + (h - 1 - i);
    for (let y = GROUND_Y - 1 - i; y < GROUND_Y; y++) g[y][col] = 'H';
  }
}

export function buildLevel(idx) {
  const pipes = [], enemies = [], platforms = [], firebars = [], bonuses = {};

  if (idx === 0) { // 1-1 Зелёные холмы
    const W = 190;
    const g = createGrid(W);
    g[8][14] = '?'; bonuses['14,8'] = 'coin';
    g[8][18] = 'B'; g[8][19] = '?'; bonuses['19,8'] = 'mushroom'; g[8][20] = 'B'; g[8][21] = '?'; bonuses['21,8'] = 'coin'; g[8][22] = 'B';
    g[4][20] = '?'; bonuses['20,4'] = 'coin';

    pipe(g, 28, 2, pipes);
    pipe(g, 38, 3, pipes);
    pipe(g, 48, 4, pipes);
    pipe(g, 60, 3, pipes);

    pit(g, 68, 70);
    // Открытый блок с Огненным цветком (100% досягаем)
    g[8][76] = '?'; bonuses['76,8'] = 'flower';
    for (let x = 79; x <= 84; x++) g[8][x] = 'B';
    g[4][82] = '?'; bonuses['82,4'] = 'star';

    pit(g, 92, 95);
    for (let x = 93; x <= 94; x++) g[7][x] = 'C';

    for (let x = 102; x <= 110; x++) g[8][x] = (x % 2 === 0 ? 'B' : '?');
    stairs(g, 122, 4, 1);
    pit(g, 126, 128);
    stairs(g, 129, 4, -1);

    pipe(g, 144, 3, pipes);
    for (let x = 152; x <= 158; x++) g[8][x] = 'B';
    g[8][155] = '?'; bonuses['155,8'] = 'mushroom';

    stairs(g, 168, 8, 1); // Финальная лестница

    [22, 34, 44, 54, 80, 84, 105, 114, 138, 154, 160].forEach(x => enemies.push({ type: 'goomba', x }));
    [52, 98, 148].forEach(x => enemies.push({ type: 'koopa', x }));

    return { id: '1-1', theme: 'overworld', biome: 0, bg: '#5c94fc', W, g, pipes, enemies, platforms, firebars, bonuses, flagX: 180 };
  }

  if (idx === 1) { // 1-2 Синее подземелье
    const W = 195;
    const g = createGrid(W);
    for (let x = 6; x < W - 12; x++) g[1][x] = 'B'; // Потолок подземелья

    for (let x = 14; x <= 18; x++) { g[8][x] = '?'; bonuses[`${x},8`] = x === 14 ? 'mushroom' : 'coin'; }
    pipe(g, 28, 3, pipes, true);
    pipe(g, 42, 4, pipes, true);

    pit(g, 52, 55);
    platforms.push({ x: 52.5, y: 9, w: 3, minX: 51, maxX: 56, vx: 1.5 });

    for (let x = 62; x <= 74; x++) g[8][x] = 'B';
    for (let x = 65; x <= 71; x++) g[5][x] = 'C';
    g[8][68] = '?'; bonuses['68,8'] = 'flower';

    pipe(g, 84, 3, pipes, true);
    pit(g, 94, 98);
    platforms.push({ x: 95, y: 8.5, w: 3, minX: 93, maxX: 98, vx: 1.8 });

    for (let x = 108; x <= 122; x++) g[7][x] = (x % 3 === 0 ? '?' : 'B');
    pipe(g, 132, 4, pipes, true);
    pit(g, 144, 148);
    platforms.push({ x: 145, y: 9, w: 3, minX: 143, maxX: 148, vx: 2.0 });

    stairs(g, 166, 7, 1);

    [22, 36, 66, 72, 112, 118, 156].forEach(x => enemies.push({ type: 'beetle', x }));
    [58, 102, 138].forEach(x => enemies.push({ type: 'goomba', x }));

    return { id: '1-2', theme: 'underground', biome: 1, bg: '#080818', W, g, pipes, enemies, platforms, firebars, bonuses, flagX: 182 };
  }

  if (idx === 2) { // 1-3 Небесные мосты
    const W = 188;
    const g = createGrid(W);
    pit(g, 16, 164); // Почти весь уровень — мосты над пропастью

    const bridges = [
      [18, 28, 10], [31, 42, 8], [46, 56, 9], [60, 72, 7],
      [78, 90, 9], [95, 106, 8], [112, 126, 9], [132, 144, 7], [148, 160, 9]
    ];
    bridges.forEach(([x1, x2, y]) => {
      for (let x = x1; x <= x2; x++) g[y][x] = 'H';
      for (let x = x1 + 2; x <= x2 - 2; x += 2) g[y - 3][x] = 'C';
    });
    g[6][22] = '?'; bonuses['22,6'] = 'mushroom';
    g[5][84] = '?'; bonuses['84,5'] = 'flower';

    platforms.push({ x: 43, y: 9, w: 3, minX: 41, maxX: 46, vx: 1.4 });
    platforms.push({ x: 74, y: 8, w: 3, minX: 72, maxX: 78, vx: 1.8 });
    platforms.push({ x: 108, y: 8.5, w: 3, minX: 106, maxX: 112, vx: 1.8 });

    [24, 50, 82, 118, 154].forEach(x => enemies.push({ type: 'koopa', x }));
    [36, 66, 100, 138].forEach(x => enemies.push({ type: 'flyer', x, y: 5 }));

    stairs(g, 168, 6, 1);
    return { id: '1-3', theme: 'overworld', biome: 0, bg: '#d87040', W, g, pipes, enemies, platforms, firebars, bonuses, flagX: 180 };
  }

  // 1-4 Замок мини-босса
  const W = 186;
  const g = createGrid(W);
  for (let x = 0; x < W; x++) { g[0][x] = 'H'; g[1][x] = 'H'; }

  const lavaPits = [[20, 26], [42, 48], [68, 76], [96, 104], [124, 132], [150, 166]];
  lavaPits.forEach(([x1, x2]) => {
    for (let x = x1; x <= x2; x++) {
      for (let y = GROUND_Y; y < ROWS; y++) g[y][x] = (y === GROUND_Y ? 'L' : '.');
    }
  });
  // Мост над лавой босса
  for (let x = 150; x <= 165; x++) g[GROUND_Y - 1][x] = 'H';

  g[8][14] = '?'; bonuses['14,8'] = 'mushroom';
  g[8][142] = '?'; bonuses['142,8'] = 'flower'; // Бонус перед боссом

  // Вращающиеся огненные барьеры (Firebars)
  [34, 58, 86, 114].forEach(x => {
    g[8][x] = 'H';
    firebars.push({ x: x + 0.5, y: 8.5, angle: 0, speed: 2.1, len: 4 });
  });

  platforms.push({ x: 22, y: 9.5, w: 3, minX: 20, maxX: 25, vx: 1.6 });
  platforms.push({ x: 70, y: 9, w: 3, minX: 68, maxX: 74, vx: 1.9 });
  platforms.push({ x: 126, y: 9, w: 3, minX: 124, maxX: 130, vx: 2.0 });
  // Дополнительные платформы для двух широких лавовых разрывов.
  platforms.push({ x: 44, y: 10.5, w: 3, minX: 42, maxX: 46, vx: 1.5 });
  platforms.push({ x: 99, y: 10.5, w: 3, minX: 96, maxX: 102, vx: -1.6 });

  [30, 54, 82, 110, 136].forEach(x => enemies.push({ type: 'beetle', x }));

  return {
    id: '1-4', theme: 'castle', biome: 2, bg: '#160808', W, g, pipes, enemies, platforms, firebars, bonuses,
    flagX: 167, // Топор за спиной босса
    boss: { x: 158, y: GROUND_Y - 3, hp: 6 }
  };
}
