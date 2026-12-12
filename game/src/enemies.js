// The enemy catalogue for Glimmerdeep: original cavern creatures, their health and
// the moves they can pick. A move is { dmg, hits, block, str }: damage dealt (per
// hit), Block gained, Strength gained. Combat picks one move per enemy per turn and
// shows it as the enemy's intent before it acts.
export const ENEMIES = {
  'ash-mote': {
    name: 'Ash Mote', hp: 16, art: 'mote', color: '#e8a34c',
    moves: [
      { dmg: 5, label: 'Drift and sting' },
      { dmg: 7, label: 'Cinder nip' },
      { dmg: 3, block: 5, label: 'Curl into ash' },
    ],
  },
  'gloomwing': {
    name: 'Gloomwing', hp: 22, art: 'bat', color: '#9b7ede',
    moves: [
      { dmg: 6, label: 'Wing buffet' },
      { dmg: 4, str: 2, label: 'Shriek and swell' },
      { dmg: 8, label: 'Diving swoop' },
    ],
  },
  'crag-gnawer': {
    name: 'Crag Gnawer', hp: 30, art: 'gnawer', color: '#c98a5e',
    moves: [
      { dmg: 8, label: 'Gnashing bite' },
      { block: 8, label: 'Hide behind stone' },
      { dmg: 5, block: 4, label: 'Gnaw and guard' },
    ],
  },
  'ember-wisp': {
    name: 'Ember Wisp', hp: 20, art: 'wisp', color: '#f06a4a',
    moves: [
      { dmg: 3, hits: 2, label: 'Twin sparks' },
      { dmg: 9, label: 'Flare up' },
      { dmg: 4, block: 4, label: 'Flicker away' },
    ],
  },
  'shard-spider': {
    name: 'Shard Spider', hp: 46, art: 'spider', color: '#7ec8c9', elite: true,
    moves: [
      { dmg: 9, label: 'Shards fall' },
      { dmg: 4, hits: 2, label: 'Eightfold bite' },
      { dmg: 5, block: 10, label: 'Crystal shell' },
    ],
  },
  'vex-hollow-flame': {
    name: 'Vex, the Hollow Flame', hp: 72, art: 'flame', color: '#ffcf5e', boss: true,
    // The boss cycles its moves in order, so its pattern can be learned and planned around.
    moves: [
      { dmg: 10, label: 'Hollow lash' },
      { dmg: 6, hits: 2, label: 'Twin tongues' },
      { dmg: 6, block: 12, label: 'Bank the coals' },
      { dmg: 16, label: 'DEVOUR THE LIGHT' },
    ],
  },
};

// Which enemies a room of each kind can hold. A fight is one or two enemies.
export const ENCOUNTERS = {
  battle: [
    ['ash-mote'],
    ['gloomwing'],
    ['ash-mote', 'ember-wisp'],
    ['crag-gnawer'],
    ['gloomwing', 'ash-mote'],
    ['ember-wisp', 'crag-gnawer'],
  ],
  elite: [['shard-spider']],
  boss: [['vex-hollow-flame']],
};

/** A live enemy instance: stats plus the intent it will act on this turn. */
export function spawnEnemy(id) {
  const def = ENEMIES[id];
  return {
    id, name: def.name, art: def.art, color: def.color,
    hp: def.hp, maxHp: def.hp, block: 0, str: 0,
    smoulder: 0, expose: 0, douse: 0, intent: null, moveIndex: 0,
  };
}

/** Pick the enemy's next intent. The boss cycles; the rest choose at random. */
export function rollIntent(enemy, random) {
  const def = ENEMIES[enemy.id];
  let move;
  if (def.boss) {
    move = def.moves[enemy.moveIndex % def.moves.length];
    enemy.moveIndex += 1;
  } else {
    move = def.moves[Math.floor(random() * def.moves.length)];
  }
  enemy.intent = { ...move };
  return enemy.intent;
}

/** One-line intent text for the badge drawn above an enemy. */
export function intentText(intent) {
  const parts = [];
  if (intent.dmg) parts.push(`⚔ ${intent.dmg}${intent.hits > 1 ? '×' + intent.hits : ''}`);
  if (intent.block) parts.push(`🛡 ${intent.block}`);
  if (intent.str) parts.push(`▲ +${intent.str} Str`);
  return parts.join('  ');
}
