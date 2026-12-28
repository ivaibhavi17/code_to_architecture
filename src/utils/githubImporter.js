// src/utils/githubImporter.js
// Fetches public GitHub repository source files directly in the browser via the official GitHub REST API.
import { isSupportedCodeFile } from './fileExtractor.js'

const IGNORED_EXTRA = /(\.test\.|\.spec\.|__tests__|\/tests?\/|\/fixtures?\/|\/docs?\/|\/examples?\/|\.d\.ts$|\.config\.(js|cjs|mjs|ts)$)/i
const PRIORITY_PATH = /(^|\/)(src|app|server|client|api|routes|services|models|controllers|components|hooks|context|utils|core|lib)\//i
const MAX_FILES = 36
const MAX_FILE_BYTES = 120_000

/**
 * Parse various GitHub repo inputs:
 *   - "https://github.com/owner/repo"
 *   - "https://github.com/owner/repo.git"
 *   - "https://github.com/owner/repo/tree/main/src"
 *   - "owner/repo"
 */
export function parseGitHubUrl(input = '') {
  const raw = String(input || '').trim().replace(/\.git$/i, '').replace(/\/+$/, '')
  if (!raw) throw new Error('Enter a GitHub repository URL (e.g. https://github.com/expressjs/express).')

  // Short form: owner/repo
  const shortMatch = raw.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/)
  if (shortMatch) {
    return { owner: shortMatch[1], repo: shortMatch[2], branch: null, subPath: '' }
  }

  let parsed
  try {
    parsed = new URL(raw.startsWith('http') ? raw : `https://${raw}`)
  } catch {
    throw new Error('Invalid URL format. Example: https://github.com/owner/repo')
  }

  if (!/^(www\.)?github\.com$/i.test(parsed.hostname)) {
    throw new Error('Only github.com repository URLs are supported right now.')
  }

  const parts = parsed.pathname.split('/').filter(Boolean)
  if (parts.length < 2) {
    throw new Error('URL must include both owner and repository name.')
  }

  const owner = parts[0]
  const repo = parts[1].replace(/\.git$/i, '')
  let branch = null
  let subPath = ''

  if (parts[2] === 'tree' && parts[3]) {
    branch = parts[3]
    subPath = parts.slice(4).join('/')
  }

  return { owner, repo, branch, subPath }
}

/**
 * Score candidate file paths so we import the most architecturally meaningful files first.
 */
function scoreCandidate(path) {
  let score = 0
  if (PRIORITY_PATH.test(path)) score += 30
  if (/\.(jsx|tsx|ts|js|mjs|py|java|go|rs|php|rb)$/.test(path)) score += 20
  if (/(main|index|app|server|route|service|model|controller|auth|db)/i.test(path)) score += 15
  if (/\.json$|\.md$|\.css$|\.scss$|\.html$/.test(path)) score -= 18
  if (IGNORED_EXTRA.test(path)) score -= 25
  const depth = path.split('/').length
  score -= Math.max(0, depth - 4) * 3
  return score
}

/**
 * Fetch files from a public GitHub repository with optional progress callback.
 * Returns { files: [{name, content}], meta: { owner, repo, branch, totalTreeFiles, importedCount, skippedCount } }
 */
export async function fetchGitHubRepo(urlInput, onProgress) {
  const { owner, repo, branch: requestedBranch, subPath } = parseGitHubUrl(urlInput)

  onProgress?.(`Fetching metadata for ${owner}/${repo}…`)
  const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
    headers: { Accept: 'application/vnd.github+json' },
  })
  if (repoRes.status === 404) {
    throw new Error(`Repository "${owner}/${repo}" was not found or is private.`)
  }
  if (repoRes.status === 403) {
    throw new Error('GitHub API rate limit reached (60 req/hr). Wait a minute or upload a ZIP instead.')
  }
  if (!repoRes.ok) {
    throw new Error(`GitHub API error (${repoRes.status}).`)
  }

  const repoData = await repoRes.json()
  const branch = requestedBranch || repoData.default_branch || 'main'

  onProgress?.(`Scanning file tree on "${branch}"…`)
  const treeRes = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
    { headers: { Accept: 'application/vnd.github+json' } }
  )
  if (!treeRes.ok) {
    throw new Error(`Could not read repository tree for branch "${branch}" (${treeRes.status}).`)
  }

  const treeData = await treeRes.json()
  const prefix = subPath ? `${subPath.replace(/\/+$/, '')}/` : ''

  const candidates = (treeData.tree || [])
    .filter(item => item.type === 'blob' && item.path)
    .filter(item => (!prefix || item.path.startsWith(prefix)))
    .filter(item => isSupportedCodeFile(item.path))
    .filter(item => (item.size || 0) <= MAX_FILE_BYTES)
    .filter(item => !/\.(lock|png|jpg|jpeg|gif|webp|ico|woff2?|ttf|pdf|zip)$/i.test(item.path))

  if (candidates.length === 0) {
    throw new Error('No supported source code files found in that repository path.')
  }

  candidates.sort((a, b) => scoreCandidate(b.path) - scoreCandidate(a.path))
  const chosen = candidates.slice(0, MAX_FILES)

  const files = []
  let completed = 0
  const CONCURRENCY = 6

  async function worker(queue) {
    while (queue.length > 0) {
      const item = queue.shift()
      const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${encodeURIComponent(branch)}/${item.path.split('/').map(encodeURIComponent).join('/')}`
      try {
        const res = await fetch(rawUrl)
        if (res.ok) {
          const content = await res.text()
          const relName = prefix ? item.path.slice(prefix.length) : item.path
          files.push({ name: relName, content })
        }
      } catch {
        // skip individual unreachable file
      } finally {
        completed += 1
        onProgress?.(`Downloading files (${completed}/${chosen.length})…`)
      }
    }
  }

  const queue = [...chosen]
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, chosen.length) }, () => worker(queue)))

  if (files.length === 0) {
    throw new Error('Failed to download file contents from GitHub.')
  }

  // Sort predictably by path
  files.sort((a, b) => a.name.localeCompare(b.name))

  return {
    files,
    meta: {
      owner,
      repo,
      branch,
      subPath,
      totalTreeFiles: candidates.length,
      importedCount: files.length,
      skippedCount: Math.max(0, candidates.length - files.length),
      description: repoData.description || '',
      stars: repoData.stargazers_count || 0,
    },
  }
}
