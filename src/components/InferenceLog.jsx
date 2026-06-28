import React, { useRef, useEffect } from 'react';

/**
 * Live inference log — scrollable list of KB TELL/ASK events.
 */
export default function InferenceLog({ log }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [log.length]);

  return (
    <div className="inference-log" id="inference-log">
      <h2 className="panel__title">
        <span className="panel__icon">🧠</span> Inference Log
      </h2>

      <div className="log-scroll">
        {log.length === 0 ? (
          <p className="log-empty">No inferences yet. Start an episode to see the agent reason.</p>
        ) : (
          log.map((entry, i) => (
            <div
              key={i}
              className={`log-entry log-entry--${entry.type}`}
            >
              <div className="log-entry__header">
                <span className={`log-tag log-tag--${entry.type}`}>
                  {entry.type === 'tell' ? 'TELL' : 'ASK'}
                </span>
                <span className="log-cell">
                  ({entry.cell[0]}, {entry.cell[1]})
                </span>
              </div>
              <ul className="log-entry__details">
                {entry.entries.map((line, j) => (
                  <li key={j} className="log-line">{line}</li>
                ))}
              </ul>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
