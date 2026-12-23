import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { cx } from '../../util/cx'
import { SearchIcon } from '../icons'
import { isSearchKey } from './model'

const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform)

/** The key held with K, and with Enter: as the keyboard in hand names it. */
export const MODIFIER = IS_MAC ? '⌘' : 'Ctrl'

export const Kbd = ({ children }: { children: ReactNode }) => (
  <kbd className="rounded border border-line bg-bg px-1.5 font-mono text-[11px] leading-[18px] text-muted">
    {children}
  </kbd>
)

/** Calls `open` on ⌘K (Ctrl K off a Mac), wherever the focus is: in a field too. */
export const useSearchKey = (open: () => void) => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!isSearchKey(event, IS_MAC)) return
      event.preventDefault()
      open()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])
}

type Props = { placeholder: string; label: string; onOpen: () => void; className?: string }

/** What stands for the search in a header: it reads like a field, and opens the real one. */
export const SearchField = ({ placeholder, label, onOpen, className }: Props) => (
  <button
    type="button"
    onClick={onOpen}
    aria-label={label}
    title={label}
    className={cx(
      'flex h-8 shrink-0 items-center gap-2 rounded-lg border border-line bg-panel px-2.5 text-muted hover:border-accent/50 hover:text-text',
      className,
    )}
  >
    <SearchIcon className="size-[15px]" />
    <span className="hidden min-w-0 flex-1 truncate text-left lg:block">{placeholder}</span>
    <span className="hidden lg:block">
      <Kbd>{IS_MAC ? '⌘K' : 'Ctrl K'}</Kbd>
    </span>
  </button>
)
