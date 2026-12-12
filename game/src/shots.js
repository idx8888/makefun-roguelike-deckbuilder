// The screenshot scenes behind ?shot=map|combat|reward|victory. Each one plays the
// real rules forward from a fresh run with a simple autopilot (skills first, then
// attacks on the weakest enemy, then end the turn), so the frame is what a short
// game really looks like and the same seed always gives the same frame.
const STRONG_DECK = [
  'flare-burst', 'flare-burst', 'ashen-cut', 'ashen-cut', 'ashen-cut',
  'glimmer-guard', 'glimmer-guard', 'soot-wall', 'fuel-flame', 'fuel-flame',
  'spark-volley', 'spark-volley', 'smoulder-brand', 'ember-lance', 'hearth-mend',
];

/** Play one whole turn with the autopilot: every playable card, then end the turn. */
function autoTurn(api) {
  let plays = 0;
  while (plays < 14) {
    const { combat } = api.getState();
    if (!combat || combat.over) return;
    const index = combat.hand.findIndex((card) => card.cost <= combat.energy);
    if (index === -1) break;
    const card = combat.hand[index];
    let target = 0;
    if (card.effect.dmg && !card.effect.all && combat.enemies.length > 1) {
      target = combat.enemies.reduce((best, enemy, i) => (enemy.hp < combat.enemies[best].hp ? i : best), 0);
    }
    if (!api.playCardAt(index, target)) break;
    plays += 1;
  }
  const { combat } = api.getState();
  if (combat && !combat.over) api.endTurnNow();
}

/** Autopilot until the fight ends (or the turn cap), then return whether it was won. */
function autoFight(api, maxTurns) {
  for (let turn = 0; turn < maxTurns; turn += 1) {
    const { combat } = api.getState();
    if (!combat || combat.over) break;
    autoTurn(api);
  }
  return api.getState().screen;
}

/**
 * Set the game to the named scene (map, combat, reward or victory; any other name
 * is the map) and leave it there for the screenshot.
 */
export function stageShot(name, api) {
  if (name === 'combat') {
    api.newRun();
    const first = api.getState().run.available[0];
    api.enterRoomById(first.id);
    // Play exactly two cards of the opening turn and stop: a live mid-combat
    // frame, hand and energy still in use, the enemy still standing.
    let plays = 0;
    while (plays < 2) {
      const { combat } = api.getState();
      if (!combat || combat.over) break;
      const index = combat.hand.findIndex((card) => card.cost <= combat.energy);
      if (index === -1) break;
      api.playCardAt(index, 0);
      plays += 1;
    }
    return;
  }
  if (name === 'reward') {
    api.newRun();
    api.setDeck([...STRONG_DECK]);
    const first = api.getState().run.available[0];
    api.enterRoomById(first.id);
    autoFight(api, 30);
    return;
  }
  if (name === 'victory') {
    api.newRun();
    api.setDeck([...STRONG_DECK]);
    api.enterBoss();
    autoFight(api, 40);
    return;
  }
  // Default: the map, fresh run, road ahead.
  api.newRun();
}
