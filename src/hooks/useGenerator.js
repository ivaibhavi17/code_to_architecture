// src/hooks/useGenerator.js
import { useState, useCallback, useRef, useEffect } from 'react'
import { generateArchitecture } from '../utils/llmApi'
import { generateDiagramSvg, parseCombinedFiles } from '../utils/codeAnalyzer'
import { serializeFiles } from '../utils/fileExtractor'

export function useGenerator() {
  const [code,            setCodeState]       = useState('')
  const [files,           setFiles]           = useState([])
  const [activeFileIndex, setActiveFileIndex] = useState(-1)
  const [mode,            setMode]            = useState('arch')
  const [results,         setResults]         = useState(null)
  const [loading,         setLoading]         = useState(false)
  const [error,           setError]           = useState(null)
  const [activeTab,       setActiveTab]       = useState('graph')

  const username = typeof window !== 'undefined' ? (localStorage.getItem('currentUser') || 'guest') : 'guest'
  const historyKey = `history_arch_v2_${username}`

  const [history, setHistory] = useState(() => {
    try {
      const saved = localStorage.getItem(historyKey)
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  // Reload history if signed-in user changes
  useEffect(() => {
    try {
      const saved = localStorage.getItem(historyKey)
      setHistory(saved ? JSON.parse(saved) : [])
    } catch {
      setHistory([])
    }
  }, [historyKey])

  // Persist history safely without crashing on localStorage 5MB quota
  useEffect(() => {
    try {
      const compact = history.slice(0, 6).map(item => ({
        timestamp: item.timestamp,
        code: (item.code || '').length > 100_000 ? '' : item.code,
        results: item.results?.diagram
          ? {
              diagram: {
                ...item.results.diagram,
                nodes: (item.results.diagram.nodes || []).map(({ content, ...rest }) => rest),
              },
            }
          : item.results,
      }))
      localStorage.setItem(historyKey, JSON.stringify(compact))
    } catch {
      try {
        localStorage.removeItem(historyKey)
      } catch { /* ignore */ }
    }
  }, [history, historyKey])

  const resultsRef = useRef(null)

  const setCode = useCallback((newCode) => {
    setCodeState(newCode)
    const parsed = parseCombinedFiles(newCode)
    setFiles(parsed)
    setActiveFileIndex(parsed.length > 0 ? 0 : -1)
  }, [])

  const loadFilesList = useCallback((newFiles) => {
    setFiles(newFiles)
    setCodeState(serializeFiles(newFiles))
    setActiveFileIndex(newFiles.length > 0 ? 0 : -1)
  }, [])

  const updateFileContent = useCallback((index, newContent) => {
    setFiles(prev => {
      const next = [...prev]
      if (next[index]) next[index] = { ...next[index], content: newContent }
      setCodeState(serializeFiles(next))
      return next
    })
  }, [])

  const addFile = useCallback((name, content = '') => {
    setFiles(prev => {
      let finalName = (name || 'untitled.js').trim().replace(/\\/g, '/')
      let count = 1
      while (prev.some(f => f.name === finalName)) {
        const dot = finalName.lastIndexOf('.')
        if (dot > 0) {
          finalName = `${finalName.slice(0, dot)}_${count}${finalName.slice(dot)}`
        } else {
          finalName = `${finalName}_${count}`
        }
        count++
      }
      const next = [...prev, { name: finalName, content }]
      setCodeState(serializeFiles(next))
      setActiveFileIndex(next.length - 1)
      return next
    })
  }, [])

  const deleteFile = useCallback((index) => {
    setFiles(prev => {
      const next = prev.filter((_, i) => i !== index)
      setCodeState(serializeFiles(next))
      setActiveFileIndex(curr => {
        if (next.length === 0) return -1
        if (curr >= next.length) return next.length - 1
        return curr
      })
      return next
    })
  }, [])

  const renameFile = useCallback((index, newName) => {
    const clean = newName?.trim().replace(/\\/g, '/')
    if (!clean) return
    setFiles(prev => {
      const next = [...prev]
      if (next[index]) next[index] = { ...next[index], name: clean }
      setCodeState(serializeFiles(next))
      return next
    })
  }, [])

  const openFileByPath = useCallback((targetPath) => {
    if (!targetPath) return
    // Handle single-file call-graph paths like "main.js › checkout"
    const baseTarget = targetPath.split('›')[0].replace(/^<<|>>$/g, '').trim()
    setFiles(prev => {
      const idx = prev.findIndex(f =>
        f.name === baseTarget ||
        f.name.split('/').pop() === baseTarget ||
        f.name.toLowerCase().endsWith(baseTarget.toLowerCase()) ||
        baseTarget.toLowerCase().startsWith(f.name.toLowerCase())
      )
      if (idx >= 0) setActiveFileIndex(idx)
      return prev
    })
  }, [])

  const generate = useCallback(async (overrideInput = null) => {
    const input = overrideInput !== null ? overrideInput : (files.length > 0 ? files : code)
    const isEmpty = Array.isArray(input) ? input.length === 0 : !input?.trim()
    if (isEmpty) return

    setLoading(true)
    setError(null)
    setActiveTab('graph')
    try {
      const data = await generateArchitecture(input, mode)
      const next = { diagram: data }
      setResults(next)
      resultsRef.current = next
      const savedCode = Array.isArray(input) ? serializeFiles(input) : input
      setHistory(prev => {
        const filtered = prev.filter(h => h.results?.diagram?.title !== data.title || h.code !== savedCode)
        return [{ results: next, code: savedCode, timestamp: Date.now() }, ...filtered].slice(0, 8)
      })
    } catch (err) {
      setError(err.message || 'Failed to analyze codebase')
    } finally {
      setLoading(false)
    }
  }, [code, files, mode])

  const getSvgForTab = useCallback((tab, themeName = 'indigo') => {
    const base = resultsRef.current?.diagram
    if (!base) return ''
    if (base.source === 'svg') return base.svg
    const modeMap = { graph: 'arch', diagram: 'arch', class: 'class', usecase: 'usecase', er: 'er', activity: 'activity' }
    return generateDiagramSvg(base, modeMap[tab] || 'arch', themeName)
  }, [])

  const copySvg = useCallback((tab = activeTab, themeName = 'indigo') => {
    const svg = getSvgForTab(tab, themeName)
    if (!svg) return false
    navigator.clipboard.writeText(svg).catch(() => {})
    return true
  }, [activeTab, getSvgForTab])

  const downloadSvg = useCallback((tab = activeTab, themeName = 'indigo') => {
    const svg = getSvgForTab(tab, themeName)
    if (!svg) return
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = Object.assign(document.createElement('a'), { href: url, download: `${tab}-diagram.svg` })
    document.body.appendChild(a)
    a.click()
    setTimeout(() => { URL.revokeObjectURL(url); a.remove() }, 100)
  }, [activeTab, getSvgForTab])

  const downloadPng = useCallback((tab = activeTab, themeName = 'indigo') => {
    const svg = getSvgForTab(tab, themeName)
    if (!svg) return
    const parser = new DOMParser()
    const doc = parser.parseFromString(svg, 'image/svg+xml')
    const svgEl = doc.querySelector('svg')
    let w = 1000, h = 650
    if (svgEl) {
      const vb = svgEl.getAttribute('viewBox')
      if (vb) {
        const parts = vb.split(/[\s,]+/).map(Number)
        if (parts[2] && parts[3]) { w = parts[2]; h = parts[3] }
      }
    }
    const scale = 2
    const canvas = document.createElement('canvas')
    canvas.width = w * scale
    canvas.height = h * scale
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = themeName === 'coastal' ? '#EBF8FB' : themeName === 'light' ? '#f8fafc' : '#0a0e1a'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      ctx.drawImage(img, 0, 0, w * scale, h * scale)
      URL.revokeObjectURL(url)
      const a = Object.assign(document.createElement('a'), { href: canvas.toDataURL('image/png'), download: `${tab}-diagram.png` })
      document.body.appendChild(a)
      a.click()
      setTimeout(() => a.remove(), 100)
    }
    img.onerror = () => URL.revokeObjectURL(url)
    img.src = url
  }, [activeTab, getSvgForTab])

  const loadFromHistory = useCallback((item) => {
    setResults(item.results)
    resultsRef.current = item.results
    setActiveTab('graph')
    if (item.code) {
      setCodeState(item.code)
      const parsed = parseCombinedFiles(item.code)
      setFiles(parsed)
      setActiveFileIndex(parsed.length > 0 ? 0 : -1)
    }
  }, [])

  const clearHistory = useCallback(() => {
    setHistory([])
    try { localStorage.removeItem(historyKey) } catch { /* ignore */ }
  }, [historyKey])

  return {
    code, setCode, loadFilesList,
    mode, setMode,
    files, activeFileIndex, setActiveFileIndex,
    updateFileContent, addFile, deleteFile, renameFile, openFileByPath,
    results, loading, error,
    activeTab, setActiveTab,
    history, clearHistory,
    generate,
    copySvg, downloadSvg, downloadPng,
    loadFromHistory,
  }
}
