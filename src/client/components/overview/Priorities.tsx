import type { Analysis } from '../../../shared/types'
import { useT } from '../../i18n'
import { scopedPath } from '../../state/router'
import { cx } from '../../util/cx'
import { ruleTitle } from '../../util/ruleTitle'
import { SeverityBadge } from '../badges'
import { ChevronIcon } from '../icons'
import { Link } from '../Link'
import { prioritiesOf } from './model'

const HEAD = 'px-3.5 py-2 text-[11px] font-semibold tracking-wider text-muted uppercase'
const CELL = 'px-3.5 py-2.5 align-middle'

/**
 * The failing rules that weigh most on the score, as a table: one line a rule, with what fixing
 * it brings. What the rule means and how to fix it wait on its own page, one click away.
 */
export const Priorities = ({ analysis, root }: { analysis: Analysis; root: string }) => {
  const t = useT()
  const head = t.learn.priorityHead
  const priorities = prioritiesOf(analysis.rules)
  return (
    <section className="flex min-w-0 flex-[3_1_560px] flex-col gap-2.5">
      <div className="flex flex-wrap items-baseline gap-x-2.5">
        <h2 className="text-[14px] font-semibold">{t.learn.prioritiesTitle}</h2>
        <span className="text-muted">{t.learn.prioritiesText}</span>
      </div>
      {priorities.length === 0 ? (
        <p className="rounded-xl border border-good-line bg-good-bg px-4 py-3 text-good">
          {t.learn.noPriorities}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line bg-panel">
          <table className="w-full min-w-[540px] text-left">
            <thead>
              <tr className="border-b border-line">
                <th className={HEAD}>{head.rule}</th>
                <th className={HEAD}>{head.severity}</th>
                <th className={`${HEAD} text-right`}>{head.cases}</th>
                <th className={HEAD}>{head.gain}</th>
                <th className={`${HEAD} text-right`}>{head.action}</th>
              </tr>
            </thead>
            <tbody>
              {priorities.map(({ rule, gain }) => (
                <tr key={rule.id} className="border-b border-line last:border-b-0">
                  <td className={CELL}>
                    <Link
                      to={scopedPath(root, 'rules', rule.id)}
                      className="block font-semibold hover:underline"
                    >
                      {ruleTitle(rule, analysis.config.rules, t)}
                    </Link>
                    <span className="block font-mono text-[11px] text-muted">{rule.id}</span>
                  </td>
                  <td className={CELL}>
                    <SeverityBadge severity={rule.severity} />
                  </td>
                  <td className={`${CELL} text-right tabular-nums`}>{rule.count}</td>
                  <td
                    className={cx(
                      CELL,
                      'whitespace-nowrap',
                      gain < 1 ? 'text-muted' : 'font-semibold text-good',
                    )}
                  >
                    {t.learn.gain(gain)}
                  </td>
                  <td className={`${CELL} text-right`}>
                    <Link
                      to={scopedPath(root, 'rules', rule.id)}
                      className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                    >
                      {t.learn.open}
                      <ChevronIcon className="size-3" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
