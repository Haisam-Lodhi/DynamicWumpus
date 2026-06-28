import React, { useState } from 'react';
import { SAMPLE_WORLDS } from '../engine/sampleWorlds.js';

/**
 * Left panel: grid configuration, episode controls, speed slider.
 */
export default function ControlPanel({
  gridConfig,
  setGridConfig,
  generateEpisode,
  step,
  startAutoRun,
  stopAutoRun,
  reset,
  autoRunning,
  speed,
  setSpeed,
  episodeStatus,
  episodeNumber,
}) {
  const [rows, setRows] = useState(gridConfig.rows);
  const [cols, setCols] = useState(gridConfig.cols);

  const isRunning = episodeStatus === 'exploring';
  const isIdle = episodeStatus === 'idle';
  const isTerminal = ['won', 'lost', 'dead', 'stuck'].includes(episodeStatus);

  const handleGenerate = () => {
    const r = Math.max(2, Math.min(12, Number(rows) || 5));
    const c = Math.max(2, Math.min(12, Number(cols) || 5));
    setRows(r);
    setCols(c);
    setGridConfig({ rows: r, cols: c });
    generateEpisode(r, c);
  };

  const handleLoadSample = (index) => {
    const sample = SAMPLE_WORLDS[index];
    const grid = sample.build();
    setRows(grid.rows);
    setCols(grid.cols);
    setGridConfig({ rows: grid.rows, cols: grid.cols });
    generateEpisode(grid.rows, grid.cols, grid);
  };

  return (
    <aside className="panel panel--controls" id="control-panel">
      <h2 className="panel__title">
        <span className="panel__icon">⚙️</span> Controls
      </h2>

      {/* Grid Size */}
      <div className="control-group">
        <label className="control-label">Grid Size</label>
        <div className="control-row">
          <div className="input-group">
            <label className="input-label">Rows</label>
            <input
              id="input-rows"
              type="number"
              min={2}
              max={12}
              value={rows}
              onChange={(e) => setRows(e.target.value)}
              className="input-field"
            />
          </div>
          <span className="control-sep">×</span>
          <div className="input-group">
            <label className="input-label">Cols</label>
            <input
              id="input-cols"
              type="number"
              min={2}
              max={12}
              value={cols}
              onChange={(e) => setCols(e.target.value)}
              className="input-field"
            />
          </div>
        </div>
      </div>

      {/* Episode Controls */}
      <div className="control-group">
        <label className="control-label">Episode {episodeNumber > 0 ? `#${episodeNumber}` : ''}</label>
        <button id="btn-generate" className="btn btn--primary" onClick={handleGenerate}>
          🎲 New Random
        </button>
      </div>

      {/* Sample Worlds */}
      <div className="control-group">
        <label className="control-label">Sample Worlds</label>
        <select
          className="input-field"
          onChange={(e) => {
            if (e.target.value !== '') {
              handleLoadSample(Number(e.target.value));
              e.target.value = ''; // Reset select after loading
            }
          }}
          defaultValue=""
        >
          <option value="" disabled>Load deterministic test...</option>
          {SAMPLE_WORLDS.map((sw, i) => (
            <option key={i} value={i}>
              {sw.name}
            </option>
          ))}
        </select>
      </div>

      {/* Step Controls */}
      <div className="control-group">
        <label className="control-label">Agent Actions</label>
        <button
          id="btn-step"
          className="btn btn--secondary"
          onClick={step}
          disabled={!isRunning || autoRunning}
        >
          ▶️ Step Next
        </button>
        {autoRunning ? (
          <button id="btn-stop" className="btn btn--warning" onClick={stopAutoRun}>
            ⏸ Pause
          </button>
        ) : (
          <button
            id="btn-auto"
            className="btn btn--accent"
            onClick={startAutoRun}
            disabled={!isRunning}
          >
            ⏩ Auto-Solve
          </button>
        )}
        <button id="btn-reset" className="btn btn--ghost" onClick={reset}>
          🔄 Reset
        </button>
      </div>

      {/* Speed Control */}
      <div className="control-group">
        <label className="control-label">
          Speed: {speed}ms
        </label>
        <input
          id="input-speed"
          type="range"
          min={50}
          max={1500}
          step={50}
          value={speed}
          onChange={(e) => setSpeed(Number(e.target.value))}
          className="slider"
        />
        <div className="slider-labels">
          <span>Fast</span>
          <span>Slow</span>
        </div>
      </div>

      {/* Legend */}
      <div className="control-group">
        <label className="control-label">Legend</label>
        <div className="legend">
          <div className="legend-item"><span className="legend-swatch legend-swatch--safe" /> Safe</div>
          <div className="legend-item"><span className="legend-swatch legend-swatch--fog" /> Unknown</div>
          <div className="legend-item"><span className="legend-swatch legend-swatch--pit" /> Pit</div>
          <div className="legend-item"><span className="legend-swatch legend-swatch--wumpus" /> Wumpus</div>
          <div className="legend-item"><span className="legend-swatch legend-swatch--agent" /> Agent</div>
        </div>
      </div>
    </aside>
  );
}
