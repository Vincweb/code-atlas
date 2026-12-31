import { useMemo, useState } from 'react'
import { isProgramKind } from '../../../shared/config'
import type { Analysis, RuleResult } from '../../../shared/types'
import { useT } from '../../i18n'
import { navigate, scopedPath, useRoute } from '../../state/router'
import { useRunner } from '../../state/runs'
import { isExport } from '../../state/snapshot'
import { cx } from '../../util/cx'
import { ruleTitle } from '../../util/ruleTitle'
import { ChevronIcon } from '../icons'
import { Link } from '../Link'
import { RunDialog } from '../RunDialog'
import { Button } from '../ui'
import { DuplicationSetup, SuggestionRow, useSuggestion } from './DuplicationSetup'
import { FILTERS, filterShowing, groupRules, matchesStatus, startFilter } from './model'
import type { StatusFilter } from './model'
import { RuleDetail } from './RuleDetail'
import { RuleList } from './RuleList'

const countsOf = (rules: RuleResult[]) =>
  Object.fromEntries(
    FILTERS.map((filter) => [filter, rules.filter((rule) => matchesStatus(rule, filter)).length]),
  ) as Record<StatusFilter, number>

/**
 * The rules on the left, one rule on the right. The rule read is the one the URL names; with
 * none, a wide window opens the first of the list and a narrow one shows the list alone.
 */
export const RulesTab = ({ analysis, root }: { analysis: Analysis; root: string }) => {
  const t = useT()
  const focused = useRoute().rule
  const runner = useRunner(root)
  const { rules } = analysis
  const [chosen, setChosen] = useState<StatusFilter>(() => startFilter(rules))
  const [confirming, setConfirming] = useState<string | null>(null)

  const titles = useMemo(
    () => new Map(rules.map((rule) => [rule.id, ruleTitle(rule, analysis.config.rules, t)])),
    [rules, analysis.config.rules, t],
  )
  const linked = rules.find((rule) => rule.id === focused)
  const status = filterShowing(linked, chosen)
  const groups = groupRules(
    analysis.scores.families,
    rules.filter((rule) => matchesStatus(rule, status)),
  )
  const suggestion = useSuggestion(analysis, root, linked ? null : focused)
  const reading = linked !== undefined || suggestion.open
  const selected = suggestion.open ? undefined : (linked ?? groups[0]?.rules[0])
  const commandIds = rules.filter((rule) => isProgramKind(rule.kind)).map((rule) => rule.id)

  /** A filter that hides the rule being read lets go of it: the list then opens its first one. */
  const pick = (next: StatusFilter) => {
    setChosen(next)
    if (linked && !matchesStatus(linked, next))
      navigate(scopedPath(root, 'rules'), { replace: true })
  }
  const run = (rule: RuleResult) => {
    if (rule.kind === 'ai') setConfirming(rule.id)
    else runner.runOne(rule.id)
  }

  return (
    <div className="flex flex-col gap-5 pb-8 lg:flex-row lg:items-start">
      <RuleList
        root={root}
        groups={groups}
        titles={titles}
        counts={countsOf(rules)}
        status={status}
        onStatus={pick}
        selected={selected?.id}
        linked={reading}
        busy={(id) => runner.states[id]?.running ?? false}
        className={cx(
          'lg:sticky lg:top-[4.25rem] lg:flex lg:max-h-[calc(100vh-5.25rem)] lg:w-80 lg:shrink-0 lg:overflow-y-auto',
          reading ? 'hidden' : 'flex',
        )}
      >
        {!isExport && commandIds.length > 0 && (
          <div className="flex flex-wrap gap-2 px-1 pt-1">
            <Button onClick={() => void runner.runAll(commandIds)} disabled={runner.busy}>
              {t.rules.runAllCommands}
            </Button>
            {runner.busy && (
              <Button onClick={runner.cancelAll}>{t.rules.cancelAll(runner.queue.length)}</Button>
            )}
          </div>
        )}
        {suggestion.offered && (
          <SuggestionRow
            to={suggestion.to}
            current={suggestion.open}
            installed={analysis.duplication.installed}
          />
        )}
      </RuleList>
      <div className={cx('min-w-0 flex-1 flex-col gap-3 lg:flex', reading ? 'flex' : 'hidden')}>
        <Link
          to={scopedPath(root, 'rules')}
          className="flex w-fit items-center gap-1 text-accent hover:underline lg:hidden"
        >
          <ChevronIcon className="size-3.5 rotate-180" />
          {t.rules.back}
        </Link>
        {suggestion.open && <DuplicationSetup analysis={analysis} onDismiss={suggestion.dismiss} />}
        {selected && (
          <RuleDetail
            key={selected.id}
            analysis={analysis}
            root={root}
            rule={selected}
            title={titles.get(selected.id) ?? selected.title}
            state={runner.states[selected.id]}
            onRun={() => run(selected)}
            onCancel={() => runner.cancel(selected.id)}
          />
        )}
      </div>
      {confirming && (
        <RunDialog
          analysis={analysis}
          ids={[confirming]}
          onConfirm={() => {
            runner.runOne(confirming)
            setConfirming(null)
          }}
          onClose={() => setConfirming(null)}
        />
      )}
    </div>
  )
}
