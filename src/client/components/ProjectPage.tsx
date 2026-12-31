import type { ComponentType } from 'react'
import type { Tab } from '../../shared/routes'
import type { Analysis } from '../../shared/types'
import { useT } from '../i18n'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAnalysis, useInvalidateAnalysis } from '../state/queries'
import { rememberProject } from '../state/recent'
import { isExport } from '../state/snapshot'
import { setSidebarCollapsed, useSidebarCollapsed } from '../state/sidebar'
import { scopeAnalysis } from '../../shared/scope'
import { AuditsTab } from './audits/AuditsTab'
import { ConfigTab } from './ConfigTab'
import { DatabaseTab } from './database/DatabaseTab'
import { DocsTab } from './docs/DocsTab'
import { Footer } from './Footer'
import { GraphTab } from './graph/GraphTab'
import { MetricsTab } from './metrics/MetricsTab'
import { Overview } from './Overview'
import { PackageBar } from './PackageBar'
import { Sidebar } from './nav/Sidebar'
import { TopBar } from './nav/TopBar'
import { Palette } from './palette/Palette'
import { useSearchKey } from './palette/SearchField'
import { snapshotOf } from './welcome/snapshot'
import { RulesTab } from './rules/RulesTab'
import { useRunsWatcher } from '../state/runs'
import { SecurityTab } from './security/SecurityTab'
import { TabSkeleton } from './skeletons'
import { ErrorBox, Spinner } from './ui'
import { ViewerProvider } from './viewer'

type Props = { root: string; tab: Tab; pkg: string | null }

/** The tabs that read the project as a whole, whatever package the page is scoped to. */
const UNSCOPED: Tab[] = ['config', 'security', 'database']

const TAB_VIEWS: Record<Tab, ComponentType<{ analysis: Analysis; root: string }>> = {
  overview: Overview,
  graph: GraphTab,
  docs: DocsTab,
  rules: RulesTab,
  audits: AuditsTab,
  security: SecurityTab,
  metrics: MetricsTab,
  database: DatabaseTab,
  config: ConfigTab,
}

export const ProjectPage = ({ root, tab, pkg }: Props) => {
  const t = useT()
  const query = useAnalysis(root)
  const reanalyse = useInvalidateAnalysis(root)
  useRunsWatcher(root)
  const analysis = query.data
  const scoped = useMemo(() => analysis && scopeAnalysis(analysis, pkg), [analysis, pkg])
  const TabView = TAB_VIEWS[tab]
  const collapsed = useSidebarCollapsed()
  const [drawer, setDrawer] = useState(false)
  const [searching, setSearching] = useState(false)
  const toggleSearch = useCallback(() => setSearching((open) => !open), [])
  useSearchKey(toggleSearch)
  // A click on a page of the menu starts it at its top, before the page scrolls to what it shows.
  const arrive = () => {
    window.scrollTo(0, 0)
    setDrawer(false)
  }
  const menu = { root, tab, project: analysis, analysis: scoped, onNavigate: arrive }
  useEffect(() => {
    if (!drawer) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawer(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [drawer])

  const folder = (analysis?.root ?? root).split('/').filter(Boolean).pop()
  useEffect(() => {
    document.title = folder && folder !== '.' ? `code-atlas · ${folder}` : 'code-atlas'
  }, [folder])

  useEffect(() => {
    // The whole project, whatever package is in view: the start page lists projects.
    if (analysis && !isExport) rememberProject(snapshotOf(analysis))
  }, [analysis])

  return (
    <ViewerProvider root={root}>
      <div className="flex min-h-screen">
        <div className="sticky top-0 z-30 hidden h-screen shrink-0 lg:block">
          <Sidebar
            {...menu}
            collapsed={collapsed}
            onToggle={() => setSidebarCollapsed(!collapsed)}
          />
        </div>
        {drawer && (
          <div data-overlay className="fixed inset-0 z-40 flex lg:hidden">
            <Sidebar {...menu} collapsed={false} />
            <button
              type="button"
              aria-label={t.nav.closeMenu}
              onClick={() => setDrawer(false)}
              className="flex-1 bg-black/50"
            />
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar
            tab={tab}
            analysis={analysis}
            busy={query.isFetching}
            onReanalyse={() => void reanalyse()}
            onSearch={() => setSearching(true)}
            onMenu={() => setDrawer(true)}
          />
          <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-4 py-5 sm:px-6">
            {analysis && <PackageBar analysis={analysis} root={root} tab={tab} pkg={pkg} />}
            {query.isPending && (
              <div className="flex flex-col gap-4">
                <p role="status" className="flex items-center gap-2 text-muted">
                  <Spinner /> {t.project.analysing}
                </p>
                <TabSkeleton tab={tab} />
              </div>
            )}
            {query.error && (
              <ErrorBox message={query.error.message} onRetry={() => void query.refetch()} />
            )}
            {analysis && scoped && (
              <TabView
                key={pkg ?? ''}
                analysis={UNSCOPED.includes(tab) ? analysis : scoped}
                root={root}
              />
            )}
          </main>
          <Footer width="max-w-7xl" />
        </div>
      </div>
      {searching && scoped && (
        <Palette
          root={root}
          analysis={scoped}
          onReanalyse={() => void reanalyse()}
          onClose={() => setSearching(false)}
        />
      )}
    </ViewerProvider>
  )
}
