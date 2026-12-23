import { projectPath } from '../../../shared/routes'
import type { CheckVerdict, Regression } from '../../../shared/report'
import type { Analysis } from '../../../shared/types'
import { useT } from '../../i18n'
import { useCheck } from '../../state/queries'
import { scopedPath } from '../../state/router'
import { cx } from '../../util/cx'
import { shortDate } from '../../util/format'
import { ruleTitle } from '../../util/ruleTitle'
import { CheckIcon } from '../icons'
import { Button, ErrorBox, Spinner } from '../ui'

type Props = {
  root: string
  analysis: Analysis
  /** Shows a page of the project and closes the search. */
  onGo: (to: string) => void
  onBack: () => void
}

const Verdict = ({
  verdict,
  root,
  analysis,
  onGo,
}: Omit<Props, 'onBack'> & { verdict: CheckVerdict }) => {
  const t = useT()
  const words = t.palette.check
  const titleOf = (id: string) => {
    const rule = analysis.rules.find((candidate) => candidate.id === id)
    return rule ? ruleTitle(rule, analysis.config.rules, t) : id
  }
  const pathOf = ({ id, package: pkg }: Regression) =>
    pkg ? projectPath(root, 'rules', id, pkg) : scopedPath(root, 'rules', id)
  return (
    <>
      <p
        className={cx(
          'flex items-center gap-2 text-[15px] font-semibold',
          verdict.ok ? 'text-good' : 'text-bad',
        )}
      >
        {verdict.ok && <CheckIcon className="size-4" />}
        {verdict.ok ? words.pass : words.fail(verdict.regressions.length)}
      </p>
      <p className="text-muted">
        {verdict.baseline
          ? words.against(
              shortDate(verdict.baseline.savedAt, t.locale),
              verdict.baseline.commit?.slice(0, 7) ?? null,
            )
          : words.noBaseline}
      </p>
      {verdict.regressions.length > 0 && (
        <ul className="divide-y divide-line rounded-lg border border-line">
          {verdict.regressions.map((regression) => (
            <li key={`${regression.package ?? ''}:${regression.id}`}>
              <button
                type="button"
                onClick={() => onGo(pathOf(regression))}
                className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-hover"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{titleOf(regression.id)}</span>
                  <span className="block font-mono text-[11px] text-muted">
                    {regression.id}
                    {regression.package && ` · ${words.inPackage(regression.package)}`}
                  </span>
                </span>
                <span className="shrink-0 font-semibold text-bad tabular-nums">
                  {words.change(regression.before, regression.after)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {verdict.newRules.length > 0 && (
        <p className="text-muted">
          {words.newRules(verdict.newRules.length)}{' '}
          <span className="font-mono text-[12px]">
            {verdict.newRules.map((rule) => rule.id).join(', ')}
          </span>
        </p>
      )}
      {verdict.skipped.length > 0 && (
        <p className="text-muted">{words.skipped(verdict.skipped.length)}</p>
      )}
    </>
  )
}

/**
 * What `--check` would answer now. Asked from the search, it compares and reports: it runs no
 * command and records nothing.
 */
export const CheckResult = ({ root, analysis, onGo, onBack }: Props) => {
  const t = useT()
  const check = useCheck(root)
  return (
    <div className="flex flex-col gap-3 p-4" aria-live="polite">
      {check.isPending && (
        <p className="flex items-center gap-2 text-muted">
          <Spinner /> {t.palette.check.running}
        </p>
      )}
      {check.error && <ErrorBox message={check.error.message} />}
      {check.data && <Verdict verdict={check.data} root={root} analysis={analysis} onGo={onGo} />}
      <Button onClick={onBack} className="w-fit">
        {t.palette.check.back}
      </Button>
    </div>
  )
}
