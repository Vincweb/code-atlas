import { isRed } from '../../../shared/graph'
import type { Tab } from '../../../shared/routes'
import type { Analysis } from '../../../shared/types'

export type NavGroup = { id: 'understand' | 'fix' | null; tabs: Tab[] }

/** The project's pages, grouped by what one comes for. Config sits apart, at the foot. */
export const NAV_GROUPS: NavGroup[] = [
  { id: null, tabs: ['overview'] },
  { id: 'understand', tabs: ['graph', 'docs', 'metrics', 'database'] },
  { id: 'fix', tabs: ['rules', 'audits', 'security'] },
]

/** What a page says beside its name: the score, a count, or a dot that asks for attention. */
export type NavBadge =
  | { kind: 'score'; value: number }
  | { kind: 'count'; value: number; tone: 'bad' | 'neutral' }
  | { kind: 'dot' }

/** A count, hidden at zero. */
const count = (value: number, tone: 'bad' | 'neutral'): NavBadge | null =>
  value ? { kind: 'count', value, tone } : null

const BADGES: Partial<Record<Tab, (analysis: Analysis) => NavBadge | null>> = {
  overview: ({ scores }) =>
    scores.overall === null ? null : { kind: 'score', value: scores.overall },
  graph: ({ graph }) => count(graph.edges.filter((edge) => isRed(edge.class)).length, 'bad'),
  docs: ({ docs, graph }) => {
    const documented = new Set(docs.filter((doc) => doc.path).map((doc) => doc.id))
    return count(graph.features.filter((feature) => !documented.has(feature.id)).length, 'neutral')
  },
  rules: ({ rules }) =>
    count(rules.filter((rule) => rule.status === 'fail' || rule.status === 'error').length, 'bad'),
  audits: ({ audits }) => count(audits.items.length, 'neutral'),
  database: ({ database }) =>
    database ? count(database.graph.edges.filter((edge) => isRed(edge.class)).length, 'bad') : null,
  config: ({ configSource }) => (configSource === 'default' ? { kind: 'dot' } : null),
}

export const navBadge = (tab: Tab, analysis: Analysis | undefined): NavBadge | null =>
  analysis ? (BADGES[tab]?.(analysis) ?? null) : null
