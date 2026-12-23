import type { ResolvedConfig, RuleConfig, RunRuleConfig } from '../../shared/config'
import { packageRules } from '../../shared/packages'
import type {
  Baseline,
  EngineResult,
  Regression,
  RuleResult,
  RunEvent,
  Scores,
} from '../../shared/types'
import { workspaceMembers } from '../engine/workspace'
import { RUN_KINDS, isDbKind, isProgramKind } from '../../shared/config'
import { runAi } from './ai'
import { isNewToBaseline, makeBaseline, regressionsOf } from './baseline'
import { logCheck } from './checkLog'
import { markMissing } from './missing'
import { runCommand } from './command'
import { runDuplication } from './duplication'
import { runOutdated } from './outdated'
import { ownersOf, settle } from './packages'
import type { Owners } from './packages'
import { notRun } from './result'
import { computeScores } from './score'
import type { PackageScores } from './score'
import { evaluateStatic } from './static'
import { createBaseline, readBaseline, readRun, writeRun } from './state'

export { isNewToBaseline, makeBaseline } from './baseline'
export type { PackageScores } from './score'

type Git = { commit: string | null; dirty: boolean; branch?: string | null }

/** The scores of each package, from the rules as that package sees them. */
const scoresByPackage = (rules: RuleResult[], owners: Owners | null): PackageScores[] =>
  (owners?.dirs ?? []).map((dir) => ({ dir, scores: computeScores(packageRules(rules, dir)) }))

/** A run's result as of this analysis: its violations owned by packages, its score recomputed. */
const settleRun = (rule: RuleConfig, result: RuleResult, owners: Owners | null) =>
  settle(rule, result, result.violations, owners)

/** Who owns what in a monorepo, and every static rule's result by id: once per analysis. */
const staticsOf = (
  project: { root: string; config: ResolvedConfig; commit: string | null },
  engine: EngineResult,
) => {
  const owners = ownersOf(engine)
  const results = evaluateStatic(project, engine, owners)
  return { owners, statics: new Map(results.map((result) => [result.id, result])) }
}

/**
 * Whether --check gates on a rule: AI runs disagree between two runs, database rules are beta, and
 * a dependency released upstream must not fail a CI whose code did not change.
 */
const gates = (rule: RuleConfig) =>
  rule.kind !== 'ai' && rule.kind !== 'outdated' && !isDbKind(rule.kind)

/** The rules a baseline counts without running anything: the static ones --check gates on. */
const staticGates = (config: ResolvedConfig, statics: Map<string, RuleResult>) =>
  config.rules.flatMap((rule) =>
    gates(rule) && !isProgramKind(rule.kind) ? [statics.get(rule.id) as RuleResult] : [],
  )

/**
 * The baseline of a project that has none, as `--update-baseline --skip-commands` records it: the
 * static rules' counts and the scores over them, never a stored command run, which may be stale.
 * Null when a file is already there, even one that does not parse.
 */
const firstBaseline = (
  stateDir: string,
  rules: RuleResult[],
  owners: Owners | null,
  git: Git,
): Baseline | null => {
  const baseline = makeBaseline(rules, computeScores(rules), {
    commit: git.commit,
    branch: git.branch ?? null,
    packages: scoresByPackage(rules, owners),
  })
  return createBaseline(stateDir, baseline) ? baseline : null
}

export const evaluate = (opts: {
  root: string
  config: ResolvedConfig
  engine: EngineResult
  stateDir: string
  git: Git
  /** Write the baseline when there is none yet: the page's recorded analysis does, nothing else. */
  seedBaseline?: boolean
}): {
  rules: RuleResult[]
  scores: Scores
  packages: PackageScores[]
  baseline: Baseline | null
} => {
  const { root, config, engine, stateDir, git, seedBaseline = false } = opts
  const { owners, statics } = staticsOf({ root, config, commit: git.commit }, engine)
  const rules = config.rules.map((rule): RuleResult => {
    if (!RUN_KINDS.includes(rule.kind)) return statics.get(rule.id) as RuleResult
    const stored = readRun(stateDir, rule)
    return settleRun(
      rule,
      stored
        ? markMissing(root, { ...stored, stale: stored.commit !== git.commit })
        : notRun(rule as RunRuleConfig),
      owners,
    )
  })
  return {
    rules,
    scores: computeScores(rules),
    packages: scoresByPackage(rules, owners),
    baseline:
      readBaseline(stateDir) ??
      (seedBaseline ? firstBaseline(stateDir, staticGates(config, statics), owners, git) : null),
  }
}

