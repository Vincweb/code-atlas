import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useT } from '../i18n'
import { CodePane } from './code/CodePane'
import { EditorLink } from './code/EditorLink'
import { Button } from './ui'

type Props = { root: string; path: string; line: number | null; onClose: () => void }

/**
 * A file opened from a page, in a panel docked on the right: the page stays readable and usable
 * beside it, where a window over the page hid what the reader was in the middle of.
 */
export const FileViewer = ({ root, path, line, onClose }: Props) => {
  const t = useT()

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return createPortal(
    <aside
      role="dialog"
      aria-label={path}
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-3xl flex-col border-l border-line bg-panel shadow-2xl"
    >
      <header className="flex min-h-[52px] flex-wrap items-center gap-2 border-b border-line px-3 py-2">
        <span className="min-w-0 flex-[1_1_12rem] truncate font-mono text-[12px]">
          {path}
          {line ? `:${line}` : ''}
        </span>
        <EditorLink root={root} file={path} line={line} />
        <Button onClick={onClose}>{t.viewer.close}</Button>
      </header>
      <CodePane root={root} path={path} line={line} className="flex-1" />
    </aside>,
    document.body,
  )
}
