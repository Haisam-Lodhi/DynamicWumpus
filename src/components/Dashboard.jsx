import React from 'react';
import ControlPanel from './ControlPanel.jsx';
import Grid from './Grid.jsx';
import MetricsPanel from './MetricsPanel.jsx';
import InferenceLog from './InferenceLog.jsx';
import EpisodeSummary from './EpisodeSummary.jsx';
import KBViewer from './KBViewer.jsx';

/**
 * Main dashboard layout — three-column responsive design.
 */
export default function Dashboard({ world }) {
  const {
    gridConfig, setGridConfig,
    grid, agent, visited, cellStatusMap, percepts,
    episodeStatus, episodeNumber, stepCount, currentPercepts,
    metrics, inferenceLog, kbClauses,
    generateEpisode, step, startAutoRun, stopAutoRun, reset,
    autoRunning, speed, setSpeed,
  } = world;

  const [summaryDismissed, setSummaryDismissed] = React.useState(false);

  // Reset dismissal only when entering a terminal state (not on every status change)
  const prevStatusRef = React.useRef(episodeStatus);
  React.useEffect(() => {
    const prev = prevStatusRef.current;
    prevStatusRef.current = episodeStatus;
    const isTerminal = ['won', 'dead', 'lost', 'stuck'].includes(episodeStatus);
    const wasTerminal = ['won', 'dead', 'lost', 'stuck'].includes(prev);
    if (isTerminal && !wasTerminal) {
      setSummaryDismissed(false);
    }
  }, [episodeStatus]);

  // Also reset when a new episode starts
  React.useEffect(() => {
    setSummaryDismissed(false);
  }, [episodeNumber]);

  const handleNewEpisode = () => {
    setSummaryDismissed(true);
    generateEpisode(gridConfig.rows, gridConfig.cols);
  };

  return (
    <div className="dashboard">
      {/* Header */}
      <header className="header" id="header">
        <div className="header__brand">
          <span className="header__logo">🧩</span>
          <div>
            <h1 className="header__title">Wumpus World</h1>
            <p className="header__subtitle">Dynamic Pathfinding Agent with Propositional Logic</p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="main">
        {/* Left Panel — Controls */}
        <ControlPanel
          gridConfig={gridConfig}
          setGridConfig={setGridConfig}
          generateEpisode={generateEpisode}
          step={step}
          startAutoRun={startAutoRun}
          stopAutoRun={stopAutoRun}
          reset={reset}
          autoRunning={autoRunning}
          speed={speed}
          setSpeed={setSpeed}
          episodeStatus={episodeStatus}
          episodeNumber={episodeNumber}
        />

        {/* Center — Grid */}
        <section className="center">
          <Grid
            grid={grid}
            agent={agent}
            visited={visited}
            cellStatusMap={cellStatusMap}
            percepts={percepts}
          />
        </section>

        {/* Right Panel — Metrics + Log */}
        <aside className="panel panel--right">
          <MetricsPanel
            metrics={metrics}
            currentPercepts={currentPercepts}
            episodeStatus={episodeStatus}
            stepCount={stepCount}
            agent={agent}
          />
          <KBViewer clauses={kbClauses} />
          <InferenceLog log={inferenceLog} />
        </aside>
      </main>

      {/* Episode Summary Modal */}
      {!summaryDismissed && (
        <EpisodeSummary
          episodeStatus={episodeStatus}
          episodeNumber={episodeNumber}
          metrics={metrics}
          stepCount={stepCount}
          onNewEpisode={handleNewEpisode}
          onClose={() => setSummaryDismissed(true)}
        />
      )}
    </div>
  );
}
