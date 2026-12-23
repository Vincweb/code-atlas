import type { Tab } from '../../../shared/routes'
import type { Analysis, CiCheck } from '../../../shared/types'
import { cx } from '../../util/cx'
import { useT } from '../../i18n'
import { Link } from '../Link'
import { CheckIcon } from '../icons'
import { CopyButton } from '../ui'
import { stepsOf } from './model'
import type { Step } from './model'
import { scopedPath } from '../../state/router'

const TARGET: Record<Step['id'], Tab | null> = {
  layers: 'config',
  commands: 'rules',
  ai: 'rules',
  baseline: null,
  ci: null,
}

const BASELINE_COMMAND = 'npx @vincweb/code-atlas --update-baseline'
const CHECK_COMMAND = 'npx @vincweb/code-atlas --check'

const Command = ({ text }: { text: string }) => (
  <span className="flex items-start gap-2">
    <code className="min-w-0 flex-1 rounded bg-code-bg px-2 py-1 font-mono text-[12px] break-all">
      {text}
    </code>
    <CopyButton text={text} />
  </span>
)

const CiPlaces = ({ checks }: { checks: CiCheck[] }) => {
  const t = useT()
  return (
    <ul className="flex flex-col gap-0.5 text-[12px] text-muted">
      {checks.map((check) => (
        <li key={`${check.file}:${check.line}`}>
          <code className="font-mono">
            {check.file}:{check.line}
          </code>
          {check.script && ` · ${t.learn.steps.ci.viaScript(check.script)}`}
        </li>
      ))}
    </ul>
  )
}

const Marker = ({ done }: { done: boolean }) => (
  <span
    className={cx(
      'mt-px flex size-5 shrink-0 items-center justify-center rounded-full border',
      done ? 'border-good-line bg-good-bg text-good' : 'border-line text-muted',
    )}
  >
    {done && <CheckIcon className="size-3" />}
  </span>
)

/**
 * What is left to set up, as a list that shrinks: a step done keeps its name and nothing else,
 * a step to do says why and how.
 */
export const NextSteps = ({ analysis, root }: { analysis: Analysis; root: string }) => {
  const t = useT()
  const steps = stepsOf(analysis)
  const done = steps.filter((step) => step.done).length

  return (
    <section className="min-w-0 flex-[1_1_300px] rounded-xl border border-line bg-panel p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[14px] font-semibold">{t.learn.stepsTitle}</h2>
        <span className="text-muted">{t.learn.stepsDone(done, steps.length)}</span>
      </div>
      <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-line">
        <div
          className="h-full rounded-full bg-good"
          style={{ width: `${(done / steps.length) * 100}%` }}
        />
      </div>
      <ol className="mt-3.5 flex flex-col gap-3">
        {steps.map((step) => {
          const copy = t.learn.steps[step.id]
          const target = TARGET[step.id]
          return (
            <li key={step.id} className="flex gap-2.5">
              <Marker done={step.done} />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className={cx('font-semibold', step.done && 'text-muted')}>{copy.title}</span>
                {!step.done && <span className="text-muted">{copy.todo}</span>}
                {!step.done && target && 'action' in copy && (
                  <Link to={scopedPath(root, target)} className="w-fit text-accent hover:underline">
                    {copy.action} →
                  </Link>
                )}
                {!step.done && step.id === 'baseline' && <Command text={BASELINE_COMMAND} />}
                {!step.done && step.id === 'ci' && <Command text={CHECK_COMMAND} />}
                {step.done && step.id === 'ci' && <CiPlaces checks={analysis.ci} />}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
