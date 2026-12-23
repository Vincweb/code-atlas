import { useEffect, useRef, useState } from 'react'
import { projectPath } from '../../../shared/routes'
import type { Analysis } from '../../../shared/types'
import { useT } from '../../i18n'
import { useProjects } from '../../state/queries'
import { useRecentProjects } from '../../state/recent'
import type { RecentProject } from '../../state/recent'
import { cx } from '../../util/cx'
import { tildePath } from '../../util/path'
import { BAND_BOX, BAND_TEXT, bandOf } from '../../util/score'
import { ChevronIcon } from '../icons'
import { Link } from '../Link'
import { Mark } from '../welcome/Mark'

const OTHERS = 5

const Heading = ({ children }: { children: string }) => (
  <p className="px-2 pt-1 text-[11px] font-semibold tracking-wider text-muted uppercase">
    {children}
  </p>
)

const Other = ({ project, home }: { project: RecentProject; home: string | undefined }) => {
  const band = bandOf(project.overall)
  return (
    <Link
      to={projectPath(project.root)}
      className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-hover"
    >
      <span
        className={cx(
          'flex h-6 min-w-8 shrink-0 items-center justify-center rounded-md border px-1 text-[11px] font-semibold tabular-nums',
          BAND_BOX[band],
          BAND_TEXT[band],
        )}
      >
        {project.overall ?? '–'}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{project.label}</span>
        <span className="block truncate font-mono text-[11px] text-muted">
          {tildePath(project.root, home)}
        </span>
      </span>
    </Link>
  )
}

/** Closes what is open on a click elsewhere or on Escape. */
const useDismiss = (open: boolean, close: () => void) => {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (event: MouseEvent) => {
      if (event.target instanceof Node && !box.current?.contains(event.target)) close()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, close])
  return box
}

type Props = { root: string; analysis: Analysis | undefined; collapsed: boolean }

/**
 * The project's name at the head of the menu, and the way to another one. The folder's full path
 * waits behind it: on the title line it took the width the page needs.
 */
export const ProjectSwitcher = ({ root, analysis, collapsed }: Props) => {
  const t = useT()
  const [open, setOpen] = useState(false)
  const box = useDismiss(open, () => setOpen(false))
  const recent = useRecentProjects()
  const home = useProjects().data?.home
  const here = analysis?.root ?? root
  const others = recent.filter((project) => project.root !== here).slice(0, OTHERS)

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((shown) => !shown)}
        aria-expanded={open}
        aria-label={t.nav.switchProject}
        title={t.nav.switchProject}
        className={cx(
          'flex items-center rounded-lg text-left hover:bg-hover',
          collapsed ? 'size-9 justify-center' : 'w-full gap-2.5 px-2 py-1.5',
        )}
      >
        <Mark className="size-7 shrink-0" />
        {!collapsed && (
          <>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[14px] leading-[18px] font-bold">
                {analysis?.label ?? here.split('/').filter(Boolean).pop()}
              </span>
              {analysis && (
                <span className="truncate text-[11px] leading-4 text-muted">
                  {t.nav.size(analysis.stats.files, analysis.stats.features)}
                </span>
              )}
            </span>
            <ChevronIcon className="size-3.5 rotate-90 text-muted" />
          </>
        )}
      </button>
      {open && (
        <div className="absolute top-full left-0 z-40 mt-1 flex w-72 flex-col gap-1 rounded-xl border border-line bg-panel p-1.5 shadow-xl">
          <Heading>{t.nav.thisProject}</Heading>
          <p className="px-2 pb-1 font-mono text-[12px] break-all text-muted">
            {tildePath(here, home)}
          </p>
          {others.length > 0 && <Heading>{t.nav.otherProjects}</Heading>}
          {others.map((project) => (
            <Other key={project.root} project={project} home={home} />
          ))}
          <Link
            to="/"
            className="mt-1 flex items-center gap-2 rounded-lg border-t border-line px-2 py-2 font-medium hover:bg-hover"
          >
            <span aria-hidden="true">←</span>
            {t.nav.allProjects}
          </Link>
        </div>
      )}
    </div>
  )
}
