/**
 * Deterministic sample worlds for testing and demonstration.
 *
 * Each sample defines a fixed grid with known hazard positions,
 * allowing reproducible verification of the logic engine.
 */

/**
 * Build a grid from a cell spec map.
 * @param {number} rows
 * @param {number} cols
 * @param {Array<[number,number]>} pits — list of [r,c] pit positions
 * @param {[number,number]} wumpus — [r,c] wumpus position
 * @param {[number,number]} [gold] — optional [r,c] gold position
 */
function buildGrid(rows, cols, pits, wumpus, gold) {
  const cells = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => ({
      row: r,
      col: c,
      hasPit: false,
      hasWumpus: false,
      hasGold: false,
    })),
  );

  for (const [r, c] of pits) {
    cells[r][c].hasPit = true;
  }
  if (wumpus) {
    const [wr, wc] = wumpus;
    cells[wr][wc].hasWumpus = true;
  }
  if (gold) {
    const [gr, gc] = gold;
    cells[gr][gc].hasGold = true;
  }

  return { rows, cols, cells };
}

export const SAMPLE_WORLDS = [
  {
    name: 'Classic 4×4',
    description: 'The textbook Wumpus World — pit at (2,0) and (2,2), Wumpus at (0,2). Gold at (1,2).',
    build: () => buildGrid(4, 4, [[2, 0], [2, 2]], [0, 2], [1, 2]),
  },
  {
    name: 'Corridor 3×6',
    description: 'Long corridor with pits blocking the middle — tests backtracking logic.',
    build: () => buildGrid(3, 6, [[1, 1], [1, 3]], [0, 5], [2, 5]),
  },
  {
    name: 'Safe 4×4',
    description: 'Only one Wumpus, no pits — agent should explore the entire grid.',
    build: () => buildGrid(4, 4, [], [3, 3], [3, 2]),
  },
  {
    name: 'Trapped 3×3',
    description: 'Pits surround the start — agent should correctly identify it is stuck after one step.',
    build: () => buildGrid(3, 3, [[0, 1], [1, 0]], [2, 2], [1, 1]),
  },
  {
    name: 'Inference 5×5',
    description: 'Requires multi-step resolution to prove safety — breeze pattern narrows pit location.',
    build: () => buildGrid(5, 5, [[1, 3], [3, 1]], [4, 4], [0, 4]),
  },
];
