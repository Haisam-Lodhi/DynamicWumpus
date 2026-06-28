/**
 * Resolution Refutation engine for propositional logic.
 *
 * Given a set of CNF clauses (the Knowledge Base) and a query literal,
 * we attempt to prove the query by contradiction:
 *   1. Negate the query  →  add {¬query} to the clause set
 *   2. Repeatedly resolve pairs of clauses that share complementary literals
 *   3. If the empty clause □ is derived  →  the query is PROVEN
 *   4. If no new clauses can be produced  →  the query CANNOT be proven
 *
 * Optimisations used:
 *   - Unit propagation before full resolution
 *   - Tautology elimination
 *   - Duplicate clause detection via canonical keys
 *   - Given-clause loop (each new clause resolves against all prior)
 *   - Iteration cap to guarantee termination
 */

import {
  negateLiteral,
  isTautology,
  clauseKey,
  clauseToString,
  createClause,
} from './cnf.js';

// ─── Core resolve step ─────────────────────────────────────────────

/**
 * Resolve clause c1 (containing `literal`) with c2 (containing ¬literal).
 * Returns the resolvent clause (a new Set).
 */
function resolve(c1, c2, literal) {
  const neg = negateLiteral(literal);
  const resolvent = new Set();
  for (const l of c1) if (l !== literal) resolvent.add(l);
  for (const l of c2) if (l !== neg) resolvent.add(l);
  return resolvent;
}

// ─── Unit propagation ───────────────────────────────────────────────

/**
 * Simplify a clause set using unit propagation.
 * Returns { clauses, contradiction, assignments, steps }
 */
export function unitPropagate(inputClauses) {
  let clauses = inputClauses.map((c) => new Set(c));
  const assignments = new Map(); // variable → true/false
  let steps = 0;
  let changed = true;

  while (changed) {
    changed = false;

    // Find a unit clause
    const unitIdx = clauses.findIndex((c) => c.size === 1);
    if (unitIdx === -1) break;

    const unitLit = [...clauses[unitIdx]][0];
    steps++;

    // Record assignment
    const variable = unitLit.startsWith('~') ? unitLit.slice(1) : unitLit;
    assignments.set(variable, !unitLit.startsWith('~'));

    const neg = negateLiteral(unitLit);
    const next = [];

    for (const clause of clauses) {
      // Clause satisfied by this literal → remove it
      if (clause.has(unitLit)) continue;

      // Clause contains ¬literal → shorten it
      if (clause.has(neg)) {
        const shortened = new Set(clause);
        shortened.delete(neg);
        if (shortened.size === 0) {
          // Empty clause = contradiction
          return { clauses: [], contradiction: true, assignments, steps };
        }
        next.push(shortened);
        changed = true;
      } else {
        next.push(clause);
      }
    }

    clauses = next;
    changed = true; // keep going in case we created new unit clauses
  }

  return { clauses, contradiction: false, assignments, steps };
}

// ─── Resolution refutation ──────────────────────────────────────────

/**
 * Attempt to prove `queryLiteral` from the given KB clauses via
 * resolution refutation.
 *
 * @param {Array<Set<string>>} kbClauses — the current KB in CNF
 * @param {string} queryLiteral — the literal to prove (e.g. "~P_2_3")
 * @param {number} maxSteps — safety cap on resolution steps
 * @returns {{ proved: boolean, stats: object }}
 */
export function resolutionRefutation(kbClauses, queryLiteral, maxSteps = 3000) {
  const stats = {
    steps: 0,
    clausesGenerated: 0,
    unitPropSteps: 0,
    log: [],
  };

  // 1. Build working clause set: KB ∪ {¬query}
  const negQuery = createClause([negateLiteral(queryLiteral)]);
  const working = kbClauses.map((c) => new Set(c));
  working.push(negQuery);

  stats.log.push(`Query: ${queryLiteral}`);
  stats.log.push(`Added ¬query: ${clauseToString(negQuery)}`);

  // 2. Unit propagation pass
  const up = unitPropagate(working);
  stats.unitPropSteps = up.steps;
  stats.steps += up.steps;

  if (up.contradiction) {
    stats.log.push(`Unit propagation → □  ✓ PROVED`);
    return { proved: true, stats };
  }

  // 3. Full resolution (given-clause / Otter loop)
  const clauseSet = new Set();
  const allClauses = [];

  function tryAdd(clause) {
    if (isTautology(clause)) return false;
    const key = clauseKey(clause);
    if (clauseSet.has(key)) return false;
    clauseSet.add(key);
    allClauses.push(clause);
    return true;
  }

  for (const c of up.clauses) tryAdd(c);

  let gi = 0; // given-clause index
  while (gi < allClauses.length && stats.steps < maxSteps) {
    const given = allClauses[gi];
    for (let j = 0; j < gi; j++) {
      const other = allClauses[j];

      for (const lit of given) {
        const neg = negateLiteral(lit);
        if (other.has(neg)) {
          stats.steps++;
          stats.clausesGenerated++;
          const resolvent = resolve(given, other, lit);

          if (resolvent.size === 0) {
            stats.log.push(`Resolution → □  ✓ PROVED`);
            return { proved: true, stats };
          }

          tryAdd(resolvent);
        }
      }

      if (stats.steps >= maxSteps) break;
    }
    gi++;
  }

  stats.log.push(
    stats.steps >= maxSteps ? `Step limit reached — UNKNOWN` : `Saturated — NOT PROVEN`,
  );
  return { proved: false, stats };
}
