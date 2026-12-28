// src/pages/Workspace.jsx
import { useEffect } from 'react'
import { useGenerator } from '../hooks/useGenerator'
import CodePanel      from '../components/CodePanel'
import OutputPanel    from '../components/OutputPanel'
import HistorySidebar from '../components/HistorySidebar'
import { SAMPLE_PROJECTS } from '../utils/sampleProjects'
import { smartSplitCode } from '../utils/fileExtractor'

export default function Workspace({ themeMode, initialSampleId, onSampleConsumed }) {
  const {
    code, setCode, loadFilesList,
    files, activeFileIndex, setActiveFileIndex,
    updateFileContent, addFile, deleteFile, renameFile, openFileByPath,
    results, loading, error,
    activeTab, setActiveTab,
    history, clearHistory,
    generate,
    copySvg, downloadSvg, downloadPng,
    loadFromHistory,
  } = useGenerator()

  // Auto-load requested demo from Home page
  useEffect(() => {
    if (!initialSampleId) return
    const sample = SAMPLE_PROJECTS.find(s => s.id === initialSampleId) || SAMPLE_PROJECTS[0]
    const split = smartSplitCode(sample.code)
    loadFilesList(split)
    setTimeout(() => generate(split), 100)
    onSampleConsumed?.()
  }, [initialSampleId]) // eslint-disable-line react-hooks/exhaustive-deps

  function handleLoadDefaultSample() {
    const sample = SAMPLE_PROJECTS[0]
    const split = smartSplitCode(sample.code)
    loadFilesList(split)
    setTimeout(() => generate(split), 80)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 1620, margin: '0 auto', width: '100%' }}>
      <div className="workspace-grid">
        {/* Left column: Input + History */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
          <CodePanel
            code={code}
            setCode={setCode}
            loadFilesList={loadFilesList}
            files={files}
            activeFileIndex={activeFileIndex}
            setActiveFileIndex={setActiveFileIndex}
            updateFileContent={updateFileContent}
            addFile={addFile}
            deleteFile={deleteFile}
            renameFile={renameFile}
            onGenerate={generate}
            loading={loading}
            themeMode={themeMode}
          />
          {history.length > 0 && (
            <HistorySidebar
              history={history}
              onLoad={loadFromHistory}
              onClear={clearHistory}
            />
          )}
        </div>

        {/* Right column: Interactive Graph & Views */}
        <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <OutputPanel
            results={results}
            loading={loading}
            error={error}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            copySvg={copySvg}
            downloadSvg={downloadSvg}
            downloadPng={downloadPng}
            onOpenFile={openFileByPath}
            onLoadSample={handleLoadDefaultSample}
            themeMode={themeMode}
          />
        </div>
      </div>
    </div>
  )
}
