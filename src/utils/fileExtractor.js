// src/utils/fileExtractor.js
// Client-side extractor for ZIP, PDF, DOCX, DOC, and source code files.
import JSZip from 'jszip'
import mammoth from 'mammoth'
import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

export const CODE_EXTENSIONS = new Set([
  'js', 'jsx', 'ts', 'tsx', 'mjs', 'cjs',
  'py', 'java', 'c', 'cpp', 'cc', 'cxx', 'h', 'hpp',
  'go', 'rs', 'php', 'rb', 'cs', 'swift', 'kt', 'kts', 'scala',
  'sql', 'html', 'htm', 'css', 'scss', 'sass', 'less',
  'json', 'yml', 'yaml', 'toml', 'xml', 'svg', 'md', 'txt', 'sh', 'env',
])

const IGNORED_DIRS = /(^|\/)(node_modules|\.git|dist|build|\.next|\.nuxt|__pycache__|\.venv|venv|coverage|\.cache|target|vendor)\//i
const IGNORED_FILES = /(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|\.min\.(js|css)|\.map$|\.DS_Store)$/i

export function getExtension(filename = '') {
  const parts = filename.toLowerCase().split('.')
  return parts.length > 1 ? parts.pop() : ''
}

export function isSupportedCodeFile(path) {
  if (IGNORED_DIRS.test(path) || IGNORED_FILES.test(path)) return false
  const ext = getExtension(path)
  if (!ext) {
    const base = path.split('/').pop().toLowerCase()
    return base === 'dockerfile' || base === 'makefile' || base === 'readme'
  }
  return CODE_EXTENSIONS.has(ext)
}

/**
 * Extract structured code text from a PDF using pdfjs-dist.
 */
async function extractPdfText(file) {
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
  const pages = []

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p)
    const content = await page.getTextContent()
    // Group items by approximate Y position to preserve code indentation & line breaks
    const linesMap = new Map()
    for (const item of content.items) {
      if (!('str' in item)) continue
      const y = Math.round(item.transform[5] / 4) * 4
      if (!linesMap.has(y)) linesMap.set(y, [])
      linesMap.get(y).push({ x: item.transform[4], str: item.str })
    }
    const sortedYs = [...linesMap.keys()].sort((a, b) => b - a)
    const pageLines = sortedYs.map(y => {
      const row = linesMap.get(y).sort((a, b) => a.x - b.x)
      return row.map(r => r.str).join(' ').replace(/\s{3,}/g, '  ').trimEnd()
    })
    pages.push(pageLines.join('\n'))
  }

  return {
    text: pages.join('\n\n'),
    pageCount: pdf.numPages,
  }
}

/**
 * Extract plain text from a DOCX file using mammoth.
 */
async function extractDocxText(file) {
  const arrayBuffer = await file.arrayBuffer()
  const result = await mammoth.extractRawText({ arrayBuffer })
  return result.value || ''
}

/**
 * Best-effort readable text extraction for legacy binary .doc files.
 */
async function extractLegacyDocText(file) {
  const buffer = await file.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  // Attempt UTF-8 first, filter out binary control bytes
  const raw = new TextDecoder('latin1').decode(bytes)
  const readableRuns = raw.match(/[\x20-\x7E\r\n\t]{12,}/g) || []
  const cleaned = readableRuns
    .filter(s => !/^(Microsoft|Normal|Times New Roman|Calibri|Arial|Root Entry|WordDocument)/i.test(s.trim()))
    .join('\n')
  return cleaned.trim()
}

/**
 * Auto-detect multiple files inside a single pasted or document text blob.
 * Supports:
 *   // --- File: path/to/file.js ---
 *   # --- File: path/to/file.py ---
 *   /* --- File: path/to/file.css --- *\/
 *   === path/to/file.js ===
 *   Markdown fenced code blocks preceded by filename lines
 */
