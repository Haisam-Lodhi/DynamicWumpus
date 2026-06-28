import React from 'react';

const STATUS_EMOJI = {
  breeze: '💨',
  stench: '🦨',
  pit: '🕳️',
  wumpus: '👹',
  agent: '🤖',
  gold: '🏆',
};

/**
 * Single grid cell with visual status, percept indicators, and tooltip.
 */
export default function Cell({ row, col, status, isAgent, percept, revealed, gridCell }) {
  const classNames = ['cell', `cell--${status || 'fog'}`];
  if (isAgent) classNames.push('cell--agent');

  // Build tooltip text
  const tips = [`(${row}, ${col})`];
  if (status === 'safe') tips.push('Safe');
  if (status === 'pit') tips.push('Pit!');
  if (status === 'wumpus') tips.push('Wumpus!');
  if (status === 'unknown') tips.push('Unknown');
  if (percept?.breeze) tips.push('Breeze');
  if (percept?.stench) tips.push('Stench');
  if (gridCell?.hasGold) tips.push('Gold!');
  const tooltip = tips.join(' · ');

  return (
    <div className={classNames.join(' ')} title={tooltip} data-row={row} data-col={col}>
      <span className="cell__coord">
        {row},{col}
      </span>

      {/* Percept indicators (only show for visited/safe cells) */}
      {status === 'safe' && percept && (
        <div className="cell__percepts">
          {percept.breeze && <span className="cell__icon cell__icon--breeze">{STATUS_EMOJI.breeze}</span>}
          {percept.stench && <span className="cell__icon cell__icon--stench">{STATUS_EMOJI.stench}</span>}
        </div>
      )}

      {/* Hazard icons for revealed cells */}
      {status === 'pit' && <span className="cell__hazard">{STATUS_EMOJI.pit}</span>}
      {status === 'wumpus' && <span className="cell__hazard">{STATUS_EMOJI.wumpus}</span>}
      {status === 'safe' && gridCell?.hasGold && <span className="cell__hazard" style={{ filter: 'drop-shadow(0 0 5px gold)' }}>{STATUS_EMOJI.gold}</span>}

      {/* Agent marker */}
      {isAgent && <span className="cell__agent">{STATUS_EMOJI.agent}</span>}
    </div>
  );
}
