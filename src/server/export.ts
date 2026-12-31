import fs from 'fs'
import os from 'os'
import path from 'path'
import { CONFIG_FILE } from '../shared/config'
import type { DocPayload } from '../shared/docs'
import { SNAPSHOT_ID } from '../shared/snapshot'
import type { Snapshot } from '../shared/snapshot'
import type { Analysis, HistoryEntry, MigrationsPayload } from '../shared/types'
import { clientDir, clientIsBuilt } from './clientDir'
import { drizzleConfigs, migrationsDirOf } from './engine/database'
import { buildMigrationGraph, migrationsInfo } from './engine/database/migrations'
import { findDoc } from './engine/docs'
import { analyzeProject, projectContext } from './project'
import type { Overrides } from './project'
import { sourceUrlOf } from './project/git'
import {
  branchHistory,
  historyEntry,
  mergeHistory,
  parseHistory,
  readHistory,
} from './rules/history'

const PAGE_FILE = 'index.html'
const HISTORY_FILE = 'history.json'

const SEARCH =
  'A code-atlas report on a TypeScript project: an overall score and its curve over the commits, the feature dependency graph, the rules with their violations, the docs and the metrics. Read-only dashboard with tabs. Also called an architecture audit or a code quality report.'

const docsOf = (root: string, analysis: Analysis) => {
  const docs: Record<string, DocPayload> = {}
  for (const { id, path: file } of analysis.docs) {
    const found = file === null ? null : findDoc(root, id, analysis.config.docs)
    if (found) docs[id] = { id, ...found }
  }
  return docs
}

const migrationsOf = (root: string, analysis: Analysis): MigrationsPayload | null => {
  const chosen = drizzleConfigs(root, analysis.config.database).configs.find((info) => info.chosen)
  const dir = chosen ? migrationsDirOf(chosen) : null
  return dir && migrationsInfo(dir)?.layout === 'v1'
    ? { dir, graph: buildMigrationGraph(dir) }
    : null
}

/** A folder's path where it stands as one: `/root` in `/root/app`, not in `src/root.tsx`. */
const folderPattern = (dir: string, after = '') => {
  const parts = dir.split(/[\\/]/).map((part) => part.replace(/[.*+?^${}()|[\]]/g, '\\$&'))
  return new RegExp(
    `(?<=^|file://|[^\\w.~/\\\\-])${parts.join('[\\\\/]')}(?![\\w-]|\\.\\w)${after}`,
    'g',
  )
}

/** Takes this machine's folders out of a text: paths from the project's root, `~` for home. */
export const localPathScrubber = (root: string, home: string, label: string) => {
  const inRoot = folderPattern(root, '[\\\\/]')
  const atRoot = folderPattern(root)
  const atHome = path.dirname(home) === home ? null : folderPattern(home)
  return (text: string) => {
    const scrubbed = text.replace(inRoot, '').replace(atRoot, () => label)
    return atHome ? scrubbed.replace(atHome, '~') : scrubbed
  }
}

const withoutLocalPaths = (snapshot: Snapshot, root: string, home: string): Snapshot => {
  const scrub = localPathScrubber(root, home, snapshot.analysis.label)
  return JSON.parse(JSON.stringify(snapshot), (_, value: unknown) =>
    typeof value === 'string' ? scrub(value) : value,
  ) as Snapshot
}

const packagesOf = (analysis: Analysis) =>
  (analysis.workspace?.packages ?? []).map(({ dir, scores }) => ({ dir, scores }))

type SnapshotSource = {
  root: string
  overrides: Overrides
  /** The history of the exports before this one. */
  earlier: HistoryEntry[]
  version: string
  home?: string
}

