import { TILE, buildSprites } from './sprites.js';
import { audio } from './audio.js';
import { buildLevel, ROWS, GROUND_Y } from './levels.js?v=2';

const tg = window.Telegram?.WebApp;
if (tg) { tg.ready(); tg.expand(); }

const stage = document.getElementById('stage');
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const SPR = buildSprites();

// HUD элементы
const elScore = document.getElementById('h-score');
const elHi = document.getElementById('h-hi');
const elOvHi = document.getElementById('ov-hi');
const elCoins = document.getElementById('h-coins');
const elWorld = document.getElementById('h-world');
const elLives = document.getElementById('h-lives');
const overlay = document.getElementById('overlay');
const ovTitle = document.getElementById('ov-title');
const ovSub = document.getElementById('ov-sub');
const btnStartRot = document.getElementById('btn-start-rot');

let rotated = false;
let hiScore = Number(localStorage.getItem('runner8bit_hiscore') || 0);

function updateHiUI() {
  const s = String(hiScore).padStart(6, '0');
  elHi.textContent = s; elOvHi.textContent = s;
}
function saveHi(val) {
  if (val <= hiScore) return;
  hiScore = val;
  updateHiUI();
  localStorage.setItem('runner8bit_hiscore', String(hiScore));
  try { tg?.CloudStorage?.setItem('runner8bit_hiscore', String(hiScore)); } catch {}
}
try {
  tg?.CloudStorage?.getItem('runner8bit_hiscore', (err, val) => {
    if (!err && val && Number(val) > hiScore) { hiScore = Number(val); updateHiUI(); }
  });
} catch {}
updateHiUI();

function resize() {
  // При CSS-повороте размеры stage задаём в пикселях из viewport,
  // а не через 100vh/100vw: на мобильных браузерах они могут расходиться
  // с innerWidth/innerHeight и обрезать повернутую сцену.
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const w = rotated ? vh : vw;
  const h = rotated ? vw : vh;

  if (rotated) {
    stage.style.width = `${vh}px`;
    stage.style.height = `${vw}px`;
    stage.style.left = '50%';
    stage.style.top = '50%';
  } else {
    stage.style.width = '100%';
    stage.style.height = '100%';
    stage.style.left = '0';
    stage.style.top = '0';
  }

  const scale = Math.max(1, Math.floor(h / (ROWS * TILE)));
  canvas.width = Math.ceil(w / scale);
  canvas.height = ROWS * TILE;
  ctx.imageSmoothingEnabled = false;
}
function toggleRotate() {
  rotated = !rotated;
  stage.classList.toggle('rot90', rotated);
  resize();
  requestAnimationFrame(resize);
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => {
  setTimeout(resize, 100);
  setTimeout(resize, 350);
});
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', resize);
}
document.getElementById('btn-rot').onclick = toggleRotate;
btnStartRot.onclick = toggleRotate;
document.getElementById('btn-mute').onclick = (e) => {
  e.target.textContent = audio.toggleMute() ? '🔇' : '🔊';
};
resize();

// Состояние игры
const keys = { left: false, right: false, a: false, b: false };
let state = 'menu'; // menu | play | win | over
let lvlIdx = 0, lvl = null, camX = 0;
let score = 0, coins = 0, lives = 3;
let player = null, items = [], fireballs = [], particles = [], texts = [], piranhas = [], boss = null;
let animT = 0, fireCD = 0;

function haptic(type = 'medium') {
  try { tg?.HapticFeedback?.impactOccurred(type); } catch {}
}

function addScore(n, x, y) {
  score += n;
  saveHi(score);
  elScore.textContent = String(score).padStart(6, '0');
  if (x !== undefined) texts.push({ x, y, txt: `+${n}`, t: 0.7 });
}

