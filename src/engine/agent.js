/**
 * Agent controller for the Wumpus World.
 *
 * At each step the agent:
 *   1. Reads percepts at its current cell
 *   2. Tells the KB what it observed
 *   3. Asks the KB whether each unvisited neighbour is safe
 *   4. Chooses the best safe cell (heuristic: most unvisited neighbours)
 *   5. If no adjacent safe cell, backtracks to the nearest visited cell
 *      that borders an unvisited safe cell
 *   6. If truly stuck, declares itself stuck
 */

import { getNeighbours } from '../logic/knowledgeBase.js';

/**
 * Initialise agent state.
 */
export function createAgent(startRow = 0, startCol = 0) {
  return {
    row: startRow,
    col: startCol,
    alive: true,
    path: [[startRow, startCol]],
    perceived: new Set(),
  };
}

/**
 * Execute one logical step of the agent.
 *
 * @param {object} agent      Current agent state (mutated in place)
 * @param {object} grid       The world grid
 * @param {object[][]} percepts  Pre-computed percept grid
 * @param {import('../logic/knowledgeBase.js').KnowledgeBase} kb
 * @param {Set<string>} visited  Set of "r,c" keys
 * @param {Map<string,string>} cellStatusMap  "r,c" → status string
 * @returns {{ moved: boolean, status: string, stepLog: string[], newPosition?: [number,number] }}
 */
export function agentStep(agent, grid, percepts, kb, visited, cellStatusMap) {
  const stepLog = [];

  if (!agent.alive) {
    return { moved: false, status: 'dead', stepLog };
  }

  const { row, col } = agent;
  const key = `${row},${col}`;

  // ── 1. Mark current cell visited ────────────────────────────────
  if (!visited.has(key)) {
    visited.add(key);
    cellStatusMap.set(key, 'safe');
  }

  // ── 2. Perceive ─────────────────────────────────────────────────
  const { breeze, stench } = percepts[row][col];
  stepLog.push(
    `Agent@(${row},${col}): ${breeze ? '💨 Breeze' : '—'} ${stench ? '🦨 Stench' : '—'}`,
  );

  // ── 3. Tell KB (only for newly visited cells to avoid redundant inference) ──
  const isNewPerception = !agent.perceived.has(key);
  if (isNewPerception) {
    agent.perceived.add(key);
    kb.tellPercepts(row, col, breeze, stench, grid.rows, grid.cols);
  }

  // ── 4. Evaluate adjacent cells ──────────────────────────────────
  const adj = getNeighbours(row, col, grid.rows, grid.cols);
  const safeMoves = [];
  const unknownMoves = [];

  for (const [ar, ac] of adj) {
    const aKey = `${ar},${ac}`;
    if (visited.has(aKey)) continue; // already visited

    const result = kb.askSafe(ar, ac);

    if (result.safe) {
      cellStatusMap.set(aKey, 'safe');
      safeMoves.push([ar, ac]);
      stepLog.push(`  (${ar},${ac}) → SAFE ✓`);
    } else if (result.confirmedPit) {
      cellStatusMap.set(aKey, 'pit');
      stepLog.push(`  (${ar},${ac}) → PIT CONFIRMED ✗`);
    } else if (result.confirmedWumpus) {
      cellStatusMap.set(aKey, 'wumpus');
      stepLog.push(`  (${ar},${ac}) → WUMPUS CONFIRMED ✗`);
    } else {
      if (cellStatusMap.get(aKey) !== 'pit' && cellStatusMap.get(aKey) !== 'wumpus') {
        cellStatusMap.set(aKey, 'unknown');
      }
      unknownMoves.push([ar, ac]);
      stepLog.push(`  (${ar},${ac}) → UNKNOWN ?`);
    }
  }

  // ── 5a. Move to adjacent safe cell (prefer most exploration potential) ─
  if (safeMoves.length > 0) {
    const target = pickBestMove(safeMoves, visited, grid);
    return moveAgent(agent, target, grid, visited, cellStatusMap, stepLog);
  }

  // ── 5b. Backtrack to a visited cell with a safe unvisited neighbour ─
  const backtrackTarget = findBacktrackTarget(agent, grid, percepts, kb, visited, cellStatusMap);
  if (backtrackTarget) {
    stepLog.push(`Backtracking toward (${backtrackTarget[0]},${backtrackTarget[1]})`);
    // Move one step along the shortest path through visited cells
    const nextStep = bfsNextStep(row, col, backtrackTarget[0], backtrackTarget[1], visited, grid);
    if (nextStep) {
      return moveAgent(agent, nextStep, grid, visited, cellStatusMap, stepLog);
    }
  }

  // ── 6. Stuck ────────────────────────────────────────────────────
  stepLog.push(`Agent is STUCK — no provably safe moves available.`);
  return { moved: false, status: 'stuck', stepLog };
}

// ─── Helpers ────────────────────────────────────────────────────────

/** Pick the adjacent safe cell that borders the most unvisited cells */
function pickBestMove(safeMoves, visited, grid) {
  let best = safeMoves[0];
  let bestScore = -1;
  for (const [r, c] of safeMoves) {
    const adj = getNeighbours(r, c, grid.rows, grid.cols);
    const score = adj.filter(([ar, ac]) => !visited.has(`${ar},${ac}`)).length;
    if (score > bestScore) {
      bestScore = score;
      best = [r, c];
    }
  }
  return best;
}