/** The project as an exported page reads it, and its history once the earlier one is merged in. */
export const makeSnapshot = ({
  root,
  overrides,
  earlier,
  version,
  home = os.homedir(),
}: SnapshotSource) => {
  const analysis = analyzeProject(root, overrides)
  const { stateDir } = projectContext(root, overrides)
  const entry = historyEntry(analysis.scores, analysis.rules, packagesOf(analysis), analysis)
  const history = mergeHistory([...earlier, ...readHistory(stateDir), entry])
  const snapshot = withoutLocalPaths(
    {
      analysis: {
        ...analysis,
        configPath:
          analysis.configPath && (path.relative(root, analysis.configPath) || CONFIG_FILE),
        describeCommand: 'npx @vincweb/code-atlas describe',
        history: branchHistory(history, analysis),
      },
      docs: docsOf(root, analysis),
      migrations: migrationsOf(root, analysis),
      sourceUrl: sourceUrlOf(root, analysis.commit),
      version,
    },
    root,
    home,
  )
  return { snapshot, history }
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`)

const readAsset = (dir: string, url: string) =>
  fs.readFileSync(path.join(dir, url.replace(/^\/+/, '')), 'utf8')

/** U+FFFD reads as a decoding failure to whoever checks the file: artifacts refuse it. */
const escapeReplacement = (text: string) => text.replaceAll('\uFFFD', '\\uFFFD')

/** Neither ends the script element nor opens an HTML comment in it; both read the same in JS. */
const inScript = (code: string) => escapeReplacement(code.replace(/<(\/script|!--)/gi, '\\x3c$1'))

/** The built page as one file: its script, styles and icon inlined, and the snapshot beside them. */
export const renderPage = (snapshot: Snapshot, dir = clientDir) => {
  const data = escapeReplacement(JSON.stringify(snapshot).replaceAll('<', '\\u003c'))
  const title = `<title>code-atlas · ${escapeHtml(snapshot.analysis.label)}</title>`
  return fs
    .readFileSync(path.join(dir, 'index.html'), 'utf8')
    .replace(
      /<title>[^<]*<\/title>/,
      () => `${title}\n    <meta name="claude:search" content="${SEARCH}" />`,
    )
    .replace(
      /<link rel="icon"[^>]*href="([^"]+)"[^>]*>/,
      (_, url: string) =>
        `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(readAsset(dir, url))}" />`,
    )
    .replace(
      /<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g,
      (_, url: string) => `<style>${readAsset(dir, url)}</style>`,
    )
    .replace(
      /<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g,
      (_, url: string) => `<script type="module">${inScript(readAsset(dir, url))}</script>`,
    )
    .replace(
      '</body>',
      () => `  <script type="application/json" id="${SNAPSHOT_ID}">${data}</script>\n  </body>`,
    )
}

/** One entry per line, so a republished history is a one-line change. */
const historyText = (history: HistoryEntry[]) =>
  `[\n${history.map((entry) => JSON.stringify(entry)).join(',\n')}\n]\n`

/** Where an export lands without `--out`: with the runs, which git already ignores. */
export const defaultExportDir = (stateDir: string) => path.join(stateDir, 'runs', 'export')

/**
 * Writes the page and its history. A `history.json` already in the folder is carried on: that is
 * how the curve survives a machine that keeps nothing, like a CI or a cloud session.
 */
export const exportProject = ({
  root,
  overrides,
  out,
  version,
}: {
  root: string
  overrides: Overrides
  /** The folder to write in; null for the default one. */
  out: string | null
  version: string
}) => {
  if (!clientIsBuilt()) throw new Error(`the page is missing from ${clientDir} — run pnpm build`)
  const dir = out ?? defaultExportDir(projectContext(root, overrides).stateDir)
  const historyFile = path.join(dir, HISTORY_FILE)
  const earlier = fs.existsSync(historyFile)
    ? parseHistory(fs.readFileSync(historyFile, 'utf8'), historyFile)
    : []
  const { snapshot, history } = makeSnapshot({ root, overrides, earlier, version })
  fs.mkdirSync(dir, { recursive: true })
  const page = path.join(dir, PAGE_FILE)
  fs.writeFileSync(page, renderPage(snapshot))
  fs.writeFileSync(historyFile, historyText(history))
  return {
    page,
    historyFile,
    points: snapshot.analysis.history.length,
    analysis: snapshot.analysis,
  }
}
