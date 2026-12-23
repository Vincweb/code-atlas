import type { Analysis } from '../../../shared/types'
import { useT } from '../../i18n'
import { useDismissed } from '../../state/dismissed'
import { navigate, scopedPath } from '../../state/router'
import { cx } from '../../util/cx'
import { CheckIcon } from '../icons'
import { Link } from '../Link'
import { Badge, Button, CopyButton } from '../ui'

/** The rule id the suggestion is read under: the one the default rule takes once jscpd is there. */
const SUGGESTED_RULE = 'CC-DUP'

/**
 * The suggestion to measure duplicated code: offered while no rule does and it was not set aside,
 * open when the URL names the rule it leads to, so its link outlives the setup.
 */
export const useSuggestion = (analysis: Analysis, root: string, unknownRule: string | null) => {
  const [dismissed, setDismissed] = useDismissed('duplication', root)
  const offered = analysis.duplication.rule === null && !dismissed
  return {
    offered,
    open: offered && unknownRule === SUGGESTED_RULE,
    to: scopedPath(root, 'rules', SUGGESTED_RULE),
    dismiss: () => {
      setDismissed(true)
      navigate(scopedPath(root, 'rules'), { replace: true })
    },
  }
}

const RULE = JSON.stringify(
  { id: SUGGESTED_RULE, family: 'clean-code', severity: 'low', kind: 'duplication' },
  null,
  2,
)
const BASELINE_COMMAND = 'npx @vincweb/code-atlas --update-baseline'

const Copyable = ({ text }: { text: string }) => (
  <span className="mt-2 flex items-start gap-2">
    <code className="min-w-0 flex-1 overflow-x-auto rounded-lg border border-line bg-code-bg px-2.5 py-1.5 font-mono text-[12px] whitespace-pre">
      {text}
    </code>
    <CopyButton text={text} />
  </span>
)

const Step = ({
  n,
  done = false,
  title,
  children,
}: {
  n: number
  done?: boolean
  title: string
  children: React.ReactNode
}) => (
  <li className="flex gap-3">
    <span
      className={cx(
        'flex size-6 shrink-0 items-center justify-center rounded-full border text-[12px] font-bold',
        done ? 'border-good-line bg-good-bg text-good' : 'border-line bg-bg text-muted',
      )}
    >
      {done ? <CheckIcon className="size-3.5" /> : n}
    </span>
    <div className="min-w-0 flex-1">
      <h4 className="font-semibold">{title}</h4>
      {children}
    </div>
  </li>
)

/** The line of the rule list that opens the suggestion, under the rules themselves. */
export const SuggestionRow = ({
  to,
  current,
  installed,
}: {
  to: string
  current: boolean
  installed: boolean
}) => {
  const t = useT()
  return (
    <section className="flex flex-col gap-0.5">
      <h2 className="px-2.5 py-1 text-[11px] font-semibold tracking-wider text-muted uppercase">
        {t.duplication.suggestion}
      </h2>
      <Link
        to={to}
        aria-current={current ? 'true' : undefined}
        className={cx(
          'flex items-center gap-2.5 rounded-lg border px-2.5 py-2',
          current
            ? 'border-accent/50 bg-accent/10 font-semibold'
            : 'border-transparent font-medium hover:bg-hover',
        )}
      >
        <span className="w-2 shrink-0 text-center leading-none font-bold text-accent">+</span>
        <span className="min-w-0 flex-1">
          <span className="block leading-snug">{t.duplication.title}</span>
          <span className="block text-[11px] text-muted">
            {installed ? t.duplication.unruled : t.duplication.missing}
          </span>
        </span>
      </Link>
    </section>
  )
}

/**
 * What it takes to measure duplicated code, for a project that does not yet: install jscpd, add
 * the rule, record the baseline. The page gives the commands and runs none of them: it installs
 * nothing and writes no config.
 */
export const DuplicationSetup = ({
  analysis,
  onDismiss,
}: {
  analysis: Analysis
  onDismiss: () => void
}) => {
  const t = useT()
  const words = t.duplication.setup
  const { installed, declared, install } = analysis.duplication
  const fromFile = analysis.configSource !== 'default'
  return (
    <article className="flex min-w-0 flex-col gap-4">
      <header className="flex flex-wrap items-start gap-x-4 gap-y-3">
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[18px] leading-snug font-bold">{words.title}</h2>
            <Badge className="border-accent/40 text-accent">{t.duplication.suggestion}</Badge>
          </div>
          <p className="max-w-2xl leading-relaxed text-pretty text-muted">{words.lead}</p>
        </div>
        <Button onClick={onDismiss} className="h-8">
          {words.dismiss}
        </Button>
      </header>
      <section className="rounded-xl border border-line bg-panel px-4 py-3.5">
        <h3 className="text-[11px] font-semibold tracking-wider text-muted uppercase">
          {words.steps}
        </h3>
        <ol className="mt-3 flex max-w-2xl flex-col gap-4 leading-relaxed">
          <Step n={1} done={installed} title={words.install.title}>
            {installed ? (
              <p className="text-muted">{words.install.done}</p>
            ) : (
              <>
                <p className="text-muted">
                  {declared ? words.install.declared : words.install.text}
                </p>
                {!declared && <Copyable text={install} />}
              </>
            )}
          </Step>
          <Step n={2} title={words.rule.title}>
            <p className="text-muted">
              {!fromFile
                ? words.rule.auto
                : installed || declared
                  ? words.rule.needed
                  : words.rule.maybe}
            </p>
            {fromFile && <Copyable text={RULE} />}
          </Step>
          <Step n={3} title={words.baseline.title}>
            <p className="text-muted">{words.baseline.text}</p>
            <Copyable text={BASELINE_COMMAND} />
          </Step>
        </ol>
      </section>
    </article>
  )
}
