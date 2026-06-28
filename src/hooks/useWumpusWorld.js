/**
 * Central React hook for Wumpus World state management.
 *
 * Orchestrates: grid generation → percept computation → agent stepping
 *               → KB updates → cell status tracking → metrics.
 */

import { useState, useRef, useCallback, useEffect } from 'react';
import { generateGrid } from '../engine/grid.js';
import { computeAllPercepts } from '../engine/percepts.js';
import { createAgent, agentStep, isExplorationComplete } from '../engine/agent.js';
import { KnowledgeBase } from '../logic/knowledgeBase.js';

export function useWumpusWorld() {
  // ── Core state ──────────────────────────────────────────────────
  const [gridConfig, setGridConfig] = useState({ rows: 5, cols: 5 });
  const [grid, setGrid] = useState(null);
  const [percepts, setPercepts] = useState(null);
  const [agent, setAgent] = useState(null);
  const [visited, setVisited] = useState(new Set());
  const [cellStatusMap, setCellStatusMap] = useState(new Map());
  const [episodeStatus, setEpisodeStatus] = useState('idle'); // idle | exploring | won | lost | stuck
  const [episodeNumber, setEpisodeNumber] = useState(0);
  const [stepCount, setStepCount] = useState(0);
  const [currentPercepts, setCurrentPercepts] = useState(null);

  // ── Inference metrics ───────────────────────────────────────────
  const [metrics, setMetrics] = useState({
    inferenceSteps: 0,
    resolutionAttempts: 0,
    clauseCount: 0,
    visitedCount: 0,
  });

  // ── Inference log & KB State ────────────────────────────────────
  const [inferenceLog, setInferenceLog] = useState([]);
  const [kbClauses, setKbClauses] = useState([]);

  // ── Auto-run state ──────────────────────────────────────────────
  const [autoRunning, setAutoRunning] = useState(false);
  const [speed, setSpeed] = useState(500); // ms between steps
  const autoRunRef = useRef(false);
  const intervalRef = useRef(null);

  // ── Mutable refs for the KB and game objects ────────────────────
  const kbRef = useRef(null);
  const agentRef = useRef(null);
  const visitedRef = useRef(new Set());
  const cellStatusRef = useRef(new Map());
  const gridRef = useRef(null);
  const perceptsRef = useRef(null);
  const episodeStatusRef = useRef('idle');

  // ── Generate a new episode ──────────────────────────────────────
  const generateEpisode = useCallback((rows, cols, customGrid = null) => {
    // Stop any auto-run
    stopAutoRun();

    const newGrid = customGrid || generateGrid(rows, cols);
    const newPercepts = computeAllPercepts(newGrid);
    const newAgent = createAgent(0, 0);
    const newVisited = new Set(['0,0']);
    const newStatusMap = new Map();
    newStatusMap.set('0,0', 'safe');
    const newKB = new KnowledgeBase();

    // Initial percepts at starting cell
    const startPercepts = newPercepts[0][0];
    newKB.tellPercepts(0, 0, startPercepts.breeze, startPercepts.stench, rows, cols);

    // Store in refs
    gridRef.current = newGrid;
    perceptsRef.current = newPercepts;
    agentRef.current = newAgent;
    visitedRef.current = newVisited;
    cellStatusRef.current = newStatusMap;
    kbRef.current = newKB;

    // Update React state
    setGrid(newGrid);
    setPercepts(newPercepts);
    setAgent({ ...newAgent });
    setVisited(new Set(newVisited));
    setCellStatusMap(new Map(newStatusMap));
    setEpisodeStatus('exploring');
    episodeStatusRef.current = 'exploring';
    setEpisodeNumber((n) => n + 1);
    setStepCount(0);
    setCurrentPercepts(startPercepts);
    setMetrics({
      inferenceSteps: newKB.stats.totalInferenceSteps,
      resolutionAttempts: newKB.stats.totalResolutionAttempts,
      clauseCount: newKB.clauses.length,
      visitedCount: 1,
    });
    setInferenceLog(
      newKB.log.map((entry, i) => ({ ...entry, id: i })),
    );
    setKbClauses([...newKB.clauses]);
  }, []);

  // ── Execute one agent step ──────────────────────────────────────
  const step = useCallback(() => {
    const ag = agentRef.current;
    const g = gridRef.current;
    const p = perceptsRef.current;
    const kb = kbRef.current;
    const vis = visitedRef.current;
    const csm = cellStatusRef.current;

    if (!ag || !g || !kb) return;
    if (!ag.alive) return;

    // Guard against stepping in terminal states
    const currentEpisodeStatus = episodeStatusRef.current;
    if (currentEpisodeStatus === 'won' || currentEpisodeStatus === 'stuck' || currentEpisodeStatus === 'dead') return;

    const result = agentStep(ag, g, p, kb, vis, csm);

    // Check exploration complete
    let status = result.status;
    if (status === 'exploring' && isExplorationComplete(g, vis, csm)) {
      status = 'won';
    }

    // Update percepts for new position
    let newPercepts = null;
    if (ag.alive) {
      newPercepts = p[ag.row][ag.col];
    }

    // Sync state
    agentRef.current = ag;
    visitedRef.current = vis;
    cellStatusRef.current = csm;

    setAgent({ ...ag });
    setVisited(new Set(vis));
    setCellStatusMap(new Map(csm));
    setEpisodeStatus(status);
    episodeStatusRef.current = status;
    setStepCount((n) => n + 1);
    setCurrentPercepts(newPercepts);
    setMetrics({
      inferenceSteps: kb.stats.totalInferenceSteps,
      resolutionAttempts: kb.stats.totalResolutionAttempts,
      clauseCount: kb.clauses.length,
      visitedCount: vis.size,
    });
    setInferenceLog(
      kb.log.map((entry, i) => ({ ...entry, id: i })),
    );
    setKbClauses([...kb.clauses]);

    // Stop auto-run if terminal
    if (status === 'dead' || status === 'stuck' || status === 'won') {
      stopAutoRun();
    }

    return status;
  }, []);

  // ── Auto-run controls ──────────────────────────────────────────
  const startAutoRun = useCallback(() => {
    autoRunRef.current = true;
    setAutoRunning(true);
  }, []);

  const stopAutoRun = useCallback(() => {
    autoRunRef.current = false;
    setAutoRunning(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // Auto-run effect
  useEffect(() => {
    if (autoRunning) {
      intervalRef.current = setInterval(() => {
        if (!autoRunRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
          return;
        }
        const status = step();
        if (status === 'dead' || status === 'stuck' || status === 'won') {
          stopAutoRun();
        }
      }, speed);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [autoRunning, speed, step, stopAutoRun]);

  // ── Reset (clear everything) ────────────────────────────────────
  const reset = useCallback(() => {
    stopAutoRun();
    setGrid(null);
    setPercepts(null);
    setAgent(null);
    setVisited(new Set());
    setCellStatusMap(new Map());
    setEpisodeStatus('idle');
    setStepCount(0);
    setCurrentPercepts(null);
    setMetrics({ inferenceSteps: 0, resolutionAttempts: 0, clauseCount: 0, visitedCount: 0 });
    setInferenceLog([]);
    setKbClauses([]);
    gridRef.current = null;
    perceptsRef.current = null;
    agentRef.current = null;
    visitedRef.current = new Set();
    cellStatusRef.current = new Map();
    kbRef.current = null;
  }, [stopAutoRun]);

  return {
    // Config
    gridConfig, setGridConfig,
    // State
    grid, agent, visited, cellStatusMap, percepts,
    episodeStatus, episodeNumber, stepCount, currentPercepts,
    metrics, inferenceLog, kbClauses,
    // Actions
    generateEpisode, step, startAutoRun, stopAutoRun, reset,
    autoRunning, speed, setSpeed,
  };
}
