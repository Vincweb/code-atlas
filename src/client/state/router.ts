import { useSyncExternalStore } from 'react'
import { PROJECT_PATH, TABS, graphQuery, parseGraphView, projectPath } from '../../shared/routes'
import type { GraphView, Tab } from '../../shared/routes'
import { isExport, snapshot } from './snapshot'

export type Route = {
  view: 'welcome' | 'project'
  root: string
  tab: Tab
  rule: string | null
  /** The monorepo package the page is scoped to. */
  pkg: string | null
  /** What the graph page shows: its selection and its filters. */
  graph: GraphView
}

/** The pages there are to open: an export leaves the security reports out. */
export const PAGES: readonly Tab[] = isExport ? TABS.filter((tab) => tab !== 'security') : TABS

const isTab = (value: string | null): value is Tab => PAGES.some((tab) => tab === value)

/**
 * An exported page keeps its address in memory: it may be a local file or sit in a sandboxed
 * frame, where only a plain `#name` is safe. The real hash carries the tab, nothing else.
 */
const exportAddress = () => {
  const tab = window.location.hash.slice(1)
  return new URL(
    projectPath(snapshot?.analysis.root ?? '', isTab(tab) ? tab : 'overview'),
    'http://export',
  )
}

let address = isExport ? exportAddress() : null

const currentUrl = () => address ?? new URL(window.location.href)

const parse = (): Route => {
  const url = currentUrl()
  const pathname = url.pathname.replace(/\/+$/, '') || '/'
  const tab = url.searchParams.get('tab')
  return {
    view: pathname === PROJECT_PATH ? 'project' : 'welcome',
    root: url.searchParams.get('root') ?? '',
    tab: isTab(tab) ? tab : 'overview',
    rule: url.searchParams.get('rule'),
    pkg: url.searchParams.get('pkg') || null,
    graph: parseGraphView(url.searchParams),
  }
}

/** One snapshot for the page, at module level, so every component sees the same URL. */
let route = parse()
const listeners = new Set<() => void>()

const publish = () => {
  route = parse()
  for (const listener of listeners) listener()
}

if (isExport)
  window.addEventListener('hashchange', () => {
    const next = exportAddress()
    if ((next.searchParams.get('tab') ?? 'overview') === route.tab) return
    address = next
    publish()
  })
else window.addEventListener('popstate', publish)

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useRoute = () => useSyncExternalStore(subscribe, () => route)

/** The package the page is scoped to. */
export const usePkg = () => useRoute().pkg

/** A link within the project that keeps the package the page is scoped to; the tabs that read the
 * project as a whole drop it. */
export const scopedPath = (root: string, tab: Tab = 'overview', rule?: string | null) =>
  projectPath(
    root,
    tab,
    rule,
    tab === 'config' || tab === 'security' || tab === 'database' ? null : route.pkg,
  )

/** The graph page on a view of it: a feature selected, a filter set. */
export const graphPath = (root: string, view: GraphView) =>
  `${scopedPath(root, 'graph')}${graphQuery(view)}`

export const navigate = (to: string, { replace = false }: { replace?: boolean } = {}) => {
  if (address) {
    address = new URL(to, address)
    publish()
    window.location.hash = route.tab
    return
  }
  if (replace) window.history.replaceState(null, '', to)
  else window.history.pushState(null, '', to)
  publish()
}

/** What a link shows in its `href`: an exported page has no address but its tab. */
export const hrefOf = (to: string) =>
  isExport ? `#${new URL(to, 'http://export').searchParams.get('tab') ?? 'overview'}` : to

/** The name after the address's `#`, decoded; empty when there is none. */
export const hashName = () => {
  try {
    return decodeURIComponent(currentUrl().hash.slice(1))
  } catch {
    return ''
  }
}

/** Names the selection after the `#`, without a step in the browser's history. */
export const replaceHash = (name: string) => {
  if (address) {
    address.hash = encodeURIComponent(name)
    return
  }
  const { pathname, search } = window.location
  window.history.replaceState(
    window.history.state,
    '',
    `${pathname}${search}#${encodeURIComponent(name)}`,
  )
}
