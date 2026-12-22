import { useState } from 'react'
import type { RuleConfig } from '../../../shared/config'
import type { Analysis, Baseline, FamilyScore, RuleResult } from '../../../shared/types'
import { cx } from '../../util/cx'
import { useT } from '../../i18n'
import { BAND_BOX, BAND_TEXT, bandOf, diffText } from '../../util/score'
import type { Band } from '../../util/score'
import { Link } from '../Link'
import { Badge, Button, Spinner } from '../ui'
import { useRunner } from '../../state/runs'
import { ruleTitle } from '../../util/ruleTitle'
import { shortAge } from '../../util/format'
import { hasRun } from './model'
import { scopedPath } from '../../state/router'

const BAR: Record<Band, string> = {
  good: 'bg-good',
  warn: 'bg-warn',
  bad: 'bg-bad',
  none: 'bg-line',
}

const RuleBar = ({ rule, title, root }: { rule: RuleResult; title: string; root: string }) => {
  const t = useT()
  const score = hasRun(rule) ? rule.score : null
  const band = bandOf(score)
  // A result kept from an earlier commit shows how old it is, next to the score it still gives.
  const age = rule.stale && rule.ranAt ? shortAge(rule.ranAt, t.locale) : null
  return (
    <li>
      <Link
        to={scopedPath(root, 'rules', rule.id)}
        className="grid grid-cols-[minmax(0,1fr)_5rem_2rem] items-center gap-2 rounded px-1 py-0.5 hover:bg-hover"
      >
        <span className="flex min-w-0 items-baseline gap-1.5 text-[12px]">
          <span className="truncate" title={title}>
            {title}
          </span>
          {age && (
            <span className="shrink-0 text-[11px] text-warn tabular-nums" title={t.rules.stale}>
              {age}
            </span>
          )}
        </span>
        <span className="h-1.5 overflow-hidden rounded-full bg-line">
          <span className={cx('block h-full', BAR[band])} style={{ width: `${score ?? 0}%` }} />
        </span>
        <span className={cx('text-right text-[12px] tabular-nums', BAND_TEXT[band])}>
          {score ?? '–'}
        </span>
      </Link>
    </li>
  )
}

/** How many rules a card lists before the rest fold behind a toggle. */
const SHOWN = 6

/** Worst score first, rules not run yet last; equal scores keep their order. */
const worstFirst = (rules: RuleResult[]): RuleResult[] =>
  [...rules].sort((a, b) => {
    const sa = hasRun(a) ? a.score : null
    const sb = hasRun(b) ? b.score : null
    if (sa === sb) return 0
    if (sa === null) return 1
    if (sb === null) return -1
    return sa - sb
  })

/**
 * Runs the tooling commands that never ran or ran on another commit, through the same queue as
 * the Rules tab; the card re-reads its scores when they end.
 */
const RunCommands = ({ rules, root }: { rules: RuleResult[]; root: string }) => {
  const t = useT()
  const runner = useRunner(root)
  const commands = rules.filter((rule) => rule.kind === 'command')
  const neverRan = commands.filter((rule) => rule.status === 'not-run')
  const stale = commands.filter((rule) => rule.stale && rule.status !== 'not-run')
  const due = [...neverRan, ...stale]
  const running = commands.some((rule) => runner.queue.includes(rule.id))
  if (!due.length && !running) return null
  return (
    <Button
      className="flex items-center gap-2 self-start text-[12px]"
      disabled={running}
      onClick={() => runner.runAll(due.map((rule) => rule.id))}
    >
      {running && <Spinner />}
      {running
        ? t.learn.commandsRunning
        : neverRan.length
          ? t.learn.runCommands
          : t.learn.rerunCommands(stale.length)}
    </Button>
  )
}

