import React from 'react';
import Dashboard from './components/Dashboard.jsx';
import { useWumpusWorld } from './hooks/useWumpusWorld.js';

export default function App() {
  const world = useWumpusWorld();
  return <Dashboard world={world} />;
}
