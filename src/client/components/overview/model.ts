import { isProgramKind } from '../../../shared/config'
import type { Severity } from '../../../shared/config'
import { commonFamilies, meanOn } from '../../../shared/compare'
import type { FamilyScores } from '../../../shared/compare'
import type { Analysis, HistoryEntry, RuleResult } from '../../../shared/types'

const WEIGHT: Record<Severity, number> = { critical: 8, high: 4, medium: 2, low: 1 }

export const hasRun = (rule: RuleResult) => rule.status === 'pass' || rule.status === 'fail'

export type Priority = { rule: RuleResult; score: number; gain: number }

export const prioritiesOf = (rules: RuleResult[], limit = 4): Priority[] => {
  const familyWeight = new Map<string, number>()
  for (const rule of rules.filter(hasRun))
    familyWeight.set(rule.family, (familyWeight.get(rule.family) ?? 0) + WEIGHT[rule.severity])
  return rules
    .filter((rule) => rule.status === 'fail')
    .map((rule) => {
      const score = rule.score ?? 100
      const total = familyWeight.get(rule.family) ?? WEIGHT[rule.severity]
      return { rule, score, gain: Math.round((WEIGHT[rule.severity] * (100 - score)) / total) }
    })
    .sort((a, b) => b.gain - a.gain || b.rule.count - a.rule.count)
    .slice(0, limit)
}

/** An entry's family scores without some families; a line written by hand may hold none. */
export const without = (scores: FamilyScores | undefined, skipped: string[]): FamilyScores =>
  Object.fromEntries(Object.entries(scores ?? {}).filter(([family]) => !skipped.includes(family)))

export type TrendPoint = {
  entry: HistoryEntry
  /** The overall score the analysis recorded, on whatever families it scored. */
  recorded: number
  /** The mean of the families every analysis shown scored; null when it adds nothing. */
  scoped: number | null
}

/**
 * The history as two lines: the score each analysis recorded, and the same analyses on the
 * families all of them scored. The second is drawn only where it differs: when an analysis scored
 * a family another did not, the recorded scores rise and fall with what was counted, not with
 * the code.
 */
export const trendOf = (history: HistoryEntry[], beta: string[]) => {
  const scored = history.filter(
    (entry): entry is HistoryEntry & { overall: number } => entry.overall !== null,
  )
  const sets = scored.map((entry) => without(entry.families, beta))
  const common = commonFamilies(sets)
  const uneven =
    common.length > 0 &&
    sets.some((set) => Object.values(set).filter((score) => score !== null).length > common.length)
  const scope = uneven ? common : []
  const points: TrendPoint[] = scored.map((entry, index) => ({
    entry,
    recorded: entry.overall,
    scoped: uneven ? meanOn(sets[index] ?? {}, common) : null,
  }))
  return { scope, points }
}

export type StaleKind = 'command' | 'ai' | 'outdated' | 'duplication'

/** The results of one kind kept from an earlier commit, and when the oldest and newest ran. */
export type StaleGroup = { kind: StaleKind; rules: RuleResult[]; oldest: string; newest: string }

const STALE_KINDS: StaleKind[] = ['command', 'duplication', 'ai', 'outdated']

/** The results older than the code, by kind of rule: the score counts them as they were. */
export const staleOf = (rules: RuleResult[]): StaleGroup[] =>
  STALE_KINDS.flatMap((kind) => {
    const own = rules.filter((rule) => rule.kind === kind && rule.stale && rule.ranAt !== null)
    const times = own.flatMap((rule) => (rule.ranAt === null ? [] : [rule.ranAt])).sort()
    const oldest = times[0]
    const newest = times[times.length - 1]
    return oldest && newest ? [{ kind, rules: own, oldest, newest }] : []
  })

/** The findings that name a file no longer in the project, and how many files that is. */
export const goneIn = (rules: RuleResult[]) => {
  const missing = rules.flatMap((rule) => rule.violations.filter((violation) => violation.missing))
  return { findings: missing.length, files: new Set(missing.map((v) => v.file)).size }
}

export type Step = {
  id: 'layers' | 'commands' | 'ai' | 'baseline' | 'ci'
  done: boolean
}

export const stepsOf = (analysis: Analysis): Step[] => {
  const commands = analysis.rules.filter((rule) => isProgramKind(rule.kind))
  const audits = analysis.rules.filter((rule) => rule.kind === 'ai')
  const steps: Step[] = [
    {
      id: 'layers',
      done: analysis.configSource !== 'default' && analysis.config.layers.length > 0,
    },
  ]
  if (commands.length > 0)
    steps.push({ id: 'commands', done: commands.every((rule) => rule.status !== 'not-run') })
  if (audits.length > 0) steps.push({ id: 'ai', done: audits.some(hasRun) })
  steps.push({ id: 'baseline', done: analysis.baseline !== null })
  steps.push({ id: 'ci', done: analysis.ci.length > 0 })
  return steps
}
