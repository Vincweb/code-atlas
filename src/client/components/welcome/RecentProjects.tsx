import { projectPath } from '../../../shared/routes'
import { useT } from '../../i18n'
import { MAX_RECENT, forgetProject, useRecentProjects } from '../../state/recent'
import type { RecentDetail, RecentFamily, RecentProject } from '../../state/recent'
import { cx } from '../../util/cx'
import { relativeTime } from '../../util/format'
import { tildePath } from '../../util/path'
import { BAND_BOX, BAND_TEXT, bandOf, diffText } from '../../util/score'
import { BranchIcon, ClockIcon, CloseIcon, EqualIcon } from '../icons'
import { Link } from '../Link'

const FamilyPill = ({ family }: { family: RecentFamily }) => {
  const t = useT()
  return (
    <span className="inline-flex items-baseline gap-1.5 rounded-md border border-line bg-bg px-2 py-px text-[12px] whitespace-nowrap">
      <span className="text-muted">{t.families[family.family] ?? family.family}</span>
      {family.score === null ? (
        <span className="text-muted">{t.landing.recent.notRun}</span>
      ) : (
        <span className={cx('font-bold tabular-nums', BAND_TEXT[bandOf(family.score)])}>
          {family.score}
        </span>
      )}
    </span>
  )
}

/** How the project stood at its last analysis: its families, its failing rules, what to know. */
const Detail = ({ detail }: { detail: RecentDetail }) => {
  const t = useT()
  const words = t.landing.recent
  const move = detail.sinceBaseline
  return (
    <>
      <span className="mt-0.5 flex flex-wrap gap-1.5">
        {detail.families.map((family) => (
          <FamilyPill key={family.family} family={family} />
        ))}
      </span>
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
        <span>{words.failing(detail.failing, detail.rules)}</span>
        {detail.stale > 0 && (
          <span className="inline-flex items-center gap-1.5 text-warn">
            <ClockIcon className="size-3.5" />
            {words.stale(detail.stale)}
          </span>
        )}
        {typeof move === 'number' && (
          <span className={cx('inline-flex items-center gap-1.5', diffText(move))}>
            {move === 0 && <EqualIcon className="size-3.5" />}
            {move === 0 ? words.same : words.moved(move)}
          </span>
        )}
      </span>
    </>
  )
}

const Card = ({ project, home }: { project: RecentProject; home: string | undefined }) => {
  const t = useT()
  const band = bandOf(project.overall)
  const branch = project.detail?.branch
  return (
    <li className="flex items-start gap-1 rounded-xl border border-line bg-panel p-1 pr-2 hover:border-accent">
      <Link
        to={projectPath(project.root)}
        className="flex min-w-0 flex-1 flex-wrap items-start gap-3.5 rounded-lg p-3"
      >
        <span
          className={cx(
            'flex size-[52px] shrink-0 items-center justify-center rounded-xl border text-[20px] font-bold tabular-nums',
            BAND_BOX[band],
            BAND_TEXT[band],
          )}
        >
          {project.overall ?? '–'}
        </span>
        <span className="flex min-w-0 flex-[1_1_16rem] flex-col gap-1.5">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-[15px] leading-5 font-bold">{project.label}</span>
            <span
              className={cx(
                'rounded-full border px-2 text-[11px] leading-[18px] font-medium',
                BAND_BOX[band],
                BAND_TEXT[band],
              )}
            >
              {t.learn.bands[band]}
            </span>
            {branch && (
              <span className="inline-flex h-5 max-w-full items-center gap-1 rounded-full border border-line px-2 font-mono text-[11px] text-muted">
                <BranchIcon className="size-3 shrink-0" />
                <span className="truncate">{branch}</span>
              </span>
            )}
          </span>
          <span className="font-mono text-[12px] break-all text-muted">
            {tildePath(project.root, home)}
          </span>
          {project.detail && <Detail detail={project.detail} />}
        </span>
        <span className="shrink-0 text-[12px] leading-5 whitespace-nowrap text-muted">
          {relativeTime(project.openedAt, t.locale)}
        </span>
      </Link>
      <button
        type="button"
        onClick={() => forgetProject(project.root)}
        aria-label={t.landing.recent.remove(project.label)}
        title={t.landing.recent.remove(project.label)}
        className="mt-2 flex size-7 shrink-0 items-center justify-center rounded-md text-muted hover:bg-hover hover:text-text"
      >
        <CloseIcon className="size-3.5" />
      </button>
    </li>
  )
}

/** The projects opened lately, each with how it stood: the way back in, before any pitch. */
export const RecentProjects = ({ home }: { home: string | undefined }) => {
  const t = useT()
  const recent = useRecentProjects()
  return (
    <section className="flex min-w-0 flex-col gap-2.5">
      <h2 className="flex min-h-7 items-center text-[11px] font-semibold tracking-wider text-muted uppercase">
        {t.recent.title}
      </h2>
      <ul className="flex flex-col gap-2.5">
        {recent.map((project) => (
          <Card key={project.root} project={project} home={home} />
        ))}
      </ul>
      <p className="text-[12px] text-muted">{t.landing.recent.note(MAX_RECENT)}</p>
    </section>
  )
}
