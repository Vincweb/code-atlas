import { isProgramKind } from '../../shared/config'
import type { CheckVerdict } from '../../shared/report'
import { analyzeEngine } from '../engine'
import { gitState } from '../project/git'
import { projectContext } from '../project'
import type { Overrides } from '../project'
import { checkReport } from '../report'
import { runCheck } from '../rules'

/**
 * What `--check --skip-commands` would answer now, for the page. It runs no command and writes
 * nothing: asking twice must not add a point to the history, nor move the baseline.
 */
export const checkVerdict = async (root: string, overrides: Overrides): Promise<CheckVerdict> => {
  const { config, stateDir } = projectContext(root, overrides)
  const engine = analyzeEngine(root, config)
  const git = gitState(root)
  const result = await runCheck({
    root,
    config,
    engine,
    stateDir,
    git,
    skipCommands: true,
    log: () => {},
  })
  const report = checkReport({ root, engine, git, recording: false, result })
  return {
    ok: report.ok,
    at: report.at,
    commit: report.commit,
    dirty: report.dirty,
    regressions: report.regressions,
    newRules: report.newRules,
    baseline: report.baseline,
    overall: report.scores.overall,
    skipped: config.rules.filter((rule) => isProgramKind(rule.kind)).map((rule) => rule.id),
  }
}