function loadLevel(i, keepForm = true) {
  lvlIdx = i;
  lvl = buildLevel(i);
  elWorld.textContent = lvl.id;
  const form = (keepForm && player) ? player.form : 0; // 0: small, 1: big, 2: fire
  player = {
    x: 3 * TILE, y: GROUND_Y * TILE - (form > 0 ? 24 : 15), vx: 0, vy: 0,
    w: 12, h: form > 0 ? 24 : 15, dir: 1, onGround: true,
    form, inv: 0, star: 0, safeX: 3 * TILE, safeY: GROUND_Y * TILE
  };
  items = []; fireballs = []; particles = []; texts = [];
  lvl.enemies = lvl.enemies.map(e => ({
    ...e, px: e.x * TILE, py: (e.y ?? (GROUND_Y - 1)) * TILE,
    vx: e.type === 'flyer' ? -30 : -38, vy: 0, alive: true, shell: false, shellBounces: 0, flat: 0, baseY: (e.y ?? 5) * TILE
  }));
  piranhas = lvl.pipes.filter(p => p.hasPiranha).map(p => ({
    x: p.x * TILE + 8, topY: p.topY * TILE, offset: 18, state: 'wait', timer: 1.5
  }));
  boss = lvl.boss ? {
    x: lvl.boss.x * TILE, y: lvl.boss.y * TILE, w: 28, h: 28,
    hp: lvl.boss.hp, dir: -1, vx: -35, vy: 0, fireT: 1.8, alive: true
  } : null;
  camX = 0;
  audio.setMusic(lvl.theme);
}

function startGame() {
  audio.unlock();
  score = 0; coins = 0; lives = 3;
  elScore.textContent = '000000'; elCoins.textContent = '00'; elLives.textContent = '3';
  overlay.classList.add('hidden');
  state = 'play';
  loadLevel(0, false);
}
document.getElementById('btn-start').onclick = startGame;

// Ввод: касания + скольжение по D-pad + клавиатура
function bindTouch(id, key) {
  const el = document.getElementById(id);
  const set = (v) => { keys[key] = v; el.classList.toggle('active', v); if (v) audio.unlock(); };
  el.addEventListener('pointerdown', e => {
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch {}
    set(true);
  });
  el.addEventListener('pointerup', e => { e.preventDefault(); set(false); });
  el.addEventListener('pointercancel', () => set(false));
  el.addEventListener('lostpointercapture', () => set(false));
}
bindTouch('btn-left', 'left');
bindTouch('btn-right', 'right');
bindTouch('btn-a', 'a');
bindTouch('btn-b', 'b');

// Блокируем браузерные жесты масштабирования поверх игрового поля.
for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
  document.addEventListener(type, e => e.preventDefault(), { passive: false });
}
document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });

function handleKeyDown(e) {
  const code = e.code;
  if (['ArrowLeft','ArrowRight','ArrowUp','Space'].includes(code)) e.preventDefault();
  if (code === 'ArrowLeft' || code === 'KeyA' || e.key === 'a') keys.left = true;
  if (code === 'ArrowRight' || code === 'KeyD' || e.key === 'd') keys.right = true;
  if (code === 'ArrowUp' || code === 'KeyW' || e.key === 'w') keys.a = true;
  if (code === 'Space' || code === 'ShiftLeft' || code === 'KeyX') keys.b = true;
}
function handleKeyUp(e) {
  const code = e.code;
  if (['ArrowLeft','ArrowRight','ArrowUp','Space'].includes(code)) e.preventDefault();
  if (code === 'ArrowLeft' || code === 'KeyA' || e.key === 'a') keys.left = false;
  if (code === 'ArrowRight' || code === 'KeyD' || e.key === 'd') keys.right = false;
  if (code === 'ArrowUp' || code === 'KeyW' || e.key === 'w') keys.a = false;
  if (code === 'Space' || code === 'ShiftLeft' || code === 'KeyX') keys.b = false;
  if (!keys.left && !keys.right && player) player.vx = 0;
}
window.addEventListener('keydown', handleKeyDown, true);
document.addEventListener('keydown', handleKeyDown, true);
window.addEventListener('keyup', handleKeyUp, true);
document.addEventListener('keyup', handleKeyUp, true);
function clearInput() {
  keys.left = keys.right = keys.a = keys.b = false;
  if (player) player.vx = 0;
  document.querySelectorAll('.btn.active').forEach(el => el.classList.remove('active'));
}
window.addEventListener('blur', clearInput);
document.addEventListener('visibilitychange', () => { if (document.hidden) clearInput(); });

