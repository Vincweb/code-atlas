import { useMemo, useState } from 'react'
import { isRed } from '../../../shared/graph'
import type { Graph } from '../../../shared/types'
import { useStoredState } from '../../state/stored'
import type { Stored } from '../../state/stored'
import { useT } from '../../i18n'
import { Button } from '../ui'
import { ChevronIcon } from '../icons'
import { useWidth } from '../../util/useWidth'
import { GraphHelp, Legend } from './GraphHelp'
import { GraphSvg } from './GraphSvg'
import { NodePanel } from './NodePanel'
import type { NodeDoc, NodeRule } from './NodePanel'
import { OverviewPanel } from './OverviewPanel'
import { Toolbar } from './Toolbar'
import { drawOrder, isProblem } from './edges'
import { layoutGraph } from './layout'
import { maxWeightOf } from './view'
import type { GraphControl } from './view'
import { GraphWordsContext, useGraphWords } from './words'
import type { GraphWords } from './words'

const MIN_SCALE = 0.7

/** Whether a graph's side panel is open, remembered per graph. */
const storedPanel = (key: string): Stored<boolean> => ({
  key,
  parse: (saved) => saved !== 'closed',
  serialize: (open) => (open ? 'open' : 'closed'),
})

/** The banner a graph without layers shows, with the way to the config. */
export const NoLayersBanner = ({
  text,
  onOpenConfig,
}: {
  text: string
  onOpenConfig: () => void
}) => {
  const t = useT()
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-panel px-4 py-2.5">
      <span className="flex-1 text-muted">{text}</span>
      <Button onClick={onOpenConfig}>{t.graph.openConfig}</Button>
    </div>
  )
}

type Props = {
  graph: Graph
  /** What the graph shows and the way to change it: `useUrlGraph` or `useLocalGraph`. */
  control: GraphControl
  /** Remembers whether the panel is open, per graph. */
  storageKey: string
  showCycles?: boolean
  /** In a monorepo's whole view, opens the package a node stands for. */
  onOpen?: (id: string) => void
  /** What a feature's doc says of it, and the way to it; the database graph has none. */
  docOf?: (id: string) => NodeDoc
  /** The failing rules with a case in a feature's files; the database graph has none. */
  rulesOf?: (id: string) => NodeRule[]
}

type SideProps = Props & { open: boolean; onToggle: (open: boolean) => void }

/** The panel beside the graph: the feature selected, or the graph as a whole. */
const SidePanel = ({ graph, control, showCycles = true, open, onToggle, ...rest }: SideProps) => {
  const words = useGraphWords()
  const focusOn = (id: string | null) => control.set({ focus: id })
  const selected = graph.features.find((feature) => feature.id === control.state.focus)
  if (!open) {
    const redCount = graph.edges.filter((edge) => isRed(edge.class)).length
    return (
      <button
        type="button"
        onClick={() => onToggle(true)}
        title={words.expandPanel}
        aria-label={words.expandPanel}
        className="flex items-center justify-center gap-2 rounded-xl border border-line bg-panel px-3 py-2 text-muted hover:bg-hover hover:text-text lg:sticky lg:top-[4.25rem] lg:w-11 lg:flex-col lg:py-4"
      >
        <ChevronIcon className="size-4 rotate-180" />
        <span className="text-[12px] lg:[writing-mode:vertical-rl]">{words.panel}</span>
        {redCount > 0 && (
          <span className="rounded-full bg-edge-red px-1.5 text-[11px] font-semibold text-white">
            {redCount}
          </span>
        )}
      </button>
    )
  }
  return (
    <aside className="flex flex-col gap-3 rounded-xl border border-line bg-panel p-4 lg:sticky lg:top-[4.25rem] lg:max-h-[calc(100vh-5.25rem)] lg:w-96 lg:shrink-0 lg:overflow-y-auto">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold tracking-wide text-muted uppercase">
          {words.panel}
        </span>
        <button
          type="button"
          onClick={() => onToggle(false)}
          title={words.collapsePanel}
          aria-label={words.collapsePanel}
          className="flex size-7 items-center justify-center rounded-md text-muted hover:bg-hover hover:text-text"
        >
          <ChevronIcon className="size-4" />
        </button>
      </div>
      {selected ? (
        <NodePanel
          feature={selected}
          edges={graph.edges}
          layerName={selected.layer === null ? null : (graph.layers[selected.layer]?.name ?? null)}
          onFocus={focusOn}
          onClose={() => focusOn(null)}
          {...(rest.onOpen ? { onOpen: rest.onOpen } : {})}
          doc={rest.docOf?.(selected.id)}
          rules={rest.rulesOf?.(selected.id) ?? []}
        />
      ) : (
        <OverviewPanel graph={graph} showCycles={showCycles} onFocus={focusOn} />
      )}
    </aside>
  )
}

const Inner = (props: Props) => {
  const { graph, control, storageKey } = props
  const words = useGraphWords()
  const { focus, mode, minWeight } = control.state
  const [hover, setHover] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [help, setHelp] = useState(false)
  const [panelOpen, setPanelOpen] = useStoredState(storedPanel(storageKey))
  const [frame, width] = useWidth()

  const layout = useMemo(() => layoutGraph(graph, width), [graph, width])
  const scale = width ? Math.min(1, Math.max(MIN_SCALE, width / layout.width)) : 1
  const maxWeight = useMemo(() => maxWeightOf(graph), [graph])

  const edges = useMemo(
    () =>
      graph.edges
        .filter((edge) =>
          isProblem(edge.class) ? true : mode === 'all' && edge.weight >= minWeight,
        )
        .sort((a, b) => drawOrder(a.class, b.class)),
    [graph, mode, minWeight],
  )

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return null
    return new Set(
      graph.features.filter((f) => f.id.toLowerCase().includes(needle)).map((f) => f.id),
    )
  }, [graph, query])

  const focusOn = (id: string | null) => {
    control.set({ focus: id })
    if (id !== null) setPanelOpen(true)
  }

  return (
    <div className="flex flex-col gap-3">
      <Toolbar
        control={control}
        maxWeight={maxWeight}
        query={query}
        onQuery={setQuery}
        matched={matches ? matches.size : null}
        onPick={() => matches?.size && focusOn([...matches][0] ?? null)}
        help={help}
        onHelp={() => setHelp((open) => !open)}
      />

      {help && <GraphHelp byDepth={layout.byDepth} />}
      <Legend />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
        <div
          ref={frame}
          className="min-w-0 flex-1 overflow-x-auto rounded-xl border border-line bg-panel"
        >
          {graph.features.length === 0 ? (
            <p className="p-4 text-muted">{words.empty}</p>
          ) : (
            <GraphSvg
              graph={graph}
              layout={layout}
              edges={edges}
              focus={focus}
              hover={hover}
              matches={matches}
              scale={scale}
              onFocus={focusOn}
              onHover={setHover}
            />
          )}
        </div>
        <SidePanel {...props} open={panelOpen} onToggle={setPanelOpen} />
      </div>
    </div>
  )
}

/**
 * A feature graph with its toolbar, legend and details panel. The import graph and the database
 * graph share it; `words` swaps the nouns ("files" or "tables", "imports" or "foreign keys").
 */
export const FeatureGraph = ({ words, ...props }: Props & { words?: Partial<GraphWords> }) => (
  <GraphWordsContext value={words ?? null}>
    <Inner {...props} />
  </GraphWordsContext>
)
