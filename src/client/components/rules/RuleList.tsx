import type { RuleResult } from '../../../shared/types'
import { useT } from '../../i18n'
import { scopedPath } from '../../state/router'
import { cx } from '../../util/cx'
import { BAND_TEXT, bandOf } from '../../util/score'
import { Link } from '../Link'
import { Badge, Spinner } from '../ui'
import { FILTERS } from './model'
import type { RuleGroup, StatusFilter } from './model'
import { StatusDot } from './parts'

type RowProps = {
  rule: RuleResult
  title: string
  to: string
  /** The rule read beside the list: `wide` when only a wide window shows it there. */
  current: 'always' | 'wide' | null
  busy: boolean
}

const CURRENT = {
  always: 'border-accent/50 bg-accent/10 font-semibold',
  wide: 'border-transparent font-medium hover:bg-hover lg:border-accent/50 lg:bg-accent/10 lg:font-semibold',
}

const Row = ({ rule, title, to, current, busy }: RowProps) => {
  const t = useT()
  const ran = rule.status === 'pass' || rule.status === 'fail'
  return (
    <Link
      to={to}
      aria-current={current === 'always' ? 'true' : undefined}
      className={cx(
        'flex items-center gap-2.5 rounded-lg border px-2.5 py-2',
        current ? CURRENT[current] : 'border-transparent font-medium hover:bg-hover',
      )}
    >
      {busy ? <Spinner /> : <StatusDot rule={rule} />}
      <span className="min-w-0 flex-1">
        <span className="block leading-snug">{title}</span>
        <span className="block font-mono text-[11px] text-muted">{rule.id}</span>
      </span>
      {ran && rule.count > 0 && (
        <span className="text-[12px] whitespace-nowrap text-muted">
          {t.rules.cases(rule.count)}
        </span>
      )}
      <span className={cx('w-7 text-right font-bold tabular-nums', BAND_TEXT[bandOf(rule.score)])}>
        {ran ? rule.score : '–'}
      </span>
    </Link>
  )
}

type Props = {
  root: string
  groups: RuleGroup[]
  titles: Map<string, string>
  counts: Record<StatusFilter, number>
  status: StatusFilter
  onStatus: (status: StatusFilter) => void
  /** The rule whose detail shows beside the list. */
  selected: string | undefined
  /** The URL names that rule: it is read on any window, not only beside the list on a wide one. */
  linked: boolean
  /** The rules running or waiting to. */
  busy: (id: string) => boolean
  className?: string
  children?: React.ReactNode
}

/** The rules, filtered by their state and grouped by family; a line opens its rule beside. */
export const RuleList = (props: Props) => {
  const { root, groups, titles, counts, status, onStatus, selected, busy } = props
  const mark = props.linked ? 'always' : 'wide'
  const t = useT()
  return (
    <nav aria-label={t.tabs.rules} className={cx('flex-col gap-3', props.className)}>
      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => onStatus(value)}
            aria-pressed={status === value}
            className={cx(
              'inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[12px] font-semibold',
              status === value
                ? 'border-accent/50 bg-accent/10 text-accent'
                : 'border-line text-muted hover:bg-hover hover:text-text',
            )}
          >
            {t.rules.filters[value]}
            <span className="font-medium">{counts[value]}</span>
          </button>
        ))}
      </div>
      {groups.length === 0 && (
        <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-muted">
          {t.rules.none}
        </p>
      )}
      {groups.map(({ family, rules }) => (
        <section key={family.family} className="flex flex-col gap-0.5">
          <header className="flex items-center justify-between gap-2 px-2.5 py-1">
            <h2 className="flex items-center gap-2 text-[11px] font-semibold tracking-wider text-muted uppercase">
              {t.families[family.family] ?? family.family}
              {family.beta && (
                <Badge className="border-accent/40 text-[10px] text-accent">
                  {t.database.beta}
                </Badge>
              )}
            </h2>
            <span
              className={cx('text-[12px] font-bold tabular-nums', BAND_TEXT[bandOf(family.score)])}
            >
              {family.score ?? '–'}
            </span>
          </header>
          {rules.map((rule) => (
            <Row
              key={rule.id}
              rule={rule}
              title={titles.get(rule.id) ?? rule.title}
              to={scopedPath(root, 'rules', rule.id)}
              current={rule.id === selected ? mark : null}
              busy={busy(rule.id)}
            />
          ))}
        </section>
      ))}
      {props.children}
    </nav>
  )
}
