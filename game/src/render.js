// Every pixel Glimmerdeep draws: title, map, combat, rewards, rest and endings.
// Canvas 2D only, no images: creatures and card art are drawn shapes, so the game
// is original art made of its own code. Each draw function records the rectangles
// the player can click into `ui.clickables` for main.js to hit-test.
import { CARDS } from './cards.js';
import { intentText } from './enemies.js';
import { ROOM_LABEL } from './map.js';
import { MAX_ENERGY } from './combat.js';

export const VIEW = { W: 1280, H: 720 };

const INK = '#f3e9d2';
const DIM = '#b8ab8d';
const AMBER = '#ffb347';
const EMBER = '#f06a4a';
const TEAL = '#7ec8c9';
const PANEL = 'rgba(20, 16, 34, 0.92)';
const CARD_W = 168;
const CARD_H = 216;

export function drawBackground(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.H);
  g.addColorStop(0, '#17122b');
  g.addColorStop(0.55, '#241a3d');
  g.addColorStop(1, '#120e1e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  // Drifting ember motes.
  ctx.save();
  for (let i = 0; i < 26; i += 1) {
    const x = (i * 173 + t * 12) % VIEW.W;
    const y = (i * 97 + Math.sin(t * 0.4 + i) * 14 + 720) % VIEW.H;
    ctx.globalAlpha = 0.12 + (i % 3) * 0.06;
    ctx.fillStyle = i % 4 === 0 ? AMBER : '#c98a5e';
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function button(ctx, ui, x, y, w, h, label, action, data, enabled = true) {
  ctx.fillStyle = enabled ? '#3a2b18' : '#2a2438';
  ctx.strokeStyle = enabled ? AMBER : '#555';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, 18, enabled ? INK : '#777');
  if (enabled) ui.clickables.push({ x, y, w, h, action, data });
  return { x, y, w, h };
}

function hpBar(ctx, x, y, w, hp, maxHp, color = EMBER) {
  ctx.fillStyle = '#0c0916';
  roundRect(ctx, x, y, w, 14, 7);
  ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  if (frac > 0) {
    ctx.fillStyle = color;
    roundRect(ctx, x, y, w * frac, 14, 7);
    ctx.fill();
  }
  ctx.strokeStyle = '#00000088';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, 14, 7);
  ctx.stroke();
  text(ctx, `${hp} / ${maxHp}`, x + w / 2, y + 8, 11, '#fff', 'center', '700');
}

/** The player: a small lantern-keeper with a glowing lamp. */
function drawKeeper(ctx, x, y, scale, block) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Glow.
  const glow = ctx.createRadialGradient(0, -34, 4, 0, -34, 52);
  glow.addColorStop(0, 'rgba(255, 179, 71, 0.55)');
  glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -34, 52, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = '#4a3a6e';
  ctx.beginPath();
  ctx.moveTo(-16, 26);
  ctx.quadraticCurveTo(-20, -8, 0, -14);
  ctx.quadraticCurveTo(20, -8, 16, 26);
  ctx.closePath();
  ctx.fill();
  // Hood and face shadow.
  ctx.fillStyle = '#2c2350';
  ctx.beginPath();
  ctx.arc(0, -12, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1430';
  ctx.beginPath();
  ctx.arc(0, -10, 7, 0, Math.PI * 2);
  ctx.fill();
  // Lantern.
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, -30, 12, 18);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(16, -28, 8, 14);
  if (block > 0) {
    ctx.strokeStyle = TEAL;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 2, 34, 0, Math.PI * 2);
    ctx.stroke();
    text(ctx, `🛡 ${block}`, 0, -52, 15, TEAL, 'center', '700');
  }
  ctx.restore();
}

