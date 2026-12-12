// Glimmerdeep: boot, input, screen state and the frame loop.
// The game is a single canvas at 1280x720, letterboxed to the window. All clicks go
// through the rectangles render.js records each frame (`ui.clickables`).
import { createRandom } from './random.js';
import { starterDeck, drawRewardChoices } from './cards.js';
import { createMap, availableRooms, enterRoom, clearRoom } from './map.js';
import { startCombat, playCard, endTurn } from './combat.js';
import { drawBackground, drawTitle, drawMap, drawCombat, drawReward, drawRest, drawEnd, VIEW } from './render.js';
import { ensureAudio, sfx } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shotName = params.get('shot');
let rng = createRandom(seed);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.W;
canvas.height = VIEW.H;

const ui = { clickables: [] };
const state = {
  screen: 'title',
  hoverCard: -1,
  hoverEnemy: -1,
  targeting: false,
  selectedCard: -1,
  message: '',
  messageUntil: 0,
};
let run = null;
let combat = null;
let reward = null;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.W, window.innerHeight / VIEW.H);
  canvas.style.width = `${Math.floor(VIEW.W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

/** A fresh run: full HP, the starter deck, a new map, no rooms cleared. */
export function newRun() {
  rng = createRandom(seed);
  run = {
    hp: 62,
    maxHp: 62,
    deck: starterDeck(),
    map: createMap(),
    available: [],
    stats: { roomsCleared: 0, cardsPlayed: 0, damageDealt: 0, turns: 0 },
  };
  run.available = availableRooms(run.map);
  combat = null;
  reward = null;
  state.screen = 'map';
  state.targeting = false;
  state.selectedCard = -1;
  state.message = '';
}

/** Enter a map room and open the screen its kind needs. */
export function enterRoomById(roomId) {
  const room = run.available.find((r) => r.id === roomId);
  if (!room) return false;
  enterRoom(run.map, room);
  if (room.type === 'battle' || room.type === 'elite' || room.type === 'boss') {
    combat = startCombat(run, room.type, rng);
    state.screen = 'combat';
    sfx.draw();
  } else if (room.type === 'rest') {
    state.screen = 'rest';
  } else if (room.type === 'cache') {
    reward = {
      kind: 'cache',
      title: 'Supply Cache',
      subtitle: 'A stowaway’s stash, left for the next keeper. Take one card.',
      choices: drawRewardChoices(rng),
    };
    state.screen = 'reward';
  }
  return true;
}

/** After a fight ends, route to the reward, the victory screen, or defeat. */
function resolveCombatEnd() {
  if (!combat || !combat.over) return;
  if (combat.won) {
    sfx.win();
    clearRoom(run.map);
    run.stats.roomsCleared += 1;
    if (combat.kind === 'boss') {
      state.screen = 'victory';
      combat = null;
      return;
    }
    reward = {
      kind: 'battle',
      title: 'The room is quiet',
      subtitle: 'Pick one card to add to your deck.',
      choices: drawRewardChoices(rng),
    };
    combat = null;
    state.screen = 'reward';
  } else {
    sfx.lose();
    state.screen = 'defeat';
  }
}

/** Back to the map after a reward, a rest, or a skipped reward. */
function backToMap() {
  clearRoom(run.map);
  run.stats.roomsCleared += 1;
  run.available = availableRooms(run.map);
  state.screen = 'map';
  state.targeting = false;
  state.selectedCard = -1;
}

function flashMessage(text) {
  state.message = text;
  state.messageUntil = performance.now() + 1800;
}

/** Try to play the hand card at `index`; attacks ask for a target when there is a choice. */
function tryPlayCard(index) {
  if (!combat || combat.over || state.screen !== 'combat') return;
  const card = combat.hand[index];
  if (!card) return;
  if (card.cost > combat.energy) {
    flashMessage('Not enough Energy.');
    return;
  }
  const needsTarget = !!card.effect.dmg && !card.effect.all && combat.enemies.length > 1;
  if (needsTarget && state.selectedCard !== index) {
    state.targeting = true;
    state.selectedCard = index;
    sfx.click();
    return;
  }
  const target = state.selectedCard === index ? state.hoverEnemy : 0;
  const played = playCard(run, combat, index, Math.max(0, target), rng);
  state.targeting = false;
  state.selectedCard = -1;
  if (played) {
    if (card.effect.dmg) sfx.hit();
    else if (card.effect.block) sfx.block();
    else sfx.play();
    resolveCombatEnd();
  }
}

function doEndTurn() {
  if (!combat || combat.over || state.screen !== 'combat') return;
  state.targeting = false;
  state.selectedCard = -1;
  endTurn(run, combat, rng);
  sfx.turn();
  resolveCombatEnd();
}

function handleAction(action, data) {
  ensureAudio();
  if (action === 'start-run') {
    sfx.click();
    newRun();
  } else if (action === 'enter-room') {
    sfx.click();
    enterRoomById(data.roomId);
  } else if (action === 'play-card') {
    tryPlayCard(data.index);
  } else if (action === 'target-enemy') {
    if (state.targeting) tryPlayCard(state.selectedCard);
  } else if (action === 'end-turn') {
    doEndTurn();
  } else if (action === 'pick-reward') {
    const cardId = reward.choices[data.index];
    run.deck.push(cardId);
    sfx.play();
    reward = null;
    backToMap();
  } else if (action === 'skip-reward') {
    sfx.click();
    reward = null;
    backToMap();
  } else if (action === 'rest-heal') {
    run.hp = Math.min(run.maxHp, run.hp + 14);
    sfx.win();
    backToMap();
  } else if (action === 'rest-polish') {
    run.maxHp += 6;
    run.hp = Math.min(run.maxHp, run.hp + 6);
    sfx.win();
    backToMap();
  }
}

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.H,
  };
}

function hitTest(x, y) {
  for (let i = ui.clickables.length - 1; i >= 0; i -= 1) {
    const c = ui.clickables[i];
    if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) return c;
  }
  return null;
}

canvas.addEventListener('click', (event) => {
  const { x, y } = toLogical(event);
  const hit = hitTest(x, y);
  if (hit) handleAction(hit.action, hit.data);
});

canvas.addEventListener('mousemove', (event) => {
  const { x, y } = toLogical(event);
  const hit = hitTest(x, y);
  state.hoverCard = hit && hit.action === 'play-card' ? hit.data.index : -1;
  state.hoverEnemy = hit && hit.action === 'target-enemy' ? hit.data.index : -1;
  canvas.style.cursor = hit ? 'pointer' : 'default';
});

window.addEventListener('keydown', (event) => {
  ensureAudio();
  if (state.screen === 'title' && (event.key === 'Enter' || event.key === ' ')) {
    newRun();
    return;
  }
  if (state.screen === 'combat') {
    if (event.key >= '1' && event.key <= '9') tryPlayCard(Number(event.key) - 1);
    if (event.key === 'e' || event.key === 'E' || event.key === ' ') doEndTurn();
    if (event.key === 'Escape') {
      state.targeting = false;
      state.selectedCard = -1;
    }
  }
});

// ---- screenshot staging: ?shot=map|combat|reward|victory&seed=N ----
// The shot scenes play the real rules forward with a simple autopilot, so each
// frame is what a short game really looks like at the same seed.
if (shotName) {
  stageShot(shotName, {
    newRun,
    enterRoomById,
    playCardAt: (index, target) => {
      if (!combat) return false;
      const ok = playCard(run, combat, index, target, rng);
      if (ok) resolveCombatEnd();
      return ok;
    },
    endTurnNow: () => {
      if (!combat) return;
      endTurn(run, combat, rng);
      resolveCombatEnd();
    },
    pickRewardAt: (index) => {
      if (!reward) return;
      run.deck.push(reward.choices[index]);
      reward = null;
      backToMap();
    },
    getState: () => ({ run, combat, reward, screen: state.screen }),
    setDeck: (deck) => { run.deck = deck; },
    setScreen: (name) => { state.screen = name; },
    // Staging only (?shot=victory): open the boss room straight from the entrance
    // so the shot can play the real boss fight forward.
    enterBoss: () => {
      const boss = run.map.columns[run.map.columns.length - 1][0];
      enterRoom(run.map, boss);
      combat = startCombat(run, 'boss', rng);
      state.screen = 'combat';
    },
  });
}

// Debug handle for play-testing (read-only snapshot; the game never calls it).
window.__glimmerdeep = {
  screen: () => state.screen,
  run: () => (run ? { hp: run.hp, maxHp: run.maxHp, deck: run.deck.length, depth: run.map.depth, available: run.available.map((r) => r.id) } : null),
  combat: () => (combat ? { turn: combat.turn, energy: combat.energy, hand: combat.hand.map((c) => c.id), enemies: combat.enemies.map((e) => ({ id: e.id, hp: e.hp })) } : null),
  reward: () => (reward ? reward.choices : null),
};

// ---- frame loop ----
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (combat) {
    for (const f of combat.floaters) f.age = (f.age ?? 0) + dt;
    combat.floaters = combat.floaters.filter((f) => (f.age ?? 0) < 1.2);
  }
  if (state.message && now > state.messageUntil) state.message = '';
  ui.clickables = [];
  drawBackground(ctx, t);
  if (state.screen === 'title') drawTitle(ctx, ui, t);
  else if (state.screen === 'map') drawMap(ctx, ui, run, t);
  else if (state.screen === 'combat' && combat) drawCombat(ctx, ui, run, combat, state, t);
  else if (state.screen === 'reward' && reward) drawReward(ctx, ui, run, reward);
  else if (state.screen === 'rest') drawRest(ctx, ui, run, t);
  else if (state.screen === 'victory') drawEnd(ctx, ui, run, true, t);
  else if (state.screen === 'defeat') drawEnd(ctx, ui, run, false, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Screen-reader status, updated once a second.
const statusEl = document.getElementById('status');
setInterval(() => {
  if (!run) {
    statusEl.textContent = 'Glimmerdeep: a roguelike deckbuilder. Press Enter to begin the descent.';
    return;
  }
  if (state.screen === 'map') statusEl.textContent = `Map. Depth ${run.map.depth}. HP ${run.hp} of ${run.maxHp}. Choose a room.`;
  else if (state.screen === 'combat' && combat) statusEl.textContent = `Combat, turn ${combat.turn}. Energy ${combat.energy}. ${combat.enemies.map((e) => `${e.name}, ${e.hp} health`).join('; ')}.`;
  else if (state.screen === 'reward') statusEl.textContent = 'Choose one card as your reward.';
  else if (state.screen === 'victory') statusEl.textContent = 'Victory! The Hollow Flame is out.';
  else if (state.screen === 'defeat') statusEl.textContent = 'Defeat. The lantern dies.';
}, 1000);
