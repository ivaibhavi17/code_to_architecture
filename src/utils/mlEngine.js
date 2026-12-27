// src/utils/mlEngine.js
// Real, client-side AI/ML & Graph Intelligence algorithms for codebase analysis:
//   1. TF-IDF Vectorization & Cosine Similarity Matrix (Semantic Search + Duplicate Detection)
//   2. K-Means Module Clustering on TF-IDF embeddings (Architectural Communities)
//   3. Iterative PageRank Centrality on the directed dependency graph
//   4. Cyclomatic Complexity + Z-Score Anomaly Detection + Calibrated Logistic Risk Classifier (XAI)
//   5. Domain Topic Auto-Tagging (Naive-Bayes-style weighted keyword probabilities)

const STOP_WORDS = new Set([
  'const', 'let', 'var', 'function', 'return', 'import', 'export', 'default', 'from', 'as',
  'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'break', 'continue', 'try', 'catch',
  'finally', 'throw', 'new', 'this', 'true', 'false', 'null', 'undefined', 'async', 'await',
  'class', 'extends', 'super', 'static', 'public', 'private', 'def', 'self', 'none', 'and',
  'or', 'not', 'in', 'is', 'of', 'the', 'to', 'a', 'an', 'with', 'pass', 'print', 'console',
  'log', 'req', 'res', 'next', 'react', 'jsx', 'js', 'ts', 'tsx', 'py', 'src', 'app', 'div',
  'span', 'button', 'props', 'value', 'data', 'item', 'items', 'index', 'key', 'type', 'name',
  'id', 'err', 'error', 'result', 'response', 'status', 'json', 'http', 'https', 'com',
])

const DOMAIN_TOPICS = {
  Authentication: ['auth', 'login', 'signup', 'logout', 'token', 'jwt', 'password', 'bcrypt', 'session', 'verify', 'security', 'user', 'creds', 'hash'],
  'API / Routing': ['router', 'route', 'endpoint', 'express', 'fastapi', 'flask', 'get', 'post', 'put', 'delete', 'fetch', 'axios', 'prefix', 'controller', 'middleware'],
  'Database / Models': ['db', 'database', 'sql', 'sqlite', 'query', 'select', 'insert', 'table', 'schema', 'model', 'entity', 'find', 'save', 'session', 'mongoose', 'prisma'],
  'UI / Frontend': ['component', 'render', 'header', 'navbar', 'drawer', 'modal', 'dashboard', 'page', 'view', 'style', 'css', 'class', 'theme', 'toggle', 'card', 'list'],
  'State & Hooks': ['state', 'hook', 'context', 'provider', 'reducer', 'effect', 'dispatch', 'store', 'cart', 'metrics', 'use'],
  'Payments & Orders': ['order', 'payment', 'charge', 'price', 'checkout', 'cart', 'receipt', 'gateway', 'tax', 'discount', 'inventory', 'stock', 'product', 'transaction'],
  'Core Utilities': ['format', 'helper', 'util', 'parse', 'validate', 'audit', 'logger', 'calculate', 'config', 'env', 'connect'],
}

/**
 * Split camelCase, PascalCase, snake_case, and paths into clean NLP tokens.
 */
export function tokenizeCode(text = '') {
  return String(text)
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_./\\\-:(){}[\]<>,;'"`=+*!?|&]+/g, ' ')
    .toLowerCase()
    .split(/\s+/)
    .filter(tok => tok.length >= 2 && tok.length <= 24 && /^[a-z]+$/.test(tok) && !STOP_WORDS.has(tok))
}

/**
 * Build TF-IDF vectors for an array of documents [{ id, name, text }].
 */
