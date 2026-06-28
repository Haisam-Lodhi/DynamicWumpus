import React from 'react';

/**
 * Right panel: real-time metrics and current percepts.
 */
export default function MetricsPanel({
  metrics,
  currentPercepts,
  episodeStatus,
  stepCount,
  agent,
}) {
  const statusConfig = {
    idle: { label: 'Idle', cls: 'badge--neutral' },
    exploring: { label: 'Exploring', cls: 'badge--info' },
    won: { label: 'Complete ✓', cls: 'badge--success' },
    dead: { label: 'Agent Died ✗', cls: 'badge--danger' },
    lost: { label: 'Agent Died ✗', cls: 'badge--danger' },
    stuck: { label: 'Stuck', cls: 'badge--warning' },
  };

  const st = statusConfig[episodeStatus] || statusConfig.idle;

  return (
    <div className="metrics" id="metrics-panel">
      <h2 className="panel__title">
        <span className="panel__icon">📊</span> Metrics
      </h2>

      {/* Status Badge */}
      <div className="metric-card metric-card--status">
        <span className="metric-label">Episode Status</span>
        <span className={`badge ${st.cls}`}>{st.label}</span>
      </div>

      {/* Agent Position */}
      <div className="metric-card">
        <span className="metric-label">Agent Position</span>
        <span className="metric-value">
          {agent ? `(${agent.row}, ${agent.col})` : '—'}
        </span>
      </div>

      {/* Current Percepts */}
      <div className="metric-card">
        <span className="metric-label">Current Percepts</span>
        <div className="metric-percepts">
          {currentPercepts ? (
            <>
              <span className={`percept-badge ${currentPercepts.breeze ? 'percept-badge--active' : ''}`}>
                💨 {currentPercepts.breeze ? 'Breeze' : 'No Breeze'}
              </span>
              <span className={`percept-badge ${currentPercepts.stench ? 'percept-badge--active' : ''}`}>
                🦨 {currentPercepts.stench ? 'Stench' : 'No Stench'}
              </span>
            </>
          ) : (
            <span className="metric-empty">—</span>
          )}
        </div>
      </div>

      <div className="metrics-grid">
        <div className="metric-card metric-card--small">
          <span className="metric-label">Steps</span>
          <span className="metric-number">{stepCount}</span>
        </div>
        <div className="metric-card metric-card--small">
          <span className="metric-label">Visited</span>
          <span className="metric-number">{metrics.visitedCount}</span>
        </div>
        <div className="metric-card metric-card--small">
          <span className="metric-label">Inference Steps</span>
          <span className="metric-number">{metrics.inferenceSteps}</span>
        </div>
        <div className="metric-card metric-card--small">
          <span className="metric-label">Resolutions</span>
          <span className="metric-number">{metrics.resolutionAttempts}</span>
        </div>
        <div className="metric-card metric-card--small">
          <span className="metric-label">KB Clauses</span>
          <span className="metric-number">{metrics.clauseCount}</span>
        </div>
      </div>
    </div>
  );
}
