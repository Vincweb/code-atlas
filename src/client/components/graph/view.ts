import { isWholeWorkspace } from '../../../shared/scope'
import type { GraphView } from '../../../shared/routes'
import type { Analysis, Graph, RuleResult } from '../../../shared/types'
import { isProblem } from './edges'

export type Mode = 'all' | 'problems'

/** What a graph shows: the feature read, the edges kept, and the weight a plain edge needs. */
export type GraphState = { focus: string | null; mode: Mode; minWeight: number }

/** A graph's state and the way to change it: kept in the URL by one caller, in memory by another. */
export type GraphControl = { state: GraphState; set: (patch: Partial<GraphState>) => void }

const DEFAULT_MIN_WEIGHT = 5
const CROWDED_EDGES = 40

export const maxWeightOf = (graph: Graph) =>
  Math.max(1, ...graph.edges.filter((edge) => !isProblem(edge.class)).map((edge) => edge.weight))

/** A crowded graph starts with its thinnest edges hidden. */
export const defaultMinWeight = (graph: Graph) =>
  graph.edges.length > CROWDED_EDGES ? Math.min(DEFAULT_MIN_WEIGHT, maxWeightOf(graph)) : 1

/**
 * The state a URL asks for, on this graph. A feature the graph does not hold is no selection, and
 * a threshold stays within the weights the graph has: a link survives the code it was made on.
 */
export const stateOf = (graph: Graph, view: GraphView): GraphState => ({
  focus:
    view.node !== null && graph.features.some((feature) => feature.id === view.node)
      ? view.node
      : null,
  mode: view.problems ? 'problems' : 'all',
  minWeight: view.min === null ? defaultMinWeight(graph) : Math.min(view.min, maxWeightOf(graph)),
})

/** The URL of a state: only what differs from what the graph shows by itself. */
export const viewOf = (graph: Graph, state: GraphState): GraphView => ({
  node: state.focus,
  problems: state.mode === 'problems',
  min: state.minWeight === defaultMinWeight(graph) ? null : state.minWeight,
})

/**
 * The node of the graph a file belongs to: its feature, or its package where the graph draws a
 * monorepo's packages.
 */
export const nodeOfFile = (analysis: Analysis, pkg: string | null) => {
  const byPackage = isWholeWorkspace(analysis, pkg)
  const owners = new Map(
    analysis.files.map((file) => [file.path, byPackage ? file.package : file.feature]),
  )
  return (file: string) => owners.get(file) ?? null
}

export type FailingRule = { rule: RuleResult; count: number }

/** The failing rules with a case in a node's files, and how many each has there. */
export const failingIn = (
  rules: RuleResult[],
  nodeOf: (file: string) => string | null,
  id: string,
): FailingRule[] =>
  rules.flatMap((rule) => {
    if (rule.status !== 'fail') return []
    const count = rule.violations.filter(
      (violation) => violation.file !== null && nodeOf(violation.file) === id,
    ).length
    return count > 0 ? [{ rule, count }] : []
  })
