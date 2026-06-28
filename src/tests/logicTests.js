import { negateLiteral, isPositive, getVariable, isTautology, createClause, subsumes } from '../logic/cnf.js';
import { resolutionRefutation, unitPropagate } from '../logic/resolution.js';
import { KnowledgeBase } from '../logic/knowledgeBase.js';
import { getPercepts, computeAllPercepts } from '../engine/percepts.js';
import { generateGrid } from '../engine/grid.js';
import { isExplorationComplete } from '../engine/agent.js';

let failed = 0;
let passed = 0;

function assert(condition, message) {
  if (condition) {
    passed++;
  } else {
    failed++;
    console.error(`❌ FAIL: ${message}`);
  }
}

console.log("=== Running Wumpus World Tests ===\n");

// ─── CNF Tests ─────────────────────────────────────────────────────────────
console.log("Testing CNF Utilities...");
assert(negateLiteral('P_1_1') === '~P_1_1', "Negate positive literal");
assert(negateLiteral('~P_1_1') === 'P_1_1', "Negate negative literal");
assert(isPositive('W_2_2') === true, "isPositive on positive");
assert(isPositive('~W_2_2') === false, "isPositive on negative");
assert(getVariable('~P_3_3') === 'P_3_3', "getVariable strips negation");
assert(isTautology(createClause(['P_1_1', '~P_1_1', 'W_2_2'])) === true, "Tautology detected");
assert(isTautology(createClause(['P_1_1', 'W_2_2'])) === false, "Not a tautology");
assert(subsumes(createClause(['A']), createClause(['A', 'B'])) === true, "A subsumes A | B");
assert(subsumes(createClause(['A', 'B']), createClause(['A'])) === false, "A | B does not subsume A");

// ─── Unit Propagation Tests ────────────────────────────────────────────────
console.log("Testing Unit Propagation...");
{
  // clauses: {A, B}, {~B, C}, {~C}
  const clauses = [
    createClause(['A', 'B']),
    createClause(['~B', 'C']),
    createClause(['~C'])
  ];
  const res = unitPropagate(clauses);
  // ~C unit propagates -> ~B | C becomes ~B -> ~B unit propagates -> A | B becomes A
  assert(!res.contradiction, "No contradiction");
  assert(res.clauses.length === 0, "All clauses resolved (removed)");
  assert(res.assignments.get('A') === true, "Assigns A=true");
  assert(res.assignments.get('C') === false, "Assigns C=false");
  assert(res.assignments.get('B') === false, "Assigns B=false");
}

{
  // clauses: {A}, {~A}
  const clauses = [createClause(['A']), createClause(['~A'])];
  const res = unitPropagate(clauses);
  assert(res.contradiction, "Contradiction detected");
}

// ─── Resolution Tests ──────────────────────────────────────────────────────
console.log("Testing Resolution Refutation...");
{
  // Modus Ponens: A => B, A  |- B
  // Clauses: {~A, B}, {A}
  const kb = [createClause(['~A', 'B']), createClause(['A'])];
  const res = resolutionRefutation(kb, 'B');
  assert(res.proved, "Modus Ponens proved");
}
{
  // Not provable: {A | B} |- A
  const kb = [createClause(['A', 'B'])];
  const res = resolutionRefutation(kb, 'A');
  assert(!res.proved, "Cannot prove A from A | B");
}

// ─── Knowledge Base Tests ──────────────────────────────────────────────────
console.log("Testing Knowledge Base...");
{
  const kb = new KnowledgeBase();
  // Safe starting cell (0,0) - no breeze, no stench
  kb.tellPercepts(0, 0, false, false, 3, 3);
  
  // Ask if (0,1) is safe. Since no breeze/stench at (0,0), (0,1) must be safe.
  const res = kb.askSafe(0, 1);
  assert(res.safe, "(0,1) proven safe from no percepts at (0,0)");
  assert(res.pitProven, "No pit at (0,1) proven");
  assert(res.wumpusProven, "No wumpus at (0,1) proven");

  // Suppose we visit (0,1) and feel a Breeze
  kb.tellPercepts(0, 1, true, false, 3, 3);
  
  // Is (0,2) safe? We don't know, it might have a pit.
  const res2 = kb.askSafe(0, 2);
  assert(!res2.safe, "(0,2) is not provably safe");
  assert(!res2.confirmedPit, "(0,2) is not confirmed pit either");
}

// ─── Percept Tests ─────────────────────────────────────────────────────────
console.log("Testing Percept Generation...");
{
  const grid = generateGrid(3, 3, 0); // No random pits
  grid.cells[0][1].hasPit = true;
  grid.cells[2][2].hasWumpus = true;
  
  const percepts = computeAllPercepts(grid);
  assert(percepts[0][0].breeze === true, "(0,0) has breeze from (0,1)");
  assert(percepts[0][0].stench === false, "(0,0) has no stench");
  assert(percepts[1][2].stench === true, "(1,2) has stench from (2,2)");
}

// ─── Exploration Complete Tests ────────────────────────────────────────────
console.log("Testing isExplorationComplete...");
{
  const grid = generateGrid(2, 2, 0);
  // (0,0) safe, (0,1) safe, (1,0) safe, (1,1) safe
  const visited = new Set(['0,0', '0,1']);
  const cellMap = new Map();
  cellMap.set('0,0', 'safe');
  cellMap.set('0,1', 'safe');
  cellMap.set('1,0', 'safe'); // Known safe but not visited
  
  assert(isExplorationComplete(grid, visited, cellMap) === false, "Not complete if safe unvisited cell exists");
  
  cellMap.set('1,0', 'pit'); // Marking it pit
  assert(isExplorationComplete(grid, visited, cellMap) === false, "Still not complete because oracle check fails");
  
  visited.add('1,0');
  visited.add('1,1');
  assert(isExplorationComplete(grid, visited, cellMap) === true, "Complete when all safe cells visited");
}

console.log(`\n=== Test Results: ${passed} Passed, ${failed} Failed ===`);
if (failed > 0) process.exit(1);
