// src/utils/codeAnalyzer.js
// Deterministic client-side static analyzer, dependency graph builder,
// UML/SVG generator, Mermaid exporter & interviewer walkthrough engine.

const LAYER_META = {
  entry:    { label: 'Entry Point', color: '#0C2340', bg: 'rgba(12,35,64,0.1)',    order: 0 },
  frontend: { label: 'UI / Page',   color: '#2B7D94', bg: 'rgba(75,163,186,0.16)', order: 1 },
  hook:     { label: 'Hook / State',color: '#4BA3BA', bg: 'rgba(140,232,242,0.32)',order: 2 },
  api:      { label: 'API / Route', color: '#EC6E3A', bg: 'rgba(236,110,58,0.14)', order: 3 },
  service:  { label: 'Service',     color: '#1D8A70', bg: 'rgba(29,138,112,0.14)', order: 4 },
  db:       { label: 'Model / DB',  color: '#0E5A6D', bg: 'rgba(14,90,109,0.14)',  order: 5 },
  util:     { label: 'Util / Core', color: '#C97A18', bg: 'rgba(201,122,24,0.14)', order: 6 },
  config:   { label: 'Config',      color: '#587590', bg: 'rgba(88,117,144,0.14)', order: 7 },
  external: { label: 'External',    color: '#C8453B', bg: 'rgba(200,69,59,0.12)',  order: 8 },
  other:    { label: 'Module',      color: '#3A6B82', bg: 'rgba(58,107,130,0.14)', order: 6 },
}

export { LAYER_META }

const EXT_LANG = {
  js: 'JavaScript', mjs: 'JavaScript', cjs: 'JavaScript',
  jsx: 'React (JSX)', ts: 'TypeScript', tsx: 'React (TSX)',
  py: 'Python', java: 'Java', go: 'Go', rs: 'Rust',
  c: 'C', cpp: 'C++', cc: 'C++', h: 'C/C++ Header', hpp: 'C++ Header',
  php: 'PHP', rb: 'Ruby', cs: 'C#', kt: 'Kotlin', swift: 'Swift',
  sql: 'SQL', html: 'HTML', htm: 'HTML', css: 'CSS', scss: 'SCSS',
  json: 'JSON', yml: 'YAML', yaml: 'YAML', md: 'Markdown', txt: 'Text',
}

export const THEME_PALETTES = {
  coastal: {
    bg: '#EBF8FB', panel: '#FFFFFF', border: '#BDD8E2', text: '#0C2340',
    muted: '#587590', primary: '#2B7D94', accent: '#EC6E3A', line: '#4BA3BA',
    teal: '#1D8A70', amber: '#EC6E3A', green: '#1D8A70', rose: '#C8453B',
  },
  indigo: {
    bg: '#0a0e1a', panel: '#111827', border: '#1e293b', text: '#e2e8f0',
    muted: '#94a3b8', primary: '#60a5fa', accent: '#a78bfa', line: '#475569',
    teal: '#2dd4bf', amber: '#fbbf24', green: '#34d399', rose: '#fb7185',
  },
  cyberpunk: {
    bg: '#0e071a', panel: '#1a0b2e', border: '#3b1c5a', text: '#f5d0fe',
    muted: '#c084fc', primary: '#00f0ff', accent: '#ff007f', line: '#7e22ce',
    teal: '#2dd4bf', amber: '#fde047', green: '#4ade80', rose: '#ff0055',
  },
  emerald: {
    bg: '#03130f', panel: '#052e23', border: '#065f46', text: '#ecfdf5',
    muted: '#6ee7b7', primary: '#34d399', accent: '#38bdf8', line: '#10b981',
    teal: '#2dd4bf', amber: '#fbbf24', green: '#4ade80', rose: '#fb7185',
  },
  solar: {
    bg: '#160b03', panel: '#271406', border: '#7c2d12', text: '#fef3c7',
    muted: '#fcd34d', primary: '#f59e0b', accent: '#f97316', line: '#b45309',
    teal: '#2dd4bf', amber: '#fbbf24', green: '#4ade80', rose: '#f87171',
  },
  light: {
    bg: '#f8fafc', panel: '#ffffff', border: '#cbd5e1', text: '#0f172a',
    muted: '#475569', primary: '#2563eb', accent: '#7c3aed', line: '#64748b',
    teal: '#0d9488', amber: '#d97706', green: '#059669', rose: '#e11d48',
  },
}

/**
 * Parse combined code string with `// --- File: path ---` markers.
 * Handles hyphens, spaces, dots, backslashes properly.
 */