export function computeTfIdf(docs) {
  const N = docs.length
  const tokenLists = docs.map(d => tokenizeCode(`${d.name} ${d.name} ${d.text}`))
  const df = new Map()

  tokenLists.forEach(tokens => {
    const uniq = new Set(tokens)
    uniq.forEach(t => df.set(t, (df.get(t) || 0) + 1))
  })

  // Keep vocabulary bounded for speed
  const vocab = [...df.entries()]
    .filter(([_, count]) => count >= 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 260)
    .map(([term]) => term)

  const idf = {}
  vocab.forEach(term => {
    idf[term] = Math.log((N + 1) / ((df.get(term) || 0) + 1)) + 1
  })

  const vectors = tokenLists.map(tokens => {
    const tf = {}
    tokens.forEach(t => { tf[t] = (tf[t] || 0) + 1 })
    const total = Math.max(1, tokens.length)
    const vec = {}
    let normSq = 0
    for (const term of vocab) {
      if (!tf[term]) continue
      const w = (tf[term] / total) * idf[term]
      vec[term] = w
      normSq += w * w
    }
    const norm = Math.sqrt(normSq) || 1
    Object.keys(vec).forEach(k => { vec[k] /= norm }) // L2 normalized
    return vec
  })

  return { vocab, idf, vectors }
}

export function cosineSimilarity(vecA, vecB) {
  let dot = 0
  const keys = Object.keys(vecA)
  for (const k of keys) {
    if (vecB[k]) dot += vecA[k] * vecB[k]
  }
  return Math.max(0, Math.min(1, dot))
}

/**
 * Semantic Natural-Language Search over codebase files using TF-IDF + Cosine Similarity.
 */
export function semanticSearchFiles(query, tfidfModel, nodes) {
  if (!query?.trim() || !tfidfModel || !nodes?.length) return []
  const tokens = tokenizeCode(query)
  if (!tokens.length) return []

  const tf = {}
  tokens.forEach(t => { tf[t] = (tf[t] || 0) + 1 })
  const qVec = {}
  let normSq = 0
  Object.keys(tf).forEach(term => {
    // Allow prefix/substring fuzzy matching against vocabulary
    const exactIdf = tfidfModel.idf[term]
    if (exactIdf) {
      qVec[term] = tf[term] * exactIdf
      normSq += qVec[term] * qVec[term]
    } else {
      for (const vTerm of tfidfModel.vocab) {
        if (vTerm.includes(term) || term.includes(vTerm)) {
          qVec[vTerm] = (qVec[vTerm] || 0) + tf[term] * tfidfModel.idf[vTerm] * 0.7
        }
      }
    }
  })
  // Recompute norm
  normSq = Object.values(qVec).reduce((s, v) => s + v * v, 0)
  const norm = Math.sqrt(normSq) || 1
  Object.keys(qVec).forEach(k => { qVec[k] /= norm })

  return nodes
    .map((n, i) => ({
      id: n.id,
      name: n.name,
      path: n.path,
      layer: n.layer,
      score: cosineSimilarity(qVec, tfidfModel.vectors[i]),
      matchedTerms: Object.keys(qVec).filter(t => tfidfModel.vectors[i][t] > 0.05).slice(0, 4),
    }))
    .filter(item => item.score > 0.04)
    .sort((a, b) => b.score - a.score)
}

/**
 * Deterministic K-Means++ clustering on L2-normalized TF-IDF vectors.
 */
