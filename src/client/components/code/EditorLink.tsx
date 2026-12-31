import { useCallback, useState } from 'react'
import { useT } from '../../i18n'
import {
  EDITORS,
  absolutePath,
  editorName,
  editorUrl,
  setEditor,
  useEditor,
} from '../../state/editor'
import { isExport, sourceLink } from '../../state/snapshot'
import { cx } from '../../util/cx'
import { CheckIcon, ChevronIcon, ExternalIcon } from '../icons'
import { useDismiss } from '../useDismiss'

const PART = 'flex h-7 items-center border-line text-muted hover:bg-hover hover:text-text'

type Props = { root: string; file: string; line: number | null }

/** The way to a file's code: the reader's editor, or GitHub from an exported page. */
export const EditorLink = (props: Props) =>
  isExport ? <GitHubLink {...props} /> : <EditorChoice {...props} />

const GitHubLink = ({ file, line }: Props) => {
  const t = useT()
  const href = sourceLink(file, line)
  if (!href) return null
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className={cx(PART, 'shrink-0 gap-1.5 rounded-md border px-2')}
    >
      <ExternalIcon className="size-3.5" />
      {t.rules.editor.open('GitHub')}
    </a>
  )
}

/**
 * « Open in VS Code », and beside it which editor that is. The link is one the editor registered
 * with the system: the page starts no program, and the browser asks before it follows it.
 */
const EditorChoice = ({ root, file, line }: Props) => {
  const t = useT()
  const editor = useEditor()
  const [open, setOpen] = useState(false)
  const box = useDismiss(
    open,
    useCallback(() => setOpen(false), []),
  )
  return (
    <div ref={box} className="relative flex shrink-0 rounded-md border border-line">
      <a
        href={editorUrl(editor, absolutePath(root, file), line)}
        className={cx(PART, 'gap-1.5 px-2')}
      >
        <ExternalIcon className="size-3.5" />
        {t.rules.editor.open(editorName(editor))}
      </a>
      <button
        type="button"
        aria-label={t.rules.editor.choose}
        aria-expanded={open}
        onClick={() => setOpen((on) => !on)}
        className={cx(PART, 'border-l px-1')}
      >
        <ChevronIcon className="size-3.5 rotate-90" />
      </button>
      {open && (
        <ul
          role="menu"
          aria-label={t.rules.editor.choose}
          className="absolute top-full right-0 z-10 mt-1 w-44 rounded-lg border border-line bg-panel p-1 shadow-lg"
        >
          {EDITORS.map(({ id, name }) => (
            <li key={id} role="none">
              <button
                type="button"
                role="menuitemradio"
                aria-checked={id === editor}
                onClick={() => {
                  setEditor(id)
                  setOpen(false)
                }}
                className="flex w-full items-center justify-between gap-2 rounded px-2 py-1 text-left hover:bg-hover"
              >
                {name}
                {id === editor && <CheckIcon className="size-3.5 text-accent" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