export const runRule = async (opts: {
  root: string
  config: ResolvedConfig
  rule: RunRuleConfig
  stateDir: string
  commit: string | null
  onEvent: (e: RunEvent) => void
  signal?: AbortSignal
}): Promise<RuleResult> => {
  const { root, config, rule, stateDir, commit, onEvent, signal } = opts
  onEvent({ type: 'start', rule: rule.id, kind: rule.kind, at: new Date().toISOString() })
  const base = { commit, onEvent, ...(signal ? { signal } : {}) }
  const result =
    rule.kind === 'command'
      ? await runCommand(root, rule, {
          ...base,
          packages: workspaceMembers(root, config.workspaces, config.tsconfig),
        })
      : rule.kind === 'outdated'
        ? await runOutdated(root, rule, base)
        : rule.kind === 'duplication'
          ? await runDuplication(root, rule, config, base)
          : await runAi(root, rule, config, base)
  // A cancelled run found nothing worth keeping: the previous result stays.
  if (!signal?.aborted) writeRun(stateDir, rule, result)
  onEvent({ type: 'done', result })
  return result
}

type CheckOptions = {
  root: string
  config: ResolvedConfig
  engine: EngineResult
  stateDir: string
  git: Git
  skipCommands: boolean
  /** The run is about to become the baseline: report the counts, not a verdict against the old one. */
  recording?: boolean
  log: (line: string) => void
}

/** The rules --check gates on: the static ones of this analysis, and each program run now. */
const gatedRules = async (
  opts: CheckOptions,
  owners: Owners | null,
  statics: Map<string, RuleResult>,
): Promise<RuleResult[]> => {
  const { root, config, stateDir, git, skipCommands, log } = opts
  const rules: RuleResult[] = []
  for (const rule of config.rules) {
    if (!gates(rule)) continue
    if (rule.kind !== 'command' && rule.kind !== 'duplication') {
      rules.push(statics.get(rule.id) as RuleResult)
      continue
    }
    if (skipCommands) continue
    log(`… ${rule.id} ${rule.kind === 'command' ? rule.run : 'jscpd'}`)
    const result = await runRule({
      root,
      config,
      rule,
      stateDir,
      commit: git.commit,
      onEvent: () => {},
    })
    rules.push(settleRun(rule, result, owners))
  }
  return rules
}

/**
 * Whether a rule that could not be measured fails the check: a command always, duplicated code
 * once a baseline holds it. Before that it is only reported, so a CI without jscpd stays green.
 */
const failsUnmeasured = (rule: RuleResult, baseline: Baseline | null) =>
  rule.status === 'error' &&
  (rule.kind === 'command' || (rule.kind === 'duplication' && !isNewToBaseline(rule, baseline)))

export const runCheck = async (
  opts: CheckOptions,
): Promise<{
  ok: boolean
  rules: RuleResult[]
  scores: Scores
  packages: PackageScores[]
  regressions: Regression[]
  baseline: Baseline | null
}> => {
  const { root, config, engine, stateDir, git, recording = false, log } = opts
  const { owners, statics } = staticsOf({ root, config, commit: git.commit }, engine)
  const rules = await gatedRules(opts, owners, statics)
  const scores = computeScores(rules)
  const packages = scoresByPackage(rules, owners)
  const baseline = readBaseline(stateDir)
  const regressions = regressionsOf(rules, baseline, packages)
  const errored = rules.some((rule) => failsUnmeasured(rule, baseline))
  logCheck({ engine, rules, scores, packages, regressions, baseline, errored, recording }, log)
  return {
    ok: regressions.length === 0 && !errored,
    rules,
    scores,
    packages,
    regressions,
    baseline,
  }
}
