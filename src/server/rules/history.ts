import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { HistoryEntry, RuleResult, Scores } from '../../shared/types'
import type { PackageScores } from './score'

/** Under `runs/`, the folder the README says to ignore: a history is per machine, like a run. */
const HISTORY_FILE = join('runs', 'history.jsonl')

export const MAX_HISTORY = 500

type Git = { commit: string | null; dirty: boolean; branch?: string | null }

export const historyPath = (stateDir: string) => join(stateDir, HISTORY_FILE)

const isEntry = (value: unknown): value is HistoryEntry =>
  typeof value === 'object' &&
  value !== null &&
  'at' in value &&
  typeof value.at === 'string' &&
  'violations' in value &&
  typeof value.violations === 'object'

/** The recorded analyses, oldest first; a line that is not one is skipped. */
export const readHistory = (stateDir: string): HistoryEntry[] => {
  let text: string
  try {
    text = readFileSync(historyPath(stateDir), 'utf8')
  } catch {
    return []
  }
  return text.split('\n').flatMap((line) => {
    if (!line.trim()) return []
    try {
      const parsed: unknown = JSON.parse(line)
      return isEntry(parsed) ? [parsed] : []
    } catch {
      return []
    }
  })
}

export const historyEntry = (
  scores: Scores,
  rules: RuleResult[],
  packages: PackageScores[],
  git: Git,
): HistoryEntry => ({
  at: new Date().toISOString(),
  commit: git.commit,
  dirty: git.dirty,
  branch: git.branch ?? null,
  overall: scores.overall,
  families: Object.fromEntries(scores.families.map((family) => [family.family, family.score])),
  violations: Object.fromEntries(
    rules
      .filter((rule) => rule.status === 'pass' || rule.status === 'fail')
      .map((rule) => [rule.id, rule.count]),
  ),
  ...(packages.length
    ? { packages: Object.fromEntries(packages.map(({ dir, scores: own }) => [dir, own.overall])) }
    : {}),
})

/**
 * The entries of one branch. An entry recorded before branches were counts as the default
 * branch's, or as every branch's when the default branch is unknown.
 */
export const branchHistory = (
  history: HistoryEntry[],
  git: { branch: string | null; defaultBranch: string | null },
): HistoryEntry[] =>
  history.filter((entry) =>
    entry.branch === undefined
      ? git.defaultBranch === null || git.branch === git.defaultBranch
      : entry.branch === git.branch,
  )

/** A `history.json` written by an export; it refuses a broken one rather than start over. */
export const parseHistory = (text: string, file: string): HistoryEntry[] => {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    parsed = null
  }
  if (!Array.isArray(parsed) || !parsed.every(isEntry))
    throw new Error(`${file} is not a code-atlas history — fix or remove it, then export again`)
  return parsed
}

/** Several histories as one: the latest entry of each commit and branch, oldest first. */
export const mergeHistory = (entries: HistoryEntry[]): HistoryEntry[] => {
  const latest = new Map<string, HistoryEntry>()
  for (const entry of [...entries].sort((a, b) => a.at.localeCompare(b.at)))
    latest.set(JSON.stringify([entry.commit ?? entry.at, entry.branch]), entry)
  return [...latest.values()].sort((a, b) => a.at.localeCompare(b.at)).slice(-MAX_HISTORY)
}

/**
 * Records an analysis: one entry per commit and branch, the latest state of it, so a day of
 * re-analyses on one commit is one point. Returns the history with the entry in, oldest first.
 */
export const recordHistory = (stateDir: string, entry: HistoryEntry): HistoryEntry[] => {
  const file = historyPath(stateDir)
  const previous = readHistory(stateDir)
  const last = previous[previous.length - 1]
  const line = `${JSON.stringify(entry)}\n`
  mkdirSync(dirname(file), { recursive: true })
  if (last && last.commit === entry.commit && last.branch === entry.branch) {
    const kept = [...previous.slice(0, -1), entry].slice(-MAX_HISTORY)
    writeFileSync(file, kept.map((item) => JSON.stringify(item)).join('\n') + '\n')
    return kept
  }
  if (previous.length >= MAX_HISTORY) {
    const kept = [...previous, entry].slice(-MAX_HISTORY)
    writeFileSync(file, kept.map((item) => JSON.stringify(item)).join('\n') + '\n')
    return kept
  }
  appendFileSync(file, line)
  return [...previous, entry]
}
