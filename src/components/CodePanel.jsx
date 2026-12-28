// src/components/CodePanel.jsx
// Pro multi-source input panel: File/PDF/DOCX/ZIP upload, Quick Paste, Monaco Multi-File Editor
import { useState, useRef } from 'react'
import Editor from '@monaco-editor/react'
import {
  Upload, FilePlus, Trash2, Pencil, Check, X, Code2, ClipboardPaste,
  Sparkles, FileText, AlertCircle, CheckCircle2, FolderOpen, Github,
} from 'lucide-react'
import { extractFilesFromUpload, smartSplitCode } from '../utils/fileExtractor'
import { fetchGitHubRepo } from '../utils/githubImporter'
import { SAMPLE_PROJECTS } from '../utils/sampleProjects'

function getMonacoLanguage(filename) {
  if (!filename) return 'javascript'
  const ext = filename.split('.').pop().toLowerCase()
  const map = {
    js: 'javascript', mjs: 'javascript', jsx: 'javascript',
    ts: 'typescript', tsx: 'typescript',
    py: 'python', json: 'json', html: 'html', css: 'css', scss: 'scss',
    md: 'markdown', go: 'go', rs: 'rust', java: 'java', sql: 'sql',
    c: 'c', cpp: 'cpp', h: 'cpp', php: 'php', rb: 'ruby', yml: 'yaml', yaml: 'yaml',
  }
  return map[ext] || 'plaintext'
}

