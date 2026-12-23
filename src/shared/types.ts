import type { Graph as MigrationGraph } from 'drizzle-graph'
import type { CiCheck } from './ci'
import type { DatabaseResult } from './database'
import type { FeatureDoc } from './docs'
import type { HistoryEntry } from './report'
import type { AtlasConfig, ResolvedConfig, RuleKind, Severity } from './config'

export type ImportKind = 'static' | 'reexport' | 'dynamic' | 'type'

export type FileNode = {
  path: string
  feature: string
  /** The workspace package that holds the file; null outside a monorepo. */
  package: string | null
  lines: number
}

export type PackageRef = { dir: string; name: string }

export type ImportEdge = {
  from: string
  to: string
  line: number
  kind: ImportKind
}

export type EdgeClass =
  'down' | 'up' | 'mutual' | 'sibling' | 'lateral' | 'allowed' | 'unlayered' | 'junction'

export type FeatureNode = {
  id: string
  layer: number | null
  files: number
  lines: number
  ca: number
  ce: number
  instability: number
}

export type FeatureEdge = {
  from: string
  to: string
  weight: number
  class: EdgeClass
  imports: { file: string; line: number; target: string }[]
}

export type LayerInfo = {
  name: string
  siblings: boolean
}

export type Graph = {
  layers: LayerInfo[]
  features: FeatureNode[]
  edges: FeatureEdge[]
  cycles: string[][]
}

export type FunctionMetric = {
  file: string
  line: number
  name: string
  complexity: number
  params: number
  lines: number
}

export type EngineStats = {
  files: number
  lines: number
  imports: number
  typeImports: number
  features: number
  functions: number
}

export type EngineResult = {
  ts: { version: string; projects: string[] }
  files: FileNode[]
  imports: ImportEdge[]
  graph: Graph
  functions: FunctionMetric[]
  stats: EngineStats
  /** The workspace packages that hold files; empty outside a monorepo. */
  packages: PackageRef[]
  database: DatabaseResult | null
  /** The doc of each feature, and in a monorepo of each package. */
  docs: FeatureDoc[]
  warnings: string[]
}

export type Violation = {
  file: string | null
  line: number | null
  message: string
  /** In a monorepo, the package it counts against; null when no single package owns it. */
  package?: string | null
  /** The file it names is no longer in the project: the run that found it is older than that. */
  missing?: boolean
  /** The last line of the block, when the finding is a block and not a line. */
  endLine?: number
  /** Where the same code stands again, for a duplicated block. */
  other?: { file: string; line: number; endLine: number }
}

/** What it takes to measure duplicated code here, for the page that suggests it. */
export type DuplicationSetup = {
  /** The rule of the config that measures it; null when none does. */
  rule: string | null
  /** jscpd is in the project's node_modules. */
  installed: boolean
  /** The project's package.json asks for jscpd. */
  declared: boolean
  /** The command that adds jscpd with the project's package manager. */
  install: string
}

export type RuleStatus = 'pass' | 'fail' | 'not-run' | 'error'

export type RuleResult = {
  id: string
  family: string
  severity: Severity
  kind: RuleKind
  title: string
  status: RuleStatus
  count: number
  /** 0–100, null while the rule has no result. */
  score: number | null
  /** In a monorepo, the violations of each package the rule applies to. */
  packages?: Record<string, number>
  /** In a monorepo, the violations no single package owns. */
  unattributed?: number
  violations: Violation[]
  ranAt: string | null
  commit: string | null
  stale: boolean
  error: string | null
  /**
   * The model that answered an ai rule's last run, as Claude Code named it: the config holds an
   * alias, and an alias moves on with each new model.
   */
  model?: string
}

export type FamilyScore = {
  family: string
  score: number | null
  rules: number
  failing: number
  pending: number
  /** Every rule of the family is in beta: the family is scored but left out of the overall score. */
  beta: boolean
}

export type Scores = {
  overall: number | null
  families: FamilyScore[]
}

