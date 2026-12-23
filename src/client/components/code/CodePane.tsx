import { useEffect, useMemo, useRef } from 'react'
import { useT } from '../../i18n'
import { ApiError } from '../../state/api'
import { useFile } from '../../state/queries'
import { cx } from '../../util/cx'
import { highlight } from '../../util/highlight'
import type { Token, TokenKind } from '../../util/highlight'
import { ErrorBox, Spinner } from '../ui'

const TOKEN: Record<TokenKind, string> = {
  comment: 'text-muted italic',
  string: 'text-good',
  keyword: 'text-accent',
  number: 'text-warn',
}

/** What marks the line the reader came for: a violation, or just a place. */
const MARK = { bad: 'bg-bad-bg', warn: 'bg-warn-bg' }
const NOTE = { bad: 'border-bad-line bg-bad-bg', warn: 'border-warn-line bg-warn-bg' }

type Props = {
  root: string
  path: string
  line: number | null
  /** The last line of the block the reader came for, when it is more than a line. */
  endLine?: number | null | undefined
  /** What is said about the line, shown under it. */
  note?: string | undefined
  tone?: 'bad' | 'warn'
  className?: string
}

/**
 * Why a file does not show. A file the server will not show, or that is gone, will not show on a
 * second try either, so only a failure that can pass offers one.
 */
const Unreadable = ({ error, onRetry }: { error: Error; onRetry: () => void }) => {
  const t = useT()
  const refused = error instanceof ApiError && error.status === 404
  return (
    <div className="p-3">
      {refused ? (
        <p className="rounded border border-line bg-panel px-3 py-2 leading-relaxed text-muted">
          {error.missing ? t.viewer.gone : t.viewer.refused}
        </p>
      ) : (
        <ErrorBox message={error.message} onRetry={onRetry} />
      )}
    </div>
  )
}

/** A note as wide as the pane, whatever the width of the code it sits in. */
const Note = ({ text, tone }: { text: string; tone: 'bad' | 'warn' }) => (
  <div
    className={cx(
      'sticky left-0 my-1 ml-12 rounded-lg border px-3 py-2 font-sans text-[12px] leading-relaxed break-words whitespace-pre-wrap',
      NOTE[tone],
    )}
    style={{ width: 'calc(100cqw - 4rem)' }}
  >
    {text}
  </div>
)

const Tokens = ({ tokens }: { tokens: Token[] }) => (
  <code className="pr-4 whitespace-pre">
    {tokens.map((token, index) =>
      token.kind ? (
        <span key={index} className={TOKEN[token.kind]}>
          {token.text}
        </span>
      ) : (
        token.text
      ),
    )}
  </code>
)

/**
 * A project file, read in place: its lines, the one the reader came for marked and brought into
 * view, and what is said about it right under. It scrolls itself, never the page around it.
 */
export const CodePane = (props: Props) => {
  const { root, path, line, note, tone = 'warn', className } = props
  const last = Math.max(props.endLine ?? line ?? 0, line ?? 0)
  const t = useT()
  const file = useFile(root, path)
  const box = useRef<HTMLDivElement>(null)
  const hit = useRef<HTMLDivElement>(null)
  const lines = useMemo(
    () => (file.data ? highlight(file.data.text, path) : null),
    [file.data, path],
  )

  useEffect(() => {
    const pane = box.current
    if (!pane || !lines) return
    pane.scrollTop = hit.current ? hit.current.offsetTop - pane.clientHeight / 3 : 0
    pane.scrollLeft = 0
  }, [lines, line])

  const width = String(lines?.length ?? 0).length
  return (
    <div
      ref={box}
      className={cx(
        'relative min-h-0 overflow-auto bg-code-bg [container-type:inline-size]',
        className,
      )}
    >
      {file.isPending && (
        <p className="flex items-center gap-2 p-4 text-muted">
          <Spinner /> {t.common.loading}
        </p>
      )}
      {file.error && <Unreadable error={file.error} onRetry={() => void file.refetch()} />}
      {lines && (
        <pre className="w-max min-w-full py-2 font-mono text-[12px] leading-5">
          {note && !line && <Note text={note} tone={tone} />}
          {lines.map((tokens, index) => {
            const number = index + 1
            const marked = line !== null && number >= line && number <= last
            return (
              <div key={number}>
                <div
                  ref={number === line ? hit : undefined}
                  className={cx('flex', marked && MARK[tone])}
                >
                  <span
                    className="shrink-0 px-3 text-right text-muted select-none"
                    style={{ minWidth: `${width + 3}ch` }}
                  >
                    {number}
                  </span>
                  <Tokens tokens={tokens} />
                </div>
                {number === last && marked && note && <Note text={note} tone={tone} />}
              </div>
            )
          })}
        </pre>
      )}
    </div>
  )
}
