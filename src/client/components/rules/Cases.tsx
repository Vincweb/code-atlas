import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { RuleResult, Violation } from '../../../shared/types'
import { useT } from '../../i18n'
import { NO_GRAPH_VIEW } from '../../../shared/routes'
import { graphPath } from '../../state/router'
import { isExport } from '../../state/snapshot'
import { cx } from '../../util/cx'
import { CodePane } from '../code/CodePane'
import { EditorLink } from '../code/EditorLink'
import { ChevronIcon } from '../icons'
import { Link } from '../Link'
import { TAB_ICONS } from '../nav/tabIcons'
import { casesOf, linesOf, placesOf, rangeOf, sharedWith, splitPath, stepCase } from './model'
import type { Place } from './model'

const KEY_STEP: Record<string, number> = { j: 1, k: -1 }

const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

/**
 * J and K step through the cases, the way they step through a list in an editor. Not while
 * something is typed, not with a modifier held, and not under a dialog: the keys are then its own.
 */
const useCaseKeys = (onStep: (delta: number) => void) => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || typing(event.target)) return
      if (document.querySelector('dialog[open], [role="dialog"], [data-overlay]')) return
      const delta = KEY_STEP[event.key.toLowerCase()]
      if (!delta) return
      event.preventDefault()
      onStep(delta)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onStep])
}

const Kbd = ({ children }: { children: string }) => (
  <kbd className="rounded border border-line bg-bg px-1 font-mono text-[10px] text-muted">
    {children}
  </kbd>
)

const CaseRow = ({
  violation,
  current,
  onPick,
}: {
  violation: Violation
  current: boolean
  onPick: () => void
}) => {
  const t = useT()
  const { dir, name } = splitPath(violation.file ?? '')
  const own = { file: violation.file ?? '', line: violation.line, endLine: violation.endLine }
  return (
    <button
      type="button"
      onClick={onPick}
      aria-current={current ? 'true' : undefined}
      className={cx(
        'flex w-full flex-col gap-px border-b border-line px-3 py-2 text-left last:border-b-0',
        current ? 'bg-hover' : 'hover:bg-hover/60',
      )}
    >
      {violation.file && (
        <span
          className={cx(
            'font-mono text-[12px] font-semibold break-all',
            violation.missing ? 'text-muted line-through' : !current && 'text-accent',
          )}
        >
          {name}
          {violation.line && (
            <span className="font-normal text-muted">
              :{rangeOf(placesOf(violation)[0] ?? own)}
            </span>
          )}
        </span>
      )}
      {dir && <span className="font-mono text-[11px] break-all text-muted">{dir}</span>}
      {violation.missing && <span className="text-[11px] text-muted">{t.rules.gone}</span>}
      {violation.other ? (
        <Twin place={violation.other} lines={linesOf(own)} />
      ) : (
        <span className="mt-0.5 line-clamp-3 break-words">{violation.message}</span>
      )}
    </button>
  )
}

/** Where the same code stands again, under the block in the list of cases. */
const Twin = ({ place, lines }: { place: Place; lines: number }) => {
  const t = useT()
  const { dir, name } = splitPath(place.file)
  return (
    <span className="mt-1 flex flex-col gap-px border-l-2 border-line pl-2">
      <span className="font-mono text-[12px] break-all">
        {name}
        <span className="text-muted">:{rangeOf(place)}</span>
      </span>
      {dir && <span className="font-mono text-[11px] break-all text-muted">{dir}</span>}
      <span className="text-[11px] text-muted">{t.duplication.lines(lines)}</span>
    </span>
  )
}

/** A case without its code, which no file holds or an exported page leaves out: what was found. */
const Finding = ({ violation, text }: { violation: Violation; text: string }) => {
  const t = useT()
  const hint = violation.file ? t.rules.notExported : t.rules.noFile
  return (
    <div className="flex flex-col gap-2 p-4">
      <p className="text-[12px] text-muted">{violation.missing ? t.rules.goneHint : hint}</p>
      <p className="rounded-lg border border-line bg-panel px-3 py-2 leading-relaxed break-words whitespace-pre-wrap">
        {violation.missing ? violation.message : text}
      </p>
    </div>
  )
}

