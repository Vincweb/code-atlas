import type { FamilyScore, RuleResult, Violation } from '../../../shared/types'

export type StatusFilter = 'fail' | 'pass' | 'pending' | 'all'

export const FILTERS: StatusFilter[] = ['fail', 'pass', 'pending', 'all']

const ORDER: Record<RuleResult['status'], number> = { fail: 0, error: 1, 'not-run': 2, pass: 3 }

export const sortRules = (rules: RuleResult[]) =>
  [...rules].sort(
    (a, b) => ORDER[a.status] - ORDER[b.status] || (a.score ?? 100) - (b.score ?? 100),
  )

export const matchesStatus = (rule: RuleResult, filter: StatusFilter) => {
  if (filter === 'all') return true
  if (filter === 'fail') return rule.status === 'fail' || rule.status === 'error'
  if (filter === 'pass') return rule.status === 'pass'
  return rule.status === 'not-run'
}

/** The filter the list opens on: what fails, when something does. */
export const startFilter = (rules: RuleResult[]): StatusFilter =>
  rules.some((rule) => matchesStatus(rule, 'fail')) ? 'fail' : 'all'

/** The filter that shows the rule a link names: the chosen one when it holds it, else all. */
export const filterShowing = (rule: RuleResult | undefined, chosen: StatusFilter): StatusFilter =>
  rule && !matchesStatus(rule, chosen) ? 'all' : chosen

export type RuleGroup = { family: FamilyScore; rules: RuleResult[] }

/** The rules under their family, in the families' order, worst first; an empty family is left out. */
export const groupRules = (families: FamilyScore[], rules: RuleResult[]): RuleGroup[] =>
  families
    .map((family) => ({
      family,
      rules: sortRules(rules.filter((rule) => rule.family === family.family)),
    }))
    .filter((group) => group.rules.length > 0)

/**
 * The cases in the order they are read: file by file, the file with most cases first, each
 * file's cases as the rule reported them.
 */
export const casesOf = (violations: Violation[]): Violation[] => {
  const byFile = new Map<string, Violation[]>()
  for (const violation of violations) {
    const key = violation.file ?? ''
    byFile.set(key, [...(byFile.get(key) ?? []), violation])
  }
  return [...byFile.values()].sort((a, b) => b.length - a.length).flat()
}

export const fileCount = (violations: Violation[]) =>
  new Set(violations.flatMap((violation) => (violation.file ? [violation.file] : []))).size

/** The place a case shows: its own block, or the other place the same code stands. */
export type Place = { file: string; line: number | null; endLine?: number | undefined }

/** The two places of a duplicated block, the case's own first; one place for any other case. */
export const placesOf = (violation: Violation): Place[] => {
  if (violation.file === null) return []
  const own = { file: violation.file, line: violation.line, endLine: violation.endLine }
  return violation.other ? [own, violation.other] : [own]
}

export const linesOf = (place: Place) =>
  place.line === null ? 0 : (place.endLine ?? place.line) - place.line + 1

/** `12–24` for a block, `12` for a line, nothing for a whole file. */
export const rangeOf = (place: Place) => {
  if (place.line === null) return ''
  return place.endLine && place.endLine > place.line
    ? `${place.line}–${place.endLine}`
    : String(place.line)
}

/** The lines a block holds: those of its own place. */
const blockSize = (block: Violation) => {
  const own = placesOf(block)[0]
  return own ? linesOf(own) : 0
}

/** The lines a rule's blocks hold, when every block is listed; null when the list was cut. */
export const blockLines = (rule: RuleResult) =>
  rule.count === rule.violations.length
    ? rule.violations.reduce((sum, block) => sum + blockSize(block), 0)
    : null

/** The blocks that link the same two files as this one, and the lines they hold together. */
export const sharedWith = (violations: Violation[], current: Violation) => {
  const same = violations.filter(
    (other) => other.file === current.file && other.other?.file === current.other?.file,
  )
  return {
    blocks: same.length,
    lines: same.reduce((sum, block) => sum + blockSize(block), 0),
  }
}

/** The case a step leads to; it stops at both ends instead of wrapping around. */
export const stepCase = (index: number, delta: number, total: number) =>
  Math.max(0, Math.min(index + delta, total - 1))

/** A file's folder and its name, to show the name first. */
export const splitPath = (file: string) => {
  const cut = file.lastIndexOf('/')
  return { dir: cut === -1 ? '' : file.slice(0, cut), name: file.slice(cut + 1) }
}

/**
 * How a rule's count compares with the baseline: the difference, `null` when the baseline does
 * not hold the rule, `undefined` when there is nothing to compare (no baseline, or no result).
 */
export const sinceBaseline = (
  rule: RuleResult,
  baseline: { violations: Record<string, number> } | null,
) => {
  if (!baseline || (rule.status !== 'pass' && rule.status !== 'fail')) return undefined
  const before = baseline.violations[rule.id]
  return before === undefined ? null : rule.count - before
}
