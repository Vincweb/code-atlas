import type { KeyboardEvent } from 'react'
import { cx } from '../../util/cx'
import { SearchIcon } from '../icons'
import { Button } from '../ui'
import type { GraphControl } from './view'
import { useGraphWords } from './words'

type Props = {
  control: GraphControl
  maxWeight: number
  query: string
  onQuery: (query: string) => void
  /** How many features the search matches; null without a search. */
  matched: number | null
  /** Selects the first feature the search matches. */
  onPick: () => void
  help: boolean
  onHelp: () => void
}

/** What the graph shows: which edges, above which weight, and the features a search lights up. */
export const Toolbar = (props: Props) => {
  const { control, maxWeight, query, onQuery, matched, onPick, help, onHelp } = props
  const words = useGraphWords()
  const { mode, minWeight } = control.state
  const onSearchKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') onPick()
    if (event.key === 'Escape') onQuery('')
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="inline-flex rounded-lg border border-line bg-panel p-0.5">
        {(['all', 'problems'] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => control.set({ mode: value })}
            aria-pressed={mode === value}
            className={cx(
              'rounded-md px-2.5 py-1',
              mode === value ? 'bg-accent text-white' : 'text-muted hover:bg-hover hover:text-text',
            )}
          >
            {words.modes[value]}
          </button>
        ))}
      </div>
      {mode === 'all' && maxWeight > 1 && (
        <label className="flex items-center gap-2 text-muted" title={words.minWeightHelp}>
          {words.minWeight(minWeight)}
          <input
            type="range"
            min={1}
            max={maxWeight}
            value={minWeight}
            onChange={(event) => control.set({ minWeight: Number(event.target.value) })}
          />
        </label>
      )}
      <label className="flex min-w-48 flex-1 items-center gap-2 rounded-lg border border-line bg-panel px-2.5 py-1 sm:max-w-64">
        <SearchIcon className="size-4 text-muted" />
        <input
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          onKeyDown={onSearchKey}
          placeholder={words.search}
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent outline-none"
        />
        {matched !== null && <span className="text-[11px] text-muted">{matched}</span>}
      </label>
      <span className="ml-auto flex gap-2">
        <Button onClick={onHelp} aria-expanded={help}>
          {help ? words.hideHelp : words.showHelp}
        </Button>
      </span>
    </div>
  )
}