export function smartSplitCode(rawText, fallbackName = 'pasted-code.js') {
  const text = (rawText || '').replace(/\r\n/g, '\n').trim()
  if (!text) return []

  // Pattern 1: explicit file markers (// --- File: ..., # --- File: ..., /* File: ... */)
  const markerRegex = /^(?:\/\/|#|\/\*|<!--)\s*(?:---+\s*)?(?:File|FILE|file)\s*:\s*([^\n*<>]+?)(?:\s*---+)?(?:\s*\*\/|\s*-->)?\s*$/gm
  const matches = [...text.matchAll(markerRegex)]
  if (matches.length > 0) {
    const out = []
    for (let i = 0; i < matches.length; i++) {
      const name = matches[i][1].trim().replace(/\\/g, '/')
      const start = matches[i].index + matches[i][0].length
      const end = i + 1 < matches.length ? matches[i + 1].index : text.length
      const content = text.slice(start, end).replace(/^\n+/, '').replace(/\n+$/, '')
      if (name) out.push({ name, content })
    }
    return out
  }

  // Pattern 2: === path/to/file.ext ===
  const eqRegex = /^={3,}\s*([A-Za-z0-9_./\\-]+\.[A-Za-z0-9]{1,8})\s*={3,}\s*$/gm
  const eqMatches = [...text.matchAll(eqRegex)]
  if (eqMatches.length > 0) {
    const out = []
    for (let i = 0; i < eqMatches.length; i++) {
      const name = eqMatches[i][1].trim().replace(/\\/g, '/')
      const start = eqMatches[i].index + eqMatches[i][0].length
      const end = i + 1 < eqMatches.length ? eqMatches[i + 1].index : text.length
      out.push({ name, content: text.slice(start, end).trim() })
    }
    return out
  }

  // Pattern 3: Markdown code blocks with optional filename hints above them
  const mdRegex = /(?:^|\n)(?:###?\s*`?([A-Za-z0-9_./\\-]+\.[A-Za-z0-9]{1,8})`?[^\n]*\n|\*\*`?([A-Za-z0-9_./\\-]+\.[A-Za-z0-9]{1,8})`?\*\*[^\n]*\n|([A-Za-z0-9_./\\-]+\.[A-Za-z0-9]{1,8}):?\s*\n)?```([a-zA-Z]*)\n([\s\S]*?)```/g
  const mdMatches = [...text.matchAll(mdRegex)]
  if (mdMatches.length >= 2) {
    return mdMatches.map((m, i) => {
      const lang = (m[4] || 'js').toLowerCase()
      const extMap = { javascript: 'js', typescript: 'ts', python: 'py', bash: 'sh', shell: 'sh' }
      const ext = extMap[lang] || lang || 'txt'
      const name = (m[1] || m[2] || m[3] || `module_${i + 1}.${ext}`).trim().replace(/\\/g, '/')
      return { name, content: m[5].trim() }
    })
  }

  // Single file fallback — guess extension from code content
  const guessedName = fallbackName === 'pasted-code.js' ? guessFilenameFromContent(text) : fallbackName
  return [{ name: guessedName, content: text }]
}

function guessFilenameFromContent(text) {
  if (/^\s*(from\s+\w+\s+import|import\s+(fastapi|flask|django|os|sys)|def\s+\w+\s*\()/m.test(text)) return 'main.py'
  if (/public\s+class\s+\w+/.test(text)) {
    const m = text.match(/public\s+class\s+(\w+)/)
    return `${m ? m[1] : 'Main'}.java`
  }
  if (/package\s+main\b|func\s+main\s*\(/.test(text)) return 'main.go'
  if (/#include\s*[<"]/.test(text)) return 'main.cpp'
  if (/fn\s+main\s*\(/.test(text)) return 'main.rs'
  if (/CREATE\s+TABLE\s+/i.test(text) || /SELECT\s+.+\s+FROM\s+/i.test(text)) return 'schema.sql'
  if (/<\s*(div|section|header|main|button|span|App)\b[^>]*>/i.test(text) && /export\s+|import\s+React/i.test(text)) return 'App.jsx'
  if (/<!DOCTYPE html>|<html/i.test(text)) return 'index.html'
  if (/interface\s+\w+|:\s*(string|number|boolean)\b/.test(text)) return 'index.ts'
  if (/^\s*\{[\s\S]*\}\s*$/.test(text)) return 'data.json'
  return 'main.js'
}

export function serializeFiles(filesList) {
  return filesList.map(f => `// --- File: ${f.name} ---\n${f.content}`).join('\n\n')
}

/**
 * Process one or multiple uploaded files (ZIP, PDF, DOCX, DOC, or source files).
 * Returns { files: [{name, content}], summary: string, warnings: string[] }
 */
export async function extractFilesFromUpload(fileList) {
  const inputFiles = Array.from(fileList || [])
  const extracted = []
  const warnings = []
  const sources = []

  for (const file of inputFiles) {
    const ext = getExtension(file.name)
    const relPath = (file.webkitRelativePath || file.name).replace(/\\/g, '/')

    if (ext === 'zip') {
      const zip = new JSZip()
      const unzipped = await zip.loadAsync(file)
      const tasks = []
      unzipped.forEach((path, entry) => {
        const cleanPath = path.replace(/\\/g, '/')
        if (!entry.dir && isSupportedCodeFile(cleanPath)) {
          tasks.push(
            entry.async('string').then(content => {
              // Strip top-level wrapper folder if present
              extracted.push({ name: cleanPath, content })
            })
          )
        }
      })
      await Promise.all(tasks)
      if (tasks.length === 0) {
        warnings.push(`No readable code files found inside ${file.name}.`)
      } else {
        sources.push(`${file.name} (${tasks.length} files)`)
      }
      continue
    }

    if (ext === 'pdf') {
      try {
        const { text, pageCount } = await extractPdfText(file)
        if (!text.trim()) {
          warnings.push(`${file.name} appears to be a scanned/image PDF with no selectable text.`)
        } else {
          const split = smartSplitCode(text, file.name.replace(/\.pdf$/i, '.txt'))
          if (split.length === 1) {
            split[0].name = file.name.replace(/\.pdf$/i, '') + (split[0].name.endsWith('.js') ? '.js' : `_${split[0].name}`)
          }
          extracted.push(...split)
          sources.push(`${file.name} (${pageCount} pg → ${split.length} file${split.length > 1 ? 's' : ''})`)
        }
      } catch (err) {
        warnings.push(`Could not parse PDF "${file.name}": ${err.message}`)
      }
      continue
    }

    if (ext === 'docx') {
      try {
        const text = await extractDocxText(file)
        if (!text.trim()) {
          warnings.push(`${file.name} contained no extractable text.`)
        } else {
          const split = smartSplitCode(text, file.name.replace(/\.docx$/i, '.txt'))
          extracted.push(...split)
          sources.push(`${file.name} (DOCX → ${split.length} file${split.length > 1 ? 's' : ''})`)
        }
      } catch (err) {
        warnings.push(`Could not parse DOCX "${file.name}": ${err.message}`)
      }
      continue
    }

    if (ext === 'doc') {
      try {
        const text = await extractLegacyDocText(file)
        if (text.length < 30) {
          warnings.push(`${file.name} is a legacy binary .doc file. Please save it as .docx or .pdf for best extraction.`)
        } else {
          const split = smartSplitCode(text, file.name.replace(/\.doc$/i, '.txt'))
          extracted.push(...split)
          warnings.push(`${file.name}: extracted text from legacy .doc format (verify accuracy in editor).`)
          sources.push(`${file.name} (DOC)`)
        }
      } catch (err) {
        warnings.push(`Could not parse .doc "${file.name}": ${err.message}`)
      }
      continue
    }

    // Plain code / text file
    if (isSupportedCodeFile(relPath) || file.type.startsWith('text/')) {
      const text = await file.text()
      const split = smartSplitCode(text, relPath)
      extracted.push(...split)
      sources.push(file.name)
    } else {
      warnings.push(`Skipped unsupported file type: ${file.name}`)
    }
  }

  // Strip common root folder prefix from zip/folder uploads if all share one
  const normalized = stripCommonPrefix(extracted)

  return {
    files: normalized,
    summary: sources.join(', '),
    warnings,
  }
}

function stripCommonPrefix(files) {
  if (files.length < 2) return files
  const partsList = files.map(f => f.name.split('/'))
  const firstRoot = partsList[0][0]
  if (partsList.every(p => p.length > 1 && p[0] === firstRoot)) {
    return files.map(f => ({ ...f, name: f.name.slice(firstRoot.length + 1) }))
  }
  return files
}
