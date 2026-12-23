import { useSyncExternalStore } from 'react'
import { storedStore } from './stored'

export type RecentFamily = { family: string; score: number | null }

/** What the start page shows of a project beyond its score. */
export type RecentDetail = {
  branch: string | null
  families: RecentFamily[]
  rules: number
  failing: number
  /** Results older than the code. */
  stale: number
  /** Points moved since the baseline, on the families both score; null when nothing compares. */
  sinceBaseline: number | null
}

export type RecentProject = {
  root: string
  label: string
  openedAt: string
  overall: number | null
  /** Absent from the entries a version before 0.8 saved. */
  detail?: RecentDetail
}

export const MAX_RECENT = 8

const isRecent = (value: unknown): value is RecentProject =>
  typeof value === 'object' &&
  value !== null &&
  'root' in value &&
  typeof value.root === 'string' &&
  'label' in value &&
  typeof value.label === 'string' &&
  'openedAt' in value &&
  typeof value.openedAt === 'string'

const isDetail = (value: unknown): value is RecentDetail =>
  typeof value === 'object' &&
  value !== null &&
  'families' in value &&
  Array.isArray(value.families) &&
  'rules' in value &&
  typeof value.rules === 'number' &&
  'failing' in value &&
  typeof value.failing === 'number' &&
  'stale' in value &&
  typeof value.stale === 'number'

/** An entry as it was saved, without a detail this version cannot read. */
const readable = (project: RecentProject): RecentProject =>
  project.detail === undefined || isDetail(project.detail)
    ? project
    : { ...project, detail: undefined }

const store = storedStore<RecentProject[]>({
  key: 'code-atlas.recent',
  parse: (saved) => {
    try {
      const raw: unknown = JSON.parse(saved ?? '[]')
      return Array.isArray(raw) ? raw.filter(isRecent).map(readable) : []
    } catch {
      return []
    }
  },
  serialize: (value) => JSON.stringify(value),
})

export const rememberProject = (entry: Omit<RecentProject, 'openedAt'>) => {
  const others = store.get().filter((item) => item.root !== entry.root)
  store.set([{ ...entry, openedAt: new Date().toISOString() }, ...others].slice(0, MAX_RECENT))
}

export const forgetProject = (root: string) =>
  store.set(store.get().filter((item) => item.root !== root))

export const useRecentProjects = () => useSyncExternalStore(store.subscribe, store.get)
