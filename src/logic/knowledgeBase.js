/**
 * Knowledge Base for the Wumpus World agent.
 *
 * Maintains a set of CNF clauses encoding what the agent knows so far.
 * Provides TELL (add information) and ASK (query safety) operations.
 *
 * Variable naming:
 *   P_r_c  — "there is a pit at row r, column c"
 *   W_r_c  — "there is the Wumpus at row r, column c"
 */

import { createClause, negateLiteral, clauseKey, clauseToString } from './cnf.js';
import { resolutionRefutation } from './resolution.js';

/** Get the 4-connected neighbours of (r, c) within an rows×cols grid */
export function getNeighbours(r, c, rows, cols) {
  const neighbours = [];
  if (r > 0) neighbours.push([r - 1, c]);
  if (r < rows - 1) neighbours.push([r + 1, c]);
  if (c > 0) neighbours.push([r, c - 1]);
  if (c < cols - 1) neighbours.push([r, c + 1]);
  return neighbours;
}

export function pitVar(r, c) { return `P_${r}_${c}`; }
export function wumpusVar(r, c) { return `W_${r}_${c}`; }

export class KnowledgeBase {
  constructor() {
    /** @type {Set<string>[]} All CNF clauses */
    this.clauses = [];
    /** Set of canonical clause keys for dedup */
    this._keys = new Set();
    /** Running stats */
    this.stats = {
      totalInferenceSteps: 0,
      totalResolutionAttempts: 0,
      totalClausesAdded: 0,
    };
    /** Human-readable log entries */
    this.log = [];
  }

  // ─── TELL operations ───────────────────────────────────────────

  /** Add a CNF clause (Set or array of literals). Returns true if new. */
  addClause(literals) {
    const clause = literals instanceof Set ? literals : createClause(literals);
    const key = clauseKey(clause);
    if (this._keys.has(key)) return false;
    this._keys.add(key);
    this.clauses.push(clause);
    this.stats.totalClausesAdded++;
    return true;
  }

  /** Convenience: add a single literal as a unit clause */
  addFact(literal) {
    return this.addClause([literal]);
  }

  /**
   * Called when the agent visits cell (r, c) and observes percepts.
   * Encodes all entailed propositional rules into the KB.
   *
   * @param {number} r  Row
   * @param {number} c  Column
   * @param {boolean} breeze   True if breeze is perceived
   * @param {boolean} stench   True if stench is perceived
   * @param {number} rows  Grid rows
   * @param {number} cols  Grid cols
   */
  tellPercepts(r, c, breeze, stench, rows, cols) {
    const adj = getNeighbours(r, c, rows, cols);
    const logBatch = [];

    // The agent survived, so this cell has no pit and no Wumpus
    this.addFact(negateLiteral(pitVar(r, c)));
    this.addFact(negateLiteral(wumpusVar(r, c)));

    // ── Breeze rules ──────────────────────────────────────────
    if (breeze) {
      // Breeze ⇒ at least one adjacent cell has a pit
      // Clause: (P_adj1 ∨ P_adj2 ∨ … ∨ P_adjN)
      const pitDisjunction = adj.map(([ar, ac]) => pitVar(ar, ac));
      const added = this.addClause(pitDisjunction);
      if (added) logBatch.push(`Breeze@(${r},${c}) → ${pitDisjunction.join(' ∨ ')}`);
    } else {
      // No breeze ⇒ NO adjacent cell has a pit
      // For each neighbour: ¬P_adj
      for (const [ar, ac] of adj) {
        const lit = negateLiteral(pitVar(ar, ac));
        const added = this.addFact(lit);
        if (added) logBatch.push(`¬Breeze@(${r},${c}) → ${lit}`);
      }
    }

    // ── Stench rules ──────────────────────────────────────────
    if (stench) {
      const wDisjunction = adj.map(([ar, ac]) => wumpusVar(ar, ac));
      const added = this.addClause(wDisjunction);
      if (added) logBatch.push(`Stench@(${r},${c}) → ${wDisjunction.join(' ∨ ')}`);
    } else {
      for (const [ar, ac] of adj) {
        const lit = negateLiteral(wumpusVar(ar, ac));
        const added = this.addFact(lit);
        if (added) logBatch.push(`¬Stench@(${r},${c}) → ${lit}`);
      }
    }

    if (logBatch.length > 0) {
      this.log.push({ cell: [r, c], entries: logBatch, type: 'tell' });
    }
  }

  // ─── ASK operations ────────────────────────────────────────────

  /**
   * Ask whether cell (r,c) can be proven safe (no pit AND no Wumpus).
   * Uses resolution refutation: to prove ¬P, we add P and seek □.
   *
   * @returns {{ safe: boolean, pitProven: boolean, wumpusProven: boolean,
   *             pitResult: object, wumpusResult: object }}
   */
  askSafe(r, c) {
    this.stats.totalResolutionAttempts += 2;

    // Try to prove ¬P_r_c  (add P_r_c, derive contradiction)
    const pitQ = negateLiteral(pitVar(r, c)); // we want to prove ~P
    const pitResult = resolutionRefutation(this.clauses, pitQ);
    this.stats.totalInferenceSteps += pitResult.stats.steps;

    // Try to prove ¬W_r_c
    const wQ = negateLiteral(wumpusVar(r, c));
    const wumpusResult = resolutionRefutation(this.clauses, wQ);
    this.stats.totalInferenceSteps += wumpusResult.stats.steps;

    const pitProven = pitResult.proved;
    const wumpusProven = wumpusResult.proved;
    const safe = pitProven && wumpusProven;

    // Also check if we can prove the cell IS dangerous
    let confirmedPit = false;
    let confirmedWumpus = false;
    if (!pitProven) {
      const pr = resolutionRefutation(this.clauses, pitVar(r, c));
      confirmedPit = pr.proved;
      this.stats.totalInferenceSteps += pr.stats.steps;
    }
    if (!wumpusProven) {
      const wr = resolutionRefutation(this.clauses, wumpusVar(r, c));
      confirmedWumpus = wr.proved;
      this.stats.totalInferenceSteps += wr.stats.steps;
    }

    this.log.push({
      cell: [r, c],
      type: 'ask',
      entries: [
        `ASK safe?(${r},${c}): noPit=${pitProven} noWumpus=${wumpusProven} → ${safe ? 'SAFE ✓' : confirmedPit || confirmedWumpus ? 'DANGER ✗' : 'UNKNOWN ?'}`,
      ],
    });

    return { safe, pitProven, wumpusProven, confirmedPit, confirmedWumpus, pitResult, wumpusResult };
  }

  /** Clone the KB (for hypothetical reasoning if needed) */
  clone() {
    const kb = new KnowledgeBase();
    kb.clauses = this.clauses.map((c) => new Set(c));
    kb._keys = new Set(this._keys);
    kb.stats = { ...this.stats };
    kb.log = [...this.log];
    return kb;
  }
}
