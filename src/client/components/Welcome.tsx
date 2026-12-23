import { useCallback } from 'react'
import { useT } from '../i18n'
import { useProjects } from '../state/queries'
import { useRecentProjects } from '../state/recent'
import { SearchField, useSearchKey } from './palette/SearchField'
import { Prefs } from './Prefs'
import { FILTER_ID } from './welcome/Explorer'
import { Hero } from './welcome/Hero'
import { Mark } from './welcome/Mark'
import { ClaudeCode, Features, Steps, Trust } from './welcome/Pitch'
import { ProjectPicker } from './welcome/ProjectPicker'
import { RecentProjects } from './welcome/RecentProjects'

/**
 * The start page. Someone coming back finds their projects first, with how each stood, and the
 * folders of the machine beside them; on a first launch the pitch takes the projects' place.
 */
export const Welcome = () => {
  const t = useT()
  const projects = useProjects()
  const data = projects.data
  const first = useRecentProjects().length === 0
  const openPicker = () =>
    document.getElementById('open')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  // There is no project to search yet: the search of this page is the folders' own filter.
  const searchFolders = useCallback(() => {
    document.getElementById('open')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    document.getElementById(FILTER_ID)?.focus({ preventScroll: true })
  }, [])
  useSearchKey(searchFolders)

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex min-h-[52px] items-center gap-3 border-b border-line bg-panel px-4 py-2 sm:px-6">
        <Mark className="size-7" />
        <span className="text-[15px] font-bold">code-atlas</span>
        {data && (
          <span className="rounded-full border border-line px-2 font-mono text-[11px] leading-[18px] text-muted">
            v{data.version}
          </span>
        )}
        <span className="ml-auto flex items-center gap-3">
          <SearchField
            placeholder={t.palette.projectPlaceholder}
            label={t.landing.openFolder}
            onOpen={searchFolders}
            className="bg-bg lg:w-[min(300px,30vw)]"
          />
          <Prefs />
        </span>
      </header>

      <main
        className={`mx-auto flex w-full max-w-[1180px] flex-1 flex-col gap-7 px-4 pb-8 sm:px-6 ${first ? 'pt-9' : 'pt-7'}`}
      >
        <Hero first={first} onOpen={openPicker} />
        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="flex min-w-0 flex-col gap-5">
            {first ? <Features /> : <RecentProjects home={data?.home} />}
            <Steps first={first} />
          </div>
          <div className="flex min-w-0 flex-col gap-5">
            <ProjectPicker
              data={data}
              pending={projects.isPending}
              error={projects.error}
              onRetry={() => void projects.refetch()}
            />
            <ClaudeCode />
          </div>
        </div>
        <footer className="mt-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5 border-t border-line pt-4 text-muted">
          <Trust />
          <span>{t.welcome.localOnly}</span>
        </footer>
      </main>
    </div>
  )
}
