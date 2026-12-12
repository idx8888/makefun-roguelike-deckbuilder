// The run map for Glimmerdeep: a winding descent of rooms, one column at a time.
// The player starts at the entrance and, after clearing a room, picks any room in
// the next column. The last column is the boss; beating it ends the run in victory.
export const ROOM_TYPES = { BATTLE: 'battle', ELITE: 'elite', REST: 'rest', CACHE: 'cache', BOSS: 'boss' };

export const ROOM_LABEL = {
  battle: 'Battle',
  elite: 'Elite Battle',
  rest: 'Lantern Rest',
  cache: 'Supply Cache',
  boss: 'The Hollow Flame',
};

// Columns of the descent, in order. Each column holds the rooms of that depth.
const COLUMNS = [
  ['battle', 'battle'],
  ['battle', 'battle'],
  ['battle', 'rest'],
  ['battle', 'battle'],
  ['elite', 'battle'],
  ['rest', 'cache'],
  ['battle', 'battle'],
  ['boss'],
];

/** Build a fresh map. Rooms are plain data; render.js draws them. */
export function createMap() {
  const columns = COLUMNS.map((types, col) =>
    types.map((type, row) => ({
      id: `${col}-${row}`,
      col, row, type,
      // Node placement on the 1280x720 map canvas.
      x: 190 + col * 130,
      y: type === 'boss' ? 360 : 250 + row * 220 + (col % 2 === 0 ? 0 : 30),
      cleared: false,
    })),
  );
  return { columns, current: null, depth: 0 };
}

/** The rooms the player may enter next: every room of the next uncleared column. */
export function availableRooms(map) {
  const nextCol = map.current === null ? 0 : map.current.col + 1;
  if (nextCol >= map.columns.length) return [];
  return map.columns[nextCol];
}

/** Mark a room entered; returns it. */
export function enterRoom(map, room) {
  map.current = room;
  map.depth = room.col + 1;
  return room;
}

/** Mark the current room cleared so the map shows the road already walked. */
export function clearRoom(map) {
  if (map.current) map.current.cleared = true;
}
