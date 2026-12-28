// src/utils/llmApi.js
// Hybrid engine: deterministic static code analysis ALWAYS succeeds instantly,
// with optional AI enrichment through the backend when configured & enabled.

import { analyzeCodebase, generateDiagramSvg, generateMermaid } from './codeAnalyzer'

export function getLlmProvider() {
  return localStorage.getItem('LLM_PROVIDER') || 'anthropic'
}

export function isAiEnrichEnabled() {
  return localStorage.getItem('AI_ENRICH_ENABLED') === 'true'
}

async function callBackendAi(prompt, isSvg = false) {
  const provider = getLlmProvider()
  const token = localStorage.getItem('token')
  if (!token) throw new Error('Sign in to use optional backend AI enrichment')

  const res = await fetch('/api/llm/generate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ prompt, isSvg, provider }),
  })

  if (!res.ok) {
    let msg = `Server error ${res.status}`
    try {
      const errorData = await res.json()
      if (errorData?.error) msg = errorData.error
    } catch { /* ignore */ }
    throw new Error(msg)
  }

  const data = await res.json()
  return data.content
}

/**
 * Generates architecture analysis + SVG + Mermaid for any mode.
 * Always produces a verified, real connection graph locally (zero API key needed).
 */
export const generateArchitecture = async (codeOrFiles, mode = 'arch', theme = 'indigo') => {
  // Raw SVG passthrough
  if (typeof codeOrFiles === 'string') {
    const clean = codeOrFiles.replace(/^(?:\/\/|#)\s*---\s*File:.*?---\s*$/gm, '').trim()
    if (clean.toLowerCase().startsWith('<svg')) {
      return {
        svg: clean,
        mermaid: '',
        title: 'Custom SVG Preview',
        description: 'Direct SVG rendering from pasted markup',
        language: 'SVG',
        mode,
        nodes: [],
        edges: [],
        components: [],
        connections: [],
        insights: [],
        walkthrough: [],
        source: 'svg',
      }
    }
  }

  const analysis = analyzeCodebase(codeOrFiles, { mode })
  const svg = generateDiagramSvg(analysis, mode, theme)
  const mermaid = generateMermaid(analysis, mode === 'class' ? 'class' : 'diagram')

  // Optional AI enrichment (only if user explicitly turned it on AND is logged in)
  let aiInsights = null
  let aiTitle = null
  let aiDescription = null
  if (isAiEnrichEnabled() && localStorage.getItem('token') && analysis.nodes.length > 0) {
    try {
      const summary = analysis.nodes.slice(0, 25).map(n => `${n.path} (${n.layer}, in:${n.inDegree}, out:${n.outDegree})`).join('\n')
      const edgeSummary = analysis.edges.slice(0, 35).map(e => `${e.from} -> ${e.to}`).join('\n')
      const prompt = `Analyze this codebase architecture and return ONLY valid JSON:
{
  "title": "short descriptive project title",
  "description": "one clear sentence describing what the app does",
  "insights": [
    { "category": "strength|pattern|suggestion|concern", "text": "concise architectural insight" }
  ]
}
Files:\n${summary}\nConnections:\n${edgeSummary}`
      const text = await callBackendAi(prompt, false)
      const parsed = JSON.parse(text.replace(/```json|```/g, '').trim())
      if (parsed.title) aiTitle = parsed.title
      if (parsed.description) aiDescription = parsed.description
      if (Array.isArray(parsed.insights) && parsed.insights.length) aiInsights = parsed.insights
    } catch {
      // Silently stay on verified static analysis
    }
  }

  return {
    ...analysis,
    title: aiTitle || analysis.title,
    description: aiDescription || analysis.description,
    insights: aiInsights || analysis.insights,
    svg,
    mermaid,
    source: aiInsights ? 'hybrid-ai' : 'static',
  }
}

export async function checkBackendHealth() {
  try {
    const res = await fetch('/api/health', {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(2500),
    })
    const ct = res.headers.get('content-type') || ''
    if (!res.ok || !ct.includes('application/json')) return { online: false }
    const data = await res.json()
    if (data?.status !== 'ok') return { online: false }
    return { online: true, message: data.message }
  } catch {
    return { online: false }
  }
}