export type ConfigSource = 'file' | 'cli' | 'default'

export type Distributions = { complexity: Distribution; fileLines: Distribution }

export type PackageInfo = PackageRef & {
  scores: Scores
  stats: EngineStats
  distribution: Distributions
}

export type Workspace = {
  packages: PackageInfo[]
  /** One node per package, one edge per package that imports another. */
  graph: Graph
}

export type Analysis = {
  root: string
  label: string
  config: ResolvedConfig
  configSource: ConfigSource
  configPath: string | null
  commit: string | null
  dirty: boolean
  /** The branch analysed, null on a detached HEAD or outside git. */
  branch: string | null
  defaultBranch: string | null
  analyzedAt: string
  durationMs: number
  ts: EngineResult['ts']
  stats: EngineStats
  graph: Graph
  files: FileNode[]
  functions: FunctionMetric[]
  database: DatabaseResult | null
  docs: FeatureDoc[]
  rules: RuleResult[]
  scores: Scores
  baseline: Baseline | null
  audits: AuditsInfo
  distribution: Distributions
  workspace: Workspace | null
  describeCommand: string
  warnings: string[]
  /** The recorded analyses of the branch analysed, oldest first. */
  history: HistoryEntry[]
  /** Where the project's pipelines run `code-atlas --check`: empty when none does. */
  ci: CiCheck[]
  duplication: DuplicationSetup
}

export type Bucket = { min: number; max: number | null; count: number }

export type Distribution = { buckets: Bucket[]; average: number; max: number; total: number }

export type AuditPreview = {
  id: string
  model: string
  prompt: string
  args: string[]
}

export type AuditsInfo = {
  schema: string
  tools: string[]
  items: AuditPreview[]
}

export type PackageBaseline = { scores: Scores; violations: Record<string, number> }

export type Baseline = {
  commit: string | null
  /** The branch it was recorded on; absent from the baselines recorded before branches were. */
  branch?: string | null
  savedAt: string
  scores: Scores
  violations: Record<string, number>
  packages?: Record<string, PackageBaseline>
}

export type RunEvent =
  | { type: 'start'; rule: string; kind: RuleKind; at: string }
  | { type: 'progress'; message: string }
  | { type: 'done'; result: RuleResult }
  | { type: 'error'; message: string }

export type Place = {
  kind: 'home' | 'cwd' | 'folder'
  name: string
  path: string
}

export type ClaudeStatus = { found: boolean; version: string | null }

export type ProjectsPayload = {
  cwd: string
  home: string
  default: string | null
  places: Place[]
  version: string
}

export type FolderEntry = {
  name: string
  path: string
  isProject: boolean
  isGit: boolean
  hasConfig: boolean
}

export type BrowsePayload = {
  path: string
  parent: string | null
  home: string
  isProject: boolean
  hasConfig: boolean
  directories: FolderEntry[]
}

export type FilePayload = {
  path: string
  text: string
}

export type DraftPayload = {
  config: AtlasConfig
  text: string
}

export type { CiCheck, CiProvider } from './ci'

export { STRIX_MODES } from './strix'
export type {
  SecurityPayload,
  StrixCiFile,
  StrixCiStep,
  StrixFinding,
  StrixIntegration,
  StrixLocation,
  StrixMode,
  StrixRun,
  StrixRunSummary,
  StrixScan,
  StrixScanPhase,
  StrixScanRequest,
  StrixSeverity,
  StrixSkill,
  StrixTools,
} from './strix'

export type {
  DatabaseResult,
  DbColumn,
  DbEnum,
  DbForeignKey,
  DbMigrationsInfo,
  DbRef,
  DbStats,
  DbTable,
  DrizzleConfigInfo,
} from './database'

export type MigrationsPayload = { dir: string; graph: MigrationGraph }

export type MigrationSqlPayload = { folder: string; sql: string }

export type { CheckReport, HistoryEntry, NewRule, Regression } from './report'

export type { DocPayload, FeatureDoc } from './docs'
