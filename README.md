# Code → Architecture Generator

Turn any code snippet into a visual architecture diagram using Claude AI.

## Features

- **4 diagram modes**: Architecture, Data Flow, Data Model, Infrastructure
- **Auto language detection**: Python, JS/TS, Java, Go, Rust, Ruby, YAML
- **Rich output**: SVG diagram + component list + architectural insights
- **Export**: Copy or download SVG for use in Notion, Confluence, Figma, etc.
- **History**: Last 5 generations saved in session

## Setup (2 steps)

### 1. Install dependencies
```bash
npm install
```

### 2. Add your Anthropic API key
```bash
cp .env.example .env
# Then edit .env and add your key:
# VITE_ANTHROPIC_API_KEY=sk-ant-...
```

Get a key at: https://console.anthropic.com

### 3. Run
```bash
npm run dev
# Opens at http://localhost:3000
```

## Project Structure

```
src/
├── components/
│   ├── Header.jsx          # Top nav bar
│   ├── CodePanel.jsx       # Left panel: editor, mode selector, samples
│   ├── OutputPanel.jsx     # Right panel: tab container
│   ├── DiagramView.jsx     # SVG diagram + stats
│   ├── ComponentsView.jsx  # Component list + connections
│   ├── InsightsView.jsx    # Architectural insights
│   ├── SourceView.jsx      # Raw SVG source
│   └── HistorySidebar.jsx  # Recent generations
├── hooks/
│   └── useGenerator.js     # All state management
├── utils/
│   └── anthropicApi.js     # Claude API calls + sample code
├── styles/
│   └── index.css           # Tailwind + custom CSS variables
├── App.jsx
└── main.jsx
```

## Build for production
```bash
npm run build
# Output in /dist folder
```

## Tech stack
- React 18 + Vite
- Tailwind CSS
- Anthropic Claude API (claude-sonnet-4)
- No other dependencies