/** The rules, worst first, folded after the first few. */
const RuleList = ({
  rules,
  configs,
  root,
}: {
  rules: RuleResult[]
  configs: RuleConfig[]
  root: string
}) => {
  const t = useT()
  const [open, setOpen] = useState(false)
  const sorted = worstFirst(rules)
  const hidden = sorted.length - SHOWN
  const shown = open || hidden <= 0 ? sorted : sorted.slice(0, SHOWN)
  return (
    <div className="flex flex-col">
      <ul className="flex flex-col">
        {shown.map((rule) => (
          <RuleBar key={rule.id} rule={rule} title={ruleTitle(rule, configs, t)} root={root} />
        ))}
      </ul>
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="mt-1 self-start rounded px-1 py-0.5 text-[12px] text-muted hover:bg-hover hover:text-text"
        >
          {open ? t.learn.fewerRules : t.learn.moreRules(hidden)}
        </button>
      )}
    </div>
  )
}

/** The family's move since the baseline, or that the baseline never scored it, and the way to its rules. */
const CardFooter = ({ diff, off, root }: { diff: number | null; off: boolean; root: string }) => {
  const t = useT()
  return (
    <footer className="mt-auto flex items-center justify-between gap-3 text-[12px]">
      <span className={diff === null ? 'text-muted' : diffText(diff)}>
        {diff !== null ? t.learn.sinceBaseline(diff) : off ? t.learn.offBaseline : ''}
      </span>
      <Link
        to={scopedPath(root, 'rules')}
        className="shrink-0 whitespace-nowrap text-accent hover:underline"
      >
        {t.learn.seeRules} →
      </Link>
    </footer>
  )
}

const FamilyCard = ({
  family,
  rules,
  configs,
  before,
  root,
}: {
  family: FamilyScore
  rules: RuleResult[]
  configs: RuleConfig[]
  /** The family's score in the baseline: null when it holds none, undefined without a baseline. */
  before: number | null | undefined
  root: string
}) => {
  const t = useT()
  const band = bandOf(family.score)
  const idle =
    family.family === 'tooling' || family.family === 'ai'
      ? t.learn.familyIdle[family.family]
      : t.learn.familyIdle.other
  const diff = family.score !== null && typeof before === 'number' ? family.score - before : null
  const off = family.score !== null && before === null

  return (
    <article className="flex flex-col gap-3 rounded-xl border border-line bg-panel p-4">
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-2 text-[15px] font-semibold">
            {t.families[family.family] ?? family.family}
            {family.beta && (
              <Badge className="border-accent/40 text-[10px] tracking-wide text-accent uppercase">
                {t.database.beta}
              </Badge>
            )}
          </h3>
          <p className="text-[12px] leading-relaxed text-muted">
            {t.learn.familyText[family.family] ?? ''}
          </p>
        </div>
        <span
          className={cx(
            'flex size-12 shrink-0 items-center justify-center rounded-xl border text-[18px] font-semibold tabular-nums',
            BAND_BOX[band],
            BAND_TEXT[band],
          )}
        >
          {family.score ?? '–'}
        </span>
      </header>
      {family.score === null ? (
        <p className="rounded-lg border border-dashed border-line px-3 py-2 text-[12px] text-muted">
          {idle}
        </p>
      ) : (
        <RuleList rules={rules} configs={configs} root={root} />
      )}
      {family.family === 'tooling' && <RunCommands rules={rules} root={root} />}
      <CardFooter diff={diff} off={off} root={root} />
    </article>
  )
}

/** A family's score in the baseline: null when the baseline holds none, undefined without one. */
const baselineScore = (baseline: Baseline | null, family: string) =>
  baseline
    ? (baseline.scores.families.find((candidate) => candidate.family === family)?.score ?? null)
    : undefined

export const Families = ({ analysis, root }: { analysis: Analysis; root: string }) => {
  const t = useT()
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[16px] font-semibold tracking-tight">{t.learn.familiesTitle}</h2>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-3">
        {analysis.scores.families.map((family) => (
          <FamilyCard
            key={family.family}
            family={family}
            root={root}
            rules={analysis.rules.filter((rule) => rule.family === family.family)}
            configs={analysis.config.rules}
            before={baselineScore(analysis.baseline, family.family)}
          />
        ))}
      </div>
    </section>
  )
}
