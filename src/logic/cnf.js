/**
 * CNF (Conjunctive Normal Form) utilities for propositional logic.
 *
 * Representation:
 *   Literal  — a string: "P_1_2" (positive) or "~P_1_2" (negative)
 *   Clause   — a JS Set of literal strings  (a disjunction)
 *   CNF      — an array of Clause sets       (a conjunction)
 */

// ─── Literal helpers ────────────────────────────────────────────────

/** Negate a literal: P_1_2 ↔ ~P_1_2 */
export function negateLiteral(lit) {
  return lit.startsWith('~') ? lit.slice(1) : `~${lit}`;
}

export function isPositive(lit) {
  return !lit.startsWith('~');
}

/** Strip negation prefix to get the underlying variable name */
export function getVariable(lit) {
  return lit.startsWith('~') ? lit.slice(1) : lit;
}

// ─── Clause helpers ─────────────────────────────────────────────────

/** Create a clause (Set) from an array of literal strings */
export function createClause(literals) {
  return new Set(literals);
}

/** True if the clause contains both L and ¬L for some variable */
export function isTautology(clause) {
  for (const lit of clause) {
    if (clause.has(negateLiteral(lit))) return true;
  }
  return false;
}

/** Canonical string key for a clause (sorted literals) */
export function clauseKey(clause) {
  return [...clause].sort().join('|');
}

/** Pretty-print a clause */
export function clauseToString(clause) {
  if (clause.size === 0) return '□ (empty)';
  return '{ ' + [...clause].sort().join(' ∨ ') + ' }';
}

/** True if c1 ⊆ c2 (c1 subsumes c2 — c2 is redundant) */
export function subsumes(c1, c2) {
  if (c1.size >= c2.size) return false;
  for (const lit of c1) {
    if (!c2.has(lit)) return false;
  }
  return true;
}