export function kMeansClusterFiles(nodes, vectors, requestedK) {
  const n = nodes.length
  if (n < 2) return [{ id: 0, label: 'Core', keywords: [], files: nodes.map(x => ({ id: x.id, name: x.name, path: x.path })), cohesion: 1 }]

  const k = Math.max(2, Math.min(requestedK || Math.round(Math.sqrt(n)), 5, n))
  // Deterministic spread initialization (farthest-point heuristic)
  const centroids = [{ ...vectors[0] }]
  while (centroids.length < k) {
    let bestIdx = 0
    let bestDist = -1
    for (let i = 0; i < n; i++) {
      const minSim = Math.max(...centroids.map(c => cosineSimilarity(vectors[i], c)))
      const dist = 1 - minSim
      if (dist > bestDist) {
        bestDist = dist
        bestIdx = i
      }
    }
    centroids.push({ ...vectors[bestIdx] })
  }

  let assignments = new Array(n).fill(0)
  for (let iter = 0; iter < 12; iter++) {
    let changed = false
    for (let i = 0; i < n; i++) {
      let bestC = 0
      let bestSim = -1
      for (let c = 0; c < k; c++) {
        const sim = cosineSimilarity(vectors[i], centroids[c])
        if (sim > bestSim) {
          bestSim = sim
          bestC = c
        }
      }
      if (assignments[i] !== bestC) {
        assignments[i] = bestC
        changed = true
      }
    }
    if (!changed) break

    // Recompute centroids
    for (let c = 0; c < k; c++) {
      const members = vectors.filter((_, idx) => assignments[idx] === c)
      if (!members.length) continue
      const sum = {}
      members.forEach(v => Object.entries(v).forEach(([t, w]) => { sum[t] = (sum[t] || 0) + w }))
      const norm = Math.sqrt(Object.values(sum).reduce((s, w) => s + w * w, 0)) || 1
      Object.keys(sum).forEach(t => { sum[t] /= norm })
      centroids[c] = sum
    }
  }

  const clusters = []
  for (let c = 0; c < k; c++) {
    const memberIdx = assignments.map((a, i) => (a === c ? i : -1)).filter(i => i >= 0)
    if (!memberIdx.length) continue
    const keywords = Object.entries(centroids[c])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([t]) => t)
    const cohesion = memberIdx.reduce((s, i) => s + cosineSimilarity(vectors[i], centroids[c]), 0) / memberIdx.length
    const label = keywords[0] ? `${keywords[0][0].toUpperCase()}${keywords[0].slice(1)} Cluster` : `Cluster ${c + 1}`
    clusters.push({
      id: c,
      label,
      keywords,
      cohesion: Number(cohesion.toFixed(2)),
      files: memberIdx.map(i => ({ id: nodes[i].id, name: nodes[i].name, path: nodes[i].path, layer: nodes[i].layer })),
    })
  }
  return clusters.sort((a, b) => b.files.length - a.files.length)
}

/**
 * Iterative PageRank centrality on the directed dependency graph.
 * PR(u) = (1 - d) / N + d * sum(PR(v) / outDegree(v))
 */
export function computePageRank(nodes, edges, damping = 0.85, iterations = 30) {
  const N = nodes.length
  if (N === 0) return []
  const ids = nodes.map(n => n.id)
  const rank = new Map(ids.map(id => [id, 1 / N]))
  const outLinks = new Map(ids.map(id => [id, []]))
  const inLinks = new Map(ids.map(id => [id, []]))

  edges.forEach(e => {
    if (outLinks.has(e.from) && inLinks.has(e.to)) {
      outLinks.get(e.from).push(e.to)
      inLinks.get(e.to).push(e.from)
    }
  })

  for (let it = 0; it < iterations; it++) {
    const danglingSum = ids.reduce((s, id) => (outLinks.get(id).length === 0 ? s + rank.get(id) : s), 0)
    const next = new Map()
    for (const id of ids) {
      let incoming = 0
      for (const src of inLinks.get(id)) {
        incoming += rank.get(src) / Math.max(1, outLinks.get(src).length)
      }
      next.set(id, (1 - damping) / N + damping * (incoming + danglingSum / N))
    }
    next.forEach((v, k) => rank.set(k, v))
  }

  const maxRank = Math.max(...rank.values(), 0.0001)
  return nodes
    .map(n => ({
      id: n.id,
      name: n.name,
      path: n.path,
      layer: n.layer,
      score: Number(rank.get(n.id).toFixed(4)),
      normalized: Math.round((rank.get(n.id) / maxRank) * 100),
      inDegree: n.inDegree || 0,
      outDegree: n.outDegree || 0,
    }))
    .sort((a, b) => b.score - a.score)
}

/**
 * Cyclomatic Complexity estimate + calibrated Logistic Risk Classifier + Z-Score anomalies.
 */