export function parseCombinedFiles(codeStr) {
  if (!codeStr?.trim()) return []
  const regex = /^(?:\/\/|#)\s*---\s*File:\s*(.+?)\s*---\s*$/gm
  const matches = [...codeStr.matchAll(regex)]
  if (matches.length === 0) {
    return [{ name: 'main.js', content: codeStr.trim() }]
  }
  const files = []
  for (let i = 0; i < matches.length; i++) {
    const name = matches[i][1].trim().replace(/\\/g, '/')
    const start = matches[i].index + matches[i][0].length
    const end = i + 1 < matches.length ? matches[i + 1].index : codeStr.length
    const content = codeStr.slice(start, end).replace(/^\r?\n/, '').replace(/\s+$/, '')
    files.push({ name, content })
  }
  return files
}

function getExt(path = '') {
  const parts = path.toLowerCase().split('.')
  return parts.length > 1 ? parts.pop() : ''
}

function getBaseName(path = '') {
  return String(path || '').split('/').pop()
}

function getFolder(path = '') {
  const parts = path.split('/')
  parts.pop()
  return parts.join('/') || 'root'
}

function guessLayer(path, content) {
  const p = path.toLowerCase()
  const base = getBaseName(p)
  if (/^(main|index|server|app)\.(jsx?|tsx?|py|go|rs|java)$/.test(base) && !p.includes('/components/') && !p.includes('/utils/')) {
    return 'entry'
  }
  if (/\/(routes|routers|controllers|endpoints|api)\//.test(p) || /route|controller|endpoint/.test(base) || /app\.(get|post|put|delete|use)\(|router\.(get|post|put|delete)|@router\.|@app\.route/.test(content)) {
    return 'api'
  }
  if (/\/(models|entities|schemas|db|database|prisma|migrations)\//.test(p) || /model|schema|database|sqlite|mongoose|sequelize/.test(base) || /CREATE\s+TABLE|class\s+\w+\(.*Model\)|db\.query/i.test(content)) {
    return 'db'
  }
  if (/\/(services|service|workers|jobs|usecases)\//.test(p) || /service|worker|processor/.test(base)) {
    return 'service'
  }
  if (/\/(hooks|context|contexts|store|stores|redux|state)\//.test(p) || /^use[A-Z]/.test(getBaseName(path)) || /createContext|useReducer/.test(content)) {
    return 'hook'
  }
  if (/\/(components|pages|views|layouts|screens|ui)\//.test(p) || /\.(jsx|tsx|html|css|scss)$/.test(p)) {
    return 'frontend'
  }
  if (/\/(config|configs|env|settings)\//.test(p) || /config|vite\.config|tailwind\.config|tsconfig|package\.json/.test(base)) {
    return 'config'
  }
  if (/\/(utils|util|helpers|helper|lib|core|common|middleware|security)\//.test(p) || /util|helper|format|security|auth|middleware/.test(base)) {
    return 'util'
  }
  return 'other'
}

function extractSymbols(content, ext) {
  const classes = []
  const functions = []
  const exports = []
  const routes = []
  const tables = []

  // Classes (JS/TS/Python/Java/C++)
  const classRegex = /\bclass\s+([A-Z]\w*)(?:\s+(?:extends|implements|\()\s*([\w.,\s]+)\)?)?/g
  let m
  while ((m = classRegex.exec(content)) !== null) {
    const className = m[1]
    if (!classes.some(c => c.name === className)) {
      const snippet = content.slice(m.index, m.index + 900)
      const methods = []
      const attrs = []
      // JS/TS methods
      const mRegex = /^\s+(?:async\s+|static\s+|public\s+|private\s+)?([a-zA-Z_]\w*)\s*\(([^)]*)\)\s*\{/gm
      let mm
      while ((mm = mRegex.exec(snippet)) !== null && methods.length < 6) {
        if (!['if', 'for', 'while', 'switch', 'catch', 'constructor'].includes(mm[1])) {
          methods.push(`${mm[1]}(${mm[2].trim().slice(0, 18)})`)
        }
      }
      // Python methods
      if (ext === 'py') {
        const pyM = /^\s+def\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)/gm
        while ((mm = pyM.exec(snippet)) !== null && methods.length < 6) {
          methods.push(`${mm[1]}()`)
        }
        const pyAttr = /^\s+(?:self\.)?(\w+)\s*:\s*(\w+)/gm
        while ((mm = pyAttr.exec(snippet)) !== null && attrs.length < 6) {
          attrs.push(`${mm[1]}: ${mm[2]}`)
        }
      } else {
        const jsAttr = /this\.(\w+)\s*=/g
        while ((mm = jsAttr.exec(snippet)) !== null && attrs.length < 6) {
          if (!attrs.includes(mm[1])) attrs.push(mm[1])
        }
      }
      classes.push({
        name: className,
        extends: m[2]?.trim().split(/[,\s]/)[0] || null,
        attrs,
        methods,
      })
    }
  }

  // Functions & React components
  const fnRegexes = [
    /(?:export\s+default\s+|export\s+)?(?:async\s+)?function\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)/g,
    /(?:export\s+)?const\s+([A-Z]\w*|use[A-Z]\w*|[a-z]\w+)\s*=\s*(?:async\s*)?\([^)]*\)\s*=>/g,
    /^\s*def\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)/gm,
  ]
  for (const r of fnRegexes) {
    r.lastIndex = 0
    while ((m = r.exec(content)) !== null) {
      const name = m[1]
      if (!functions.includes(name) && !['if', 'for', 'while', 'switch', '__init__'].includes(name)) {
        functions.push(name)
      }
    }
  }

  // Exports
  const expRegex = /export\s+(?:default\s+)?(?:async\s+)?(?:function|class|const|let|var)\s+([a-zA-Z_]\w*)/g
  while ((m = expRegex.exec(content)) !== null) {
    if (!exports.includes(m[1])) exports.push(m[1])
  }
  const pyExport = /^(?:class|def)\s+([a-zA-Z]\w*)/gm
  if (ext === 'py') {
    while ((m = pyExport.exec(content)) !== null) {
      if (!exports.includes(m[1])) exports.push(m[1])
    }
  }

  // Routes (Express, FastAPI, Flask)
  const routeRegex = /(?:app|router)\.(get|post|put|patch|delete)\(\s*['"`]([^'"`]+)['"`]/gi
  while ((m = routeRegex.exec(content)) !== null) {
    routes.push(`${m[1].toUpperCase()} ${m[2]}`)
  }
  const pyRoute = /@(?:app|router)\.(get|post|put|patch|delete|route)\(\s*['"`]([^'"`]+)['"`]/gi
  while ((m = pyRoute.exec(content)) !== null) {
    routes.push(`${m[1].toUpperCase()} ${m[2]}`)
  }

  // SQL tables
  const tableRegex = /(?:CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?|FROM\s+|INTO\s+)([a-zA-Z_]\w*)/gi
  while ((m = tableRegex.exec(content)) !== null) {
    const t = m[1].toLowerCase()
    if (!tables.includes(t) && !['select', 'where', 'values', 'dual', 'the', 'a'].includes(t)) {
      tables.push(m[1])
    }
  }

  return {
    classes: classes.slice(0, 8),
    functions: functions.slice(0, 12),
    exports: exports.slice(0, 10),
    routes: routes.slice(0, 8),
    tables: tables.slice(0, 6),
  }
}

/**
 * Strip single-line and multi-line comments so commented-out imports never create fake graph edges.
 */
function stripComments(source = '', ext = '') {
  if (ext === 'py' || ext === 'rb' || ext === 'sh' || ext === 'yml' || ext === 'yaml') {
    return source
      .replace(/("""[\s\S]*?"""|'''[\s\S]*?''')/g, '')
      .replace(/^\s*#.*$/gm, '')
  }
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:\\])\/\/.*$/gm, '$1')
}

/**
 * Extract raw import/require/include/API dependencies from a file's source code.
 */
