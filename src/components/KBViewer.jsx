import React, { useState } from 'react';
import { clauseToString } from '../logic/cnf.js';

/**
 * Collapsible panel displaying the current Knowledge Base clauses.
 * Shows unit facts, disjunctive clauses, and clause count.
 */
export default function KBViewer({ clauses }) {
  const [expanded, setExpanded] = useState(false);

  if (!clauses || clauses.length === 0) {
    return null;
  }

  const unitClauses = clauses.filter((c) => c.size === 1);
  const disjunctive = clauses.filter((c) => c.size > 1);

  return (
    <div className="kb-viewer" id="kb-viewer">
      <button
        className="kb-viewer__toggle"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
      >
        <h2 className="panel__title" style={{ marginBottom: 0 }}>
          <span className="panel__icon">📋</span> KB Clauses
          <span className="kb-viewer__count">{clauses.length}</span>
        </h2>
        <span className="kb-viewer__arrow">{expanded ? '▾' : '▸'}</span>
      </button>

      {expanded && (
        <div className="kb-viewer__content">
          {/* Unit facts (known truths) */}
          {unitClauses.length > 0 && (
            <div className="kb-section">
              <span className="kb-section__label">Known Facts ({unitClauses.length})</span>
              <div className="kb-clause-list">
                {unitClauses.map((c, i) => {
                  const lit = [...c][0];
                  const isNeg = lit.startsWith('~');
                  return (
                    <span
                      key={i}
                      className={`kb-chip ${isNeg ? 'kb-chip--neg' : 'kb-chip--pos'}`}
                      title={clauseToString(c)}
                    >
                      {lit}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Disjunctive clauses (rules / constraints) */}
          {disjunctive.length > 0 && (
            <div className="kb-section">
              <span className="kb-section__label">Rules ({disjunctive.length})</span>
              <div className="kb-rule-list">
                {disjunctive.map((c, i) => (
                  <div key={i} className="kb-rule">
                    {clauseToString(c)}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
