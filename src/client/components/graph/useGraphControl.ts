import { useMemo, useState } from 'react'
import { NO_GRAPH_VIEW } from '../../../shared/routes'
import type { Graph } from '../../../shared/types'
import { graphPath, navigate, useRoute } from '../../state/router'
import { stateOf, viewOf } from './view'
import type { GraphControl, GraphState } from './view'

/** A graph whose state lives in memory: the database's, which shares its page with other views. */
export const useLocalGraph = (graph: Graph): GraphControl => {
  const [state, setState] = useState<GraphState>(() => stateOf(graph, NO_GRAPH_VIEW))
  return { state, set: (patch) => setState((current) => ({ ...current, ...patch })) }
}

/**
 * A graph whose state lives in the URL, so a link shows the same feature and the same filters.
 * Selecting a feature is a step one can go back from; a filter replaces the entry, or dragging
 * the threshold would bury the page under its own history.
 */
export const useUrlGraph = (graph: Graph, root: string): GraphControl => {
  const { graph: view } = useRoute()
  const state = useMemo(() => stateOf(graph, view), [graph, view])
  return {
    state,
    set: (patch) =>
      navigate(graphPath(root, viewOf(graph, { ...state, ...patch })), {
        replace: !('focus' in patch),
      }),
  }
}