/** Move agent to target cell, check for death */
function moveAgent(agent, target, grid, visited, cellStatusMap, stepLog) {
  const [tr, tc] = target;
  agent.row = tr;
  agent.col = tc;
  agent.path.push([tr, tc]);

  const cell = grid.cells[tr][tc];

  if (cell.hasPit) {
    agent.alive = false;
    cellStatusMap.set(`${tr},${tc}`, 'pit');
    stepLog.push(`Agent fell into a PIT at (${tr},${tc})! ☠️`);
    return { moved: true, status: 'dead', stepLog, newPosition: target };
  }
  if (cell.hasWumpus) {
    agent.alive = false;
    cellStatusMap.set(`${tr},${tc}`, 'wumpus');
    stepLog.push(`Agent was eaten by the WUMPUS at (${tr},${tc})! ☠️`);
    return { moved: true, status: 'dead', stepLog, newPosition: target };
  }

  visited.add(`${tr},${tc}`);
  cellStatusMap.set(`${tr},${tc}`, 'safe');

  if (cell.hasGold) {
    stepLog.push(`Agent found the GOLD at (${tr},${tc}) and escaped! 🏆`);
    return { moved: true, status: 'won', stepLog, newPosition: target };
  }

  stepLog.push(`Agent moved to (${tr},${tc}) ✓`);
  return { moved: true, status: 'exploring', stepLog, newPosition: target };
}

/**
 * Find a visited cell that has an unvisited safe neighbour reachable
 * through already-visited cells. Used for backtracking.
 *
 * Optimisation: only re-queries the KB for cells not yet classified,
 * avoiding redundant resolution on cells already marked as pit/wumpus.
 */
function findBacktrackTarget(agent, grid, percepts, kb, visited, cellStatusMap) {
  const queue = [`${agent.row},${agent.col}`];
  const seen = new Set(queue);
  const checkedUnvisited = new Set(); // avoid re-querying the same cell

  while (queue.length > 0) {
    const current = queue.shift();
    const [cr, cc] = current.split(',').map(Number);

    const adj = getNeighbours(cr, cc, grid.rows, grid.cols);
    for (const [ar, ac] of adj) {
      const aKey = `${ar},${ac}`;

      if (!visited.has(aKey)) {
        if (checkedUnvisited.has(aKey)) continue;
        checkedUnvisited.add(aKey);

        const status = cellStatusMap.get(aKey);
        // Skip cells already confirmed as dangerous
        if (status === 'pit' || status === 'wumpus') continue;
        // Already proven safe by a previous query this episode
        if (status === 'safe') return [ar, ac];
        // Re-query the KB — new info from the current cell may help
        const result = kb.askSafe(ar, ac);
        if (result.safe) {
          cellStatusMap.set(aKey, 'safe');
          return [ar, ac];
        }
      } else if (!seen.has(aKey)) {
        seen.add(aKey);
        queue.push(aKey);
      }
    }
  }

  return null;
}

/**
 * BFS through visited cells to find the next step from (sr,sc) toward (tr,tc).
 */
function bfsNextStep(sr, sc, tr, tc, visited, grid) {
  const start = `${sr},${sc}`;
  const target = `${tr},${tc}`;
  const queue = [start];
  const parent = new Map();
  parent.set(start, null);

  while (queue.length > 0) {
    const curr = queue.shift();
    const [cr, cc] = curr.split(',').map(Number);

    const adj = getNeighbours(cr, cc, grid.rows, grid.cols);
    for (const [ar, ac] of adj) {
      const aKey = `${ar},${ac}`;
      if (parent.has(aKey)) continue;

      // Can traverse through visited cells, or the target itself
      if (visited.has(aKey) || aKey === target) {
        parent.set(aKey, curr);

        if (aKey === target) {
          // Reconstruct first step
          let step = aKey;
          while (parent.get(step) !== start) {
            step = parent.get(step);
          }
          const [nr, nc] = step.split(',').map(Number);
          return [nr, nc];
        }

        queue.push(aKey);
      }
    }
  }

  return null;
}

/**
 * Check if the agent has explored all reachable safe cells.
 *
 * Uses the agent's own knowledge (cellStatusMap) — NOT ground truth.
 * Complete when every non-visited cell is confirmed dangerous or unknown
 * (no unvisited cell is marked safe but not yet visited).
 *
 * We also accept an optional grid+visited for an oracle check that is
 * only used for the final "won" determination after the agent decides
 * it has no more moves.
 */
export function isExplorationComplete(grid, visited, cellStatusMap) {
  // Agent-knowledge check: are there any cells marked safe that haven't been visited?
  if (cellStatusMap) {
    for (const [key, status] of cellStatusMap) {
      if (status === 'safe' && !visited.has(key)) return false;
    }
  }
  // Ground-truth confirmation: did the agent actually reach every safe cell?
  for (let r = 0; r < grid.rows; r++) {
    for (let c = 0; c < grid.cols; c++) {
      const cell = grid.cells[r][c];
      if (!cell.hasPit && !cell.hasWumpus && !visited.has(`${r},${c}`)) {
        return false;
      }
    }
  }
  return true;
}
