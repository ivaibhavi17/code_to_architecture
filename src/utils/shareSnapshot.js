// src/utils/shareSnapshot.js
// Privacy-safe shareable architecture graph links via URL hash (#snapshot=...).
// Encodes ONLY structural metadata (names, layers, edges, metrics) — never private raw source code!

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str)
  let bin = ''
  bytes.forEach(b => { bin += String.fromCharCode(b) })
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(b64) {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4)
  const bin = atob(padded)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

export function buildShareSnapshotUrl(analysis) {
  if (!analysis?.nodes?.length) return null
  const slim = {
    v: 1,
    t: analysis.title,
    d: analysis.description,
    l: analysis.language,
    n: analysis.nodes.slice(0, 60).map(n => ({
      i: n.id,
      nm: n.name,
      p: n.path,
      f: n.folder,
      ly: n.layer,
      ln: n.lines || 0,
      in: n.inDegree || 0,
      ou: n.outDegree || 0,
      lg: n.language || 'Code',
    })),
    e: (analysis.edges || []).slice(0, 120).map(e => ({
      f: e.from,
      t: e.to,
      ty: e.type || 'sync',
      lb: e.label || '',
    })),
    c: analysis.cycles || [],
  }
  const encoded = toBase64Url(JSON.stringify(slim))
  if (encoded.length > 28_000) {
    throw new Error('Graph is too large to embed in a URL link. Use Export → Graph JSON instead.')
  }
  const base = `${window.location.origin}${window.location.pathname}`
  return `${base}#snapshot=${encoded}`
}

export function readShareSnapshotFromHash() {
  try {
    const hash = window.location.hash || ''
    if (!hash.startsWith('#snapshot=')) return null
    const raw = fromBase64Url(hash.slice('#snapshot='.length))
    const s = JSON.parse(raw)
    if (!s || !Array.isArray(s.n)) return null

    const nodes = s.n.map(item => ({
      id: item.i,
      name: item.nm,
      path: item.p,
      folder: item.f,
      layer: item.ly,
      type: item.ly,
      tech: item.lg,
      lines: item.ln,
      inDegree: item.in,
      outDegree: item.ou,
      degree: (item.in || 0) + (item.ou || 0),
      language: item.lg,
      symbols: { classes: [], functions: [], exports: [], routes: [], tables: [] },
      externalImports: [],
      description: `Shared snapshot node (${item.ly})`,
      content: '',
    }))
    const edges = (s.e || []).map((item, idx) => ({
      id: `${item.f}->${item.t}-${idx}`,
      from: item.f,
      to: item.t,
      type: item.ty,
      label: item.lb,
      kind: 'import',
    }))

    return {
      title: s.t || 'Shared Architecture Snapshot',
      description: s.d || `${nodes.length} nodes · ${edges.length} edges (shared read-only view)`,
      language: s.l || 'Mixed',
      mode: 'arch',
      source: 'shared',
      nodes,
      edges,
      cycles: s.c || [],
      entryPoints: nodes.filter(n => n.inDegree === 0 && n.outDegree > 0).map(n => n.id),
      hubs: [],
      orphans: [],
      externalPackages: [],
      components: nodes,
      connections: edges,
      insights: [{ category: 'pattern', text: 'Opened from a privacy-safe shared snapshot link (no private source code included).' }],
      walkthrough: [],
    }
  } catch {
    return null
  }
}
