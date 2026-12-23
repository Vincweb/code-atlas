import { comparable, compareScores } from '../../../shared/compare'
import type { Analysis } from '../../../shared/types'
import type { RecentProject } from '../../state/recent'
import { staleOf } from '../overview/model'

/** What the start page keeps of an analysis, to say how a project stood without analysing it. */
export const snapshotOf = (analysis: Analysis): Omit<RecentProject, 'openedAt'> => {
  const { scores, baseline, rules } = analysis
  const compared =
    baseline && compareScores(comparable(scores.families), comparable(baseline.scores.families))
  return {
    root: analysis.root,
    label: analysis.label,
    overall: scores.overall,
    detail: {
      branch: analysis.branch,
      families: scores.families
        .filter((family) => !family.beta)
        .map(({ family, score }) => ({ family, score })),
      rules: rules.length,
      failing: rules.filter((rule) => rule.status === 'fail' || rule.status === 'error').length,
      stale: staleOf(rules).reduce((count, group) => count + group.rules.length, 0),
      sinceBaseline: compared ? compared.diff : null,
    },
  }
}
