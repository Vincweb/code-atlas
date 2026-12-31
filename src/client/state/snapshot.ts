import { API } from '../../shared/routes'
import { SNAPSHOT_ID } from '../../shared/snapshot'
import type { Snapshot } from '../../shared/snapshot'

const embedded = document.getElementById(SNAPSHOT_ID)?.textContent

/** The data of an exported page; null when a server answers this one. */
export const snapshot = embedded ? (JSON.parse(embedded) as Snapshot) : null

/** An exported page has no server behind it: nothing to run, to write or to analyse again. */
export const isExport = snapshot !== null

/** What the server would have answered, for the reads an exported page makes. */
export const answerFrom = (
  { analysis, docs, migrations, version }: Snapshot,
  url: string,
): unknown => {
  const { pathname, searchParams } = new URL(url, 'http://export')
  const answers: Record<string, unknown> = {
    [API.projects]: { cwd: '', home: '', default: null, places: [], version },
    [API.analysis]: analysis,
    [API.doc]: docs[searchParams.get('feature') ?? ''],
    [API.migrations]: migrations,
    [API.runs]: { runs: [] },
  }
  const answer = answers[pathname]
  if (answer) return answer
  throw new Error(
    'An exported page does not hold this: open the project with code-atlas to see it.',
  )
}

/** Where to read a file of the analysed commit, from an exported page. */
export const sourceLink = (file: string, line: number | null) =>
  snapshot?.sourceUrl ? `${snapshot.sourceUrl}${encodeURI(file)}${line ? `#L${line}` : ''}` : null
