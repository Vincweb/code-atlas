import type { FeatureEdge, FeatureNode } from '../../../shared/types'
import { cx } from '../../util/cx'
import { useT } from '../../i18n'
import { Link } from '../Link'
import { Button, SectionTitle } from '../ui'
import { FileLink } from '../viewer'
import { CHIP, TONE, isProblem } from './edges'
import { useGraphWords } from './words'

/** A feature's doc as the panel shows it: its one-line definition and the link to the Docs tab. */
export type NodeDoc = { description: string | null; documented: boolean; to: string }

/** A failing rule with a case in the feature: its name, how many cases, and the way to them. */
export type NodeRule = { id: string; title: string; count: number; to: string }

type Props = {
  feature: FeatureNode
  edges: FeatureEdge[]
  layerName: string | null
  onFocus: (id: string) => void
  onClose: () => void
  /** In a monorepo's whole view, opens the package the node stands for. */
  onOpen?: (id: string) => void
  doc?: NodeDoc
  rules: NodeRule[]
}

/** How many of an ordinary link's imports a line names; a link a rule objects to names them all. */
const SHOWN_IMPORTS = 3

const baseName = (file: string) => file.slice(file.lastIndexOf('/') + 1)

const DocLine = ({ doc }: { doc: NodeDoc }) => {
  const t = useT()
  return (
    <p className="flex flex-col gap-1">
      {doc.description && <span className="leading-relaxed">{doc.description}</span>}
      {!doc.documented && <span className="text-muted italic">{t.docs.noDoc}</span>}
      <Link to={doc.to} className="w-fit text-accent hover:underline">
        {doc.documented ? t.docs.read : t.docs.write} →
      </Link>
    </p>
  )
}

/** One link of the feature: the feature at the other end, and the imports that make it. */
const Dependency = ({
  edge,
  side,
  onFocus,
}: {
  edge: FeatureEdge
  side: 'from' | 'to'
  onFocus: (id: string) => void
}) => {
  const t = useT()
  const flagged = isProblem(edge.class)
  const shown = flagged ? edge.imports : edge.imports.slice(0, SHOWN_IMPORTS)
  return (
    <li className="flex flex-col gap-1 py-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onFocus(edge[side])}
          className="min-w-0 flex-1 text-left font-mono text-[12px] font-semibold break-all hover:underline"
        >
          {edge[side]}
        </button>
        {flagged && (
          <span className={cx('shrink-0 rounded border px-1 text-[11px]', CHIP[TONE[edge.class]])}>
            {t.edgeClass[edge.class]}
          </span>
        )}
        <span className="shrink-0 text-[11px] text-muted tabular-nums">{edge.weight}</span>
      </div>
      <p className="flex flex-wrap gap-x-2.5 gap-y-0.5">
        {shown.map((item, index) => (
          <FileLink
            key={index}
            file={item.file}
            line={item.line}
            label={`${baseName(item.file)}:${item.line}`}
            className="text-[11px]"
          />
        ))}
        {edge.imports.length > shown.length && (
          <span className="text-[11px] text-muted">+{edge.imports.length - shown.length}</span>
        )}
      </p>
    </li>
  )
}

const Dependencies = ({
  title,
  edges,
  side,
  onFocus,
}: {
  title: string
  edges: FeatureEdge[]
  side: 'from' | 'to'
  onFocus: (id: string) => void
}) => {
  const t = useT()
  return (
    <section>
      <SectionTitle>{title}</SectionTitle>
      {edges.length === 0 ? (
        <p className="text-muted">{t.common.none}</p>
      ) : (
        <ul className="divide-y divide-line">
          {edges.map((edge) => (
            <Dependency key={edge[side]} edge={edge} side={side} onFocus={onFocus} />
          ))}
        </ul>
      )}
    </section>
  )
}

/** The failing rules with a case in the feature's files, each a link to its cases. */
const FailingRules = ({ rules }: { rules: NodeRule[] }) => {
  const t = useT()
  const words = useGraphWords()
  return (
    <section>
      <SectionTitle>{words.failingHere}</SectionTitle>
      <ul className="flex flex-col gap-0.5">
        {rules.map((rule) => (
          <li key={rule.id}>
            <Link
              to={rule.to}
              className="-mx-1.5 flex items-center gap-2 rounded-md px-1.5 py-1 hover:bg-hover"
            >
              <span className="min-w-0 flex-1">{rule.title}</span>
              <span className="shrink-0 text-muted">{t.rules.cases(rule.count)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Flagged links first, then the heaviest. */
const byWeight = (a: FeatureEdge, b: FeatureEdge) =>
  Number(isProblem(b.class)) - Number(isProblem(a.class)) || b.weight - a.weight

export const NodePanel = (props: Props) => {
  const { feature, edges, layerName, onFocus, onClose, onOpen, doc, rules } = props
  const t = useT()
  const words = useGraphWords()
  const outgoing = edges.filter((edge) => edge.from === feature.id).sort(byWeight)
  const incoming = edges.filter((edge) => edge.to === feature.id).sort(byWeight)
  const stats: [string, string][] = [
    [words.unitLabel, String(feature.files)],
    [words.sizeLabel, feature.lines.toLocaleString(t.locale)],
    [words.incoming, String(feature.ca)],
    [words.outgoing, String(feature.ce)],
  ]
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="font-mono text-[13px] font-semibold break-all">{feature.id}</h3>
          {!onOpen && <p className="text-muted">{layerName ?? t.common.unlayered}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={words.close}
          title={words.close}
          className="flex size-6 items-center justify-center rounded-md text-muted hover:bg-hover hover:text-text"
        >
          ×
        </button>
      </div>
      {doc && <DocLine doc={doc} />}
      <dl className="grid grid-cols-4 gap-2">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-lg border border-line bg-bg px-2.5 py-1.5">
            <dd className="text-[15px] leading-5 font-bold tabular-nums">{value}</dd>
            <dt className="truncate text-[11px] text-muted">{label}</dt>
          </div>
        ))}
      </dl>
      <p className="text-muted">
        <span className="font-semibold text-text">
          {t.metrics.instability} {feature.instability.toFixed(2)}
        </span>{' '}
        = {words.instabilityHelp}
      </p>
      {onOpen && (
        <Button primary onClick={() => onOpen(feature.id)} className="w-fit">
          {t.packages.open} →
        </Button>
      )}
      {rules.length > 0 && <FailingRules rules={rules} />}
      <Dependencies
        title={words.dependsOn(outgoing.length)}
        edges={outgoing}
        side="to"
        onFocus={onFocus}
      />
      <Dependencies
        title={words.usedBy(incoming.length)}
        edges={incoming}
        side="from"
        onFocus={onFocus}
      />
    </div>
  )
}
