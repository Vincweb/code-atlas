import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { NO_GRAPH_VIEW, WELCOME_PATH } from '../../../shared/routes'
import type { Analysis } from '../../../shared/types'
import { useT } from '../../i18n'
import { absolutePath, editorUrl, useEditor } from '../../state/editor'
import { PAGES, graphPath, navigate, scopedPath, usePkg } from '../../state/router'
import { isExport, snapshot } from '../../state/snapshot'
import { cx } from '../../util/cx'
import { FileIcon, FolderIcon, RefreshIcon, SearchIcon, TerminalIcon } from '../icons'
import { TAB_ICONS } from '../nav/tabIcons'
import { nodeOfFile } from '../graph/view'
import { useViewer } from '../viewer'
import { CheckResult } from './CheckResult'
import { paletteItems } from './items'
import { search, stepResult } from './model'
import type { Action, Item } from './model'
import { Kbd, MODIFIER } from './SearchField'

type Props = {
  root: string
  /** The analysis in view: a monorepo's package, when the page is scoped to one. */
  analysis: Analysis
  onReanalyse: () => void
  onClose: () => void
}

const ACTION_ICONS: Record<Action, ReactNode> = {
  reanalyse: <RefreshIcon className="size-4" />,
  check: <TerminalIcon className="size-4" />,
  projects: <FolderIcon className="size-4" />,
}

/** What an exported page can answer to: no action, and a file only where GitHub shows it. */
const isOffered = ({ target, tab }: Item) => {
  if (tab && !PAGES.includes(tab)) return false
  if (!isExport) return true
  return target.kind === 'page' || (target.kind === 'file' && !!snapshot?.sourceUrl)
}

const iconOf = (item: Item): ReactNode => {
  if (item.target.kind === 'action') return ACTION_ICONS[item.target.action]
  if (item.target.kind === 'file') return <FileIcon className="size-4" />
  if (item.tab) return TAB_ICONS[item.tab]
  return item.group === 'rules' ? TAB_ICONS.rules : <FolderIcon className="size-4" />
}

type RowProps = { item: Item; id: string; active: boolean; onPick: () => void; onPoint: () => void }

const Row = ({ item, id, active, onPick, onPoint }: RowProps) => (
  <li
    id={id}
    role="option"
    aria-selected={active}
    onClick={onPick}
    onMouseMove={onPoint}
    className={cx(
      'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2',
      active && 'bg-hover',
    )}
  >
    <span className={cx('shrink-0', active ? 'text-accent' : 'text-muted')}>{iconOf(item)}</span>
    <span className="min-w-0 flex-1">
      <span
        className={cx('block break-all', item.mono ? 'font-mono text-[12px]' : 'font-semibold')}
      >
        {item.title}
      </span>
      {item.detail && <span className="block text-muted">{item.detail}</span>}
    </span>
    {active && <Kbd>↵</Kbd>}
  </li>
)

/**
 * The search of a project, opened with ⌘K: its features, files and rules, its pages, and what
 * one can do from anywhere. Choosing a result shows it; nothing here runs a rule.
 */
