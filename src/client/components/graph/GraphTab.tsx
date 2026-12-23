import { useMemo } from 'react'
import { projectPath } from '../../../shared/routes'
import type { Analysis } from '../../../shared/types'
import { useT } from '../../i18n'
import { navigate, scopedPath, usePkg } from '../../state/router'
import { isWholeWorkspace } from '../../../shared/scope'
import { ruleTitle } from '../../util/ruleTitle'
import { FeatureGraph, NoLayersBanner } from './FeatureGraph'
import { useUrlGraph } from './useGraphControl'
import { failingIn, nodeOfFile } from './view'

export const GraphTab = ({ analysis, root }: { analysis: Analysis; root: string }) => {
  const t = useT()
  const pkg = usePkg()
  // A monorepo's whole view draws its packages: each node opens that package's own graph.
  const packagesView = isWholeWorkspace(analysis, pkg)
  const control = useUrlGraph(analysis.graph, root)
  const nodeOf = useMemo(() => nodeOfFile(analysis, pkg), [analysis, pkg])
  const rulesOf = (id: string) =>
    failingIn(analysis.rules, nodeOf, id).map(({ rule, count }) => ({
      id: rule.id,
      title: ruleTitle(rule, analysis.config.rules, t),
      count,
      to: scopedPath(root, 'rules', rule.id),
    }))
  const docOf = (id: string) => {
    const doc = analysis.docs.find((candidate) => candidate.id === id)
    return {
      description: doc?.description ?? null,
      documented: !!doc?.path,
      to: `${scopedPath(root, 'docs')}#${encodeURIComponent(id)}`,
    }
  }
  return (
    <div className="flex flex-col gap-3">
      {packagesView ? (
        <div className="rounded-xl border border-line bg-panel px-4 py-2.5 text-muted">
          {t.graph.packagesBanner}
        </div>
      ) : (
        analysis.graph.layers.length === 0 && (
          <NoLayersBanner
            text={t.graph.noLayersBanner}
            onOpenConfig={() => navigate(projectPath(root, 'config'))}
          />
        )
      )}
      <FeatureGraph
        graph={analysis.graph}
        control={control}
        rulesOf={rulesOf}
        storageKey="code-atlas.graph-panel"
        docOf={docOf}
        {...(packagesView
          ? { onOpen: (id: string) => navigate(projectPath(root, 'graph', null, id)) }
          : {})}
      />
    </div>
  )
}