const STEP =
  'flex size-7 items-center justify-center rounded-md text-muted hover:bg-hover hover:text-text disabled:opacity-40'

/** The kinds of rule that speak of features, which the graph draws. */
const GRAPH_KINDS = ['layers', 'mutual', 'siblings', 'no-cycle', 'forbid-import']

/** Findings that name no file at all: a list says everything, there is no code to put beside. */
const Findings = ({ rule }: { rule: RuleResult }) => {
  const t = useT()
  return (
    <section className="rounded-xl border border-line bg-panel">
      <h3 className="border-b border-line px-4 py-2.5 text-[11px] font-semibold tracking-wider text-muted uppercase">
        {t.rules.casesTitle}
      </h3>
      <ul className="divide-y divide-line">
        {rule.violations.map((violation, index) => (
          <li key={index} className="px-4 py-2.5 break-words whitespace-pre-wrap">
            {violation.message}
          </li>
        ))}
      </ul>
      {rule.count > rule.violations.length && (
        <p className="border-t border-line px-4 py-2 text-[12px] text-muted">
          {t.rules.showing(rule.violations.length, rule.count)}
        </p>
      )}
    </section>
  )
}

/**
 * A rule's cases and the code of the one being read, side by side: stepping through them never
 * leaves the rule, where a window over the page had to be closed between two cases.
 */
type Props = {
  rule: RuleResult
  root: string
  /** The node of the graph a file belongs to, for the link that shows a case there. */
  nodeOf: (file: string) => string | null
}

export const Cases = (props: Props) =>
  props.rule.violations.some((violation) => violation.file) ? (
    <Reader {...props} />
  ) : (
    <Findings rule={props.rule} />
  )

