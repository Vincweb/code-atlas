import type { Tab } from '../../../shared/routes'
import type { Analysis } from '../../../shared/types'
import { useT } from '../../i18n'
import { isExport } from '../../state/snapshot'
import { formatDuration, relativeTime } from '../../util/format'
import { BranchBadge } from '../BranchBadge'
import { ChevronIcon, MenuIcon, RefreshIcon } from '../icons'
import { SearchField } from '../palette/SearchField'
import { HeaderSkeleton, ProgressBar } from '../skeletons'
import { Badge, Button, Spinner } from '../ui'

type Props = {
  tab: Tab
  analysis: Analysis | undefined
  busy: boolean
  onReanalyse: () => void
  /** Opens the search. */
  onSearch: () => void
  /** Opens the menu where it is not in view, under the `lg` width. */
  onMenu: () => void
}

/** In place of the way to analyse again, how old an exported page is. */
const ExportedAt = ({ analysis }: { analysis: Analysis }) => {
  const t = useT()
  return (
    <time
      dateTime={analysis.analyzedAt}
      title={analysis.analyzedAt}
      className="basis-full text-muted sm:basis-auto"
    >
      {t.project.exported(relativeTime(analysis.analyzedAt, t.locale))}
    </time>
  )
}

/** Where one is, what was analysed, and the way to analyse again. */
export const TopBar = ({ tab, analysis, busy, onReanalyse, onSearch, onMenu }: Props) => {
  const t = useT()
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg">
      <div className="flex min-h-[52px] flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2 sm:px-6">
        <button
          type="button"
          onClick={onMenu}
          aria-label={t.nav.openMenu}
          title={t.nav.openMenu}
          className="-ml-2 flex size-10 shrink-0 items-center justify-center rounded-lg hover:bg-hover lg:hidden"
        >
          <MenuIcon className="size-5" />
        </button>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="hidden min-w-0 items-center gap-2 md:flex">
            {analysis ? (
              <span className="truncate text-muted" title={analysis.root}>
                {analysis.label}
              </span>
            ) : (
              <HeaderSkeleton />
            )}
            <ChevronIcon className="size-3 shrink-0 text-muted" />
          </span>
          <h1 className="shrink-0 text-[14px] font-semibold">{t.tabs[tab]}</h1>
          {analysis && <BranchBadge analysis={analysis} />}
          {analysis?.commit && (
            <code className="hidden font-mono text-muted md:inline">
              {analysis.commit.slice(0, 7)}
            </code>
          )}
          {analysis?.dirty && (
            <Badge className="border-warn-line bg-warn-bg text-warn">{t.project.modified}</Badge>
          )}
        </div>
        {analysis && (
          <SearchField
            placeholder={t.palette.placeholder}
            label={t.palette.open}
            onOpen={onSearch}
            className="lg:w-[min(300px,24vw)]"
          />
        )}
        {isExport ? (
          analysis && <ExportedAt analysis={analysis} />
        ) : (
          <>
            {analysis && (
              <span className="hidden text-muted xl:inline">
                {t.project.analysedIn(formatDuration(analysis.durationMs))}
              </span>
            )}
            <Button
              onClick={onReanalyse}
              disabled={busy}
              aria-label={t.project.reanalyse}
              title={t.project.reanalyse}
              className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg text-text"
            >
              {busy ? <Spinner /> : <RefreshIcon className="size-3.5" />}
              <span className="hidden sm:inline">{t.project.reanalyse}</span>
            </Button>
          </>
        )}
      </div>
      {analysis && busy && (
        <span className="absolute inset-x-0 -bottom-px">
          <ProgressBar />
        </span>
      )}
    </header>
  )
}
