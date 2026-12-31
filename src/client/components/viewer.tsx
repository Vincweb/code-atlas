import { createContext, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { isExport, sourceLink } from '../state/snapshot'
import { cx } from '../util/cx'
import { FileViewer } from './FileViewer'

type Target = { path: string; line: number | null }

type Viewer = { open: (path: string, line: number | null) => void }

const ViewerContext = createContext<Viewer>({ open: () => undefined })

export const useViewer = () => useContext(ViewerContext)

/** An exported page holds no source: GitHub shows the file, when the project is there. */
const openSource = (path: string, line: number | null) => {
  const href = sourceLink(path, line)
  if (href) window.open(href, '_blank', 'noopener,noreferrer')
}

export const ViewerProvider = ({ root, children }: { root: string; children: ReactNode }) => {
  const [target, setTarget] = useState<Target | null>(null)
  const value = useMemo<Viewer>(
    () => ({ open: isExport ? openSource : (path, line) => setTarget({ path, line }) }),
    [],
  )
  return (
    <ViewerContext value={value}>
      {children}
      {target && (
        <FileViewer
          key={`${target.path}:${target.line}`}
          root={root}
          path={target.path}
          line={target.line}
          onClose={() => setTarget(null)}
        />
      )}
    </ViewerContext>
  )
}

type FileLinkProps = {
  file: string
  line?: number | null
  /** What the link reads, where the whole path would not fit. */
  label?: string
  className?: string
  /** What to show in place of the path, which `className` then styles alone. */
  children?: ReactNode
}

const PATH_LOOK = 'font-mono text-[12px] break-all text-accent hover:underline'

/** A file opened in the viewer; from an exported page, on GitHub. */
export const FileLink = ({ file, line = null, label, className, children }: FileLinkProps) => {
  const { open } = useViewer()
  const text = children ?? label ?? (line ? `${file}:${line}` : file)
  const look = children ? className : cx(PATH_LOOK, className)
  const title = label ? file : undefined
  if (!isExport)
    return (
      <button type="button" onClick={() => open(file, line)} title={title} className={look}>
        {text}
      </button>
    )
  const href = sourceLink(file, line)
  if (!href)
    return (
      <span title={title} className={look}>
        {text}
      </span>
    )
  return (
    <a href={href} target="_blank" rel="noreferrer noopener" title={title} className={look}>
      {text}
    </a>
  )
}