const Reader = ({ rule, root, nodeOf }: Props) => {
  const t = useT()
  const cases = useMemo(() => casesOf(rule.violations), [rule.violations])
  const [picked, setPicked] = useState(0)
  const at = Math.min(picked, cases.length - 1)
  const current = cases[at]
  const list = useRef<HTMLDivElement>(null)
  const step = useCallback(
    (delta: number) => setPicked((index) => stepCase(index, delta, cases.length)),
    [cases.length],
  )
  useCaseKeys(step)

  useEffect(() => {
    const box = list.current
    const row = box?.querySelector<HTMLElement>('[aria-current="true"]')
    if (!box || !row) return
    if (row.offsetTop < box.scrollTop) box.scrollTop = row.offsetTop
    const bottom = row.offsetTop + row.offsetHeight
    if (bottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom - box.clientHeight
  }, [at])

  if (!current) return null
  return (
    <section className="flex flex-col overflow-hidden rounded-xl border border-line bg-panel md:flex-row">
      <div className="flex min-w-0 flex-col border-b border-line md:w-60 md:shrink-0 md:border-r md:border-b-0">
        <header className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-line px-3">
          <h3 className="text-[11px] font-semibold tracking-wider text-muted uppercase">
            {t.rules.casesTitle}
          </h3>
          <span className="hidden items-center gap-1 md:flex" title={t.rules.keys}>
            <Kbd>J</Kbd>
            <Kbd>K</Kbd>
          </span>
        </header>
        <div ref={list} className="relative max-h-52 overflow-y-auto md:max-h-[30rem]">
          {cases.map((violation, index) => (
            <CaseRow
              key={index}
              violation={violation}
              current={index === at}
              onPick={() => setPicked(index)}
            />
          ))}
        </div>
        {rule.count > rule.violations.length && (
          <p className="border-t border-line px-3 py-2 text-[12px] text-muted">
            {t.rules.showing(rule.violations.length, rule.count)}
          </p>
        )}
      </div>
      <CasePane
        key={at}
        rule={rule}
        root={root}
        nodeOf={nodeOf}
        current={current}
        shared={current.other ? sharedWith(cases, current) : null}
      >
        <span className="text-[12px] whitespace-nowrap text-muted">
          {t.rules.caseOf(at + 1, cases.length)}
        </span>
        <button
          type="button"
          aria-label={t.rules.previous}
          onClick={() => step(-1)}
          disabled={at === 0}
          className={STEP}
        >
          <ChevronIcon className="size-4 -rotate-90" />
        </button>
        <button
          type="button"
          aria-label={t.rules.next}
          onClick={() => step(1)}
          disabled={at === cases.length - 1}
          className={STEP}
        >
          <ChevronIcon className="size-4 rotate-90" />
        </button>
      </CasePane>
    </section>
  )
}

const SIDE = 'h-7 max-w-full truncate rounded-md border px-2 font-mono text-[12px]'

/** The two places of a duplicated block, as the two files one reads in turn. */
const Sides = ({
  places,
  shown,
  onShow,
}: {
  places: Place[]
  shown: number
  onShow: (index: number) => void
}) => {
  const t = useT()
  return (
    <span
      role="group"
      aria-label={t.duplication.sides}
      className="flex min-w-0 flex-[1_1_10rem] flex-wrap items-center gap-1"
    >
      {places.map((place, index) => (
        <button
          key={index}
          type="button"
          aria-pressed={index === shown}
          title={place.file}
          onClick={() => onShow(index)}
          className={cx(
            SIDE,
            index === shown
              ? 'border-line bg-hover text-text'
              : 'border-transparent text-muted hover:bg-hover hover:text-text',
          )}
        >
          {splitPath(place.file).name}:{rangeOf(place)}
        </button>
      ))}
    </span>
  )
}

/** The way to the graph, on the feature a case is in. */
const GraphLink = ({ root, nodeOf, file }: Omit<Props, 'rule'> & { file: string | null }) => {
  const t = useT()
  const node = file ? nodeOf(file) : null
  return (
    <Link
      to={graphPath(root, { ...NO_GRAPH_VIEW, node })}
      aria-label={t.rules.seeGraph}
      title={t.rules.seeGraph}
      className={STEP}
    >
      {TAB_ICONS.graph}
    </Link>
  )
}

type PaneProps = Props & {
  current: Violation
  /** For a duplicated block, what else links its two files. */
  shared: { blocks: number; lines: number } | null
  /** The steps from a case to the next, shown in the bar. */
  children: React.ReactNode
}

/**
 * The code of the case being read. A duplicated block has two places: the bar names both and
 * shows one at a time, each with its lines marked.
 */
const CasePane = ({ rule, root, nodeOf, current, shared, children }: PaneProps) => {
  const t = useT()
  const places = placesOf(current)
  const [shown, setShown] = useState(0)
  const place = places[shown] ?? places[0]
  const twin = places.length === 2 ? places[1 - shown] : undefined
  const readable = place !== undefined && !(current.missing && shown === 0)
  const note = twin
    ? t.duplication.also(linesOf(place ?? twin), `${twin.file}:${rangeOf(twin)}`)
    : current.message
  return (
    <div className="flex min-w-0 flex-1 flex-col bg-code-bg">
      <div className="flex min-h-10 flex-wrap items-center gap-1.5 border-b border-line bg-panel py-1 pr-2 pl-3">
        {places.length === 2 ? (
          <Sides places={places} shown={shown} onShow={setShown} />
        ) : (
          <span className="min-w-0 flex-[1_1_10rem] truncate font-mono text-[12px]">
            {current.file ?? '—'}
          </span>
        )}
        {children}
        {GRAPH_KINDS.includes(rule.kind) && (
          <GraphLink root={root} nodeOf={nodeOf} file={current.file} />
        )}
        {readable && <EditorLink root={root} file={place.file} line={place.line} />}
      </div>
      {readable && !isExport ? (
        <CodePane
          root={root}
          path={place.file}
          line={place.line}
          endLine={place.endLine}
          note={note}
          tone="bad"
          className="max-h-[30rem]"
        />
      ) : (
        <Finding violation={current} text={note} />
      )}
      {shared && shared.blocks > 1 && (
        <p className="border-t border-line bg-panel px-3 py-2 text-[12px] text-muted">
          {t.duplication.sameFiles(shared.blocks, shared.lines)}
        </p>
      )}
    </div>
  )
}