function isSolid(tx, ty) {
  if (tx < 0 || tx >= lvl.W) return true;
  if (ty < 0) return false;
  if (ty >= ROWS) return false;
  const ch = lvl.g[ty][tx];
  return ch === 'G' || ch === 'B' || ch === '?' || ch === 'U' || ch === 'H' || ch === 'P';
}

function hitBlock(tx, ty) {
  const ch = lvl.g[ty]?.[tx];
  if (ch === '?') {
    lvl.g[ty][tx] = 'U';
    const b = lvl.bonuses[`${tx},${ty}`] || 'coin';
    if (b === 'coin') {
      coins++; elCoins.textContent = String(coins).padStart(2, '0');
      addScore(200, tx * TILE, ty * TILE);
      audio.sfx('coin');
    } else {
      items.push({ type: b, x: tx * TILE, y: (ty - 1) * TILE, vx: b === 'flower' ? 0 : 48, vy: -40 });
      audio.sfx('power');
    }
  } else if (ch === 'B') {
    if (player.form > 0) {
      lvl.g[ty][tx] = '.';
      audio.sfx('brick'); addScore(50);
      for (let i = 0; i < 4; i++) {
        particles.push({
          x: tx * TILE + 8, y: ty * TILE + 8,
          vx: (i % 2 ? 75 : -75), vy: (i < 2 ? -180 : -110), rot: 0, t: 0.9
        });
      }
    } else {
      audio.sfx('stomp');
    }
  }
}

function hurtPlayer(fell = false) {
  if (!fell && (player.inv > 0 || player.star > 0)) return;
  if (!fell && player.form > 0) {
    player.form = 0; player.h = 15; player.y += 9; player.inv = 2.0;
    audio.sfx('hurt'); haptic('heavy');
    return;
  }
  lives--; elLives.textContent = String(lives);
  audio.sfx('hurt'); haptic('heavy');
  if (lives <= 0) {
    state = 'over'; audio.stopMusic();
    ovTitle.textContent = 'GAME OVER';
    ovSub.innerHTML = `Счёт: ${score}<br>Рекорд: <b>${hiScore}</b>`;
    overlay.classList.remove('hidden');
    return;
  }
  // Продолжение с того же места (или последней безопасной точки при падении)
  if (fell) {
    // После падения всегда возвращаем маленькую форму; safeY хранит уровень пола (ноги героя).
    player.form = 0;
    player.h = 15;
    player.x = player.safeX;
    player.y = player.safeY - player.h - 8;
  }
  player.vx = 0; player.vy = -120; player.inv = 2.5;
}

