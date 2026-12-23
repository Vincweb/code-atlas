import { RUN_KINDS } from '../../../shared/config'
import { projectPath } from '../../../shared/routes'
import type { Analysis, RuleResult } from '../../../shared/types'
import { useT } from '../../i18n'
import { useRoute } from '../../state/router'
import { cx } from '../../util/cx'
import { relativeTime } from '../../util/format'
import { ruleSetting } from '../../util/ruleSetting'
import { BAND_BOX, BAND_TEXT, bandOf } from '../../util/score'
import type { Band } from '../../util/score'
import { Link } from '../Link'

const DOT: Record<Band, string> = {
  good: 'bg-good',
  warn: 'bg-warn',
  bad: 'bg-bad',
  none: 'border border-muted',
}

/** A rule's state as a dot: its score's colour, hollow while it has no result. */
export const StatusDot = ({ rule }: { rule: RuleResult }) => (
  <span
    className={cx(
      'size-2 shrink-0 rounded-full',
      rule.status === 'error' ? DOT.bad : DOT[bandOf(rule.score)],
    )}
  />
)

export const ScoreBox = ({ score }: { score: number | null }) => {
  const band = bandOf(score)
  return (
    <span
      className={cx(
        'flex h-8 min-w-10 shrink-0 items-center justify-center rounded-lg border px-1.5 text-[15px] font-bold tabular-nums',
        BAND_BOX[band],
        BAND_TEXT[band],
      )}
    >
      {score ?? '–'}
    </span>
  )
}

/** The line under the title: the id, the kind, the rule's setting, and when it last ran. */
export const RuleFacts = ({ analysis, rule }: { analysis: Analysis; rule: RuleResult }) => {
  const t = useT()
  const configured = analysis.config.rules.find((candidate) => candidate.id === rule.id)
  const setting = configured ? ruleSetting(configured, analysis.config, t) : null
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-[12px] text-muted">
      <code className="font-mono">{rule.id}</code>
      <span>{t.configHelp.kinds[rule.kind] ?? rule.kind}</span>
      {setting && <span className="max-w-md truncate font-mono">{setting}</span>}
      {RUN_KINDS.includes(rule.kind) && (
        <span>
          {rule.ranAt ? t.rules.lastRun(relativeTime(rule.ranAt, t.locale)) : t.rules.never}
        </span>
      )}
    </span>
  )
}

/** In a monorepo's whole view, how many violations each package has, each a link to its own. */
export const ByPackage = ({ analysis, rule }: { analysis: Analysis; rule: RuleResult }) => {
  const t = useT()
  const { root } = useRoute()
  const counts = Object.entries(rule.packages ?? {})
    .filter(([, count]) => count > 0)
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b))
  if (!counts.length && !rule.unattributed) return null
  const nameOf = (dir: string) =>
    analysis.workspace?.packages.find((pkg) => pkg.dir === dir)?.name ?? dir
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[12px] font-semibold text-muted">{t.packages.breakdown}</span>
      <div className="flex flex-wrap gap-1.5">
        {counts.map(([dir, count]) => (
          <Link
            key={dir}
            to={projectPath(root, 'rules', rule.id, dir)}
            className="rounded border border-line bg-bg px-1.5 font-mono text-[11px] hover:bg-hover"
          >
            {nameOf(dir)} · {count}
          </Link>
        ))}
      </div>
      {!!rule.unattributed && (
        <span className="text-[12px] text-muted">{t.packages.elsewhere(rule.unattributed)}</span>
      )}
    </div>
  )
}
