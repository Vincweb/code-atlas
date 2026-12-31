import { API, rootQuery } from '../../shared/routes'
import type { CheckVerdict } from '../../shared/report'
import type { RunsPayload } from '../../shared/runs'
import type {
  Analysis,
  BrowsePayload,
  ClaudeStatus,
  DocPayload,
  DraftPayload,
  FilePayload,
  MigrationSqlPayload,
  MigrationsPayload,
  ProjectsPayload,
  SecurityPayload,
  StrixScan,
  StrixScanRequest,
  StrixTools,
} from '../../shared/types'
import { answerFrom, snapshot } from './snapshot'

const errorIn = (payload: unknown) =>
  typeof payload === 'object' &&
  payload !== null &&
  'error' in payload &&
  typeof payload.error === 'string'
    ? payload.error
    : null

/** A refusal from the server: its status, and whether it named a file that is gone. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly missing: boolean,
  ) {
    super(message)
  }
}

const isMissing = (payload: unknown) =>
  typeof payload === 'object' &&
  payload !== null &&
  'missing' in payload &&
  payload.missing === true

/** The payload of an answer, or the server's refusal thrown. */
const answerOf = async <T>(url: string, response: Response): Promise<T> => {
  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok)
    throw new ApiError(
      errorIn(payload) ?? `${url} answered ${response.status}`,
      response.status,
      isMissing(payload),
    )
  return payload as T
}

const read = async <T>(url: string): Promise<T> =>
  snapshot ? (answerFrom(snapshot, url) as T) : answerOf<T>(url, await fetch(url))

export const fetchProjects = () => read<ProjectsPayload>(API.projects)

export const fetchClaudeStatus = () => read<ClaudeStatus>(API.claude)

export const fetchBrowse = (path: string) =>
  read<BrowsePayload>(`${API.browse}?path=${encodeURIComponent(path)}`)

export const fetchAnalysis = (root: string) => read<Analysis>(`${API.analysis}${rootQuery(root)}`)

export const fetchCheck = (root: string) => read<CheckVerdict>(`${API.check}${rootQuery(root)}`)

export const fetchDraft = (root: string) => read<DraftPayload>(`${API.draft}${rootQuery(root)}`)

const post = async <T>(url: string, body?: unknown): Promise<T> =>
  answerOf<T>(
    url,
    await fetch(url, {
      method: 'POST',
      ...(body === undefined
        ? {}
        : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
    }),
  )

export const createConfig = (root: string) =>
  post<{ path: string }>(`${API.createConfig}${rootQuery(root)}`)

export const openInClaude = (root: string, prompt: string) =>
  post<{ opened: true }>(`${API.claudeOpen}${rootQuery(root)}`, { prompt })

export const fetchFile = (root: string, path: string) =>
  read<FilePayload>(`${API.file}${rootQuery(root)}&path=${encodeURIComponent(path)}`)

export const fetchDoc = (root: string, feature: string) =>
  read<DocPayload>(`${API.doc}${rootQuery(root)}&feature=${encodeURIComponent(feature)}`)

export const fetchMigrations = (root: string) =>
  read<MigrationsPayload>(`${API.migrations}${rootQuery(root)}`)

export const fetchMigrationSql = (root: string, folder: string) =>
  read<MigrationSqlPayload>(
    `${API.migrationSql}${rootQuery(root)}&folder=${encodeURIComponent(folder)}`,
  )

export const fetchRuns = (root: string) => read<RunsPayload>(`${API.runs}${rootQuery(root)}`)

export const startRuns = (root: string, rules: string[]) =>
  post<RunsPayload>(`${API.run}${rootQuery(root)}`, { rules })

export const cancelRuns = (root: string, rule: string | null) =>
  post<RunsPayload>(`${API.runCancel}${rootQuery(root)}`, { rule })

export const fetchSecurity = (root: string, run: string | null) =>
  read<SecurityPayload>(
    `${API.security}${rootQuery(root)}${run ? `&run=${encodeURIComponent(run)}` : ''}`,
  )

export const fetchStrixTools = (fresh: boolean) =>
  read<StrixTools>(`${API.securityTools}${fresh ? '?fresh=1' : ''}`)

export const startScan = (root: string, request: StrixScanRequest) =>
  post<{ scan: StrixScan }>(`${API.securityScan}${rootQuery(root)}`, request)

export const cancelScan = (root: string) =>
  post<{ cancelled: boolean }>(`${API.securityCancel}${rootQuery(root)}`)
