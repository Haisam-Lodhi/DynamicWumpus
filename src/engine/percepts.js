/**
 * Percept computation for the Wumpus World.
 *
 * A cell's percepts depend on the contents of its 4-connected neighbours:
 *   Breeze  — at least one adjacent cell contains a pit
 *   Stench  — at least one adjacent cell contains the Wumpus
 */

import { getNeighbours } from '../logic/knowledgeBase.js';

/**
 * Compute percepts for a single cell.
 * @param {object} grid — { rows, cols, cells }
 * @param {number} r
 * @param {number} c
 * @returns {{ breeze: boolean, stench: boolean }}
 */
export function getPercepts(grid, r, c) {
  const adj = getNeighbours(r, c, grid.rows, grid.cols);
  let breeze = false;
  let stench = false;

  for (const [ar, ac] of adj) {
    const cell = grid.cells[ar][ac];
    if (cell.hasPit) breeze = true;
    if (cell.hasWumpus) stench = true;
  }

  return { breeze, stench };
}

/**
 * Pre-compute percepts for the entire grid.
 * Returns a 2D array of { breeze, stench } matching grid dimensions.
 */
export function computeAllPercepts(grid) {
  return Array.from({ length: grid.rows }, (_, r) =>
    Array.from({ length: grid.cols }, (_, c) => getPercepts(grid, r, c)),
  );
}
