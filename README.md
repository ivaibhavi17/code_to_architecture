# CodeGraph Studio

> **Turn any codebase, ZIP archive, PDF, DOCX, or pasted code snippet into an interactive dependency graph, UML diagrams, and real AI/ML code intelligence — in seconds.**

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![React Flow](https://img.shields.io/badge/React_Flow-v12-FF0072)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express_5-339933?logo=node.js&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-Auth_DB-003B57?logo=sqlite&logoColor=white)
![Deploy Ready](https://img.shields.io/badge/Deploy-Vercel_%7C_Netlify_%7C_Render_%7C_Docker-black)

---

## Why CodeGraph Studio?

Explaining an unfamiliar codebase during **technical interviews, code reviews, onboarding, or documentation** is hard when everything lives across dozens of files.

**CodeGraph Studio** solves this by parsing code directly in the browser (zero mandatory API key, zero latency) and turning it into:

- An **interactive file-to-file dependency graph** showing *exactly* which file connects to which
- A built-in **AI / ML Lab** with TF-IDF semantic search, K-Means clustering, PageRank centrality, cosine similarity heatmaps, and explainable risk scoring
- Auto-generated **UML diagrams** (Class, ER, Use Case, Activity Flow)
- A step-by-step **Interview Walkthrough Guide** so anyone can explain the architecture clearly
- **Dual-mode secure authentication** that works both with the Express + SQLite backend and on static deploys (Vercel / Netlify)

---

## System Architecture

```mermaid
flowchart LR
    A["Input Sources\n(Paste / ZIP / PDF / DOCX / DOC / Code)"] --> B["Client-Side Extractor\nfileExtractor.js"]
    B --> C["Static Dependency Analyzer\ncodeAnalyzer.js"]
    C --> D["Interactive Graph\nReact Flow + Dagre"]
    C --> E["AI / ML Lab Engine\nmlEngine.js"]
    C --> F["UML & Export Engine\nSVG / PNG / Mermaid / JSON"]
    G["Dual-Mode Auth\nauthService.js"] --> H["Express + SQLite\nbcrypt + JWT (Server)"]
    G --> I["Web Crypto Fallback\nPBKDF2-SHA256 (Static Deploy)"]
    C -. Optional .-> J["LLM Proxy\nAnthropic / OpenAI / Gemini / Groq"]
```

---

## Key Features

### 1. Interactive Dependency Graph
- Powered by **`@xyflow/react`** and **`dagre`** auto-layout (Horizontal `LR` / Vertical `TB`).
- Parses real connections across languages:
  - **JavaScript / TypeScript / React**: `import`, `export ... from`, `require()`, dynamic `import()`
  - **Python**: `from pkg.mod import ...`, `import ...`
  - **C / C++**: `#include "..."`
  - **Cross-boundary HTTP links**: matches frontend `fetch('/api/...')` / `axios` calls to backend route files
  - **Single-file Call Graph**: decomposes a single pasted snippet into function/class call edges
- Click any node to **highlight upstream callers (`Imported By`) and downstream dependencies (`Depends On`)** and open the **Node Inspector Drawer** with routes, classes, functions, external packages, and **"Open Source in Editor"**.
- Includes **search**, **layer filter pills**, **flow animation**, **external packages toggle**, **MiniMap**, **HD PNG export**, and **Fullscreen Present Mode**.

### 2. Multi-Format Upload & Code Editor
- Drag-and-drop support for:
  - **`.zip`** archives (auto-skips `node_modules`, `.git`, `dist`, `build`, `__pycache__`)
  - **`.pdf`** documents via `pdfjs-dist` (local bundled worker — works offline)
  - **`.docx`** Word documents via `mammoth`
  - **`.doc`** legacy text extraction fallback
  - Multiple source files (`.js`, `.jsx`, `.ts`, `.tsx`, `.py`, `.java`, `.c`, `.cpp`, `.go`, `.rs`, `.sql`, `.html`, `.css`, `.json`, `.yaml`, `.md`, `.txt`)
- **Quick Paste** mode auto-detects multi-file markers (`// --- File: path ---`, `# --- File: path ---`, `=== file.ext ===`, Markdown code blocks) or raw single-file code.
- Built-in **Monaco Editor** with syntax highlighting and inline file add / rename / delete.

### 3. Built-In AI / ML Lab
Five transparent, client-side NLP, clustering, and graph-intelligence algorithms — no external API required:

| Algorithm | Purpose | Core Formula |
| --- | --- | --- |
| **TF-IDF + Cosine Similarity** | Natural-language semantic code search & duplicate detection heatmap | `sim(q, d) = (q · d) / (‖q‖ · ‖d‖)` |
| **K-Means++ Clustering** | Automatically groups modules into cohesive architectural communities | `arg min Σ ‖xᵢ − μₖ‖²` |
| **Iterative PageRank** | Ranks the most architecturally influential files in the graph | `PR(u) = (1−d)/N + d · Σ PR(v)/L(v)` |
| **Logistic Risk Classifier + Z-Score** | Predicts change-impact/bug risk (`0–100%`) with Explainable AI (XAI) feature breakdown & flags outlier files | `P(risk) = σ(w · x + b), z = (x − μ)/σ` |
| **Domain Topic Auto-Tagging** | Classifies codebase domains (Auth, API, Database, UI, Payments, Utilities) with confidence bars | `P(topic \| tokens) ∝ Σ log(1 + count(w))` |

### 4. Architectural Insights, UML & Exports
- **Circular Dependency Detection** (DFS cycle finder), **Entry Points**, **Hub Files**, and **Orphan Files**.
- **Interview Walkthrough Guide** with step-by-step talking points, copyable notes, and one-click graph focus.
- **UML Diagram Views**: Class, ER, Use Case, and Activity Flow SVGs across **5 themes** (Deep Indigo, Cyberpunk Neon, Emerald Mint, Solar Amber, Clean Light).
- **Exports**: **HD PNG**, standalone **SVG** (resolved colors), **Mermaid** (`flowchart LR` & `classDiagram`), and **Graph JSON**.

### 5. Dual-Mode Secure Authentication
Works seamlessly whether deployed full-stack or as a static site:
- **Express Backend Mode**: `bcrypt` (12 salt rounds), signed `JWT` (7-day expiry), `/api/auth/me` verification, in-memory anti-brute-force rate limiting, and hardened HTTP security headers.
- **Static Deploy Mode (Vercel / Netlify)**: Web Crypto API **`PBKDF2-SHA256`** (100,000 iterations + per-user random salt), **HMAC-SHA256 signed expiring session tokens**, and 5-attempt / 60-second brute-force lockout.
- **Instant Reviewer Demo** login for one-click walkthroughs during interviews.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 5, Tailwind CSS 3, Monaco Editor, Lucide Icons |
| **Graph & Layout** | `@xyflow/react` v12, `dagre`, `html-to-image` |
| **Document Parsing** | `jszip`, `pdfjs-dist`, `mammoth` |
| **AI / ML Engine** | Pure JavaScript TF-IDF, Cosine Similarity, K-Means++, PageRank, Logistic Regression, Z-Score |
| **Backend (Optional)** | Node.js 22, Express 5, SQLite 3, `bcrypt`, `jsonwebtoken`, `dotenv`, `cors` |
| **Optional LLM Proxy** | Anthropic Claude, OpenAI GPT-4o, Google Gemini, Groq Llama 3 |
| **Deployment** | Vercel, Netlify, Render Blueprint, Docker multi-stage build |

---

## Ready-to-Demo Sample Projects

Click any sample inside the app to generate a full graph and AI/ML report in under a second:

1. **Full-Stack App** (`React + Node`) — Auth, Products, Cart, Orders, Express routes, Services & DB (19 nodes, 25 connections)
2. **React SPA** — Components, Pages, Hooks & Helpers (9 nodes, 9 connections)
3. **Python API** (`FastAPI`) — Routers, Services, Models & Database (10 nodes, 14 connections)
4. **Single File Call Graph** — PaymentProcessor snippet decomposed into internal call edges

---

## Local Setup

### 1. Clone & install frontend dependencies
```bash
git clone https://github.com/ivaibhavi17/code_to_architecture.git
cd code_to_architecture
npm install
```

### 2. Run the frontend (works standalone — zero backend required)
```bash
npm run dev
```
Open **http://localhost:3000**

### 3. Optional: Run the Express + SQLite backend
```bash
cd server
npm install
cp .env.example .env
# Edit server/.env and set a strong JWT_SECRET (and optional LLM API keys)
npm start
```
The backend runs on **http://localhost:5000** and Vite automatically proxies `/api` requests.

### 4. Production build
```bash
npm run build
```

---

## One-Click Deployment

See **[DEPLOY.md](./DEPLOY.md)** for full instructions:

- **Vercel** (`vercel.json` pre-configured): Import repo → Deploy
- **Netlify** (`netlify.toml` pre-configured): Import repo → Deploy
- **Render Blueprint** (`render.yaml` pre-configured): Full-stack frontend + Express + SQLite with auto-generated `JWT_SECRET`
- **Docker** (`Dockerfile` multi-stage build):
  ```bash
  docker build -t codegraph-studio .
  docker run -p 5000:5000 -e JWT_SECRET="your-strong-secret" codegraph-studio
  ```

---

## Project Structure

```text
code_to_architecture/
├── public/
│   └── icon.svg                  # App favicon
├── server/
│   ├── routes/
│   │   ├── auth.js               # Signup, Login, /me (bcrypt + JWT)
│   │   └── llm.js                # Optional LLM proxy (Claude/OpenAI/Gemini/Groq)
│   ├── db.js                     # SQLite initialization & safe migration
│   ├── server.js                 # Express 5 server, security headers, rate limiter, SPA static serving
│   ├── .env.example              # Backend environment template
│   └── package.json
├── src/
│   ├── components/
│   │   ├── CodePanel.jsx         # Upload dropzone (ZIP/PDF/DOCX/DOC), Quick Paste & Monaco editor
│   │   ├── InteractiveGraph.jsx  # React Flow + Dagre graph & Node Inspector Drawer
│   │   ├── MlInsightsView.jsx    # AI / ML Lab dashboard
│   │   ├── DiagramView.jsx       # Zoom/pan/theme SVG viewer for UML diagrams
│   │   ├── ComponentsView.jsx    # Direct file connections & module directory
│   │   ├── InsightsView.jsx      # Architectural insights & Interview Walkthrough Guide
│   │   ├── SourceView.jsx        # Mermaid / SVG / JSON export hub
│   │   ├── HistorySidebar.jsx    # Saved recent analyses
│   │   ├── OutputPanel.jsx       # Tabbed visualization workspace
│   │   ├── Header.jsx            # Navigation bar & theme switcher
│   │   └── Footer.jsx            # Site footer
│   ├── hooks/
│   │   └── useGenerator.js       # State, file management, history & SVG/PNG exports
│   ├── pages/
│   │   ├── Home.jsx              # SaaS landing page with live SVG preview
│   │   ├── Workspace.jsx         # Split-pane editor + interactive graph workspace
│   │   ├── Login.jsx             # Secure dual-mode Login/Signup + Demo Reviewer
│   │   └── Settings.jsx          # Session security, backend health & LLM preferences
│   ├── utils/
│   │   ├── authService.js        # Dual-mode auth (Express JWT + Web Crypto PBKDF2-SHA256)
│   │   ├── fileExtractor.js      # ZIP, PDF, DOCX, DOC & smart multi-file splitter
│   │   ├── codeAnalyzer.js       # Dependency parser, cycle detector, SVG & Mermaid generators
│   │   ├── mlEngine.js           # TF-IDF, Cosine, K-Means++, PageRank, Risk & Topic ML
│   │   ├── llmApi.js             # Hybrid static + optional AI orchestrator
│   │   └── sampleProjects.js     # Built-in demo repositories
│   ├── styles/
│   │   ├── index.css             # Tailwind directives & base styles
│   │   └── theme.css             # Dark/light design system & animations
│   ├── App.jsx
│   └── main.jsx
├── .env.example
├── DEPLOY.md
├── Dockerfile
├── netlify.toml
├── render.yaml
├── vercel.json
└── vite.config.js
```

---

## Security Notes

- Never commit `.env`, `server/.env`, or `server/*.sqlite` — all are excluded in `.gitignore`.
- Static mode hashes passwords with per-user random salts (`PBKDF2-SHA256`, 100,000 iterations) and enforces temporary lockout after repeated failed attempts.
- Backend mode uses `bcrypt` (cost 12), signed expiring JWTs, security response headers, and auth rate limiting.

---

## Future Roadmap

- GitHub repository URL direct import (fetch public repo tree & visualize live)
- Real-time AST parsing via Tree-sitter WASM for deeper cross-file symbol resolution
- Diff-mode architecture comparison between two commits or branches
- Team workspace sharing with read-only public graph links

---

Built with ❤️ by **[ivaibhavi17](https://github.com/ivaibhavi17)**