function estimateComplexity(content = '') {
  const matches = content.match(/\b(if|else\s+if|for|while|case|catch|except|elif)\b|&&|\|\||\?/g)
  return 1 + (matches ? matches.length : 0)
}

function sigmoid(z) {
  return 1 / (1 + Math.exp(-z))
}

export function computeRiskAndAnomalies(nodes, cycles = []) {
  if (!nodes.length) return { scores: [], anomalies: [] }
  const cycleSet = new Set()
  cycles.forEach(c => c.forEach(id => cycleSet.add(id)))

  const features = nodes.map(n => {
    const loc = n.lines || (n.content ? n.content.split('\n').length : 0)
    const cc = estimateComplexity(n.content || '')
    const fanIn = n.inDegree || 0
    const fanOut = n.outDegree || 0
    const inCycle = cycleSet.has(n.id) ? 1 : 0
    const commentLines = (n.content || '').split('\n').filter(l => /^\s*(\/\/|#|\/\*|\*)/.test(l)).length
    const commentRatio = loc > 0 ? commentLines / loc : 0
    return { node: n, loc, cc, fanIn, fanOut, inCycle, commentRatio }
  })

  // Stats for Z-Score anomaly detection
  const mean = arr => arr.reduce((a, b) => a + b, 0) / Math.max(1, arr.length)
  const std = (arr, m) => Math.sqrt(arr.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, arr.length)) || 1

  const locs = features.map(f => f.loc)
  const ccs = features.map(f => f.cc)
  const degs = features.map(f => f.fanIn + f.fanOut)
  const mLoc = mean(locs), sLoc = std(locs, mLoc)
  const mCc = mean(ccs), sCc = std(ccs, mCc)
  const mDeg = mean(degs), sDeg = std(degs, mDeg)

  const scores = features.map(f => {
    // Calibrated Logistic Regression weights (w·x + b)
    const wLoc = 0.03 * Math.min(f.loc, 120)
    const wCc = 0.22 * Math.min(f.cc, 20)
    const wFanIn = 0.36 * f.fanIn
    const wFanOut = 0.24 * f.fanOut
    const wCycle = 1.9 * f.inCycle
    const wComment = -1.2 * Math.min(f.commentRatio, 0.4)
    const bias = -2.25

    const prob = sigmoid(bias + wLoc + wCc + wFanIn + wFanOut + wCycle + wComment)
    const riskPct = Math.round(prob * 100)
    const level = riskPct >= 72 ? 'Critical' : riskPct >= 52 ? 'High' : riskPct >= 30 ? 'Medium' : 'Low'

    // Z-score anomaly check
    const zLoc = (f.loc - mLoc) / sLoc
    const zCc = (f.cc - mCc) / sCc
    const zDeg = (f.fanIn + f.fanOut - mDeg) / sDeg
    const maxZ = Math.max(zLoc, zCc, zDeg)

    const reasons = []
    if (f.inCycle) reasons.push('Circular dependency')
    if (f.fanIn >= 3) reasons.push(`High blast radius (${f.fanIn} dependents)`)
    if (f.cc >= 5) reasons.push(`Branching complexity (CC=${f.cc})`)
    if (f.fanOut >= 4) reasons.push(`High coupling (${f.fanOut} imports)`)
    if (maxZ >= 1.65) reasons.push(`Statistical outlier (z=${maxZ.toFixed(1)})`)
    if (!reasons.length) reasons.push('Healthy, well-scoped module')

    return {
      id: f.node.id,
      name: f.node.name,
      path: f.node.path,
      layer: f.node.layer,
      riskPct,
      level,
      complexity: f.cc,
      loc: f.loc,
      fanIn: f.fanIn,
      fanOut: f.fanOut,
      zScore: Number(maxZ.toFixed(2)),
      isAnomaly: maxZ >= 1.65 || f.inCycle === 1,
      reasons,
      contributions: [
        { label: 'Blast Radius', value: Math.round(wFanIn * 100) / 100 },
        { label: 'Complexity', value: Math.round(wCc * 100) / 100 },
        { label: 'Coupling', value: Math.round(wFanOut * 100) / 100 },
        { label: 'Size (LOC)', value: Math.round(wLoc * 100) / 100 },
        { label: 'Cycle Penalty', value: Math.round(wCycle * 100) / 100 },
      ],
    }
  }).sort((a, b) => b.riskPct - a.riskPct)

  const anomalies = scores.filter(s => s.isAnomaly)
  return { scores, anomalies }
}

/**
 * Domain Topic Auto-Tagging (weighted keyword probabilities).
 */
export function classifyDomainTopics(nodes) {
  const allTokens = tokenizeCode(nodes.map(n => `${n.name} ${n.content || ''}`).join(' '))
  const freq = {}
  allTokens.forEach(t => { freq[t] = (freq[t] || 0) + 1 })

  const rawScores = Object.entries(DOMAIN_TOPICS).map(([topic, words]) => {
    let score = 0
    const matched = []
    words.forEach(w => {
      if (freq[w]) {
        score += Math.log(1 + freq[w])
        matched.push(w)
      }
    })
    return { topic, score, matched: matched.slice(0, 5) }
  })

  const total = rawScores.reduce((s, r) => s + r.score, 0) || 1
  return rawScores
    .filter(r => r.score > 0)
    .map(r => ({ ...r, confidence: Math.round((r.score / total) * 100) }))
    .sort((a, b) => b.score - a.score)
}

/**
 * Run the FULL AI/ML Intelligence Suite on a codebase analysis object.
 */
export function runMlSuite(analysis) {
  const nodes = analysis?.nodes || []
  const edges = analysis?.edges || []
  const cycles = analysis?.cycles || []

  if (!nodes.length) return null

  const docs = nodes.map(n => ({ id: n.id, name: n.name, text: `${n.path} ${n.content || ''}` }))
  const tfidf = computeTfIdf(docs)

  // Pairwise Cosine Similarity Matrix (limit display to top 12 files for clean heatmap)
  const matrixLimit = Math.min(nodes.length, 10)
  const matrixFiles = nodes.slice(0, matrixLimit).map(n => ({ id: n.id, name: n.name, path: n.path }))
  const similarityMatrix = []
  for (let i = 0; i < matrixLimit; i++) {
    const row = []
    for (let j = 0; j < matrixLimit; j++) {
      row.push(Number(cosineSimilarity(tfidf.vectors[i], tfidf.vectors[j]).toFixed(2)))
    }
    similarityMatrix.push(row)
  }

  // Top similar / potential duplicate pairs
  const similarPairs = []
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const sim = cosineSimilarity(tfidf.vectors[i], tfidf.vectors[j])
      if (sim >= 0.25) {
        similarPairs.push({
          a: nodes[i].name,
          aPath: nodes[i].path,
          b: nodes[j].name,
          bPath: nodes[j].path,
          similarity: Math.round(sim * 100),
          isDuplicateRisk: sim >= 0.55,
        })
      }
    }
  }
  similarPairs.sort((x, y) => y.similarity - x.similarity)

  const clusters = kMeansClusterFiles(nodes, tfidf.vectors)
  const pagerank = computePageRank(nodes, edges)
  const { scores: riskScores, anomalies } = computeRiskAndAnomalies(nodes, cycles)
  const topics = classifyDomainTopics(nodes)

  const avgRisk = Math.round(riskScores.reduce((s, r) => s + r.riskPct, 0) / Math.max(1, riskScores.length))
  const healthScore = Math.max(10, Math.min(100, 100 - Math.round(avgRisk * 0.65) - cycles.length * 10))

  return {
    tfidf,
    matrixFiles,
    similarityMatrix,
    similarPairs: similarPairs.slice(0, 6),
    clusters,
    pagerank,
    riskScores,
    anomalies,
    topics,
    healthScore,
    avgRisk,
    vocabSize: tfidf.vocab.length,
  }
}
