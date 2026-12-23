import type { Tab } from '../../../shared/routes'

export type Group = 'features' | 'files' | 'rules' | 'pages' | 'actions'

/** The order the groups are listed in: what one looks for first, then where one can go. */
export const GROUPS: Group[] = ['features', 'files', 'rules', 'pages', 'actions']

export type Action = 'reanalyse' | 'check' | 'projects'

/**
 * What choosing a result does. A result shows a page or a file; the only things it runs are the
 * three actions, none of which spends anything: a rule, an AI audit or a scan is reached, and
 * still started on its own page by a click.
 */
export type Target =
  { kind: 'page'; to: string } | { kind: 'file'; path: string } | { kind: 'action'; action: Action }

export type Item = {
  id: string
  group: Group
  /** The page a result of the pages group stands for. */
  tab?: Tab
  title: string
  detail: string
  /** A path or an identifier, set in the monospace face. */
  mono: boolean
  /** Words searched beside the title: a rule's identifier, what an action does. */
  keywords?: string
  target: Target
}

/** How many results a group shows: the search narrows, the list does not scroll for pages. */
export const LIMITS: Record<Group, number> = {
  features: 5,
  files: 6,
  rules: 5,
  pages: 4,
  actions: 3,
}

/**
 * How well an item answers the words typed, lower is better; null when a word is missing. The
 * last part of a path counts most: one types the name of a file, seldom its folders.
 */
const score = (item: Item, words: string[]): number | null => {
  const title = item.title.toLowerCase()
  const searched = item.keywords ? `${title} ${item.keywords.toLowerCase()}` : title
  if (!words.every((word) => searched.includes(word))) return null
  const first = words[0] ?? ''
  const name = title.slice(title.lastIndexOf('/') + 1)
  if (name === first || title === first) return 0
  if (name.startsWith(first)) return 1
  if (name.includes(first)) return 2
  return title.includes(first) ? 3 : 4
}

const ranked = (items: Item[], words: string[]) =>
  items
    .flatMap((item) => {
      const rank = score(item, words)
      return rank === null ? [] : [{ item, rank }]
    })
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        a.item.title.length - b.item.title.length ||
        a.item.title.localeCompare(b.item.title),
    )
    .map(({ item }) => item)

/**
 * The results of a search, group after group. Nothing typed lists where one can go and what one
 * can do: the features, files and rules wait for a word.
 */
export const search = (items: Item[], query: string): Item[] => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0)
    return items.filter((item) => item.group === 'pages' || item.group === 'actions')
  return GROUPS.flatMap((group) =>
    ranked(
      items.filter((item) => item.group === group),
      words,
    ).slice(0, LIMITS[group]),
  )
}

/** The result a step up or down lands on: the list wraps around. */
export const stepResult = (index: number, delta: number, length: number) =>
  length === 0 ? 0 : (index + delta + length) % length

/** Whether a key press asks for the search: ⌘K on a Mac, Ctrl K elsewhere. */
export const isSearchKey = (
  event: { key: string; metaKey: boolean; ctrlKey: boolean; altKey: boolean; shiftKey: boolean },
  mac: boolean,
) =>
  event.key.toLowerCase() === 'k' &&
  (mac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey) &&
  !event.altKey &&
  !event.shiftKey