function extractImports(rawContent, ext) {
  const content = stripComments(rawContent, ext)
  const localImports = [] // { spec, symbols, kind }
  const externalImports = []
  const apiCalls = []

  const addSpec = (spec, symbols = '', kind = 'import') => {
    if (!spec) return
    const clean = spec.trim()
    if (clean.startsWith('.') || clean.startsWith('/') || clean.startsWith('@/')) {
      localImports.push({ spec: clean, symbols, kind })
    } else if (ext === 'py' && /^(app|src|core|routes|services|models|utils|config)\b/.test(clean)) {
      localImports.push({ spec: clean, symbols, kind })
    } else if (['h', 'hpp', 'c', 'cpp'].includes(ext) && kind === 'include-local') {
      localImports.push({ spec: clean, symbols, kind })
    } else if (kind === 'java-local' || kind === 'rust-local' || kind === 'php-local' || kind === 'go-local') {
      localImports.push({ spec: clean, symbols, kind })
    } else {
      const pkg = clean.startsWith('@') ? clean.split('/').slice(0, 2).join('/') : clean.split('/')[0].split('.')[0]
      if (pkg && !externalImports.includes(pkg)) externalImports.push(pkg)
    }
  }

  let m
  // ES imports: import X from 'spec'
  const esImport = /import\s+(?:type\s+)?([\s\S]*?)\s+from\s+['"`]([^'"`]+)['"`]/g
  while ((m = esImport.exec(content)) !== null) {
    const syms = m[1].replace(/\s+/g, ' ').replace(/[{}]/g, '').trim().slice(0, 28)
    addSpec(m[2], syms, 'import')
  }
  // Side-effect import: import './styles.css'
  const sideImport = /import\s+['"`]([^'"`]+)['"`]/g
  while ((m = sideImport.exec(content)) !== null) {
    addSpec(m[1], '', 'import')
  }
  // Re-export: export ... from './foo'
  const reExport = /export\s+[\s\S]*?\s+from\s+['"`]([^'"`]+)['"`]/g
  while ((m = reExport.exec(content)) !== null) {
    addSpec(m[1], 're-export', 'export')
  }
  // CommonJS require: require('spec')
  const cjsReq = /require\(\s*['"`]([^'"`]+)['"`]\s*\)/g
  while ((m = cjsReq.exec(content)) !== null) {
    addSpec(m[1], '', 'require')
  }
  // Dynamic import('spec')
  const dynImp = /import\(\s*['"`]([^'"`]+)['"`]\s*\)/g
  while ((m = dynImp.exec(content)) !== null) {
    addSpec(m[1], 'dynamic', 'async')
  }
  // Python: from pkg.mod import a, b
  if (ext === 'py' || /^\s*from\s+[\w.]+\s+import\s+/m.test(content)) {
    const pyFrom = /^\s*from\s+([\w.]+)\s+import\s+([^\n#]+)/gm
    while ((m = pyFrom.exec(content)) !== null) {
      const mod = m[1]
      const syms = m[2].trim().slice(0, 28)
      addSpec(mod, syms, 'import')
      // Also handle `from app.routes import users, auth` -> app.routes.users, app.routes.auth
      if (/^(app|src|\.)/.test(mod)) {
        syms.split(',').forEach(part => {
          const id = part.trim().split(/\s+as\s+/)[0].trim()
          if (id && /^[a-z_]\w*$/i.test(id)) {
            localImports.push({ spec: `${mod}.${id}`, symbols: id, kind: 'import' })
          }
        })
      }
    }
    const pyImp = /^\s*import\s+([\w.,\s]+)/gm
    while ((m = pyImp.exec(content)) !== null) {
      m[1].split(',').forEach(p => {
        const mod = p.trim().split(/\s+as\s+/)[0]
        if (mod) addSpec(mod, '', 'import')
      })
    }
  }
  // C/C++ #include "..."
  const cppInc = /#include\s*"([^"]+)"/g
  while ((m = cppInc.exec(content)) !== null) {
    addSpec(m[1], '', 'include-local')
  }
  // Java / Kotlin imports: import com.app.services.UserService;
  if (ext === 'java' || ext === 'kt' || ext === 'kts') {
    const javaImp = /^\s*import\s+(?:static\s+)?([\w.]+)(?:\.\*)?;?\s*$/gm
    while ((m = javaImp.exec(content)) !== null) {
      const fq = m[1]
      const cls = fq.split('.').pop()
      if (/^(java|javax|kotlin|org\.springframework|lombok)\./.test(fq)) {
        addSpec(fq.split('.').slice(0, 2).join('.'), cls, 'import')
      } else {
        addSpec(fq.replace(/\./g, '/'), cls, 'java-local')
      }
    }
  }
  // Go imports: import "pkg/sub" or import ( "pkg1" "pkg2" )
  if (ext === 'go') {
    const goSingle = /^\s*import\s+(?:\w+\s+)?"([^"]+)"/gm
    while ((m = goSingle.exec(content)) !== null) {
      const spec = m[1]
      addSpec(spec, spec.split('/').pop(), spec.includes('/') ? 'go-local' : 'import')
    }
    const goBlock = /import\s*\(([\s\S]*?)\)/g
    while ((m = goBlock.exec(content)) !== null) {
      const strRe = /"([^"]+)"/g
      let sm
      while ((sm = strRe.exec(m[1])) !== null) {
        const spec = sm[1]
        addSpec(spec, spec.split('/').pop(), spec.includes('/') ? 'go-local' : 'import')
      }
    }
  }
  // Rust use crate::foo::bar; or mod foo;
  if (ext === 'rs') {
    const rsUse = /^\s*use\s+(crate|super|self)::([\w:]+)/gm
    while ((m = rsUse.exec(content)) !== null) {
      const modPath = m[2].replace(/::/g, '/')
      addSpec(modPath, m[2].split('::').pop(), 'rust-local')
    }
    const rsMod = /^\s*(?:pub\s+)?mod\s+(\w+)\s*;/gm
    while ((m = rsMod.exec(content)) !== null) {
      addSpec(m[1], m[1], 'rust-local')
    }
  }
  // PHP require / include
  if (ext === 'php') {
    const phpReq = /(?:require|include)(?:_once)?\s*\(?\s*['"]([^'"]+)['"]/g
    while ((m = phpReq.exec(content)) !== null) {
      addSpec(m[1], m[1].split('/').pop(), 'php-local')
    }
  }
  // Ruby require_relative
  if (ext === 'rb') {
    const rbReq = /^\s*require_relative\s+['"]([^'"]+)['"]/gm
    while ((m = rbReq.exec(content)) !== null) {
      addSpec(m[1].startsWith('.') ? m[1] : `./${m[1]}`, m[1], 'import')
    }
  }
  // HTTP API calls
  const fetchRegex = /(?:fetch|axios\.(?:get|post|put|patch|delete))\(\s*['"`](\/api\/[^'"`?]+)['"`]/gi
  while ((m = fetchRegex.exec(content)) !== null) {
    if (!apiCalls.includes(m[1])) apiCalls.push(m[1])
  }

  return { localImports, externalImports, apiCalls }
}

/**
 * Resolve a local import specifier relative to `sourcePath` against all known file paths.
 */
function resolveLocalPath(sourcePath, spec, allPaths, isPython = false) {
  const pathSet = new Set(allPaths)
  const exts = ['', '.js', '.jsx', '.ts', '.tsx', '.mjs', '.py', '.json', '.css', '.scss', '.html', '.java', '.kt', '.go', '.rs', '.php', '.rb', '.h', '.hpp']

  const candidates = []

  if (isPython || (!spec.startsWith('.') && !spec.startsWith('/') && !spec.startsWith('@/'))) {
    const dotPath = spec.replace(/^\.+/, '').replace(/\./g, '/')
    candidates.push(dotPath, `${dotPath}.py`, `${dotPath}/__init__.py`)
  } else {
    const baseSpec = spec.startsWith('@/') ? `src/${spec.slice(2)}` : spec
    const dirParts = sourcePath.split('/').slice(0, -1)
    const specParts = baseSpec.startsWith('/') ? baseSpec.slice(1).split('/') : [...dirParts, ...baseSpec.split('/')]
    const resolved = []
    for (const part of specParts) {
      if (part === '.' || part === '') continue
      if (part === '..') resolved.pop()
      else resolved.push(part)
    }
    const joined = resolved.join('/')
    for (const ext of exts) {
      candidates.push(joined + ext)
    }
    for (const ext of ['.js', '.jsx', '.ts', '.tsx', '.py']) {
      candidates.push(`${joined}/index${ext}`)
    }
  }

  for (const c of candidates) {
    if (pathSet.has(c)) return c
  }

  // Suffix / fuzzy fallback (e.g. client/src/components/Header -> Header.jsx, db.php -> db.php, app/handler -> handler/handler.go)
  const normSpec = spec.replace(/^\.\//, '').replace(/\.\.\//g, '').replace(/\./g, '/').toLowerCase()
  const rawSpec = spec.replace(/^\.\//, '').replace(/\.\.\//g, '').toLowerCase()
  const lastSeg = rawSpec.split('/').pop()
  for (const p of allPaths) {
    if (p === sourcePath) continue
    const pLower = p.toLowerCase()
    const pNoExt = p.replace(/\.[^/.]+$/, '').toLowerCase()
    if (
      pLower === rawSpec ||
      pLower.endsWith(`/${rawSpec}`) ||
      pNoExt === normSpec ||
      pNoExt.endsWith(`/${normSpec}`) ||
      pLower.endsWith(`/${normSpec}`)
    ) {
      return p
    }
    // Go package directory import: import "module/handler" -> handler/*.go
    if (pLower.endsWith('.go') && lastSeg) {
      const folderLower = pLower.split('/').slice(0, -1).join('/')
      if (folderLower === lastSeg || folderLower.endsWith(`/${lastSeg}`)) {
        return p
      }
    }
  }

  return null
}

/**
 * Detect circular dependencies using DFS.
 */
function detectCycles(nodes, edges) {
  const adj = new Map()
  nodes.forEach(n => adj.set(n.id, []))
  edges.forEach(e => {
    if (adj.has(e.from) && adj.has(e.to)) adj.get(e.from).push(e.to)
  })

  const visited = new Set()
  const stack = new Set()
  const cycles = []

  function dfs(u, path) {
    visited.add(u)
    stack.add(u)
    for (const v of (adj.get(u) || [])) {
      if (!visited.has(v)) {
        dfs(v, [...path, v])
      } else if (stack.has(v)) {
        const idx = path.indexOf(v)
        const cyc = [...path.slice(idx), v]
        const key = cyc.slice().sort().join('|')
        if (!cycles.some(c => c.key === key)) {
          cycles.push({ key, path: cyc })
        }
      }
    }
    stack.delete(u)
  }

  for (const n of nodes) {
    if (!visited.has(n.id)) dfs(n.id, [n.id])
  }
  return cycles.map(c => c.path)
}

/**
 * Build a call-graph inside a single pasted code file so even 1 file shows rich connected nodes!
 */
function analyzeSingleFileCallGraph(file) {
  const code = file.content || ''
  const ext = getExt(file.name)
  const entities = []
  const edges = []

  // Collect functions & classes
  const defRegexes = [
    { kind: 'class', regex: /\bclass\s+([A-Z]\w*)/g },
    { kind: 'function', regex: /(?:export\s+default\s+|export\s+)?(?:async\s+)?function\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)/g },
    { kind: 'function', regex: /(?:export\s+)?const\s+([a-zA-Z_]\w*)\s*=\s*(?:async\s*)?\(([^)]*)\)\s*=>/g },
    { kind: 'function', regex: /^\s*def\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)/gm },
    // class methods
    { kind: 'method', regex: /^\s+(?:async\s+)?([a-zA-Z_]\w*)\s*\(([^)]*)\)\s*\{/gm },
  ]

  const seen = new Set()
  const skip = new Set(['if', 'for', 'while', 'switch', 'catch', 'constructor', 'return'])
  for (const { kind, regex } of defRegexes) {
    let m
    regex.lastIndex = 0
    while ((m = regex.exec(code)) !== null) {
      const name = m[1]
      if (skip.has(name) || seen.has(name)) continue
      seen.add(name)
      const layer = kind === 'class' ? 'service' : kind === 'method' ? 'api' : 'util'
      entities.push({
        id: name,
        name,
        path: `${file.name} › ${name}`,
        folder: file.name,
        ext,
        language: EXT_LANG[ext] || 'Code',
        layer,
        type: kind === 'class' ? 'service' : kind === 'method' ? 'api' : 'other',
        tech: kind,
        lines: 0,
        size: 0,
        symbols: { classes: [], functions: [name], exports: [], routes: [], tables: [] },
        externalImports: [],
        description: `${kind} defined inside ${file.name}`,
        startIdx: m.index,
        content: '',
      })
    }
  }

  // Sort by position and slice bodies to detect call edges
  entities.sort((a, b) => a.startIdx - b.startIdx)
  entities.forEach((ent, i) => {
    const start = ent.startIdx
    const end = i + 1 < entities.length ? entities[i + 1].startIdx : code.length
    const body = code.slice(start, end)
    ent.lines = body.split('\n').length
    ent.content = body
    ent.size = body.length
    entities.forEach(target => {
      if (target.id === ent.id) return
      const callRe = new RegExp(`\\b${target.id}\\s*\\(`)
      if (callRe.test(body)) {
        edges.push({
          id: `${ent.id}->${target.id}`,
          from: ent.id,
          to: target.id,
          type: 'sync',
          label: 'calls',
          kind: 'call',
        })
      }
    })
  })

  return { entities, edges }
}

/**
 * MAIN ENTRY POINT: analyze a codebase (raw code string or array of {name, content})
 */
export function analyzeCodebase(input, options = {}) {
  const mode = options.mode || 'arch'
  const rawFiles = Array.isArray(input) ? input : parseCombinedFiles(input)
  const files = rawFiles.filter(f => f && f.name && f.content !== undefined)

  if (files.length === 0) {
    return buildEmptyAnalysis()
  }

  const allPaths = files.map(f => f.name)
  const fileMap = new Map()
  const isSingleFileCallMode = files.length === 1

  // Build file nodes
  let nodes = []
  let edges = []
  let externalSet = new Set()

  if (isSingleFileCallMode) {
    const cg = analyzeSingleFileCallGraph(files[0])
    if (cg.entities.length >= 2) {
      nodes = cg.entities
      edges = cg.edges
    }
  }

  if (nodes.length === 0) {
    nodes = files.map(file => {
      const ext = getExt(file.name)
      const layer = guessLayer(file.name, file.content)
      const symbols = extractSymbols(file.content, ext)
      const imports = extractImports(file.content, ext)
      imports.externalImports.forEach(pkg => externalSet.add(pkg))

      const node = {
        id: file.name,
        name: getBaseName(file.name),
        path: file.name,
        folder: getFolder(file.name),
        ext,
        language: EXT_LANG[ext] || ext.toUpperCase() || 'Text',
        layer,
        type: layer === 'hook' ? 'frontend' : layer === 'entry' ? 'frontend' : layer === 'util' ? 'other' : layer,
        tech: EXT_LANG[ext] || ext.toUpperCase(),
        lines: file.content.split('\n').length,
        size: file.content.length,
        symbols,
        imports,
        externalImports: imports.externalImports,
        description: buildFileDescription(file.name, layer, symbols, imports),
        content: file.content,
      }
      fileMap.set(file.name, node)
      return node
    })

    // Resolve internal file-to-file edges
    const edgeSet = new Set()
    const pushEdge = (from, to, type, label, kind = 'import') => {
      if (from === to) return
      const key = `${from}->${to}`
      if (edgeSet.has(key)) return
      edgeSet.add(key)
      edges.push({ id: key, from, to, type, label, kind })
    }

    for (const node of nodes) {
      const isPy = node.ext === 'py'
      for (const imp of node.imports.localImports) {
        const target = resolveLocalPath(node.path, imp.spec, allPaths, isPy)
        if (target) {
          const targetNode = fileMap.get(target)
          const edgeType = imp.kind === 'async' ? 'async'
            : targetNode?.layer === 'db' ? 'reads'
            : 'sync'
          const label = imp.symbols
            ? imp.symbols.slice(0, 22)
            : imp.kind === 'require' ? 'requires'
            : imp.kind === 'async' ? 'lazy import'
            : 'imports'
          pushEdge(node.path, target, edgeType, label, imp.kind)
        }
      }

      // Cross-boundary HTTP API connections (frontend fetch -> backend route file)
      for (const apiPath of node.imports.apiCalls) {
        const routeSeg = apiPath.replace(/^\/api\//, '').split('/')[0].toLowerCase()
        const matchedRoute = nodes.find(n =>
          n.id !== node.id &&
          n.layer === 'api' &&
          (n.path.toLowerCase().includes(routeSeg) || n.symbols.routes.some(r => r.toLowerCase().includes(routeSeg)))
        )
        if (matchedRoute) {
          pushEdge(node.path, matchedRoute.id, 'async', `HTTP ${apiPath}`, 'http')
        }
      }
    }
  }

  // Compute degree metrics
  const inDegree = new Map()
  const outDegree = new Map()
  nodes.forEach(n => { inDegree.set(n.id, 0); outDegree.set(n.id, 0) })
  edges.forEach(e => {
    outDegree.set(e.from, (outDegree.get(e.from) || 0) + 1)
    inDegree.set(e.to, (inDegree.get(e.to) || 0) + 1)
  })

  nodes = nodes.map(n => ({
    ...n,
    inDegree: inDegree.get(n.id) || 0,
    outDegree: outDegree.get(n.id) || 0,
    degree: (inDegree.get(n.id) || 0) + (outDegree.get(n.id) || 0),
  }))

  const cycles = detectCycles(nodes, edges)
  const entryPoints = nodes.filter(n => n.inDegree === 0 && n.outDegree > 0)
  const hubs = [...nodes].sort((a, b) => b.degree - a.degree).slice(0, 3).filter(n => n.degree > 0)
  const orphans = nodes.filter(n => n.degree === 0)
  const folders = [...new Set(nodes.map(n => n.folder))]
  const totalLines = files.reduce((s, f) => s + f.content.split('\n').length, 0)

  // Primary language detection
  const langCounts = {}
  files.forEach(f => {
    const l = EXT_LANG[getExt(f.name)] || getExt(f.name).toUpperCase() || 'Code'
    langCounts[l] = (langCounts[l] || 0) + 1
  })
  const primaryLang = Object.entries(langCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Mixed'

  // Architectural Insights
  const insights = buildInsights({ nodes, edges, folders, cycles, entryPoints, hubs, orphans, externalSet, primaryLang })

  // Interview Explanation Script ("Walkthrough")
  const walkthrough = buildWalkthrough({ nodes, edges, folders, entryPoints, hubs, cycles, primaryLang, isSingleFileCallMode })

  const components = nodes.map(n => ({
    id: n.id,
    name: n.name,
    path: n.path,
    folder: n.folder,
    layer: n.layer,
    type: n.type,
    tech: n.tech,
    lines: n.lines,
    inDegree: n.inDegree,
    outDegree: n.outDegree,
    routes: n.symbols?.routes || [],
    classes: n.symbols?.classes?.map(c => c.name) || [],
    functions: n.symbols?.functions || [],
    description: n.description,
  }))

  const title = inferProjectTitle(files, primaryLang, isSingleFileCallMode)
  const description = isSingleFileCallMode && nodes.length > 1
    ? `Call Graph · ${nodes.length} functions/classes · ${edges.length} connections · ${totalLines} lines`
    : `${nodes.length} files · ${edges.length} connections · ${folders.length} folders · ${totalLines} lines`

  const analysis = {
    title,
    description,
    language: primaryLang,
    mode,
    isSingleFileCallMode,
    totalLines,
    nodes,
    edges,
    folders,
    externalPackages: [...externalSet].slice(0, 20),
    cycles,
    entryPoints: entryPoints.map(n => n.id),
    hubs: hubs.map(n => ({ id: n.id, name: n.name, degree: n.degree, inDegree: n.inDegree, outDegree: n.outDegree })),
    orphans: orphans.map(n => n.id),
    components,
    connections: edges,
    insights,
    walkthrough,
    source: 'static',
  }

  return analysis
}

function buildFileDescription(path, layer, symbols, imports) {
  const parts = []
  parts.push(LAYER_META[layer]?.label || 'Module')
  if (symbols.routes?.length) parts.push(`${symbols.routes.length} route${symbols.routes.length > 1 ? 's' : ''} (${symbols.routes.slice(0, 2).join(', ')})`)
  if (symbols.classes?.length) parts.push(`class ${symbols.classes.map(c => c.name).slice(0, 2).join(', ')}`)
  if (symbols.functions?.length) parts.push(`fn: ${symbols.functions.slice(0, 3).join(', ')}`)
  if (imports.apiCalls?.length) parts.push(`calls ${imports.apiCalls.slice(0, 2).join(', ')}`)
  return parts.join(' · ')
}

function inferProjectTitle(files, primaryLang, isCallMode) {
  if (isCallMode) return `${getBaseName(files[0].name)} Call Graph`
  const hasClient = files.some(f => f.name.startsWith('client/'))
  const hasServer = files.some(f => f.name.startsWith('server/'))
  if (hasClient && hasServer) return 'Full-Stack Architecture'
  if (files.some(f => /fastapi|flask/i.test(f.content))) return 'Python API Architecture'
  if (files.some(f => /express/i.test(f.content))) return 'Node.js API Architecture'
  if (primaryLang.includes('React')) return 'React Application Architecture'
  return `${primaryLang} Project Architecture`
}

function buildInsights({ nodes, edges, folders, cycles, entryPoints, hubs, orphans, externalSet, primaryLang }) {
  const insights = []

  if (entryPoints.length > 0) {
    insights.push({
      category: 'pattern',
      text: `Clear entry point${entryPoints.length > 1 ? 's' : ''} detected: ${entryPoints.slice(0, 3).map(e => e.name).join(', ')}. Execution and dependency flow originate here.`,
    })
  }

  if (hubs.length > 0) {
    const top = hubs[0]
    insights.push({
      category: 'pattern',
      text: `Core hub file: "${top.name}" has ${top.degree} connections (${top.inDegree} incoming, ${top.outDegree} outgoing) — explain this file early in an interview.`,
    })
  }

  const layers = [...new Set(nodes.map(n => n.layer))]
  if (layers.length >= 3) {
    insights.push({
      category: 'strength',
      text: `Layered architecture detected across ${layers.length} distinct layers (${layers.map(l => LAYER_META[l]?.label).join(', ')}), showing strong separation of concerns.`,
    })
  } else {
    insights.push({
      category: 'strength',
      text: `${nodes.length} ${primaryLang} modules organized across ${folders.length} folder${folders.length > 1 ? 's' : ''} with ${edges.length} mapped dependency links.`,
    })
  }

  if (cycles.length > 0) {
    insights.push({
      category: 'concern',
      text: `Circular dependency detected: ${cycles[0].map(getBaseName).join(' → ')}. Consider extracting shared types or interfaces to break the cycle.`,
    })
  }

  if (orphans.length > 0 && nodes.length > 2) {
    insights.push({
      category: 'suggestion',
      text: `${orphans.length} standalone file${orphans.length > 1 ? 's' : ''} with no detected links (${orphans.slice(0, 3).map(o => o.name || getBaseName(o)).join(', ')}). Verify if they are entry scripts, configs, or unused files.`,
    })
  }

  if (externalSet.size > 0) {
    insights.push({
      category: 'pattern',
      text: `Key external packages used: ${[...externalSet].slice(0, 6).join(', ')}.`,
    })
  }

  const avgDegree = nodes.length ? (edges.length / nodes.length).toFixed(1) : '0'
  insights.push({
    category: Number(avgDegree) > 2.5 ? 'concern' : 'strength',
    text: Number(avgDegree) > 2.5
      ? `Higher coupling ratio (${avgDegree} deps/file). Consider introducing service interfaces or facade modules.`
      : `Healthy modularity ratio (${avgDegree} avg dependencies per file), making the codebase easy to test and refactor.`,
  })

  return insights
}

function buildWalkthrough({ nodes, edges, entryPoints, hubs, cycles, primaryLang, isSingleFileCallMode }) {
  const steps = []
  steps.push({
    step: 1,
    title: 'High-Level Overview',
    body: isSingleFileCallMode
      ? `This single-file analysis decomposes your ${primaryLang} code into ${nodes.length} internal functions/classes connected by ${edges.length} call edges.`
      : `This is a ${primaryLang} codebase containing ${nodes.length} modules and ${edges.length} direct file-to-file connections organized cleanly by responsibility.`,
  })

  if (entryPoints.length > 0) {
    steps.push({
      step: 2,
      title: 'Where Execution Starts',
      body: `Start explaining from ${entryPoints.slice(0, 2).map(n => n.name).join(' and ')}. These act as entry points that orchestrate downstream imports and routes.`,
      focusIds: entryPoints.slice(0, 2).map(n => n.id),
    })
  }

  const apiNodes = nodes.filter(n => n.layer === 'api')
  if (apiNodes.length > 0) {
    const sampleRoutes = apiNodes.flatMap(n => n.symbols?.routes || []).slice(0, 4)
    steps.push({
      step: steps.length + 1,
      title: 'API & Routing Layer',
      body: `Requests are handled by ${apiNodes.map(n => n.name).slice(0, 3).join(', ')}${sampleRoutes.length ? ` exposing endpoints like ${sampleRoutes.join(', ')}` : ''}.`,
      focusIds: apiNodes.map(n => n.id),
    })
  }

  const dbNodes = nodes.filter(n => n.layer === 'db')
  if (dbNodes.length > 0) {
    steps.push({
      step: steps.length + 1,
      title: 'Data & Persistence Layer',
      body: `Data models and storage live in ${dbNodes.map(n => n.name).slice(0, 4).join(', ')}, keeping database queries isolated from UI and routing.`,
      focusIds: dbNodes.map(n => n.id),
    })
  }

  if (hubs.length > 0) {
    const top = hubs[0]
    steps.push({
      step: steps.length + 1,
      title: 'Most Critical Module (Hub)',
      body: `${top.name} is the central hub with ${top.inDegree} files importing it and ${top.outDegree} outgoing dependencies. Any change here has the widest blast radius.`,
      focusIds: [top.id],
    })
  }

  steps.push({
    step: steps.length + 1,
    title: 'Potential Improvements to Mention',
    body: cycles.length > 0
      ? `Impress the interviewer by pointing out the circular dependency (${cycles[0].map(getBaseName).join(' → ')}) and suggesting dependency inversion or shared modules.`
      : `Highlight the acyclic dependency structure (zero circular dependencies), which enables cleaner unit testing, lazy loading, and safer refactoring.`,
  })

  return steps
}

function buildEmptyAnalysis() {
  return {
    title: 'No Code Detected',
    description: 'Paste code or upload a file/PDF/DOCX/ZIP to analyze',
    language: '',
    mode: 'arch',
    nodes: [],
    edges: [],
    folders: [],
    externalPackages: [],
    cycles: [],
    entryPoints: [],
    hubs: [],
    orphans: [],
    components: [],
    connections: [],
    insights: [],
    walkthrough: [],
  }
}

/* ============================================================================
   SVG & MERMAID GENERATORS (100% deterministic, resolved hex colors for export)
   ============================================================================ */

export function generateDiagramSvg(analysis, mode = 'arch', themeName = 'indigo') {
  const pal = THEME_PALETTES[themeName] || THEME_PALETTES.indigo
  if (!analysis || !analysis.nodes?.length) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 180" width="600" height="180">
      <rect width="600" height="180" fill="${pal.bg}"/>
      <text x="300" y="95" text-anchor="middle" fill="${pal.muted}" font-size="14" font-family="monospace">No code analyzed yet</text>
    </svg>`
  }

  switch (mode) {
    case 'class':    return buildClassSvg(analysis, pal)
    case 'usecase':  return buildUseCaseSvg(analysis, pal)
    case 'er':       return buildErSvg(analysis, pal)
    case 'activity': return buildActivitySvg(analysis, pal)
    case 'flow':
    case 'data':
    case 'infra':
    case 'arch':
    default:         return buildArchitectureSvg(analysis, pal, mode)
  }
}

function buildArchitectureSvg(analysis, pal, mode) {
  const layersOrder = ['entry', 'frontend', 'hook', 'api', 'service', 'db', 'util', 'config', 'other']
  const buckets = {}
  analysis.nodes.forEach(n => {
    const key = layersOrder.includes(n.layer) ? n.layer : 'other'
    ;(buckets[key] ??= []).push(n)
  })
  const activeLayers = layersOrder.filter(l => buckets[l]?.length)

  const NODE_W = 190, NODE_H = 54, COL_GAP = 72, ROW_GAP = 22, PAD = 44
  const maxRows = Math.max(...activeLayers.map(l => buckets[l].length))
  const W = Math.max(820, PAD * 2 + activeLayers.length * NODE_W + (activeLayers.length - 1) * COL_GAP)
  const H = Math.max(460, PAD * 2 + 56 + maxRows * (NODE_H + ROW_GAP))

  const pos = {}
  activeLayers.forEach((layer, ci) => {
    const list = buckets[layer]
    const colX = PAD + ci * (NODE_W + COL_GAP)
    const startY = PAD + 52 + ((maxRows - list.length) * (NODE_H + ROW_GAP)) / 2
    list.forEach((n, ri) => {
      pos[n.id] = { x: colX, y: startY + ri * (NODE_H + ROW_GAP), w: NODE_W, h: NODE_H, node: n }
    })
  })

  let edgesSvg = ''
  analysis.edges.forEach(e => {
    const a = pos[e.from], b = pos[e.to]
    if (!a || !b) return
    const x1 = a.x + a.w, y1 = a.y + a.h / 2
    const x2 = b.x, y2 = b.y + b.h / 2
    const cx = (x1 + x2) / 2
    const stroke = e.type === 'async' ? pal.accent : e.type === 'reads' ? pal.teal : pal.primary
    const dash = e.type === 'async' ? 'stroke-dasharray="5 3"' : ''
    edgesSvg += `<path d="M${x1},${y1} C${cx},${y1} ${cx},${y2} ${x2},${y2}" fill="none" stroke="${stroke}" stroke-opacity="0.7" stroke-width="1.6" ${dash} marker-end="url(#depArrow)"/>\n`
  })

  let headersSvg = ''
  activeLayers.forEach((layer, ci) => {
    const colX = PAD + ci * (NODE_W + COL_GAP) + NODE_W / 2
    const lm = LAYER_META[layer] || LAYER_META.other
    headersSvg += `<text x="${colX}" y="${PAD + 34}" text-anchor="middle" fill="${lm.color}" font-size="10" font-weight="700" font-family="Inter, sans-serif" letter-spacing="1">${esc(lm.label.toUpperCase())}</text>\n`
  })

  let nodesSvg = ''
  Object.values(pos).forEach(({ x, y, w, h, node }) => {
    const lm = LAYER_META[node.layer] || LAYER_META.other
    nodesSvg += `<g data-filename="${esc(node.path)}" style="cursor:pointer">
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${pal.panel}" stroke="${lm.color}" stroke-opacity="0.75" stroke-width="1.5"/>
      <rect x="${x}" y="${y}" width="5" height="${h}" rx="3" fill="${lm.color}"/>
      <text x="${x + 14}" y="${y + 23}" fill="${pal.text}" font-size="12" font-weight="600" font-family="JetBrains Mono, monospace">${esc(trunc(node.name, 20))}</text>
      <text x="${x + 14}" y="${y + 41}" fill="${pal.muted}" font-size="9.5" font-family="Inter, sans-serif">${esc(trunc(node.folder, 18))} · ${node.inDegree}↓ ${node.outDegree}↑</text>
    </g>\n`
  })

  const modeLabel = mode === 'flow' ? 'DATA FLOW' : mode === 'data' ? 'DATA MODEL' : mode === 'infra' ? 'INFRASTRUCTURE' : 'DEPENDENCY GRAPH'
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
    <defs>
      <marker id="depArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M0 1 L10 5 L0 9 z" fill="${pal.primary}"/>
      </marker>
    </defs>
    <rect width="${W}" height="${H}" fill="${pal.bg}"/>
    <text x="${PAD}" y="30" fill="${pal.text}" font-size="16" font-weight="700" font-family="Inter, sans-serif">${esc(analysis.title)} — ${modeLabel}</text>
    <text x="${W - PAD}" y="30" text-anchor="end" fill="${pal.muted}" font-size="11" font-family="JetBrains Mono, monospace">${analysis.nodes.length} nodes · ${analysis.edges.length} edges</text>
    ${headersSvg}
    ${edgesSvg}
    ${nodesSvg}
  </svg>`
}

function buildClassSvg(analysis, pal) {
  // Collect real classes or promote key modules to class cards
  const cards = []
  analysis.nodes.forEach(n => {
    n.symbols?.classes?.forEach(c => {
      cards.push({
        name: c.name,
        file: n.path,
        extends: c.extends,
        attrs: c.attrs.length ? c.attrs : [`+ file: ${n.name}`],
        methods: c.methods.length ? c.methods : (n.symbols.functions || []).slice(0, 4).map(f => `+ ${f}()`),
      })
    })
  })

  if (cards.length === 0) {
    analysis.nodes.slice(0, 6).forEach(n => {
      cards.push({
        name: n.name.replace(/\.[^/.]+$/, ''),
        file: n.path,
        extends: null,
        attrs: [`- layer: ${n.layer}`, `- lines: ${n.lines}`, `- lang: ${n.language}`],
        methods: (n.symbols?.functions?.length ? n.symbols.functions : n.symbols?.exports || ['init']).slice(0, 4).map(f => `+ ${f}()`),
      })
    })
  }

  const shown = cards.slice(0, 6)
  const COLS = 3, W_BOX = 250, GAP_X = 40, GAP_Y = 42, PAD = 40
  const BOX_H = 195
  const rows = Math.ceil(shown.length / COLS)
  const W = PAD * 2 + Math.min(COLS, shown.length) * W_BOX + (Math.min(COLS, shown.length) - 1) * GAP_X
  const H = PAD * 2 + 52 + rows * BOX_H + Math.max(0, rows - 1) * GAP_Y

  const positions = {}
  let body = ''
  shown.forEach((c, idx) => {
    const col = idx % COLS, row = Math.floor(idx / COLS)
    const x = PAD + col * (W_BOX + GAP_X)
    const y = PAD + 48 + row * (BOX_H + GAP_Y)
    positions[c.name] = { x, y, w: W_BOX, h: BOX_H }
    const attrsSvg = c.attrs.slice(0, 3).map((a, i) =>
      `<text x="${x + 12}" y="${y + 56 + i * 18}" fill="${pal.muted}" font-size="11" font-family="JetBrains Mono, monospace">${esc(trunc(a, 28))}</text>`
    ).join('')
    const methsSvg = c.methods.slice(0, 4).map((m, i) =>
      `<text x="${x + 12}" y="${y + 122 + i * 18}" fill="${pal.text}" font-size="11" font-family="JetBrains Mono, monospace">${esc(trunc(m, 28))}</text>`
    ).join('')

    body += `<g data-filename="${esc(c.file)}" style="cursor:pointer">
      <rect x="${x}" y="${y}" width="${W_BOX}" height="${BOX_H}" rx="8" fill="${pal.panel}" stroke="${pal.primary}" stroke-width="1.5"/>
      <rect x="${x}" y="${y}" width="${W_BOX}" height="34" rx="8" fill="${pal.primary}22"/>
      <line x1="${x}" y1="${y + 34}" x2="${x + W_BOX}" y2="${y + 34}" stroke="${pal.primary}" stroke-opacity="0.5"/>
      <text x="${x + W_BOX / 2}" y="${y + 22}" text-anchor="middle" fill="${pal.primary}" font-size="12.5" font-weight="700" font-family="JetBrains Mono, monospace">«${esc(trunc(c.name, 22))}»</text>
      ${attrsSvg}
      <line x1="${x}" y1="${y + 102}" x2="${x + W_BOX}" y2="${y + 102}" stroke="${pal.border}" stroke-width="1"/>
      ${methsSvg}
    </g>\n`
  })

  // Connectors based on real extends or file edges
  let lines = ''
  shown.forEach(c => {
    if (c.extends && positions[c.extends]) {
      const a = positions[c.name], b = positions[c.extends]
      lines += `<line x1="${a.x + a.w / 2}" y1="${a.y}" x2="${b.x + b.w / 2}" y2="${b.y + b.h}" stroke="${pal.accent}" stroke-width="1.6" marker-end="url(#umlArrow)"/>`
    }
  })

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.max(W, 640)} ${H}" width="${Math.max(W, 640)}" height="${H}">
    <defs>
      <marker id="umlArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
        <path d="M0 1 L10 5 L0 9 z" fill="none" stroke="${pal.accent}" stroke-width="1.5"/>
      </marker>
    </defs>
    <rect width="100%" height="100%" fill="${pal.bg}"/>
    <text x="${PAD}" y="34" fill="${pal.primary}" font-size="16" font-weight="700" font-family="Inter, sans-serif">UML Class Diagram — ${esc(analysis.title)}</text>
    ${lines}
    ${body}
  </svg>`
}

function buildUseCaseSvg(analysis, pal) {
  const cases = []
  analysis.nodes.forEach(n => {
    n.symbols?.routes?.forEach(r => cases.push(r))
    if (n.symbols?.routes?.length === 0 && ['frontend', 'api', 'service'].includes(n.layer)) {
      const fn = n.symbols?.functions?.[0]
      if (fn) cases.push(fn.replace(/([A-Z])/g, ' $1').trim())
      else cases.push(n.name.replace(/\.[^/.]+$/, ''))
    }
  })
  const uniqueCases = [...new Set(cases)].slice(0, 7)
  if (!uniqueCases.length) uniqueCases.push('Load Application', 'Process Input', 'View Output')

  const W = 860, H = Math.max(480, 120 + uniqueCases.length * 64)
  const actorNames = analysis.nodes.some(n => /auth|login|user/i.test(n.path))
    ? ['User / Client', 'Admin', 'API System']
    : ['User', 'System']

  let actorsSvg = ''
  actorNames.forEach((a, i) => {
    const cy = 150 + i * 140
    const x = i === 2 ? 775 : 85
    actorsSvg += `<g>
      <circle cx="${x}" cy="${cy}" r="16" fill="none" stroke="${pal.accent}" stroke-width="2"/>
      <line x1="${x}" y1="${cy + 16}" x2="${x}" y2="${cy + 52}" stroke="${pal.accent}" stroke-width="2"/>
      <line x1="${x - 20}" y1="${cy + 28}" x2="${x + 20}" y2="${cy + 28}" stroke="${pal.accent}" stroke-width="2"/>
      <line x1="${x}" y1="${cy + 52}" x2="${x - 16}" y2="${cy + 78}" stroke="${pal.accent}" stroke-width="2"/>
      <line x1="${x}" y1="${cy + 52}" x2="${x + 16}" y2="${cy + 78}" stroke="${pal.accent}" stroke-width="2"/>
      <text x="${x}" y="${cy + 98}" text-anchor="middle" fill="${pal.text}" font-size="11.5" font-weight="600" font-family="Inter, sans-serif">${esc(a)}</text>
    </g>`
  })

  let casesSvg = ''
  let linesSvg = ''
  uniqueCases.forEach((uc, i) => {
    const cy = 120 + i * 58
    const cx = 430
    casesSvg += `<ellipse cx="${cx}" cy="${cy}" rx="150" ry="22" fill="${pal.panel}" stroke="${pal.accent}" stroke-width="1.5"/>
    <text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="${pal.text}" font-size="11.5" font-family="JetBrains Mono, monospace">${esc(trunc(uc, 30))}</text>`
    const srcX = 105
    const srcY = i < 4 ? 175 : Math.min(H - 120, 315)
    linesSvg += `<line x1="${srcX}" y1="${srcY}" x2="${cx - 150}" y2="${cy}" stroke="${pal.line}" stroke-width="1.4"/>`
    if (actorNames.length === 3 && (i % 2 === 1)) {
      linesSvg += `<line x1="755" y1="455" x2="${cx + 150}" y2="${cy}" stroke="${pal.line}" stroke-dasharray="4 3" stroke-width="1.2"/>`
    }
  })

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
    <rect width="${W}" height="${H}" fill="${pal.bg}"/>
    <text x="${W / 2}" y="32" text-anchor="middle" fill="${pal.accent}" font-size="16" font-weight="700" font-family="Inter, sans-serif">Use Case Diagram — ${esc(analysis.title)}</text>
    <rect x="200" y="60" width="460" height="${H - 90}" rx="14" fill="none" stroke="${pal.accent}" stroke-opacity="0.7" stroke-width="2" stroke-dasharray="6 4"/>
    <text x="430" y="84" text-anchor="middle" fill="${pal.muted}" font-size="11" font-weight="600" font-family="Inter, sans-serif">SYSTEM BOUNDARY</text>
    ${linesSvg}
    ${actorsSvg}
    ${casesSvg}
  </svg>`
}

function buildErSvg(analysis, pal) {
  const entities = []
  analysis.nodes.forEach(n => {
    if (n.layer === 'db' || /model|entity|schema/i.test(n.path)) {
      if (n.symbols?.classes?.length) {
        n.symbols.classes.forEach(c => entities.push({
          name: c.name,
          file: n.path,
          fields: ['PK id: int', ...(c.attrs.length ? c.attrs : (n.symbols.tables.length ? [`table: ${n.symbols.tables[0]}`] : ['created_at: date', 'updated_at: date']))],
        }))
      } else {
        entities.push({
          name: n.name.replace(/\.[^/.]+$/, ''),
          file: n.path,
          fields: ['PK id: int', ...(n.symbols?.tables || []).map(t => `FK ${t}_id`), 'created_at: date'],
        })
      }
    }
  })

  if (entities.length === 0) {
    analysis.nodes.slice(0, 4).forEach(n => {
      entities.push({
        name: n.name.replace(/\.[^/.]+$/, ''),
        file: n.path,
        fields: ['PK id: int', `layer: ${n.layer}`, `lines: ${n.lines}`],
      })
    })
  }

  const shown = entities.slice(0, 6)
  const COLS = Math.min(3, shown.length), W_BOX = 225, GAP_X = 72, GAP_Y = 54, PAD = 45, BOX_H = 148
  const rows = Math.ceil(shown.length / COLS)
  const W = Math.max(760, PAD * 2 + COLS * W_BOX + (COLS - 1) * GAP_X)
  const H = PAD * 2 + 54 + rows * BOX_H + Math.max(0, rows - 1) * GAP_Y

  const rects = []
  let boxes = ''
  shown.forEach((ent, i) => {
    const col = i % COLS, row = Math.floor(i / COLS)
    const x = PAD + col * (W_BOX + GAP_X)
    const y = PAD + 48 + row * (BOX_H + GAP_Y)
    rects.push({ x, y, w: W_BOX, h: BOX_H, ent })
    const fields = ent.fields.slice(0, 4).map((f, fi) => {
      const isKey = /^(PK|FK)\b/.test(f)
      return `<text x="${x + 12}" y="${y + 56 + fi * 22}" fill="${isKey ? pal.amber : pal.text}" font-size="11" font-family="JetBrains Mono, monospace">${esc(trunc(f, 25))}</text>`
    }).join('')
    boxes += `<g data-filename="${esc(ent.file)}" style="cursor:pointer">
      <rect x="${x}" y="${y}" width="${W_BOX}" height="${BOX_H}" rx="8" fill="${pal.panel}" stroke="${pal.teal}" stroke-width="1.8"/>
      <rect x="${x}" y="${y}" width="${W_BOX}" height="32" rx="8" fill="${pal.teal}2a"/>
      <text x="${x + W_BOX / 2}" y="${y + 21}" text-anchor="middle" fill="${pal.teal}" font-size="12.5" font-weight="700" font-family="JetBrains Mono, monospace">${esc(trunc(ent.name.toUpperCase(), 22))}</text>
      ${fields}
    </g>`
  })

  let rels = ''
  for (let i = 0; i < rects.length - 1; i++) {
    const a = rects[i], b = rects[i + 1]
    if (a.y === b.y) {
      const y = a.y + a.h / 2
      const mx = (a.x + a.w + b.x) / 2
      rels += `<line x1="${a.x + a.w}" y1="${y}" x2="${b.x}" y2="${y}" stroke="${pal.teal}" stroke-width="1.6"/>
      <polygon points="${mx},${y - 12} ${mx + 14},${y} ${mx},${y + 12} ${mx - 14},${y}" fill="${pal.bg}" stroke="${pal.teal}" stroke-width="1.5"/>
      <text x="${a.x + a.w + 8}" y="${y - 6}" fill="${pal.amber}" font-size="10" font-weight="700">1</text>
      <text x="${b.x - 14}" y="${y - 6}" fill="${pal.amber}" font-size="10" font-weight="700">N</text>`
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
    <rect width="${W}" height="${H}" fill="${pal.bg}"/>
    <text x="${PAD}" y="32" fill="${pal.teal}" font-size="16" font-weight="700" font-family="Inter, sans-serif">ER Diagram — ${esc(analysis.title)}</text>
    ${rels}
    ${boxes}
  </svg>`
}

function buildActivitySvg(analysis, pal) {
  const entry = analysis.nodes.find(n => n.layer === 'entry')?.name || analysis.nodes[0]?.name || 'Entry'
  const api = analysis.nodes.find(n => n.layer === 'api')?.name || 'Route / Handler'
  const svc = analysis.nodes.find(n => n.layer === 'service')?.name || 'Business Logic'
  const db = analysis.nodes.find(n => n.layer === 'db')?.name || 'Data Store'

  const W = 820, H = 640
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
    <defs>
      <marker id="actArr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M0 1 L10 5 L0 9 z" fill="${pal.amber}"/>
      </marker>
    </defs>
    <rect width="${W}" height="${H}" fill="${pal.bg}"/>
    <text x="${W / 2}" y="32" text-anchor="middle" fill="${pal.amber}" font-size="16" font-weight="700" font-family="Inter, sans-serif">Activity Flow — ${esc(analysis.title)}</text>

    <circle cx="410" cy="70" r="14" fill="${pal.text}"/>
    <line x1="410" y1="84" x2="410" y2="118" stroke="${pal.amber}" stroke-width="1.8" marker-end="url(#actArr)"/>

    <rect x="255" y="120" width="310" height="44" rx="22" fill="${pal.panel}" stroke="${pal.amber}" stroke-width="1.6"/>
    <text x="410" y="146" text-anchor="middle" fill="${pal.text}" font-size="12" font-family="JetBrains Mono, monospace">Start: ${esc(trunc(entry, 24))}</text>
    <line x1="410" y1="164" x2="410" y2="198" stroke="${pal.amber}" stroke-width="1.8" marker-end="url(#actArr)"/>

    <polygon points="410,200 500,240 410,280 320,240" fill="${pal.panel}" stroke="${pal.rose}" stroke-width="1.6"/>
    <text x="410" y="244" text-anchor="middle" fill="${pal.text}" font-size="11.5" font-weight="600" font-family="Inter, sans-serif">Valid Input / Auth?</text>

    <line x1="320" y1="240" x2="175" y2="240" stroke="${pal.rose}" stroke-width="1.5"/>
    <line x1="175" y1="240" x2="175" y2="306" stroke="${pal.rose}" stroke-width="1.5" marker-end="url(#actArr)"/>
    <text x="245" y="232" fill="${pal.rose}" font-size="10.5" font-weight="700">No</text>
    <rect x="75" y="308" width="200" height="44" rx="10" fill="${pal.panel}" stroke="${pal.rose}" stroke-width="1.4"/>
    <text x="175" y="334" text-anchor="middle" fill="${pal.text}" font-size="11.5" font-family="Inter, sans-serif">Return Error (401/400)</text>

    <line x1="500" y1="240" x2="635" y2="240" stroke="${pal.green}" stroke-width="1.5"/>
    <line x1="635" y1="240" x2="635" y2="306" stroke="${pal.green}" stroke-width="1.5" marker-end="url(#actArr)"/>
    <text x="565" y="232" fill="${pal.green}" font-size="10.5" font-weight="700">Yes</text>
    <rect x="520" y="308" width="230" height="44" rx="10" fill="${pal.panel}" stroke="${pal.green}" stroke-width="1.4"/>
    <text x="635" y="334" text-anchor="middle" fill="${pal.text}" font-size="11.5" font-family="JetBrains Mono, monospace">${esc(trunc(api, 22))}</text>

    <line x1="635" y1="352" x2="635" y2="412" stroke="${pal.amber}" stroke-width="1.5"/>
    <line x1="635" y1="412" x2="545" y2="412" stroke="${pal.amber}" stroke-width="1.5" marker-end="url(#actArr)"/>
    <line x1="175" y1="352" x2="175" y2="500" stroke="${pal.rose}" stroke-width="1.4"/>
    <line x1="175" y1="500" x2="388" y2="500" stroke="${pal.rose}" stroke-width="1.4"/>
    <line x1="388" y1="500" x2="388" y2="562" stroke="${pal.rose}" stroke-width="1.4" marker-end="url(#actArr)"/>

    <rect x="270" y="390" width="275" height="44" rx="12" fill="${pal.panel}" stroke="${pal.primary}" stroke-width="1.5"/>
    <text x="407" y="416" text-anchor="middle" fill="${pal.text}" font-size="11.5" font-family="JetBrains Mono, monospace">${esc(trunc(svc, 24))}</text>
    <line x1="407" y1="434" x2="407" y2="466" stroke="${pal.amber}" stroke-width="1.8" marker-end="url(#actArr)"/>

    <rect x="270" y="468" width="275" height="44" rx="12" fill="${pal.panel}" stroke="${pal.teal}" stroke-width="1.5"/>
    <text x="407" y="494" text-anchor="middle" fill="${pal.text}" font-size="11.5" font-family="JetBrains Mono, monospace">Persist: ${esc(trunc(db, 18))}</text>
    <line x1="407" y1="512" x2="407" y2="554" stroke="${pal.amber}" stroke-width="1.8" marker-end="url(#actArr)"/>

    <circle cx="407" cy="576" r="18" fill="none" stroke="${pal.text}" stroke-width="2"/>
    <circle cx="407" cy="576" r="10" fill="${pal.text}"/>
  </svg>`
}

/**
 * Generate Mermaid diagram code (great for READMEs / Notion / interviews).
 */
export function generateMermaid(analysis, tab = 'diagram') {
  if (!analysis?.nodes?.length) return 'graph LR\n  A[No Code]'
  const idMap = new Map()
  analysis.nodes.forEach((n, i) => idMap.set(n.id, `N${i}`))

  if (tab === 'class') {
    const lines = ['classDiagram']
    analysis.nodes.slice(0, 12).forEach(n => {
      const cls = n.name.replace(/[^A-Za-z0-9_]/g, '_')
      lines.push(`  class ${cls} {`)
      ;(n.symbols?.functions || []).slice(0, 4).forEach(fn => lines.push(`    +${fn}()`))
      lines.push('  }')
    })
    analysis.edges.forEach(e => {
      const a = analysis.nodes.find(n => n.id === e.from)?.name.replace(/[^A-Za-z0-9_]/g, '_')
      const b = analysis.nodes.find(n => n.id === e.to)?.name.replace(/[^A-Za-z0-9_]/g, '_')
      if (a && b) lines.push(`  ${a} --> ${b} : ${e.label || 'uses'}`)
    })
    return lines.join('\n')
  }

  const lines = ['flowchart LR']
  analysis.nodes.forEach(n => {
    lines.push(`  ${idMap.get(n.id)}["${n.name}"]`)
  })
  analysis.edges.forEach(e => {
    const a = idMap.get(e.from), b = idMap.get(e.to)
    if (a && b) {
      const arrow = e.type === 'async' ? '-.->' : '-->'
      const lbl = e.label ? `|${e.label.replace(/\|/g, '/')}|` : ''
      lines.push(`  ${a} ${arrow}${lbl} ${b}`)
    }
  })
  return lines.join('\n')
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function trunc(s, n) {
  const str = String(s ?? '')
  return str.length > n ? str.slice(0, n - 1) + '…' : str
}