export default function CodePanel({
  code, setCode, loadFilesList,
  files, activeFileIndex, setActiveFileIndex,
  updateFileContent, addFile, deleteFile, renameFile,
  onGenerate, loading, themeMode,
}) {
  const [inputMode, setInputMode] = useState('editor') // 'editor' | 'paste' | 'github'
  const [pasteText, setPasteText] = useState('')
  const [ghUrl, setGhUrl] = useState('')
  const [ghProgress, setGhProgress] = useState('')
  const [ghLoading, setGhLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState(null) // { ok, text, warnings }
  const [dragOver, setDragOver] = useState(false)
  const [addingFile, setAddingFile] = useState(false)
  const [newFileName, setNewFileName] = useState('')
  const [editingIdx, setEditingIdx] = useState(-1)
  const [editName, setEditName] = useState('')
  const fileRef = useRef()
  const folderRef = useRef()

  async function processUpload(fileList) {
    if (!fileList || fileList.length === 0) return
    setUploading(true)
    setUploadStatus(null)
    try {
      const { files: extracted, summary, warnings } = await extractFilesFromUpload(fileList)
      if (extracted.length > 0) {
        loadFilesList(extracted)
        setInputMode('editor')
        setUploadStatus({
          ok: true,
          text: `Loaded ${extracted.length} file${extracted.length > 1 ? 's' : ''} from ${summary}`,
          warnings,
        })
        // Auto-generate dependency graph immediately after upload!
        setTimeout(() => onGenerate(extracted), 120)
      } else {
        setUploadStatus({
          ok: false,
          text: warnings[0] || 'No readable code files were found in the upload.',
          warnings: warnings.slice(1),
        })
      }
    } catch (e) {
      setUploadStatus({ ok: false, text: `Upload failed: ${e.message}`, warnings: [] })
    } finally {
      setUploading(false)
    }
  }

  function handlePasteGenerate() {
    const raw = pasteText.trim()
    if (!raw) return
    const split = smartSplitCode(raw)
    loadFilesList(split)
    setInputMode('editor')
    setUploadStatus({
      ok: true,
      text: `Parsed ${split.length} module${split.length > 1 ? 's' : ''} from pasted code`,
      warnings: [],
    })
    setTimeout(() => onGenerate(split), 80)
  }

  async function handleGitHubImport(e) {
    e?.preventDefault()
    if (!ghUrl.trim() || ghLoading) return
    setGhLoading(true)
    setUploadStatus(null)
    setGhProgress('Connecting to GitHub API…')
    try {
      const { files: imported, meta } = await fetchGitHubRepo(ghUrl, setGhProgress)
      loadFilesList(imported)
      setInputMode('editor')
      const extra = meta.skippedCount > 0 ? [`Imported top ${meta.importedCount} of ${meta.totalTreeFiles} code files for fast analysis.`] : []
      setUploadStatus({
        ok: true,
        text: `Imported ${meta.owner}/${meta.repo} (${meta.branch}) — ${imported.length} files`,
        warnings: extra,
      })
      setTimeout(() => onGenerate(imported), 100)
    } catch (err) {
      setUploadStatus({ ok: false, text: err.message || 'GitHub import failed.', warnings: [] })
    } finally {
      setGhLoading(false)
      setGhProgress('')
    }
  }

  function handleLoadSample(sample) {
    setCode(sample.code)
    setPasteText(sample.code)
    setInputMode('editor')
    setUploadStatus({ ok: true, text: `Loaded "${sample.label}" sample`, warnings: [] })
    const split = smartSplitCode(sample.code)
    setTimeout(() => onGenerate(split), 60)
  }

  function submitNewFile(e) {
    e.preventDefault()
    if (!newFileName.trim()) return
    addFile(newFileName.trim(), `// ${newFileName.trim()}\n`)
    setNewFileName('')
    setAddingFile(false)
  }

  function submitRename(idx) {
    if (editName.trim()) renameFile(idx, editName.trim())
    setEditingIdx(-1)
    setEditName('')
  }

  function handleClear() {
    setCode('')
    setPasteText('')
    setUploadStatus(null)
  }

  const activeFile = files[activeFileIndex]
  const totalLines = files.reduce((s, f) => s + f.content.split('\n').length, 0)

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      minHeight: 650,
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: 14,
      overflow: 'hidden',
    }}>
      {/* Top Bar: Mode Switcher & Quick Samples */}
      <div style={{
        padding: '12px 14px',
        borderBottom: '1px solid var(--border)',
        background: 'var(--bg-secondary)',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 4, background: 'var(--bg-primary)', padding: 3, borderRadius: 9, border: '1px solid var(--border)' }}>
            <button
              onClick={() => setInputMode('editor')}
              className={`seg-btn ${inputMode === 'editor' ? 'seg-btn-active' : ''}`}
            >
              <Code2 size={12} /> Files ({files.length})
            </button>
            <button
              onClick={() => setInputMode('paste')}
              className={`seg-btn ${inputMode === 'paste' ? 'seg-btn-active' : ''}`}
            >
              <ClipboardPaste size={12} /> Paste
            </button>
            <button
              onClick={() => setInputMode('github')}
              className={`seg-btn ${inputMode === 'github' ? 'seg-btn-active' : ''}`}
            >
              <Github size={12} /> GitHub
            </button>
          </div>

          {files.length > 0 && (
            <button onClick={handleClear} className="tool-chip" title="Clear workspace">
              <Trash2 size={11} /> Clear
            </button>
          )}
        </div>

        {/* One-Click Demo Samples */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginRight: 2 }}>
            Demos:
          </span>
          {SAMPLE_PROJECTS.map(s => (
            <button
              key={s.id}
              onClick={() => handleLoadSample(s)}
              title={s.desc}
              className="sample-pill"
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Universal Upload Dropzone (.zip, .pdf, .docx, .doc, code files) */}
      <div
        onDrop={e => { e.preventDefault(); setDragOver(false); processUpload(e.dataTransfer.files) }}
        onDragOver={e => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onClick={() => fileRef.current?.click()}
        style={{
          margin: '10px 12px 6px',
          padding: '12px 14px',
          border: `1.5px dashed ${dragOver ? 'var(--accent-blue)' : 'var(--border)'}`,
          borderRadius: 10,
          cursor: 'pointer',
          background: dragOver ? 'rgba(59,130,246,0.1)' : 'var(--bg-secondary)',
          transition: 'all 0.15s',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <input
          ref={fileRef}
          type="file"
          multiple
          accept=".zip,.pdf,.docx,.doc,.js,.jsx,.ts,.tsx,.mjs,.py,.java,.c,.cpp,.h,.hpp,.go,.rs,.php,.rb,.cs,.sql,.html,.css,.scss,.json,.yml,.yaml,.md,.txt"
          style={{ display: 'none' }}
          onChange={e => { processUpload(e.target.files); e.target.value = '' }}
        />
        <input
          ref={folderRef}
          type="file"
          webkitdirectory=""
          directory=""
          multiple
          style={{ display: 'none' }}
          onChange={e => { processUpload(e.target.files); e.target.value = '' }}
        />
        <div style={{
          width: 34, height: 34, borderRadius: 9, flexShrink: 0,
          background: 'rgba(59,130,246,0.14)', color: 'var(--accent-blue)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Upload size={16} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: uploading ? 'var(--accent-blue)' : 'var(--text-primary)' }}>
            {uploading ? 'Extracting code & building graph…' : 'Drop ZIP, PDF, DOCX, DOC or code files'}
          </div>
          <div style={{ display: 'flex', gap: 4, marginTop: 4, flexWrap: 'wrap', alignItems: 'center' }}>
            {['.ZIP', '.PDF', '.DOCX', '.DOC', '.JS/TS', '.PY', '.JAVA', '.GO', '.RS'].map(tag => (
              <span key={tag} style={{
                fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 4,
                background: 'var(--bg-primary)', color: 'var(--text-muted)', border: '1px solid var(--border)',
              }}>
                {tag}
              </span>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={e => { e.stopPropagation(); folderRef.current?.click() }}
          className="tool-chip"
          title="Upload an entire local project folder"
          style={{ flexShrink: 0 }}
        >
          <FolderOpen size={12} /> Folder
        </button>
      </div>

      {/* Upload Status Toast */}
      {uploadStatus && (
        <div style={{
          margin: '0 12px 6px',
          padding: '7px 10px',
          borderRadius: 8,
          fontSize: 11,
          background: uploadStatus.ok ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
          border: `1px solid ${uploadStatus.ok ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
          color: uploadStatus.ok ? '#6ee7b7' : '#fca5a5',
          display: 'flex',
          flexDirection: 'column',
          gap: 3,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {uploadStatus.ok ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />}
            <span style={{ flex: 1 }}>{uploadStatus.text}</span>
            <button onClick={() => setUploadStatus(null)} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0 }}>
              <X size={12} />
            </button>
          </div>
          {uploadStatus.warnings?.map((w, i) => (
            <div key={i} style={{ fontSize: 10.5, color: '#fcd34d', paddingLeft: 19 }}>• {w}</div>
          ))}
        </div>
      )}

      {/* Main Editor OR Quick Paste OR GitHub Import Body */}
      {inputMode === 'github' ? (
        <form onSubmit={handleGitHubImport} style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '12px 14px', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Github size={18} style={{ color: 'var(--accent-blue)' }} />
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                Import Public GitHub Repository
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                Paste any public repo URL, <code>owner/repo</code>, or subfolder link (<code>/tree/main/src</code>)
              </div>
            </div>
          </div>

          <input
            className="input-field"
            value={ghUrl}
            onChange={e => setGhUrl(e.target.value)}
            placeholder="https://github.com/ivaibhavi17/code_to_architecture"
            style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12 }}
          />

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Try:</span>
            {[
              'ivaibhavi17/code_to_architecture',
              'expressjs/express',
              'pallets/flask/tree/main/src/flask',
            ].map(repo => (
              <button
                key={repo}
                type="button"
                className="sample-pill"
                onClick={() => setGhUrl(`https://github.com/${repo}`)}
              >
                {repo.split('/')[1]}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={!ghUrl.trim() || ghLoading}
            className="btn-primary"
            style={{ width: '100%', justifyContent: 'center' }}
          >
            {ghLoading ? (
              <span style={{ width: 13, height: 13, border: '2px solid rgba(255,255,255,0.35)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite', display: 'inline-block' }} />
            ) : (
              <Github size={14} />
            )}
            <span>{ghLoading ? (ghProgress || 'Importing…') : 'Fetch Repo & Generate Graph'}</span>
          </button>

          <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.5 }}>
            Uses GitHub’s public REST API (up to 36 prioritized source files, skipping <code>node_modules</code>, tests, and assets). Private repos can be uploaded as a <strong>.zip</strong> above.
          </p>
        </form>
      ) : inputMode === 'paste' ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '6px 12px 10px', gap: 8 }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.45 }}>
            Paste any single code file, or multiple files separated with <code style={{ color: 'var(--accent-blue)' }}>// --- File: src/App.jsx ---</code>, <code style={{ color: 'var(--accent-blue)' }}>=== file.py ===</code>, or Markdown code blocks.
          </div>
          <textarea
            value={pasteText}
            onChange={e => setPasteText(e.target.value)}
            onKeyDown={e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && pasteText.trim()) handlePasteGenerate() }}
            placeholder={`Paste your code here... (Ctrl+Enter to generate)\n\nExample:\n// --- File: src/App.jsx ---\nimport Header from './Header';\n...\n\n// --- File: src/Header.jsx ---\nexport default function Header() { ... }`}
            style={{
              flex: 1,
              width: '100%',
              minHeight: 300,
              resize: 'none',
              padding: 12,
              borderRadius: 10,
              border: '1px solid var(--border)',
              background: 'var(--bg-primary)',
              color: 'var(--text-primary)',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 12,
              lineHeight: 1.55,
              outline: 'none',
            }}
          />
          <button
            onClick={handlePasteGenerate}
            disabled={!pasteText.trim() || loading}
            className="btn-primary"
            style={{ width: '100%', justifyContent: 'center' }}
          >
            <Sparkles size={14} /> Parse & Convert to Graph
          </button>
        </div>
      ) : (
        <div className="codepanel-split">
          {/* File Sidebar */}
          <div className="codepanel-sidebar">
            <div style={{
              padding: '8px 10px',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.07em', color: 'var(--text-muted)' }}>
                PROJECT FILES
              </span>
              <button
                onClick={() => { setAddingFile(v => !v); setNewFileName('') }}
                className="icon-btn"
                title="Add new file"
                style={{ color: 'var(--accent-blue)' }}
              >
                <FilePlus size={14} />
              </button>
            </div>

            {addingFile && (
              <form onSubmit={submitNewFile} style={{ padding: 6, borderBottom: '1px solid var(--border)', display: 'flex', gap: 4 }}>
                <input
                  autoFocus
                  value={newFileName}
                  onChange={e => setNewFileName(e.target.value)}
                  placeholder="src/file.js"
                  className="input-field"
                  style={{ padding: '4px 6px', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                />
                <button type="submit" className="icon-btn" style={{ color: '#34d399' }}><Check size={13} /></button>
              </form>
            )}

            <div style={{ flex: 1, overflowY: 'auto', padding: 6 }}>
              {files.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '26px 8px', color: 'var(--text-muted)', fontSize: 11 }}>
                  <FolderOpen size={22} style={{ opacity: 0.45, margin: '0 auto 6px' }} />
                  <div>No files yet</div>
                  <div style={{ fontSize: 10, marginTop: 4 }}>Pick a Demo above or upload a file</div>
                </div>
              ) : (
                files.map((file, idx) => {
                  const isActive = idx === activeFileIndex
                  const base = file.name.split('/').pop()
                  return (
                    <div
                      key={`${file.name}-${idx}`}
                      onClick={() => setActiveFileIndex(idx)}
                      className="file-row"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '6px 7px',
                        borderRadius: 7,
                        cursor: 'pointer',
                        marginBottom: 2,
                        background: isActive ? 'rgba(59,130,246,0.16)' : 'transparent',
                        borderLeft: isActive ? '2.5px solid var(--accent-blue)' : '2.5px solid transparent',
                      }}
                    >
                      <FileText size={12} style={{ color: isActive ? 'var(--accent-blue)' : 'var(--text-muted)', flexShrink: 0 }} />
                      {editingIdx === idx ? (
                        <input
                          autoFocus
                          value={editName}
                          onChange={e => setEditName(e.target.value)}
                          onBlur={() => submitRename(idx)}
                          onKeyDown={e => { if (e.key === 'Enter') submitRename(idx); if (e.key === 'Escape') setEditingIdx(-1) }}
                          onClick={e => e.stopPropagation()}
                          style={{
                            width: '100%', fontSize: 11, fontFamily: 'JetBrains Mono, monospace',
                            background: 'var(--bg-primary)', color: 'var(--text-primary)',
                            border: '1px solid var(--accent-blue)', borderRadius: 4, padding: '1px 4px',
                          }}
                        />
                      ) : (
                        <>
                          <span
                            title={file.name}
                            style={{
                              flex: 1, minWidth: 0, fontSize: 11, fontFamily: 'JetBrains Mono, monospace',
                              color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                            }}
                          >
                            {base}
                          </span>
                          <div className="file-row-actions" style={{ display: 'flex', gap: 2 }}>
                            <button
                              onClick={e => { e.stopPropagation(); setEditingIdx(idx); setEditName(file.name) }}
                              className="icon-btn"
                              title="Rename"
                            >
                              <Pencil size={10} />
                            </button>
                            <button
                              onClick={e => { e.stopPropagation(); deleteFile(idx) }}
                              className="icon-btn"
                              title="Delete"
                            >
                              <X size={11} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </div>

          {/* Monaco Code Editor */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, background: 'var(--bg-primary)' }}>
            {activeFile ? (
              <>
                <div style={{
                  padding: '6px 12px',
                  borderBottom: '1px solid var(--border)',
                  background: 'var(--bg-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}>
                  <span style={{
                    fontSize: 11, fontFamily: 'JetBrains Mono, monospace',
                    color: 'var(--accent-blue)', fontWeight: 600,
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>
                    {activeFile.name}
                  </span>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)', flexShrink: 0 }}>
                    {activeFile.content.split('\n').length} lines
                  </span>
                </div>
                <div style={{ flex: 1, minHeight: 300 }}>
                  <Editor
                    height="100%"
                    language={getMonacoLanguage(activeFile.name)}
                    theme={themeMode === 'light' ? 'light' : 'vs-dark'}
                    value={activeFile.content}
                    onChange={val => updateFileContent(activeFileIndex, val ?? '')}
                    options={{
                      minimap: { enabled: false },
                      fontSize: 12.5,
                      fontFamily: "'JetBrains Mono', monospace",
                      scrollBeyondLastLine: false,
                      wordWrap: 'on',
                      padding: { top: 10 },
                    }}
                  />
                </div>
              </>
            ) : (
              <div style={{
                flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                padding: 24, textAlign: 'center', color: 'var(--text-muted)',
              }}>
                <Code2 size={32} style={{ opacity: 0.35, marginBottom: 10 }} />
                <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
                  No file selected
                </p>
                <p style={{ margin: '6px 0 14px', fontSize: 11.5, maxWidth: 220, lineHeight: 1.5 }}>
                  Upload a ZIP/PDF/DOCX, switch to Quick Paste, or click a Demo project above.
                </p>
                <button onClick={() => setInputMode('paste')} className="btn-ghost">
                  <ClipboardPaste size={12} /> Paste Code Directly
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer CTA */}
      <div style={{
        padding: '10px 14px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        borderTop: '1px solid var(--border)',
        background: 'var(--bg-secondary)',
      }}>
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          {files.length > 0 ? `${files.length} file${files.length > 1 ? 's' : ''} · ${totalLines} lines` : 'Ready for input'}
        </span>

        <button
          onClick={() => onGenerate()}
          disabled={loading || (files.length === 0 && !code.trim())}
          className="btn-primary"
          style={{ padding: '8px 18px', fontSize: 12.5 }}
        >
          {loading ? (
            <span style={{ width: 13, height: 13, border: '2px solid rgba(255,255,255,0.35)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite', display: 'inline-block' }} />
          ) : (
            <Sparkles size={14} />
          )}
          <span>{loading ? 'Analyzing…' : 'Generate Graph'}</span>
        </button>
      </div>
    </div>
  )
}