export const Palette = ({ root, analysis, onReanalyse, onClose }: Props) => {
  const t = useT()
  const pkg = usePkg()
  const viewer = useViewer()
  const editor = useEditor()
  const dialog = useRef<HTMLDialogElement>(null)
  const listId = useId()
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const [checking, setChecking] = useState(false)

  const items = useMemo(
    () =>
      paletteItems(analysis, t, {
        page: (tab) => scopedPath(root, tab),
        rule: (id) => scopedPath(root, 'rules', id),
        node: (id) => graphPath(root, { ...NO_GRAPH_VIEW, node: id }),
        nodeOf: nodeOfFile(analysis, pkg),
      }).filter(isOffered),
    [analysis, t, root, pkg],
  )
  const results = useMemo(() => search(items, query), [items, query])
  const active = results[Math.min(index, results.length - 1)]
  const optionId = (item: Item) => `${listId}-${results.indexOf(item)}`
  const activeId = active ? optionId(active) : undefined

  useEffect(() => {
    const element = dialog.current
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
    element?.showModal()
    return () => {
      element?.close()
      trigger?.focus()
    }
  }, [])

  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' })
  }, [activeId])

  const go = (to: string) => {
    navigate(to)
    window.scrollTo(0, 0)
    onClose()
  }

  const act = (action: Action) => {
    if (action === 'check') return setChecking(true)
    if (action === 'reanalyse') onReanalyse()
    else navigate(WELCOME_PATH)
    onClose()
  }

  const pick = ({ target }: Item, inEditor: boolean) => {
    if (target.kind === 'page') return go(target.to)
    if (target.kind === 'action') return act(target.action)
    if (inEditor && !isExport)
      window.location.assign(editorUrl(editor, absolutePath(analysis.root, target.path), null))
    else viewer.open(target.path, null)
    onClose()
  }

  const onKey = (event: KeyboardEvent<HTMLDialogElement>) => {
    // The key closes the search alone, not the panel or the menu that may be open under it.
    if (event.key === 'Escape') return event.stopPropagation()
    if (checking) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setIndex(stepResult(index, event.key === 'ArrowDown' ? 1 : -1, results.length))
    } else if (event.key === 'Enter' && active) {
      event.preventDefault()
      pick(active, event.metaKey || event.ctrlKey)
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-label={t.palette.title}
      onKeyDown={onKey}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className="mx-auto mt-[12vh] mb-auto w-[calc(100%-2rem)] max-w-[640px] overflow-hidden rounded-2xl border border-line bg-panel p-0 text-text shadow-2xl backdrop:bg-black/50"
    >
      <div className="flex max-h-[min(40rem,calc(100dvh-16vh))] flex-col">
        <label className="flex h-[52px] shrink-0 items-center gap-2.5 border-b border-line px-4">
          <SearchIcon className="size-[18px] text-muted" />
          <input
            autoFocus
            role="combobox"
            aria-label={t.palette.title}
            aria-expanded={!checking}
            aria-controls={listId}
            aria-activedescendant={checking ? undefined : activeId}
            aria-autocomplete="list"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setIndex(0)
              setChecking(false)
            }}
            placeholder={t.palette.placeholder}
            spellCheck={false}
            autoComplete="off"
            className="h-9 min-w-0 flex-1 bg-transparent text-[16px] outline-none"
          />
          <Kbd>esc</Kbd>
        </label>
        {checking ? (
          <div className="min-h-0 overflow-y-auto">
            <CheckResult
              root={root}
              analysis={analysis}
              onGo={go}
              onBack={() => setChecking(false)}
            />
          </div>
        ) : (
          <ul id={listId} role="listbox" className="min-h-0 flex-1 overflow-y-auto p-2">
            {results.length === 0 && (
              <li role="presentation" className="px-3 py-6 text-center text-muted">
                {t.palette.nothing(query.trim())}
              </li>
            )}
            {results.map((item, at) => (
              <Grouped
                key={item.id}
                label={results[at - 1]?.group === item.group ? null : t.palette.groups[item.group]}
              >
                <Row
                  item={item}
                  id={optionId(item)}
                  active={item === active}
                  onPick={() => pick(item, false)}
                  onPoint={() => setIndex(at)}
                />
              </Grouped>
            ))}
          </ul>
        )}
        {!checking && <Hints file={active?.target.kind === 'file'} />}
      </div>
    </dialog>
  )
}

/** The keys that work on the list; the one that opens the editor shows on a file only. */
const Hints = ({ file }: { file: boolean }) => {
  const t = useT()
  return (
    <footer className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line bg-bg px-4 py-2.5 text-[12px] text-muted">
      <span className="flex items-center gap-1.5">
        <Kbd>↑</Kbd>
        <Kbd>↓</Kbd>
        {t.palette.hints.move}
      </span>
      <span className="flex items-center gap-1.5">
        <Kbd>↵</Kbd>
        {t.palette.hints.open}
      </span>
      {file && !isExport && (
        <span className="flex items-center gap-1.5">
          <Kbd>{MODIFIER}</Kbd>
          <Kbd>↵</Kbd>
          {t.palette.hints.editor}
        </span>
      )}
    </footer>
  )
}

/** A result, under the name of its group when it is the first of it. */
const Grouped = ({ label, children }: { label: string | null; children: ReactNode }) => (
  <>
    {label && (
      <li
        role="presentation"
        className="px-3 pt-2.5 pb-1 text-[11px] font-semibold tracking-wider text-muted uppercase first:pt-1"
      >
        {label}
      </li>
    )}
    {children}
  </>
)
