/** A score per family, null where the family has no result. */
export type FamilyScores = Record<string, number | null>

export type Comparison = {
  /** How far the mean of the families both sides scored moved, in points. */
  diff: number
  /** The families both sides scored: what the move is measured on. */
  common: string[]
  /** Scored now and not before: left out of the move. */
  added: string[]
  /** Scored before and not now: left out of the move. */
  dropped: string[]
}

const scoredIn = (scores: FamilyScores) =>
  Object.keys(scores).filter((family) => typeof scores[family] === 'number')

/** The mean of some families' scores, as the overall score is the mean of all of them. */
export const meanOn = (scores: FamilyScores, families: string[]) =>
  Math.round(families.reduce((sum, family) => sum + (scores[family] ?? 0), 0) / families.length)

/**
 * The families every one of these sets scored: the scope on which a series of analyses compares.
 * The history holds analyses that did not score the same families, a `--check` without the
 * commands next to a page that counted the audits, and their overall scores draw a jagged line
 * the code never drew.
 */
export const commonFamilies = (series: FamilyScores[]): string[] => {
  const [first, ...rest] = series.map(scoredIn)
  return first ? first.filter((family) => rest.every((scored) => scored.includes(family))) : []
}

/**
 * The scores a comparison reads from a list of families. A family in beta stays out, as it stays
 * out of the overall score.
 */
export const comparable = (
  families: { family: string; score: number | null; beta?: boolean }[],
): FamilyScores =>
  Object.fromEntries(
    families.filter((family) => !family.beta).map((family) => [family.family, family.score]),
  )

/**
 * Two sets of scores compared on the families both of them scored. The overall score is a mean of
 * families, so subtracting two of them compares nothing when one side counts a family the other
 * does not: a baseline never holds the AI audits, and next to an analysis that ran them it read as
 * a drop no change in the code had caused. Null when no family was scored on both sides.
 */
export const compareScores = (now: FamilyScores, before: FamilyScores): Comparison | null => {
  const current = scoredIn(now)
  const earlier = scoredIn(before)
  const common = current.filter((family) => earlier.includes(family))
  if (!common.length) return null
  return {
    diff: meanOn(now, common) - meanOn(before, common),
    common,
    added: current.filter((family) => !earlier.includes(family)),
    dropped: earlier.filter((family) => !current.includes(family)),
  }
}

/** Whether a comparison left a family out: its move is not the move of the two overall scores. */
export const isPartial = (comparison: Comparison) =>
  comparison.added.length + comparison.dropped.length > 0