function update(dt) {
  animT += dt;
  if (player.inv > 0) player.inv -= dt;
  if (player.star > 0) {
    player.star -= dt;
    if (player.star <= 0) audio.setMusic(lvl.theme);
  }
  if (fireCD > 0) fireCD -= dt;

  // Управление героем
  const maxSpd = keys.b ? 148 : 108;
  if (keys.left) { player.vx = Math.max(player.vx - 520 * dt, -maxSpd); player.dir = -1; }
  else if (keys.right) { player.vx = Math.min(player.vx + 520 * dt, maxSpd); player.dir = 1; }
  else player.vx *= Math.pow(0.001, dt);

  if (keys.a && player.onGround) {
    player.vy = -360; // Достаточный запас высоты и времени для перепрыгивания высоких труб
    player.onGround = false;
    audio.sfx('jump');
  }
  if (keys.b && player.form === 2 && fireCD <= 0 && fireballs.length < 3) {
    fireballs.push({ x: player.x + (player.dir > 0 ? 12 : -4), y: player.y + 8, vx: player.dir * 220, vy: 20, t: 2.0 });
    fireCD = 0.28; audio.sfx('fire');
  }

  player.vy = Math.min(player.vy + 780 * dt, 380);

  // Горизонтальные столкновения: проверяем все пересечённые колонки,
  // а не только конечную кромку. Это исключает проскальзывание сквозь трубы.
  const prevX = player.x;
  const nextX = player.x + player.vx * dt;
  const topTile = Math.floor((player.y + 1) / TILE);
  const bottomTile = Math.floor((player.y + player.h - 1) / TILE);
  if (player.vx > 0) {
    const firstCol = Math.floor((prevX + player.w - 0.001) / TILE);
    const lastCol = Math.floor((nextX + player.w - 0.001) / TILE);
    let blockCol = -1;
    for (let col = firstCol; col <= lastCol && blockCol < 0; col++) {
      for (let row = topTile; row <= bottomTile; row++) {
        if (isSolid(col, row)) { blockCol = col; break; }
      }
    }
    player.x = blockCol >= 0 ? blockCol * TILE - player.w - 0.01 : nextX;
  } else if (player.vx < 0) {
    const firstCol = Math.floor((prevX + 0.001) / TILE);
    const lastCol = Math.floor((nextX + 0.001) / TILE);
    let blockCol = -1;
    for (let col = firstCol; col >= lastCol && blockCol < 0; col--) {
      for (let row = topTile; row <= bottomTile; row++) {
        if (isSolid(col, row)) { blockCol = col; break; }
      }
    }
    player.x = blockCol >= 0 ? (blockCol + 1) * TILE + 0.01 : nextX;
  } else {
    player.x = nextX;
  }
  if (player.x < 0) player.x = 0;
  if (player.vx !== 0 && player.x !== nextX) player.vx = 0;

  // Вертикальные столкновения: swept check, чтобы не проходить сквозь тайлы
  const prevY = player.y;
  const prevBottom = prevY + player.h;
  player.y += player.vy * dt;
  const nextBottom = player.y + player.h;
  player.onGround = false;

  const leftTile = Math.floor((player.x + 1) / TILE);
  const rightTile = Math.floor((player.x + player.w - 1) / TILE);

  if (player.vy >= 0) {
    // Ищем первый твёрдый ряд, пересечённый ногами героя за этот кадр.
    const firstRow = Math.floor((prevBottom - 0.001) / TILE);
    const lastRow = Math.floor((nextBottom + 0.001) / TILE);
    let landedRow = -1;
    for (let row = firstRow; row <= lastRow && landedRow < 0; row++) {
      for (let col = leftTile; col <= rightTile; col++) {
        if (isSolid(col, row)) { landedRow = row; break; }
      }
    }
    if (landedRow >= 0) {
      player.y = landedRow * TILE - player.h;
      player.vy = 0;
      player.onGround = true;
      for (let col = leftTile; col <= rightTile; col++) {
        const tile = lvl.g[landedRow]?.[col];
        if (tile === 'G' || tile === 'H') {
          player.safeX = player.x;
          player.safeY = player.y + player.h;
          break;
        }
      }
    }
  } else {
    // Удар головой: проверяем пересечение верхней границы тайла.
    const firstRow = Math.floor((prevY + 0.001) / TILE);
    const lastRow = Math.floor((player.y + 0.001) / TILE);
    let hitRow = -1;
    for (let row = firstRow; row >= lastRow && hitRow < 0; row--) {
      for (let col = leftTile; col <= rightTile; col++) {
        if (isSolid(col, row)) { hitRow = row; break; }
      }
    }
    if (hitRow >= 0) {
      player.y = (hitRow + 1) * TILE + 0.01;
      player.vy = 0;
      for (let col = leftTile; col <= rightTile; col++) {
        if (isSolid(col, hitRow)) hitBlock(col, hitRow);
      }
    }
  }

  // Подстраховка для точного контакта с полом при малой скорости.
  if (!player.onGround && player.vy >= 0) {
    const footRow = Math.floor((player.y + player.h + 0.5) / TILE);
    for (let col = leftTile; col <= rightTile; col++) {
      if (isSolid(col, footRow)) {
        player.y = footRow * TILE - player.h;
        player.vy = 0;
        player.onGround = true;
        break;
      }
    }
  }

  // Движущиеся платформы
  for (const pl of lvl.platforms) {
    pl.x += pl.vx * dt;
    if (pl.x < pl.minX || pl.x > pl.maxX) pl.vx *= -1;
    const px = pl.x * TILE, py = pl.y * TILE, pw = pl.w * TILE;
    const overlapsPlatform = player.x + player.w > px && player.x < px + pw;
    const crossedPlatformTop = prevBottom <= py + 2 && player.y + player.h >= py;
    if (player.vy >= 0 && overlapsPlatform && crossedPlatformTop) {
      player.y = py - player.h; player.vy = 0; player.onGround = true;
      player.x += pl.vx * dt * TILE;
    }
  }

  // Сбор монет на карте и проверка лавы/пропасти
  const ptx = Math.floor((player.x + 6) / TILE), pty = Math.floor((player.y + 8) / TILE);
  if (lvl.g[pty]?.[ptx] === 'C') {
    lvl.g[pty][ptx] = '.';
    coins++; elCoins.textContent = String(coins).padStart(2, '0');
    addScore(100, ptx * TILE, pty * TILE); audio.sfx('coin');
  }
  if (lvl.g[Math.floor((player.y + player.h - 2) / TILE)]?.[ptx] === 'L' || player.y > ROWS * TILE + 16) {
    hurtPlayer(true);
  }

  // Бонусы
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    if (it.type !== 'flower') {
      it.vy = Math.min(it.vy + 600 * dt, 260);
      it.x += it.vx * dt;
      if (isSolid(Math.floor((it.x + (it.vx > 0 ? 15 : 0)) / TILE), Math.floor((it.y + 8) / TILE))) it.vx *= -1;
      it.y += it.vy * dt;
      const ity = Math.floor((it.y + 16) / TILE);
      if (isSolid(Math.floor((it.x + 8) / TILE), ity)) { it.y = ity * TILE - 16; it.vy = it.type === 'star' ? -190 : 0; }
    }
    if (Math.abs(player.x - it.x) < 14 && Math.abs(player.y - it.y) < player.h) {
      if (it.type === 'mushroom' && player.form === 0) { player.form = 1; player.y -= 9; player.h = 24; }
      else if (it.type === 'flower') { if (player.form === 0) { player.y -= 9; player.h = 24; } player.form = 2; }
      else if (it.type === 'star') { player.star = 9.0; audio.setMusic('star'); }
      addScore(1000, it.x, it.y); audio.sfx('power'); items.splice(i, 1);
    }
  }

  // Огненные шары
  for (let i = fireballs.length - 1; i >= 0; i--) {
    const f = fireballs[i];
    f.t -= dt; f.vy += 600 * dt; f.x += f.vx * dt; f.y += f.vy * dt;
    if (isSolid(Math.floor(f.x / TILE), Math.floor((f.y + 4) / TILE))) { f.vy = -170; }
    if (f.t <= 0 || isSolid(Math.floor((f.x + 4) / TILE), Math.floor(f.y / TILE))) fireballs.splice(i, 1);
  }

  // Враги
  for (const e of lvl.enemies) {
    if (!e.alive) { if (e.flat > 0) e.flat -= dt; continue; }
    if (Math.abs(e.px - player.x) > canvas.width + 64) continue;
    if (e.type === 'flyer') {
      e.px += e.vx * dt; e.py = e.baseY + Math.sin(animT * 3.5 + e.x) * 22;
      if (e.px < (e.x - 5) * TILE || e.px > (e.x + 5) * TILE) e.vx *= -1;
    } else {
      e.vy = Math.min(e.vy + 650 * dt, 300);
      const nextEnemyX = e.px + e.vx * dt;
      const wallCol = Math.floor((nextEnemyX + (e.vx > 0 ? 15 : 0)) / TILE);
      if (e.vx !== 0 && isSolid(wallCol, Math.floor((e.py + 8) / TILE))) {
        if (e.shell && Math.abs(e.vx) > 0) {
          // Панцирь отскакивает от стен, но не застревает в бесконечном цикле.
          e.px = e.vx > 0 ? wallCol * TILE - 16 : (wallCol + 1) * TILE;
          e.vx *= -1;
          e.shellBounces = (e.shellBounces || 0) + 1;
          if (e.shellBounces >= 4) e.vx = 0;
        } else {
          e.vx *= -1;
        }
      } else {
        e.px = nextEnemyX;
      }
      e.py += e.vy * dt;
      const ety = Math.floor((e.py + 16) / TILE);
      if (isSolid(Math.floor((e.px + 8) / TILE), ety)) { e.py = ety * TILE - 16; e.vy = 0; }
    }
    // Движущийся панцирь уничтожает встречных врагов.
    if (e.alive && e.shell && Math.abs(e.vx) > 0) {
      for (const target of lvl.enemies) {
        if (target === e || !target.alive) continue;
        const hit = e.px < target.px + 16 && e.px + 16 > target.px &&
          e.py < target.py + 16 && e.py + 16 > target.py;
        if (hit) {
          target.alive = false;
          target.flat = 0.5;
          addScore(200, target.px, target.py);
          audio.sfx('stomp');
        }
      }
    }
    // Попадание фаерболом
    for (let fi = fireballs.length - 1; fi >= 0; fi--) {
      const f = fireballs[fi];
      if (Math.abs(f.x - e.px) < 14 && Math.abs(f.y - e.py) < 14) {
        fireballs.splice(fi, 1);
        if (e.type !== 'beetle') { e.alive = false; addScore(200, e.px, e.py); audio.sfx('stomp'); }
      }
    }
    // Столкновение с игроком
    const overlapsEnemy = player.x < e.px + 16 && player.x + player.w > e.px &&
      player.y < e.py + 16 && player.y + player.h > e.py;
    if (e.alive && overlapsEnemy) {
      if (player.star > 0) { e.alive = false; addScore(200, e.px, e.py); audio.sfx('stomp'); }
      else if (player.vy > 0 && player.y + player.h - e.py < 9) {
        player.y = e.py - player.h;
        player.vy = -210; audio.sfx('stomp');
        if (e.type === 'koopa' && !e.shell) {
          e.shell = true; e.vx = 0; e.shellBounces = 0;
          addScore(100, e.px, e.py);
        }
        else if (e.shell && e.vx === 0) {
          e.vx = player.x < e.px ? 180 : -180;
          e.shellBounces = 0;
        }
        else { e.alive = false; e.flat = 0.5; addScore(200, e.px, e.py); }
      } else {
        hurtPlayer(false);
      }
    }
  }

  // Кусающие цветы в трубах (не вылезают, если игрок рядом; ждут 2.8с)
  for (const p of piranhas) {
    const near = Math.abs(player.x + 6 - p.x) < 26;
    if (p.state === 'wait') {
      p.timer -= dt;
      if (p.timer <= 0 && !near) p.state = 'up';
    } else if (p.state === 'up') {
      p.offset -= 28 * dt;
      if (p.offset <= 0) { p.offset = 0; p.state = 'hold'; p.timer = 1.2; }
    } else if (p.state === 'hold') {
      p.timer -= dt; if (p.timer <= 0) p.state = 'down';
    } else if (p.state === 'down') {
      p.offset += 28 * dt;
      if (p.offset >= 18) { p.offset = 18; p.state = 'wait'; p.timer = 2.8; }
    }
    if (p.offset < 14 && Math.abs(player.x + 6 - p.x) < 11 && Math.abs((player.y + player.h) - (p.topY - 16 + p.offset + 8)) < 14) {
      hurtPlayer(false);
    }
  }

  // Огненные барьеры замка
  for (const fb of lvl.firebars) {
    fb.angle += fb.speed * dt;
    for (let k = 1; k <= fb.len; k++) {
      const fx = fb.x * TILE + Math.cos(fb.angle) * k * 8;
      const fy = fb.y * TILE + Math.sin(fb.angle) * k * 8;
      if (Math.abs(player.x + 6 - fx) < 8 && Math.abs(player.y + player.h / 2 - fy) < 10) hurtPlayer(false);
    }
  }

  // Мини-босс 1-4
  if (boss && boss.alive) {
    boss.x += boss.vx * dt;
    if (boss.x < 151 * TILE || boss.x > 163 * TILE) boss.vx *= -1;
    for (let fi = fireballs.length - 1; fi >= 0; fi--) {
      const f = fireballs[fi];
      if (f.x > boss.x && f.x < boss.x + boss.w && f.y > boss.y && f.y < boss.y + boss.h) {
        fireballs.splice(fi, 1); boss.hp--; audio.sfx('stomp');
        if (boss.hp <= 0) { boss.alive = false; addScore(5000, boss.x, boss.y); }
      }
    }
    if (Math.abs(player.x - boss.x) < 20 && Math.abs(player.y - boss.y) < 22) hurtPlayer(false);
  }

  // Частицы и всплывающие очки
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.t -= dt; p.vy += 580 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += 10 * dt;
    if (p.t <= 0) particles.splice(i, 1);
  }
  for (let i = texts.length - 1; i >= 0; i--) {
    texts[i].y -= 24 * dt; texts[i].t -= dt; if (texts[i].t <= 0) texts.splice(i, 1);
  }

  // Финиш подуровня / победа
  if (player.x >= lvl.flagX * TILE) {
    audio.sfx('win'); addScore(2000);
    if (lvlIdx < 3) loadLevel(lvlIdx + 1, true);
    else {
      state = 'win'; audio.stopMusic();
      ovTitle.textContent = 'ПОБЕДА! МИР 1 ПРОЙДЕН';
      ovSub.innerHTML = `Счёт: ${score}<br>Рекорд: <b>${hiScore}</b>`;
      overlay.classList.remove('hidden');
    }
  }

  // Камера
  const targetCam = Math.max(0, Math.min(player.x - canvas.width * 0.35, lvl.W * TILE - canvas.width));
  camX += (targetCam - camX) * Math.min(1, dt * 10);
}