/** Enemy art: simple original creatures drawn from circles, wings and eyes. */
function drawCreature(ctx, art, x, y, size, color, t, hovered) {
  ctx.save();
  ctx.translate(x, y);
  const bob = Math.sin(t * 2 + x) * 3;
  ctx.translate(0, bob);
  if (hovered) {
    ctx.strokeStyle = 'rgba(255, 179, 71, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.62, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = color;
  if (art === 'mote') {
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(-size * 0.2, size * 0.16, size * 0.16, 0, Math.PI * 2);
    ctx.arc(size * 0.2, size * 0.18, size * 0.13, 0, Math.PI * 2);
    ctx.fill();
  } else if (art === 'bat') {
    ctx.beginPath();
    ctx.moveTo(-size * 0.55, -size * 0.1);
    ctx.quadraticCurveTo(-size * 0.3, -size * 0.55, 0, -size * 0.15);
    ctx.quadraticCurveTo(size * 0.3, -size * 0.55, size * 0.55, -size * 0.1);
    ctx.quadraticCurveTo(size * 0.25, size * 0.05, 0, -size * 0.05);
    ctx.quadraticCurveTo(-size * 0.25, size * 0.05, -size * 0.55, -size * 0.1);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, size * 0.08, size * 0.26, 0, Math.PI * 2);
    ctx.fill();
  } else if (art === 'gnawer') {
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.42, size * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(size * 0.3, -size * 0.18, size * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(size * 0.42, -size * 0.08);
    ctx.lineTo(size * 0.5, size * 0.06);
    ctx.lineTo(size * 0.36, size * 0.02);
    ctx.closePath();
    ctx.fill();
  } else if (art === 'wisp') {
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.5);
    ctx.quadraticCurveTo(size * 0.32, -size * 0.1, size * 0.14, size * 0.34);
    ctx.quadraticCurveTo(0, size * 0.48, -size * 0.14, size * 0.34);
    ctx.quadraticCurveTo(-size * 0.32, -size * 0.1, 0, -size * 0.5);
    ctx.fill();
  } else if (art === 'spider') {
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    for (let leg = 0; leg < 4; leg += 1) {
      const a = -0.9 + leg * 0.6;
      ctx.beginPath();
      ctx.moveTo(-size * 0.2, 0);
      ctx.lineTo(-size * 0.2 + Math.cos(a) * size * 0.5, Math.sin(a) * size * 0.4);
      ctx.moveTo(size * 0.2, 0);
      ctx.lineTo(size * 0.2 - Math.cos(a) * size * 0.5, Math.sin(a) * size * 0.4);
      ctx.stroke();
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.3, size * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.arc(-size * 0.08, -size * 0.08, size * 0.05, 0, Math.PI * 2);
    ctx.arc(size * 0.08, -size * 0.08, size * 0.05, 0, Math.PI * 2);
    ctx.fill();
  } else if (art === 'flame') {
    const flick = Math.sin(t * 6) * size * 0.05;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.55);
    ctx.quadraticCurveTo(size * 0.4 + flick, -size * 0.1, size * 0.18, size * 0.3);
    ctx.quadraticCurveTo(0, size * 0.45, -size * 0.18, size * 0.3);
    ctx.quadraticCurveTo(-size * 0.4 - flick, -size * 0.1, 0, -size * 0.55);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(0, size * 0.08, size * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eyes.
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#1a1430';
  ctx.beginPath();
  ctx.arc(-size * 0.09, -size * 0.04, size * 0.045, 0, Math.PI * 2);
  ctx.arc(size * 0.09, -size * 0.04, size * 0.045, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The small glyph drawn on a card face, keyed by the card's `art`. */
function drawCardArt(ctx, art, cx, cy, s, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  if (art === 'slash') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.5, s * 0.5);
    ctx.lineTo(s * 0.5, -s * 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.2, s * 0.5);
    ctx.lineTo(s * 0.5, -s * 0.2);
    ctx.stroke();
  } else if (art === 'shield') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.55);
    ctx.lineTo(s * 0.45, -s * 0.3);
    ctx.lineTo(s * 0.45, s * 0.1);
    ctx.quadraticCurveTo(s * 0.4, s * 0.5, 0, s * 0.6);
    ctx.quadraticCurveTo(-s * 0.4, s * 0.5, -s * 0.45, s * 0.1);
    ctx.lineTo(-s * 0.45, -s * 0.3);
    ctx.closePath();
    ctx.stroke();
  } else if (art === 'ember' || art === 'flame' || art === 'burst') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.55);
    ctx.quadraticCurveTo(s * 0.4, 0, s * 0.15, s * 0.4);
    ctx.quadraticCurveTo(0, s * 0.55, -s * 0.15, s * 0.4);
    ctx.quadraticCurveTo(-s * 0.4, 0, 0, -s * 0.55);
    ctx.fill();
  } else if (art === 'fan' || art === 'volley' || art === 'rain' || art === 'lance') {
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * s * 0.3, s * 0.4);
      ctx.lineTo(i * s * 0.3 + i * s * 0.15, -s * 0.45);
      ctx.stroke();
    }
  } else if (art === 'mend' || art === 'oath') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.4);
    ctx.lineTo(0, s * 0.4);
    ctx.moveTo(-s * 0.4, 0);
    ctx.lineTo(s * 0.4, 0);
    ctx.stroke();
  } else if (art === 'smoke') {
    ctx.beginPath();
    ctx.arc(-s * 0.2, s * 0.1, s * 0.28, 0, Math.PI * 2);
    ctx.arc(s * 0.2, -s * 0.1, s * 0.28, 0, Math.PI * 2);
    ctx.stroke();
  } else if (art === 'brand' || art === 'spray') {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function wrapText(ctx, str, x, y, maxW, size, color, lineH) {
  ctx.fillStyle = color;
  ctx.font = `500 ${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineH));
}

/** One card in the hand (or in a reward row). */
function drawCard(ctx, ui, card, x, y, opts = {}) {
  const { hovered = false, selected = false, playable = true, index = -1, action = 'play-card' } = opts;
  const w = CARD_W;
  const h = CARD_H;
  const lift = hovered ? -18 : 0;
  const top = y + lift;
  ctx.save();
  if (!playable) ctx.globalAlpha = 0.62;
  ctx.fillStyle = selected ? '#4a3413' : '#241d33';
  ctx.strokeStyle = selected ? AMBER : (card.type === 'attack' ? '#b0573f' : '#4a7a8a');
  ctx.lineWidth = selected ? 3 : 2;
  roundRect(ctx, x, top, w, h, 10);
  ctx.fill();
  ctx.stroke();
  // Cost orb.
  ctx.fillStyle = '#1d4e6b';
  ctx.beginPath();
  ctx.arc(x + 20, top + 20, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9fd8ef';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, String(card.cost), x + 20, top + 21, 17, '#fff', 'center', '700');
  text(ctx, card.name, x + w / 2, top + 22, 14, INK, 'center', '700');
  drawCardArt(ctx, card.art, x + w / 2, top + 82, 26, card.type === 'attack' ? '#ffb347' : '#7ec8c9');
  ctx.strokeStyle = '#ffffff22';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 14, top + 128);
  ctx.lineTo(x + w - 14, top + 128);
  ctx.stroke();
  wrapText(ctx, card.text, x + w / 2, top + 152, w - 24, 13, DIM, 17);
  text(ctx, card.type === 'attack' ? 'ATTACK' : 'SKILL', x + w / 2, top + h - 16, 10, '#8d819f', 'center', '700');
  ctx.restore();
  ui.clickables.push({ x, y: top, w, h, action, data: { index } });
  return { x, y: top, w, h };
}

function drawTopBar(ctx, run) {
  ctx.fillStyle = 'rgba(10, 8, 18, 0.75)';
  ctx.fillRect(0, 0, VIEW.W, 54);
  text(ctx, 'GLIMMERDEEP', 24, 28, 20, AMBER, 'left', '700');
  text(ctx, `Depth ${run.map.depth}  ·  Room ${run.map.current ? ROOM_LABEL[run.map.current.type] : 'Entrance'}`, 640, 28, 15, DIM);
  // HP.
  text(ctx, 'HP', 950, 20, 12, DIM, 'left', '700');
  hpBar(ctx, 980, 12, 140, run.hp, run.maxHp);
  text(ctx, `Deck ${run.deck.length}`, 1210, 20, 12, DIM, 'right');
  text(ctx, `Rooms cleared: ${run.stats.roomsCleared}`, 1210, 40, 12, DIM, 'right');
}

function drawFloaters(ctx, floaters) {
  for (const f of floaters) {
    // Resolve the anchor once: enemies carry their last drawn position.
    if (f.x === undefined) {
      if (f.target === 'player') {
        f.x = 180;
        f.y = 420;
      } else {
        f.x = f.target._x ?? 640;
        f.y = (f.target._y ?? 200) - 30;
      }
    }
    const age = f.age ?? 0;
    const alpha = Math.max(0, 1 - age / 1.1);
    const y = f.y - age * 42;
    ctx.globalAlpha = alpha;
    const color = f.kind === 'dmg' ? '#ff8a6a' : f.kind === 'hurt' ? '#ff5a4a' : f.kind === 'heal' ? '#8ae6a0' : f.kind === 'block' ? TEAL : AMBER;
    text(ctx, f.text, f.x, y, 20, color, 'center', '800');
    ctx.globalAlpha = 1;
  }
}

export function drawTitle(ctx, ui, t) {
  text(ctx, 'GLIMMERDEEP', 640, 210, 64, AMBER, 'center', '800');
  text(ctx, 'A lantern-keeper’s descent · a roguelike deckbuilder', 640, 268, 20, DIM);
  drawKeeper(ctx, 640, 380, 2.2, 0);
  text(ctx, 'Build a deck. Read the intents. Reach the Hollow Flame — and put it out.', 640, 500, 17, INK);
  text(ctx, 'Click a card to play it · click an enemy to target it · E ends your turn', 640, 530, 14, DIM);
  button(ctx, ui, 540, 566, 200, 52, 'Begin the Descent', 'start-run');
  text(ctx, 'Every run is a new map. Death ends the run — the lantern stays lit.', 640, 660, 13, '#8d819f');
}

export function drawMap(ctx, ui, run, t) {
  const map = run.map;
  drawTopBar(ctx, run);
  text(ctx, 'Choose your road', 640, 92, 26, INK, 'center', '700');
  text(ctx, 'Clear the room, then pick any glowing room in the next column.', 640, 122, 14, DIM);
  const available = new Set((run.available || []).map((r) => r.id));
  // Path lines between columns.
  ctx.strokeStyle = '#ffffff22';
  ctx.lineWidth = 2;
  for (let c = 0; c < map.columns.length - 1; c += 1) {
    for (const a of map.columns[c]) {
      for (const b of map.columns[c + 1]) {
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }
  // Entrance marker.
  if (map.current === null) {
    ctx.fillStyle = AMBER;
    ctx.beginPath();
    ctx.arc(60, 360, 12, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'Entrance', 60, 396, 12, DIM);
  }
  for (const col of map.columns) {
    for (const room of col) {
      const isCurrent = map.current === room;
      const isAvailable = available.has(room.id);
      const pulse = isAvailable ? 0.7 + Math.sin(t * 4) * 0.3 : 1;
      ctx.globalAlpha = room.cleared ? 0.45 : 1;
      ctx.fillStyle = room.type === 'boss' ? '#5e1f1f' : room.type === 'elite' ? '#3d2b5e' : room.type === 'rest' ? '#1f4a3a' : room.type === 'cache' ? '#4a3a18' : '#2c2350';
      ctx.strokeStyle = isCurrent ? AMBER : isAvailable ? `rgba(255,179,71,${pulse})` : '#6b5f8a';
      ctx.lineWidth = isAvailable || isCurrent ? 3 : 2;
      ctx.beginPath();
      ctx.arc(room.x, room.y, room.type === 'boss' ? 34 : 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const glyph = room.type === 'battle' ? '⚔' : room.type === 'elite' ? '☠' : room.type === 'rest' ? '✦' : room.type === 'cache' ? '◆' : '♛';
      text(ctx, glyph, room.x, room.y + 1, room.type === 'boss' ? 30 : 22, INK);
      text(ctx, ROOM_LABEL[room.type], room.x, room.y + (room.type === 'boss' ? 52 : 44), 12, isAvailable ? AMBER : DIM);
      if (isAvailable) ui.clickables.push({ x: room.x - 30, y: room.y - 30, w: 60, h: 60, action: 'enter-room', data: { roomId: room.id } });
      ctx.globalAlpha = 1;
    }
  }
  // Legend.
  text(ctx, '⚔ Battle    ☠ Elite    ✦ Rest — heal    ◆ Cache — new card    ♛ Boss — ends the run', 640, 692, 13, DIM);
}

export function drawCombat(ctx, ui, run, combat, state, t) {
  drawTopBar(ctx, run);
  const alive = combat.enemies;
  const spacing = alive.length > 1 ? 300 : 0;
  alive.forEach((enemy, i) => {
    const cx = 640 + (i - (alive.length - 1) / 2) * spacing;
    const cy = 210;
    enemy._x = cx;
    enemy._y = cy;
    const hovered = state.hoverEnemy === i;
    drawCreature(ctx, enemy.art, cx, cy, 150, enemy.color, t, hovered || state.targeting);
    // Intent badge.
    if (enemy.intent) {
      ctx.fillStyle = 'rgba(10, 8, 18, 0.85)';
      ctx.strokeStyle = AMBER;
      ctx.lineWidth = 1.5;
      roundRect(ctx, cx - 74, cy - 108, 148, 30, 8);
      ctx.fill();
      ctx.stroke();
      text(ctx, intentText(enemy.intent), cx, cy - 92, 14, AMBER, 'center', '700');
      text(ctx, enemy.intent.label, cx, cy - 62, 11, DIM, 'center', '500');
    }
    hpBar(ctx, cx - 80, cy + 84, 160, enemy.hp, enemy.maxHp);
    text(ctx, enemy.name, cx, cy + 66, 16, INK, 'center', '700');
    // Statuses.
    const statuses = [];
    if (enemy.smoulder) statuses.push(`Smoulder ${enemy.smoulder}`);
    if (enemy.expose) statuses.push(`Exposed ${enemy.expose}`);
    if (enemy.douse) statuses.push(`Doused ${enemy.douse}`);
    if (enemy.str) statuses.push(`Str ${enemy.str}`);
    if (enemy.block) statuses.push(`Block ${enemy.block}`);
    if (statuses.length) text(ctx, statuses.join(' · '), cx, cy + 116, 12, TEAL);
    ui.clickables.push({ x: cx - 80, y: cy - 110, w: 160, h: 220, action: 'target-enemy', data: { index: i } });
  });
  // Player.
  drawKeeper(ctx, 180, 470, 1.5, combat.playerBlock);
  text(ctx, 'Wren, Lantern-Keeper', 180, 540, 14, INK, 'center', '700');
  if (combat.strength) text(ctx, `Strength ${combat.strength}`, 180, 564, 12, AMBER);
  // Energy orbs.
  for (let i = 0; i < MAX_ENERGY; i += 1) {
    const ex = 330 + i * 34;
    const ey = 470;
    ctx.fillStyle = i < combat.energy ? AMBER : '#2c2350';
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ex, ey, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (i < combat.energy) text(ctx, '✦', ex, ey + 1, 13, '#1a1430', 'center', '800');
  }
  text(ctx, `Energy ${combat.energy} / ${MAX_ENERGY}`, 380, 500, 14, INK);
  text(ctx, `Turn ${combat.turn}`, 380, 524, 13, DIM);
  // Piles.
  text(ctx, `Draw ${combat.drawPile.length}`, 330, 560, 13, DIM, 'left');
  text(ctx, `Discard ${combat.discardPile.length}`, 330, 582, 13, DIM, 'left');
  // End turn.
  button(ctx, ui, 1060, 440, 150, 48, 'End Turn  (E)', 'end-turn', null, !combat.over);
  if (state.targeting) {
    text(ctx, 'Choose a target — click an enemy', 640, 330, 16, AMBER, 'center', '700');
  }
  if (state.message) text(ctx, state.message, 640, 356, 15, '#ff9a7a', 'center', '700');
  // Hand.
  const hand = combat.hand;
  const totalW = hand.length * (CARD_W + 12) - 12;
  let hx = 640 - totalW / 2;
  const hy = 492;
  hand.forEach((card, i) => {
    const hovered = state.hoverCard === i;
    const playable = card.cost <= combat.energy;
    drawCard(ctx, ui, card, hx, hy, { hovered, selected: state.targeting && state.selectedCard === i, playable, index: i, action: 'play-card' });
    hx += CARD_W + 12;
  });
  drawFloaters(ctx, combat.floaters);
}

export function drawReward(ctx, ui, run, reward) {
  drawTopBar(ctx, run);
  text(ctx, reward.title, 640, 130, 30, AMBER, 'center', '800');
  text(ctx, reward.subtitle, 640, 168, 16, DIM);
  const totalW = reward.choices.length * (CARD_W + 24) - 24;
  let x = 640 - totalW / 2;
  reward.choices.forEach((cardId, i) => {
    const card = CARDS[cardId];
    drawCard(ctx, ui, { ...card, id: cardId }, x, 240, { index: i, action: 'pick-reward' });
    x += CARD_W + 24;
  });
  button(ctx, ui, 565, 520, 150, 48, 'Skip', 'skip-reward');
  text(ctx, 'The card joins your deck for the rest of the run.', 640, 600, 14, DIM);
}

export function drawRest(ctx, ui, run, t) {
  drawTopBar(ctx, run);
  text(ctx, 'Lantern Rest', 640, 130, 30, AMBER, 'center', '800');
  text(ctx, 'A quiet hollow. The lantern burns low — tend it, or rest beside it.', 640, 168, 16, DIM);
  drawKeeper(ctx, 640, 330, 2.4, 0);
  button(ctx, ui, 430, 470, 190, 52, `Rest — heal 14 HP`, 'rest-heal');
  button(ctx, ui, 660, 470, 190, 52, 'Polish — +6 max HP', 'rest-polish');
  text(ctx, `HP ${run.hp} / ${run.maxHp}`, 640, 560, 16, INK);
}

export function drawEnd(ctx, ui, run, won, t) {
  text(ctx, won ? 'THE FLAME IS OUT' : 'THE LANTERN DIES', 640, 210, 52, won ? AMBER : EMBER, 'center', '800');
  text(ctx, won
    ? 'Vex is ash. Dawn reaches the deep — Wren climbs out, deck in hand.'
    : 'The dark closes in. The run ends here — but the lantern can be lit again.', 640, 268, 18, INK);
  text(ctx, `Rooms cleared: ${run.stats.roomsCleared}   ·   Cards played: ${run.stats.cardsPlayed}   ·   Damage dealt: ${run.stats.damageDealt}   ·   Turns: ${run.stats.turns}`, 640, 330, 15, DIM);
  text(ctx, `Deck: ${run.deck.length} cards`, 640, 360, 15, DIM);
  button(ctx, ui, 540, 420, 200, 52, won ? 'Descend Again' : 'Try Again', 'start-run');
}
