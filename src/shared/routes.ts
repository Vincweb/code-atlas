export const WELCOME_PATH = '/'

export const PROJECT_PATH = '/project'

export const TABS = [
  'overview',
  'graph',
  'docs',
  'rules',
  'audits',
  'security',
  'metrics',
  'database',
  'config',
] as const

export type Tab = (typeof TABS)[number]

export const rootQuery = (root: string) => `?root=${encodeURIComponent(root).replace(/%2F/g, '/')}`

/** A tab of a project, scoped to one package of a monorepo when `pkg` names it. */
export const projectPath = (
  root: string,
  tab: Tab = 'overview',
  rule?: string | null,
  pkg?: string | null,
) =>
  `${PROJECT_PATH}${rootQuery(root)}${tab === 'overview' ? '' : `&tab=${tab}`}${
    pkg ? `&pkg=${encodeURIComponent(pkg).replace(/%2F/g, '/')}` : ''
  }${rule ? `&rule=${encodeURIComponent(rule)}` : ''}`

/** What the graph page shows, as its URL says it: the feature read, and what is filtered out. */
export type GraphView = {
  node: string | null
  /** Only the edges a rule objects to. */
  problems: boolean
  /** The weight under which a plain edge is hidden; null leaves it to the graph. */
  min: number | null
}

export const NO_GRAPH_VIEW: GraphView = { node: null, problems: false, min: null }

/** The part of a graph link that says what to show: nothing for what the graph shows by itself. */
export const graphQuery = ({ node, problems, min }: GraphView) =>
  `${node ? `&node=${encodeURIComponent(node).replace(/%2F/g, '/')}` : ''}${
    problems ? '&edges=problems' : ''
  }${min === null ? '' : `&min=${min}`}`

export const parseGraphView = (params: URLSearchParams): GraphView => {
  const min = Number(params.get('min'))
  return {
    node: params.get('node') || null,
    problems: params.get('edges') === 'problems',
    min: params.has('min') && Number.isInteger(min) && min >= 1 ? min : null,
  }
}

export const API = {
  projects: '/api/projects',
  browse: '/api/browse',
  analysis: '/api/analysis',
  check: '/api/check',
  draft: '/api/draft',
  createConfig: '/api/config/create',
  file: '/api/file',
  doc: '/api/doc',
  runs: '/api/runs',
  run: '/api/run',
  runCancel: '/api/run/cancel',
  claude: '/api/claude',
  claudeOpen: '/api/claude/open',
  security: '/api/security',
  securityTools: '/api/security/tools',
  securityScan: '/api/security/scan',
  securityCancel: '/api/security/cancel',
  migrations: '/api/migrations',
  migrationSql: '/api/migration',
} as const

const CLAUDE_PROMPT_LIMIT = 14000

export const claudeLink = (prompt: string, folder: string) =>
  `claude://code/new?q=${encodeURIComponent(prompt.slice(0, CLAUDE_PROMPT_LIMIT))}&folder=${encodeURIComponent(folder)}`
