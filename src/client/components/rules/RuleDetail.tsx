import { useMemo } from 'react'
import { RUN_KINDS } from '../../../shared/config'
import type { Analysis, RuleResult } from '../../../shared/types'
import { useT } from '../../i18n'
import { usePkg } from '../../state/router'
import { hasOutput } from '../../state/runs'
import type { RunState } from '../../state/runs'
import { isExport } from '../../state/snapshot'
import { fixPrompt } from '../../util/claudePrompt'
import { cx } from '../../util/cx'
import { SeverityBadge, StaleBadge } from '../badges'
import { ClaudeActions } from '../ClaudeActions'
import { EqualIcon } from '../icons'
import { nodeOfFile } from '../graph/view'
import { Button } from '../ui'
import { Cases } from './Cases'
import { blockLines, fileCount, sinceBaseline } from './model'
import { ByPackage, RuleFacts, ScoreBox } from './parts'
import { RunPanel } from './RunPanel'

type Props = {
  analysis: Analysis
  root: string
  rule: RuleResult
  title: string
  state: RunState | undefined
  onRun: () => void
  onCancel: () => void
}

/** How many cases, in how many files, and whether that is more or fewer than the baseline holds. */
const Tally = ({ analysis, rule }: Pick<Props, 'analysis' | 'rule'>) => {
  const t = useT()
  const diff = sinceBaseline(rule, analysis.baseline)
  const gone = rule.violations.filter((violation) => violation.missing)
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-muted">
      {rule.count > 0 && (
        <span>
          {rule.kind === 'duplication'
            ? t.duplication.tally(rule.count, blockLines(rule))
            : t.rules.tally(rule.count, fileCount(rule.violations))}
        </span>
      )}
      {gone.length > 0 && <span>{t.rules.goneCount(gone.length, fileCount(gone))}</span>}
      {diff === null && <span>{t.rules.offBaseline}</span>}
      {diff === 0 && (
        <span className="inline-flex items-center gap-1.5">
          <EqualIcon className="size-3.5" />
          {t.rules.sameAsBaseline}
        </span>
      )}
      {!!diff && (
        <span className={cx('font-medium', diff > 0 ? 'text-bad' : 'text-good')}>
          {t.rules.sinceBaseline(diff)}
        </span>
      )}
    </span>
  )
}

/** What the rule means, why it matters and how to fix it. */
const Lesson = ({ rule }: { rule: RuleResult }) => {
  const t = useT()
  const lesson = t.learn.kinds[rule.kind]
  if (!lesson) return null
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-x-6 gap-y-3 rounded-xl border border-line bg-panel px-4 py-3.5 leading-relaxed">
      {(['what', 'why', 'fix'] as const).map((key) => (
        <div key={key}>
          <dt className="font-semibold text-muted">{t.learn[key]}</dt>
          <dd className="mt-1 text-pretty">{lesson[key]}</dd>
        </div>
      ))}
    </dl>
  )
}

/** What stands where the cases would: the rule passes, or it has no result to show yet. */
const Quiet = ({ rule }: { rule: RuleResult }) => {
  const t = useT()
  if (rule.status === 'pass')
    return (
      <p className="rounded-xl border border-good-line bg-good-bg px-4 py-3 text-good">
        {t.rules.passing}
      </p>
    )
  if (rule.status === 'not-run')
    return (
      <p className="rounded-xl border border-dashed border-line px-4 py-3 text-muted">
        {t.rules.notRunYet}
      </p>
    )
  return null
}

/** One rule, whole: what it found, what it means, and each case with its code. */
export const RuleDetail = ({ analysis, root, rule, title, state, onRun, onCancel }: Props) => {
  const t = useT()
  const ran = rule.status === 'pass' || rule.status === 'fail'
  const fixable = rule.status === 'fail' && rule.violations.length > 0
  const pkg = usePkg()
  const nodeOf = useMemo(() => nodeOfFile(analysis, pkg), [analysis, pkg])
  return (
    <article className="flex min-w-0 flex-col gap-4">
      <header className="flex flex-wrap items-start gap-x-4 gap-y-3">
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[18px] leading-snug font-bold">{title}</h2>
            <SeverityBadge severity={rule.severity} />
            {rule.stale && <StaleBadge result={rule} />}
          </div>
          <RuleFacts analysis={analysis} rule={rule} />
          {ran && <Tally analysis={analysis} rule={rule} />}
        </div>
        <div className="flex flex-wrap items-start gap-2">
          <ScoreBox score={ran ? rule.score : null} />
          {!isExport && RUN_KINDS.includes(rule.kind) && (
            <Button onClick={onRun} disabled={state?.running} className="h-8">
              {t.rules.run}
            </Button>
          )}
          {fixable && (
            <ClaudeActions
              prompt={fixPrompt(analysis, rule, title, t)}
              cwd={analysis.root}
              primary
              compact
            />
          )}
        </div>
      </header>
      {hasOutput(state) && <RunPanel state={state} onCancel={onCancel} />}
      {rule.error && (
        <p className="rounded-lg border border-bad-line bg-bad-bg px-3 py-2 break-words whitespace-pre-wrap text-bad">
          {rule.error}
        </p>
      )}
      <Lesson rule={rule} />
      {rule.packages && <ByPackage analysis={analysis} rule={rule} />}
      {rule.violations.length > 0 ? (
        <Cases rule={rule} root={root} nodeOf={nodeOf} />
      ) : (
        <Quiet rule={rule} />
      )}
    </article>
  )
}
