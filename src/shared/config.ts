export type Severity = 'critical' | 'high' | 'medium' | 'low'

export const SEVERITIES: Severity[] = ['critical', 'high', 'medium', 'low']

export const KNOWN_FAMILIES = ['architecture', 'clean-code', 'tooling', 'database', 'ai'] as const

export type LayerConfig = {
  name: string
  features: string[]
  siblings?: boolean
}

type RuleBase = {
  id: string
  family: string
  severity: Severity
  title?: string
}

export type StaticRuleConfig = RuleBase &
  (
    | { kind: 'layers' }
    | { kind: 'mutual' }
    | { kind: 'siblings' }
    | { kind: 'no-cycle' }
    | { kind: 'forbid-import'; from: string; to: string; types?: boolean }
    | { kind: 'max-lines'; max: number; files?: string }
    | { kind: 'complexity'; max: number; files?: string }
    | { kind: 'max-params'; max: number; files?: string }
    | { kind: 'pattern'; pattern: string; flags?: string; files?: string; exclude?: string }
    | { kind: 'db-layers' }
    | { kind: 'db-mutual' }
    | { kind: 'db-siblings' }
    | { kind: 'docs'; features?: string }
    | { kind: 'dependency-updates' }
  )

export type CommandRuleConfig = RuleBase & { kind: 'command'; run: string; timeoutSec?: number }

export type AiRuleConfig = RuleBase & {
  kind: 'ai'
  prompt: string
  files?: string
  model?: string
}

/** Dependencies behind their latest major version, or deprecated, as the package manager reports. */
export type OutdatedRuleConfig = RuleBase & { kind: 'outdated'; timeoutSec?: number }

/** Blocks of code written twice among the analysed files, as the project's own jscpd finds them. */
export type DuplicationRuleConfig = RuleBase & { kind: 'duplication'; timeoutSec?: number }

/** The rules that run on demand, never on every analysis. */
export type RunRuleConfig =
  CommandRuleConfig | AiRuleConfig | OutdatedRuleConfig | DuplicationRuleConfig

export type RuleConfig = StaticRuleConfig | RunRuleConfig

export type RuleKind = RuleConfig['kind']

export const RUN_KINDS: RuleKind[] = ['command', 'ai', 'outdated', 'duplication']

/**
 * The run rules that are a program of the project: they cost nothing, so the page starts them
 * together, `--check` runs them, and `--skip-commands` leaves them out.
 */
export const PROGRAM_KINDS: RuleKind[] = ['command', 'duplication']

export const isProgramKind = (kind: RuleKind) => PROGRAM_KINDS.includes(kind)

/** The database rules are in beta: shown and scored, but they never gate `--check`. */
export const DB_KINDS: RuleKind[] = ['db-layers', 'db-mutual', 'db-siblings']

export const isDbKind = (kind: RuleKind) => DB_KINDS.includes(kind)

/** A group of tables: ordered globs over table names, the first matching feature wins. */
export type DbFeatureConfig = { name: string; tables: string[] }

export type DatabaseConfig = {
  config?: string
  features?: DbFeatureConfig[]
  layers?: LayerConfig[]
  allow?: [string, string][]
  junctions?: string[]
}

export type AtlasConfig = {
  include?: string[]
  exclude?: string[]
  tsconfig?: string
  /** Package folders of a monorepo; detected from the package manager when left out. */
  workspaces?: string[]
  features?: string[]
  /** Ordered paths of a feature's doc, with `{feature}` and `{name}`; the first file found wins. */
  docs?: string[]
  layers?: LayerConfig[]
  allow?: [string, string][]
  rules?: RuleConfig[]
  ai?: { model?: string; language?: string }
  database?: DatabaseConfig
}

export type ResolvedDatabaseConfig = {
  config: string | null
  /** null: tables are grouped by the first segment of their name. */
  features: DbFeatureConfig[] | null
  layers: LayerConfig[]
  allow: [string, string][]
  junctions: string[]
}

export type ResolvedConfig = Required<Omit<AtlasConfig, 'ai' | 'database'>> & {
  ai: { model: string; language: string }
  database: ResolvedDatabaseConfig
}

export const CONFIG_FILE = 'code-atlas.json'
export const STATE_DIR = '.code-atlas'

/**
 * The pattern of the default rule on `any`: an annotation, a cast or a type argument. It has a
 * name, where any other pattern is shown as the expression it is.
 */
export const ANY_PATTERN = String.raw`:\s*any\b|\bas\s+any\b|<\s*any\s*>`
