import type { MouseEvent } from 'react'
import type { Tab } from '../../../shared/routes'
import type { Analysis } from '../../../shared/types'
import { useT } from '../../i18n'
import { PAGES, scopedPath } from '../../state/router'
import { cx } from '../../util/cx'
import { LINKS } from '../../util/links'
import { BAND_BOX, BAND_TEXT, bandOf } from '../../util/score'
import type { Band } from '../../util/score'
import { useVersion } from '../Footer'
import { PanelIcon } from '../icons'
import { Link } from '../Link'
import { LangSwitch, ThemeSwitch } from '../Prefs'
import { NAV_GROUPS, navBadge } from './model'
import type { NavBadge } from './model'
import { ProjectSwitcher } from './ProjectSwitcher'
import { TAB_ICONS } from './tabIcons'

const PILL = 'rounded-full px-1.5 text-[11px] leading-[18px] font-semibold tabular-nums'

const BadgeText = ({ badge }: { badge: NavBadge }) => {
  if (badge.kind === 'dot')
    return <span className="size-2 rounded-full bg-warn" aria-hidden="true" />
  if (badge.kind === 'score') {
    const band = bandOf(badge.value)
    return (
      <span className={cx(PILL, 'border', BAND_BOX[band], BAND_TEXT[band])}>{badge.value}</span>
    )
  }
  return (
    <span className={cx(PILL, badge.tone === 'bad' ? 'bg-bad-bg text-bad' : 'bg-hover text-muted')}>
      {badge.value}
    </span>
  )
}

const BAND_DOT: Record<Band, string | null> = {
  good: null,
  warn: 'bg-warn',
  bad: 'bg-bad',
  none: null,
}

/** The rail has no room for a number: a dot says the page asks for a look, and only then. */
const dotOf = (badge: NavBadge | null): string | null => {
  if (!badge) return null
  if (badge.kind === 'dot') return 'bg-warn'
  if (badge.kind === 'score') return BAND_DOT[bandOf(badge.value)]
  return badge.tone === 'bad' ? 'bg-bad' : null
}

type Shared = {
  root: string
  /** What the counts are read from: the package in view, or the whole project. */
  analysis: Analysis | undefined
  /** Reduced to a rail of icons. */
  collapsed: boolean
  /** Called when a click opens a page here, not in a new tab. */
  onNavigate: () => void
}

/** A click that opens its link in place: no modifier key, main button. */
const inPlace = (event: MouseEvent) =>
  event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)

const Item = ({ tab, active, shared }: { tab: Tab; active: boolean; shared: Shared }) => {
  const t = useT()
  const { root, analysis, collapsed, onNavigate } = shared
  const badge = navBadge(tab, analysis)
  const dot = dotOf(badge)
  return (
    <Link
      to={scopedPath(root, tab)}
      onClick={(event) => inPlace(event) && onNavigate()}
      aria-current={active ? 'page' : undefined}
      aria-label={collapsed ? t.tabs[tab] : undefined}
      title={collapsed ? t.tabs[tab] : undefined}
      className={cx(
        'relative flex shrink-0 items-center rounded-lg',
        collapsed ? 'size-9 justify-center' : 'min-h-8 gap-2.5 px-2 py-1',
        active
          ? 'bg-hover font-semibold text-text'
          : 'font-medium text-muted hover:bg-hover hover:text-text',
      )}
    >
      <span className={active ? 'text-accent' : undefined}>{TAB_ICONS[tab]}</span>
      {collapsed && dot && (
        <span
          aria-hidden="true"
          className={cx('absolute top-1.5 right-1.5 size-[7px] rounded-full', dot)}
        />
      )}
      {!collapsed && (
        <>
          <span className="min-w-0 flex-1 truncate text-text">{t.tabs[tab]}</span>
          {tab === 'database' && (
            <span className="text-[10px] font-bold tracking-wider text-accent uppercase">
              {t.database.beta}
            </span>
          )}
          {badge && <BadgeText badge={badge} />}
        </>
      )}
    </Link>
  )
}

type Props = Shared & {
  tab: Tab
  /** The whole project, whatever package is in view: the switcher names it. */
  project: Analysis | undefined
  /** Folds or unfolds the menu; absent where it cannot fold, in the phone's drawer. */
  onToggle?: () => void
}

/**
 * The project's menu: every page stays in view with its count, grouped by what one comes for.
 * Nine tabs in a row no longer fitted a 1440 px window in French.
 */
export const Sidebar = ({ tab, project, onToggle, ...shared }: Props) => {
  const t = useT()
  const version = useVersion()
  const { collapsed } = shared
  const item = (id: Tab) => <Item key={id} tab={id} active={id === tab} shared={shared} />
  const stack = cx('flex flex-col', collapsed ? 'items-center gap-1' : 'gap-0.5')
  return (
    <nav
      aria-label={t.tabs.label}
      className={cx(
        'flex h-full flex-col gap-4 border-r border-line bg-panel py-3.5',
        collapsed ? 'w-14 items-center' : 'w-[232px] px-2.5',
      )}
    >
      <ProjectSwitcher root={shared.root} analysis={project} collapsed={collapsed} />
      <div
        className={cx(
          'flex min-h-0 flex-1 flex-col overflow-y-auto',
          collapsed ? 'gap-1' : 'gap-4',
        )}
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.id ?? 'top'} className={stack}>
            {group.id && !collapsed && (
              <p className="px-2 pb-1 text-[11px] font-semibold tracking-wider text-muted uppercase">
                {t.nav.groups[group.id]}
              </p>
            )}
            {group.tabs.filter((id) => PAGES.includes(id)).map(item)}
          </div>
        ))}
      </div>
      <div className={cx(stack, !collapsed && 'gap-2')}>
        {item('config')}
        {!collapsed && (
          <span className="flex items-center justify-between gap-2 px-1">
            <ThemeSwitch />
            <LangSwitch />
          </span>
        )}
        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            aria-label={collapsed ? t.nav.expand : t.nav.collapse}
            title={collapsed ? t.nav.expand : t.nav.collapse}
            className={cx(
              'flex items-center rounded-lg text-muted hover:bg-hover hover:text-text',
              collapsed ? 'size-9 justify-center' : 'h-8 gap-2.5 px-2',
            )}
          >
            <PanelIcon className="size-4" />
            {!collapsed && t.nav.collapse}
          </button>
        )}
        {version && (
          <a
            href={LINKS.releases}
            target="_blank"
            rel="noreferrer"
            title={`code-atlas v${version} · ${t.footer.news}`}
            className={cx(
              'font-mono text-muted hover:text-text',
              collapsed ? 'text-[10px]' : 'px-2 text-[11px]',
            )}
          >
            {collapsed ? version : `code-atlas v${version}`}
          </a>
        )}
      </div>
    </nav>
  )
}
