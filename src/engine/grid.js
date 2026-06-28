/**
 * Grid generation for the Wumpus World.
 *
 * Creates a rows×cols grid and randomly places pits and one Wumpus.
 * The starting cell (0, 0) is always safe (no hazards).
 */

/**
 * @param {number} rows
 * @param {number} cols
 * @param {number} [pitProbability=0.15] — probability that any non-start cell gets a pit
 * @returns {{ rows, cols, cells: object[][] }}
 */
export function generateGrid(rows, cols, pitProbability = 0.15) {
  // Build empty cell grid
  const cells = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => ({
      row: r,
      col: c,
      hasPit: false,
      hasWumpus: false,
      hasGold: false,
    })),
  );

  // Collect candidate positions (exclude starting cell 0,0)
  const candidates = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (r === 0 && c === 0) continue;
      candidates.push([r, c]);
    }
  }

  // Place pits randomly
  for (const [r, c] of candidates) {
    if (Math.random() < pitProbability) {
      cells[r][c].hasPit = true;
    }
  }

  // Place exactly one Wumpus on a random non-start, non-pit cell if possible
  const wumpusCandidates = candidates.filter(([r, c]) => !cells[r][c].hasPit);
  if (wumpusCandidates.length > 0) {
    const [wr, wc] = wumpusCandidates[Math.floor(Math.random() * wumpusCandidates.length)];
    cells[wr][wc].hasWumpus = true;
  } else if (candidates.length > 0) {
    // All non-start cells have pits — place Wumpus on a random pit cell
    const [wr, wc] = candidates[Math.floor(Math.random() * candidates.length)];
    cells[wr][wc].hasWumpus = true;
  }

  // Place exactly one Gold on a random non-start safe cell
  const goldCandidates = candidates.filter(
    ([r, c]) => !cells[r][c].hasPit && !cells[r][c].hasWumpus
  );
  if (goldCandidates.length > 0) {
    const [gr, gc] = goldCandidates[Math.floor(Math.random() * goldCandidates.length)];
    cells[gr][gc].hasGold = true;
  }

  return { rows, cols, cells };
}
