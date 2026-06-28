import React from 'react';
import Cell from './Cell.jsx';

/**
 * The Wumpus World grid. Renders rows × cols cells with dynamic sizing.
 */
export default function Grid({ grid, agent, visited, cellStatusMap, percepts }) {
  if (!grid) {
    return (
      <div className="grid-placeholder">
        <div className="grid-placeholder__icon">🗺️</div>
        <p>Configure the grid and click <strong>New Episode</strong> to begin.</p>
      </div>
    );
  }

  const { rows, cols, cells } = grid;

  // Dynamic cell sizing
  const maxDim = Math.max(rows, cols);
  const cellSize = Math.max(36, Math.min(72, Math.floor(560 / maxDim)));

  return (
    <div className="grid-wrapper">
      <div
        className="grid"
        style={{
          gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
          gridTemplateRows: `repeat(${rows}, ${cellSize}px)`,
          '--cell-size': `${cellSize}px`,
        }}
      >
        {Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, c) => {
            const key = `${r},${c}`;
            const status = cellStatusMap.get(key) || 'fog';
            const isAgent = agent?.alive && agent.row === r && agent.col === c;
            const percept = visited.has(key) && percepts ? percepts[r][c] : null;

            return (
              <Cell
                key={key}
                row={r}
                col={c}
                status={status}
                isAgent={isAgent}
                percept={percept}
                gridCell={cells[r][c]}
              />
            );
          }),
        )}
      </div>
    </div>
  );
}
