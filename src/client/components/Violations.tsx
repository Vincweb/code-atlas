import { useState } from 'react'
import type { RuleResult } from '../../shared/types'
import { useT } from '../i18n'
import { Badge, Button } from './ui'
import { FileLink, useViewer } from './viewer'

const FIRST_FILES = 8

type FileGroup = { file: string | null; items: RuleResult['violations'] }

/** A file the findings name and the project no longer holds: shown as text, there is nothing to open. */
const isGone = (group: FileGroup) => group.items.some((violation) => violation.missing)

const GoneFile = ({ file }: { file: string }) => {
  const t = useT()
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-2" title={t.rules.goneHint}>
      <span className="font-mono text-[12px] break-all text-muted line-through">{file}</span>
      <Badge className="border-line bg-none-bg text-none">{t.rules.gone}</Badge>
    </span>
  )
}

const FileName = ({ group }: { group: FileGroup }) => {
  if (!group.file) return <span className="text-[12px] text-muted">—</span>
  if (isGone(group)) return <GoneFile file={group.file} />
  return <FileLink file={group.file} line={group.items[0]?.line ?? null} />
}

const groupByFile = (violations: RuleResult['violations']): FileGroup[] => {
  const groups = new Map<string, FileGroup>()
  for (const violation of violations) {
    const key = violation.file ?? ''
    const group = groups.get(key) ?? { file: violation.file, items: [] }
    group.items.push(violation)
    groups.set(key, group)
  }
  return [...groups.values()].sort((a, b) => b.items.length - a.items.length)
}

export const Violations = ({ rule }: { rule: RuleResult }) => {
  const t = useT()
  const { open } = useViewer()
  const [all, setAll] = useState(false)
  const groups = groupByFile(rule.violations)
  const shown = all ? groups : groups.slice(0, FIRST_FILES)
  const gone = groups.filter(isGone)
  const goneFindings = gone.reduce((sum, group) => sum + group.items.length, 0)

  return (
    <div className="flex flex-col gap-2">
      <p className="text-[12px] text-muted">
        {t.rules.violations(rule.count)} · {t.rules.files(groups.length)}
        {rule.count > rule.violations.length &&
          ` · ${t.rules.showing(rule.violations.length, rule.count)}`}
        {gone.length > 0 && ` · ${t.rules.goneCount(goneFindings, gone.length)}`}
      </p>
      <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-bg">
        {shown.map((group) => (
          <li key={group.file ?? '—'} className="flex flex-col gap-1.5 px-3 py-2">
            <div className="flex items-center gap-2">
              <FileName group={group} />
              <span className="ml-auto rounded-full bg-bad-bg px-2 text-[11px] text-bad tabular-nums">
                {group.items.length}
              </span>
            </div>
            <ul className="flex flex-col gap-1">
              {group.items.map((violation, index) => (
                <li key={index} className="flex gap-2 text-[12px]">
                  {violation.line && group.file && !isGone(group) ? (
                    <button
                      type="button"
                      onClick={() => open(group.file ?? '', violation.line)}
                      className="shrink-0 rounded bg-panel px-1.5 font-mono text-accent tabular-nums hover:underline"
                    >
                      L{violation.line}
                    </button>
                  ) : null}
                  <span className="min-w-0 break-words whitespace-pre-wrap">
                    {violation.message}
                  </span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      {groups.length > FIRST_FILES && (
        <Button onClick={() => setAll((on) => !on)} className="w-fit">
          {all ? t.rules.showLess : t.rules.showAllFiles(groups.length)}
        </Button>
      )}
    </div>
  )
}
