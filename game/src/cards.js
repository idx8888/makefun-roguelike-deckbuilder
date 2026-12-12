// The card catalogue for Glimmerdeep: every card the run can hold, and the starter deck.
// A card is data only: { id, name, cost, type, text, art, effect }. Combat (combat.js)
// reads `effect` and applies it, so new cards are one entry here, never new code.
export const CARD_TYPES = { ATTACK: 'attack', SKILL: 'skill' };

// art keys name the glyph render.js draws on the card face.
export const CARDS = {
  'lantern-slash': { name: 'Lantern Slash', cost: 1, type: 'attack', art: 'slash', text: 'Deal 6 damage.', effect: { dmg: 6 } },
  'warding-glow': { name: 'Warding Glow', cost: 1, type: 'skill', art: 'shield', text: 'Gain 5 Block.', effect: { block: 5 } },
  'ember-shot': { name: 'Ember Shot', cost: 1, type: 'attack', art: 'ember', text: 'Deal 3 damage. Apply 2 Smoulder.', effect: { dmg: 3, smoulder: 2 } },
  'kindle': { name: 'Kindle', cost: 0, type: 'skill', art: 'flame', text: 'Gain 1 Energy. Draw 1 card.', effect: { energy: 1, draw: 1 } },
  'cinder-fan': { name: 'Cinder Fan', cost: 1, type: 'attack', art: 'fan', text: 'Deal 3 damage to ALL enemies.', effect: { dmg: 3, all: true } },
  'ashen-cut': { name: 'Ashen Cut', cost: 1, type: 'attack', art: 'slash', text: 'Deal 9 damage.', effect: { dmg: 9 } },
  'flare-burst': { name: 'Flare Burst', cost: 2, type: 'attack', art: 'burst', text: 'Deal 13 damage.', effect: { dmg: 13 } },
  'glimmer-guard': { name: 'Glimmer Guard', cost: 1, type: 'skill', art: 'shield', text: 'Gain 9 Block.', effect: { block: 9 } },
  'soot-wall': { name: 'Soot Wall', cost: 2, type: 'skill', art: 'shield', text: 'Gain 14 Block.', effect: { block: 14 } },
  'spark-volley': { name: 'Spark Volley', cost: 1, type: 'attack', art: 'volley', text: 'Deal 2 damage 3 times.', effect: { dmg: 2, hits: 3 } },
  'smoulder-brand': { name: 'Smoulder Brand', cost: 1, type: 'attack', art: 'ember', text: 'Deal 4 damage. Apply 3 Smoulder.', effect: { dmg: 4, smoulder: 3 } },
  'fuel-flame': { name: 'Fuel the Flame', cost: 1, type: 'skill', art: 'flame', text: 'Gain 2 Energy. Draw 1 card.', effect: { energy: 2, draw: 1 } },
  'hearth-mend': { name: 'Hearth Mend', cost: 1, type: 'skill', art: 'mend', text: 'Restore 7 HP.', effect: { heal: 7 } },
  'smoke-step': { name: 'Smoke Step', cost: 0, type: 'skill', art: 'smoke', text: 'Draw 2 cards. Gain 3 Block.', effect: { draw: 2, block: 3 } },
  'cinder-rain': { name: 'Cinder Rain', cost: 2, type: 'attack', art: 'rain', text: 'Deal 5 damage to ALL enemies. Apply 1 Smoulder to each.', effect: { dmg: 5, all: true, smoulder: 1 } },
  'bright-brand': { name: 'Bright Brand', cost: 1, type: 'attack', art: 'brand', text: 'Deal 5 damage. Apply 2 Exposed.', effect: { dmg: 5, expose: 2 } },
  'douse-spray': { name: 'Douse Spray', cost: 1, type: 'attack', art: 'spray', text: 'Deal 4 damage. Apply 2 Doused.', effect: { dmg: 4, douse: 2 } },
  'ember-lance': { name: 'Ember Lance', cost: 2, type: 'attack', art: 'lance', text: 'Deal 8 damage. Apply 2 Smoulder. Draw 1 card.', effect: { dmg: 8, smoulder: 2, draw: 1 } },
  'lantern-oath': { name: 'Lantern Oath', cost: 1, type: 'skill', art: 'oath', text: 'Gain 2 Strength this combat.', effect: { strength: 2 } },
};

// The deck Wren starts every run with.
export function starterDeck() {
  return [
    'lantern-slash', 'lantern-slash', 'lantern-slash', 'lantern-slash',
    'warding-glow', 'warding-glow', 'warding-glow',
    'ember-shot', 'kindle', 'cinder-fan',
  ];
}

// Cards a reward may offer (never the starter-only basics twice over).
export const REWARD_POOL = [
  'ashen-cut', 'flare-burst', 'glimmer-guard', 'soot-wall', 'spark-volley',
  'smoulder-brand', 'fuel-flame', 'hearth-mend', 'smoke-step', 'cinder-rain',
  'bright-brand', 'douse-spray', 'ember-lance', 'lantern-oath',
];

/** Three distinct reward offers, drawn from the pool with the run's RNG. */
export function drawRewardChoices(random) {
  const pool = [...REWARD_POOL];
  const picks = [];
  while (picks.length < 3 && pool.length > 0) {
    const index = Math.floor(random() * pool.length);
    picks.push(pool.splice(index, 1)[0]);
  }
  return picks;
}

/** A fresh card instance for a hand or pile: the uid keeps copies distinct. */
let nextUid = 1;
export function makeCard(id) {
  return { uid: nextUid++, id, ...CARDS[id] };
}

export function cardName(id) {
  return CARDS[id].name;
}