function draw() {
  ctx.fillStyle = lvl ? lvl.bg : '#5c94fc';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (!lvl) return;

  ctx.save();
  ctx.translate(-Math.floor(camX), 0);

  // Кусающие цветы рисуются ДО труб и обрезаются по верхнему краю трубы
  for (const p of piranhas) {
    if (p.x < camX - 32 || p.x > camX + canvas.width + 32) continue;
    ctx.save();
    ctx.beginPath(); ctx.rect(p.x - 16, p.topY - 24, 32, 24); ctx.clip();
    ctx.drawImage(SPR.piranha, p.x - 8, p.topY - 16 + p.offset);
    ctx.restore();
  }

  // Viewport Culling для тайлов
  const c0 = Math.max(0, Math.floor(camX / TILE) - 1);
  const c1 = Math.min(lvl.W - 1, Math.ceil((camX + canvas.width) / TILE) + 1);
  for (let y = 0; y < ROWS; y++) {
    for (let x = c0; x <= c1; x++) {
      const ch = lvl.g[y][x];
      if (ch === '.') continue;
      const px = x * TILE, py = y * TILE;
      if (ch === 'G') ctx.drawImage(SPR[`ground_${lvl.biome}`], px, py);
      else if (ch === 'B') ctx.drawImage(SPR[`brick_${lvl.biome}`], px, py);
      else if (ch === '?') ctx.drawImage(SPR.qblock, px, py);
      else if (ch === 'U') ctx.drawImage(SPR.used, px, py);
      else if (ch === 'H') ctx.drawImage(SPR.hard, px, py);
      else if (ch === 'L') ctx.drawImage(SPR.lava, px, py);
      else if (ch === 'C') ctx.drawImage(SPR.coin, px, py);
      else if (ch === 'P') {
        ctx.fillStyle = '#00a800'; ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = '#7ef25a'; ctx.fillRect(px + 2, py, 4, TILE);
        ctx.fillStyle = '#005000'; ctx.fillRect(px + 12, py, 4, TILE);
      }
    }
  }

  // Флагшток / Топор
  ctx.fillStyle = '#ddd'; ctx.fillRect(lvl.flagX * TILE + 6, 3 * TILE, 3, (GROUND_Y - 3) * TILE);
  ctx.fillStyle = lvlIdx === 3 ? '#ffd84d' : '#24b424';
  ctx.fillRect(lvl.flagX * TILE + 9, 3 * TILE + 2, 12, 10);

  // Платформы
  ctx.fillStyle = '#f89800';
  for (const pl of lvl.platforms) ctx.fillRect(pl.x * TILE, pl.y * TILE, pl.w * TILE, 6);

  // Бонусы
  for (const it of items) ctx.drawImage(SPR[it.type], it.x, it.y);

  // Враги
  for (const e of lvl.enemies) {
    if (e.px < camX - 32 || e.px > camX + canvas.width + 32) continue;
    if (!e.alive) { if (e.flat > 0) ctx.drawImage(SPR.goombaFlat, e.px, e.py); continue; }
    const side = e.vx > 0 ? 'R' : 'L';
    if (e.type === 'goomba') ctx.drawImage(Math.floor(animT * 6) % 2 ? SPR.goomba1 : SPR.goomba2, e.px, e.py);
    else if (e.type === 'koopa' || e.type === 'flyer') ctx.drawImage(e.shell ? SPR.shell : SPR[`koopa_${side}`], e.px, e.py);
    else if (e.type === 'beetle') ctx.drawImage(SPR[`beetle_${side}`], e.px, e.py);
  }

  // Огненные барьеры
  ctx.fillStyle = '#ff6000';
  for (const fb of lvl.firebars) {
    for (let k = 1; k <= fb.len; k++) {
      ctx.beginPath();
      ctx.arc(fb.x * TILE + Math.cos(fb.angle) * k * 8, fb.y * TILE + Math.sin(fb.angle) * k * 8, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Мини-босс
  if (boss && boss.alive) {
    ctx.fillStyle = '#1d8a1d'; ctx.fillRect(boss.x, boss.y, boss.w, boss.h);
    ctx.fillStyle = '#ffd84d'; ctx.fillRect(boss.x + 4, boss.y - 4, 20, 4);
    ctx.fillStyle = '#e52521'; ctx.fillRect(boss.x + 6, boss.y + 8, 5, 5); ctx.fillRect(boss.x + 17, boss.y + 8, 5, 5);
  }

  // Фаерболы и осколки
  ctx.fillStyle = '#ffe848';
  for (const f of fireballs) { ctx.beginPath(); ctx.arc(f.x, f.y, 3.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#c84c0c';
  for (const p of particles) ctx.fillRect(p.x - 3, p.y - 3, 6, 6);

  // Герой
  if (player.inv <= 0 || Math.floor(animT * 18) % 2 === 0) {
    const pose = !player.onGround ? 'jump' : (Math.abs(player.vx) > 15 && Math.floor(animT * 10) % 2 ? 'run' : 'idle');
    const prefix = player.form === 2 ? 'hero_f' : 'hero_s';
    const spr = SPR[`${prefix}_${pose}_${player.dir > 0 ? 'R' : 'L'}`];
    if (player.star > 0) ctx.filter = `hue-rotate(${Math.floor(animT * 720) % 360}deg)`;
    ctx.drawImage(spr, player.x - 2, player.y, 16, player.h);
    ctx.filter = 'none';
  }

  // Всплывающие очки
  ctx.fillStyle = '#fff'; ctx.font = 'bold 8px monospace';
  for (const t of texts) ctx.fillText(t.txt, t.x, t.y);

  ctx.restore();
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state === 'play') update(dt);
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
