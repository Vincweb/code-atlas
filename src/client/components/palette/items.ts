import { TABS } from '../../../shared/routes'
import type { Tab } from '../../../shared/routes'
import type { Analysis, FeatureNode, RuleResult } from '../../../shared/types'
import type { Strings } from '../../i18n'
import { ruleTitle } from '../../util/ruleTitle'
import { failingIn } from '../graph/view'
import type { Action, Item } from './model'

/** Where the results lead: the caller knows the project and the package in view. */
export type Paths = {
  page: (tab: Tab) => string
  rule: (id: string) => string
  node: (id: string) => string
  /** The node of the graph a file belongs to. */
  nodeOf: (file: string) => string | null
}

const ACTIONS: Action[] = ['reanalyse', 'check', 'projects']

const ruleState = (rule: RuleResult, t: Strings) => {
  if (rule.status === 'fail') return t.rules.cases(rule.count)
  return rule.status === 'pass' ? t.palette.passes : t.palette.notRun
}

/** How many cases of failing rules each file holds. */
const casesByFile = (rules: RuleResult[]) => {
  const counts = new Map<string, number>()
  for (const rule of rules) {
    if (rule.status !== 'fail') continue
    for (const { file } of rule.violations)
      if (file !== null) counts.set(file, (counts.get(file) ?? 0) + 1)
  }
  return counts
}

const actionWords = (action: Action, t: Strings): [string, string] => {
  if (action === 'reanalyse') return [t.project.reanalyse, t.palette.actions.reanalyseHint]
  if (action === 'check') return [t.palette.actions.check, t.palette.actions.checkHint]
  return [t.palette.actions.projects, t.palette.actions.projectsHint]
}

/** Everything the search can find in an analysis, and the three things it can do. */
export const paletteItems = (analysis: Analysis, t: Strings, paths: Paths): Item[] => {
  const cases = casesByFile(analysis.rules)
  const layerOf = (layer: number | null) =>
    layer === null ? t.common.unlayered : (analysis.graph.layers[layer]?.name ?? '')
  const featureDetail = (feature: FeatureNode) => {
    const failing = failingIn(analysis.rules, paths.nodeOf, feature.id).length
    return [
      layerOf(feature.layer),
      t.graph.files(feature.files),
      failing > 0 ? t.palette.failing(failing) : '',
    ]
      .filter(Boolean)
      .join(' · ')
  }
  return [
    ...analysis.graph.features.map((feature): Item => ({
      id: `feature:${feature.id}`,
      group: 'features',
      title: feature.id,
      detail: featureDetail(feature),
      mono: true,
      target: { kind: 'page', to: paths.node(feature.id) },
    })),
    ...analysis.files.map((file): Item => {
      const count = cases.get(file.path) ?? 0
      return {
        id: `file:${file.path}`,
        group: 'files',
        title: file.path,
        detail: `${t.palette.lines(file.lines)}${count ? ` · ${t.rules.violations(count)}` : ''}`,
        mono: true,
        target: { kind: 'file', path: file.path },
      }
    }),
    ...analysis.rules.map((rule): Item => ({
      id: `rule:${rule.id}`,
      group: 'rules',
      title: ruleTitle(rule, analysis.config.rules, t),
      detail: `${rule.id} · ${ruleState(rule, t)}`,
      mono: false,
      keywords: rule.id,
      target: { kind: 'page', to: paths.rule(rule.id) },
    })),
    ...TABS.map((tab): Item => ({
      id: `page:${tab}`,
      group: 'pages',
      tab,
      title: t.tabs[tab],
      detail: '',
      mono: false,
      target: { kind: 'page', to: paths.page(tab) },
    })),
    ...ACTIONS.map((action): Item => {
      const [title, detail] = actionWords(action, t)
      return {
        id: `action:${action}`,
        group: 'actions',
        title,
        detail,
        mono: false,
        // « check » finds the action whatever the language: its line names the flag.
        keywords: detail,
        target: { kind: 'action', action },
      }
    }),
  ]
}
