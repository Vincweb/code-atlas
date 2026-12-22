import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import type { RuleResult } from '../../shared/types'

/**
 * A stored run with the findings whose file is gone marked as such. A run is kept until its rule
 * runs again, so its findings outlive the files they name, and a link to one opened an error no
 * retry could fix. Read on each analysis and never stored: the file may come back. The count and
 * the score stay the run's own, like the rest of a stale result. A path that leaves the project
 * is left alone: nothing outside the root is looked at.
 */
export const markMissing = (root: string, result: RuleResult): RuleResult => {
  const base = resolve(root)
  const known = new Map<string, boolean>()
  const gone = (file: string | null) => {
    if (file === null) return false
    const cached = known.get(file)
    if (cached !== undefined) return cached
    const full = resolve(base, file)
    const missing = full.startsWith(base + sep) && !existsSync(full)
    known.set(file, missing)
    return missing
  }
  if (!result.violations.some((violation) => gone(violation.file))) return result
  return {
    ...result,
    violations: result.violations.map((violation) =>
      gone(violation.file) ? { ...violation, missing: true } : violation,
    ),
  }
}
