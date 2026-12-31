import type { DocPayload } from './docs'
import type { Analysis, MigrationsPayload } from './types'

/** The element of an exported page that holds its snapshot, as JSON. */
export const SNAPSHOT_ID = 'code-atlas-snapshot'

/** What an exported page shows without a server: the answers it would have fetched. */
export type Snapshot = {
  analysis: Analysis
  /** The doc of each documented feature, by feature id. */
  docs: Record<string, DocPayload>
  migrations: MigrationsPayload | null
  /** Where the analysed commit's files are on GitHub, ending in `/`; null without such a remote. */
  sourceUrl: string | null
  /** The code-atlas that wrote the page. */
  version: string
}
