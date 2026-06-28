# 🧩 Wumpus World — Dynamic Pathfinding Agent with Propositional Logic

A production-quality web application where an autonomous AI agent navigates a dynamically generated **Wumpus World** grid, perceives environmental clues in real time, maintains a **propositional knowledge base (KB)**, and uses **resolution refutation over CNF** to infer safe cells before moving.

> Built as a university project demonstrating applied artificial intelligence, propositional reasoning, and modern web development.

---

## ✨ Features

- **Dynamic Grid Generation** — Configurable Rows × Columns (2–12), with random pit/Wumpus placement each episode
- **Real Propositional Logic Engine** — Full CNF conversion + resolution refutation implemented from scratch
- **Autonomous Agent** — Perceives breeze/stench, updates KB, queries safety via formal inference, and moves only into provably safe cells
- **Live Inference Log** — Every TELL (new knowledge) and ASK (safety query) is displayed in real time
- **Metrics Dashboard** — Tracks inference steps, resolution attempts, KB clause count, visited cells, and episode status
- **Episode Summary** — Modal with stats after each episode completes (win/death/stuck)
- **Modern Dark UI** — Glassmorphism, smooth animations, responsive layout, presentation-ready design
- **Interactive Controls** — Step-by-step mode, auto-solve with adjustable speed, reset/new episode

---

## 🧠 How the Logic Engine Works

### Knowledge Representation

The agent maintains a set of **CNF clauses** (conjunctive normal form) encoding what it knows about the world:

| Variable | Meaning |
|----------|---------|
| `P_r_c` | "There is a pit at row r, column c" |
| `W_r_c` | "There is the Wumpus at row r, column c" |

### Percept Rules

When the agent visits cell (r, c) and observes percepts:

| Percept | Logical Encoding |
|---------|-----------------|
| **Breeze** | `{P_adj1 ∨ P_adj2 ∨ … ∨ P_adjN}` — at least one adjacent pit |
| **No Breeze** | `{¬P_adj1}, {¬P_adj2}, …` — definitely no adjacent pits |
| **Stench** | `{W_adj1 ∨ W_adj2 ∨ … ∨ W_adjN}` — Wumpus is adjacent |
| **No Stench** | `{¬W_adj1}, {¬W_adj2}, …` — definitely no adjacent Wumpus |
| **Survived** | `{¬P_r_c}, {¬W_r_c}` — this cell is hazard-free |

### Resolution Refutation (ASK)

To determine if a cell is safe, the engine uses **proof by contradiction**:

1. To prove `¬P_r_c` (no pit): add `{P_r_c}` to the KB and search for the empty clause `□`
2. To prove `¬W_r_c` (no Wumpus): add `{W_r_c}` to the KB and search for `□`
3. A cell is **safe** only if both proofs succeed

The resolution procedure includes:
- **Unit propagation** — immediately simplifies clauses using known facts
- **Tautology elimination** — discards clauses containing `L ∨ ¬L`
- **Given-clause loop** — efficient Otter-style saturation strategy
- **Duplicate detection** — canonical clause keys prevent redundant work

### Agent Decision Making

At each step:
1. Read percepts → TELL the KB
2. For each unvisited neighbour → ASK if safe
3. Choose the best safe cell (heuristic: most unvisited neighbours)
4. If no adjacent safe cell → BFS backtrack through visited cells
5. If truly stuck → declare stuck and stop

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | React 19 + Vite |
| **Language** | JavaScript (ES2022+) |
| **Styling** | Vanilla CSS with custom properties |
| **Logic Engine** | Custom CNF + Resolution (no libraries) |
| **Fonts** | Inter, JetBrains Mono (Google Fonts) |

---

## 📁 Project Structure

```
src/
├── logic/                    # Propositional logic engine
│   ├── cnf.js                # CNF data structures & utilities
│   ├── resolution.js         # Resolution refutation algorithm
│   └── knowledgeBase.js      # KB with TELL/ASK operations
│
├── engine/                   # Game/environment engine
│   ├── grid.js               # Grid generation & hazard placement
│   ├── percepts.js           # Breeze/stench computation
│   └── agent.js              # Agent controller & pathfinding
│
├── components/               # React UI components
│   ├── Dashboard.jsx         # Main layout shell
│   ├── Grid.jsx              # Grid renderer
│   ├── Cell.jsx              # Individual cell with status
│   ├── ControlPanel.jsx      # Left panel — inputs & buttons
│   ├── MetricsPanel.jsx      # Metrics display cards
│   ├── InferenceLog.jsx      # Live inference trace
│   └── EpisodeSummary.jsx    # End-of-episode modal
│
├── hooks/
│   └── useWumpusWorld.js     # Central state management hook
│
├── App.jsx                   # Root component
├── main.jsx                  # Entry point
└── index.css                 # Full design system
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+ and **npm** 9+

### Install & Run

```bash
# Clone the repository
git clone https://github.com/your-username/dynamic-wumpus.git
cd dynamic-wumpus

# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build for Production

```bash
npm run build
npm run preview
```

---

## 🌐 Deployment

The project is **Vercel-ready** out of the box:

1. Push to GitHub
2. Import the repo on [vercel.com](https://vercel.com)
3. Vercel auto-detects Vite — no config needed
4. Deploy ✓

---

## 📸 Screenshots

| Initial State | Agent Exploring | Episode Complete |
|:---:|:---:|:---:|
| *Dark dashboard with controls and empty grid* | *Green safe cells, agent icon, inference log* | *Summary modal with episode statistics* |

---

## 🔮 Future Improvements

- [ ] **Arrow visualization** — Show the agent's movement path on the grid
- [ ] **Gold collection** — Add gold pickup and scoring mechanics
- [ ] **Wumpus shooting** — Allow the agent to shoot the Wumpus with an arrow
- [ ] **Probabilistic reasoning** — Estimate danger probability for unknown cells
- [ ] **Multiple Wumpus** — Support configurable number of Wumpuses
- [ ] **Replay mode** — Step backward through the agent's history
- [ ] **Accessibility** — Screen reader support and keyboard navigation
- [ ] **Mobile layout** — Fully responsive for tablet and phone screens
- [ ] **Export/Import** — Save and load grid configurations

---

## 📄 License

MIT — feel free to use, modify, and share.
