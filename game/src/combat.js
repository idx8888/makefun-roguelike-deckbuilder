// The combat engine for Glimmerdeep: turns, hands, energy, intents and statuses.
// Pure state transitions, no drawing: render.js draws this state, main.js owns it.
// Every effect produces a floating-text event the renderer shows.
import { CARDS, makeCard } from './cards.js';
import { rollIntent, spawnEnemy, ENCOUNTERS } from './enemies.js';

export const HAND_SIZE = 5;
export const MAX_ENERGY = 3;

/** Start a fight: shuffle the run deck into a draw pile, draw a hand, roll intents. */
export function startCombat(run, kind, random) {
  const table = ENCOUNTERS[kind];
  const ids = table[Math.floor(random() * table.length)];
  const combat = {
    kind,
    enemies: ids.map(spawnEnemy),
    drawPile: shuffle(run.deck.map(makeCard), random),
    discardPile: [],
    hand: [],
    energy: MAX_ENERGY,
    playerBlock: 0,
    strength: 0,
    turn: 1,
    over: false,
    won: false,
    log: [],
    floaters: [],
  };
  combat.enemies.forEach((enemy) => rollIntent(enemy, random));
  drawCards(combat, HAND_SIZE, random);
  return combat;
}

function shuffle(pile, random) {
  for (let i = pile.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [pile[i], pile[j]] = [pile[j], pile[i]];
  }
  return pile;
}

/** Draw `count` cards, reshuffling the discard pile when the draw pile runs dry. */
export function drawCards(combat, count, random) {
  for (let i = 0; i < count; i += 1) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = shuffle(combat.discardPile, random);
      combat.discardPile = [];
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

/** Damage after Strength and Exposed, before Block. */
function attackDamage(base, strength, expose) {
  let dmg = base + strength;
  if (expose > 0) dmg = Math.ceil(dmg * 1.5);
  return Math.max(0, dmg);
}

/** Apply `amount` damage to an enemy, Block soaking first. Returns damage dealt to HP. */
function damageEnemy(enemy, amount, combat) {
  let left = amount;
  if (enemy.block > 0) {
    const soaked = Math.min(enemy.block, left);
    enemy.block -= soaked;
    left -= soaked;
  }
  enemy.hp = Math.max(0, enemy.hp - left);
  combat.floaters.push({ text: `-${amount}`, kind: 'dmg', target: enemy });
  return left;
}

/** Apply `amount` damage to the player, Block soaking first. */
function damagePlayer(run, combat, amount) {
  let left = amount;
  if (combat.playerBlock > 0) {
    const soaked = Math.min(combat.playerBlock, left);
    combat.playerBlock -= soaked;
    left -= soaked;
  }
  run.hp = Math.max(0, run.hp - left);
  combat.floaters.push({ text: `-${amount}`, kind: 'hurt', target: 'player' });
  return left;
}

/**
 * Play the card at `handIndex` against `targetIndex` (ignored for all-enemy or
 * non-attack cards). Returns true when the card was played.
 */
export function playCard(run, combat, handIndex, targetIndex, random) {
  const card = combat.hand[handIndex];
  if (!card || combat.over) return false;
  if (card.cost > combat.energy) return false;
  const effect = card.effect;
  const targets = effect.all
    ? combat.enemies.filter((e) => e.hp > 0)
    : [combat.enemies[targetIndex]].filter((e) => e && e.hp > 0);
  if ((effect.dmg || effect.smoulder || effect.expose || effect.douse) && targets.length === 0) return false;

  combat.energy -= card.cost;
  combat.hand.splice(handIndex, 1);
  combat.discardPile.push(card);
  run.stats.cardsPlayed += 1;

  if (effect.block) {
    combat.playerBlock += effect.block;
    combat.floaters.push({ text: `+${effect.block} Block`, kind: 'block', target: 'player' });
  }
  if (effect.energy) combat.energy += effect.energy;
  if (effect.heal) {
    const healed = Math.min(effect.heal, run.maxHp - run.hp);
    run.hp += healed;
    combat.floaters.push({ text: `+${healed} HP`, kind: 'heal', target: 'player' });
  }
  if (effect.strength) {
    combat.strength += effect.strength;
    combat.floaters.push({ text: `+${effect.strength} Strength`, kind: 'buff', target: 'player' });
  }
  if (effect.draw) drawCards(combat, effect.draw, random);

  for (const enemy of targets) {
    const hits = effect.hits ?? 1;
    for (let h = 0; h < hits; h += 1) {
      if (effect.dmg) {
        const dmg = attackDamage(effect.dmg, combat.strength, enemy.expose);
        run.stats.damageDealt += damageEnemy(enemy, dmg, combat);
      }
    }
    if (effect.smoulder) enemy.smoulder += effect.smoulder;
    if (effect.expose) enemy.expose += effect.expose;
    if (effect.douse) enemy.douse += effect.douse;
  }

  combat.enemies = combat.enemies.filter((e) => e.hp > 0);
  if (combat.enemies.length === 0) {
    combat.over = true;
    combat.won = true;
  }
  return true;
}

/** End the player's turn: smoulder burns, enemies act on their intents, new turn begins. */
export function endTurn(run, combat, random) {
  if (combat.over) return;
  // Smoulder burns each enemy at the start of its turn.
  for (const enemy of combat.enemies) {
    if (enemy.smoulder > 0) {
      enemy.hp = Math.max(0, enemy.hp - enemy.smoulder);
      combat.floaters.push({ text: `-${enemy.smoulder} burn`, kind: 'burn', target: enemy });
      enemy.smoulder -= 1;
    }
  }
  combat.enemies = combat.enemies.filter((e) => e.hp > 0);
  if (combat.enemies.length === 0) {
    combat.over = true;
    combat.won = true;
    return;
  }
  // Each living enemy acts on the intent it showed.
  for (const enemy of combat.enemies) {
    const intent = enemy.intent;
    if (!intent) continue;
    if (intent.block) enemy.block += intent.block;
    if (intent.str) enemy.str += intent.str;
    if (intent.dmg) {
      const hits = intent.hits ?? 1;
      for (let h = 0; h < hits; h += 1) {
        let dmg = intent.dmg + enemy.str;
        if (enemy.douse > 0) dmg = Math.max(1, Math.floor(dmg * 0.75));
        damagePlayer(run, combat, dmg);
        if (run.hp <= 0) {
          combat.over = true;
          combat.won = false;
          return;
        }
      }
    }
    if (enemy.expose > 0) enemy.expose -= 1;
    if (enemy.douse > 0) enemy.douse -= 1;
  }
  // A new turn: Block fades, hand is discarded, fresh hand, fresh energy, fresh intents.
  combat.playerBlock = 0;
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  combat.energy = MAX_ENERGY;
  combat.turn += 1;
  run.stats.turns += 1;
  drawCards(combat, HAND_SIZE, random);
  combat.enemies.forEach((enemy) => rollIntent(enemy, random));
}
