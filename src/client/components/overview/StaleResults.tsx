import { isProgramKind } from '../../../shared/config'
import type { Analysis } from '../../../shared/types'
import { useT } from '../../i18n'
import { scopedPath } from '../../state/router'
import { useRunner } from '../../state/runs'
import { isExport } from '../../state/snapshot'
import { relativeTime } from '../../util/format'
import { Link } from '../Link'
import { Button, Spinner } from '../ui'
import { goneIn, staleOf } from './model'
import type { StaleGroup } from './model'

/** "3 commands run 80 days ago", or the oldest of them when they did not run together. */
const useGroupText = () => {
  const t = useT()
  return ({ kind, rules, oldest, newest }: StaleGroup) => {
    const when = relativeTime(oldest, t.locale)
    return t.learn.stale.kinds[kind](rules.length, when, when === relativeTime(newest, t.locale))
  }
}

/**
 * The reminder that some results are older than the code: a command or an audit runs on a click,
 * so its result stays as it was while the commits go on, and the score above still counts it.
 * Commands run again from here; an audit takes minutes of Claude, so it gets a link, not a run.
 */
export const StaleResults = ({ analysis, root }: { analysis: Analysis; root: string }) => {
  const t = useT()
  const words = t.learn.stale
  const groupText = useGroupText()
  const runner = useRunner(root)
  const groups = staleOf(analysis.rules)
  if (!groups.length) return null

  const stale = groups.flatMap((group) => group.rules)
  const commands = stale.filter((rule) => isProgramKind(rule.kind))
  const running = commands.some((rule) => runner.queue.includes(rule.id))
  const gone = goneIn(stale)

  return (
    <section className="flex flex-col gap-2 rounded-xl border border-warn-line bg-warn-bg px-4 py-3">
      <h2 className="font-semibold text-warn">{words.title(stale.length)}</h2>
      <p className="text-[12px] leading-relaxed">
        {groups.map(groupText).join(' · ')}. {words.text}
        {gone.findings > 0 && <> {words.gone(gone.findings, gone.files)}</>}
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px]">
        {!isExport && commands.length > 0 && (
          <Button
            className="flex items-center gap-2"
            disabled={running}
            onClick={() => runner.runAll(commands.map((rule) => rule.id))}
          >
            {running && <Spinner />}
            {running ? t.learn.commandsRunning : t.learn.rerunCommands(commands.length)}
          </Button>
        )}
        {groups.some((group) => group.kind === 'ai') && (
          <Link to={scopedPath(root, 'audits')} className="text-accent hover:underline">
            {words.seeAudits} →
          </Link>
        )}
        <Link to={scopedPath(root, 'rules')} className="text-accent hover:underline">
          {words.seeRules} →
        </Link>
      </div>
    </section>
  )
}
