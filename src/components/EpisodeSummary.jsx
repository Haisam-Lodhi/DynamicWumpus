import React from 'react';

/**
 * Modal overlay shown when an episode ends (won, lost, stuck).
 */
export default function EpisodeSummary({ episodeStatus, episodeNumber, metrics, stepCount, onNewEpisode, onClose }) {
  if (!['won', 'dead', 'lost', 'stuck'].includes(episodeStatus)) return null;

  const config = {
    won: {
      icon: '🏆',
      title: 'Gold Found!',
      subtitle: 'The agent safely secured the Gold.',
      cls: 'summary--success',
    },
    dead: {
      icon: '💀',
      title: 'Agent Died',
      subtitle: 'The agent encountered a fatal hazard.',
      cls: 'summary--danger',
    },
    lost: {
      icon: '💀',
      title: 'Agent Died',
      subtitle: 'The agent encountered a fatal hazard.',
      cls: 'summary--danger',
    },
    stuck: {
      icon: '🚧',
      title: 'Agent Stuck',
      subtitle: 'No provably safe moves remain.',
      cls: 'summary--warning',
    },
  };

  const c = config[episodeStatus] || config.stuck;

  return (
    <div className="summary-overlay" onClick={onClose}>
      <div className={`summary-card ${c.cls}`} onClick={(e) => e.stopPropagation()}>
        <div className="summary-icon">{c.icon}</div>
        <h3 className="summary-title">{c.title}</h3>
        <p className="summary-subtitle">{c.subtitle}</p>

        <div className="summary-stats">
          <div className="summary-stat">
            <span className="summary-stat__label">Episode</span>
            <span className="summary-stat__value">#{episodeNumber}</span>
          </div>
          <div className="summary-stat">
            <span className="summary-stat__label">Steps</span>
            <span className="summary-stat__value">{stepCount}</span>
          </div>
          <div className="summary-stat">
            <span className="summary-stat__label">Cells Visited</span>
            <span className="summary-stat__value">{metrics.visitedCount}</span>
          </div>
          <div className="summary-stat">
            <span className="summary-stat__label">Inferences</span>
            <span className="summary-stat__value">{metrics.inferenceSteps}</span>
          </div>
          <div className="summary-stat">
            <span className="summary-stat__label">KB Clauses</span>
            <span className="summary-stat__value">{metrics.clauseCount}</span>
          </div>
        </div>

        <div className="summary-actions">
          <button className="btn btn--primary" onClick={onNewEpisode}>
            🎲 New Episode
          </button>
          <button className="btn btn--ghost" onClick={onClose}>
            View Grid
          </button>
        </div>
      </div>
    </div>
  );
}
