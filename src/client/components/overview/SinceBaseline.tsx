import { comparable, compareScores, isPartial } from '../../../shared/compare'
import type { Baseline, Scores } from '../../../shared/types'
import { useT } from '../../i18n'
import { diffText } from '../../util/score'

/**
 * The move since the baseline, measured on the families both of them score and coloured by its
 * direction; the families only one of them scores are named instead of weighing on the number.
 */
export const SinceBaseline = ({
  scores,
  baseline,
}: {
  scores: Scores
  baseline: Baseline | null
}) => {
  const t = useT()
  const compared =
    baseline && compareScores(comparable(scores.families), comparable(baseline.scores.families))
  if (!compared) return null
  const names = (families: string[]) =>
    families.map((family) => t.families[family] ?? family).join(', ')
  return (
    <>
      {' '}
      <span className={diffText(compared.diff)}>
        {isPartial(compared)
          ? t.learn.sinceBaselineOn(compared.diff, compared.common.length)
          : t.learn.sinceBaseline(compared.diff)}
      </span>
      {compared.added.length > 0 && <> {t.learn.notInBaseline(names(compared.added))}</>}
      {compared.dropped.length > 0 && <> {t.learn.onlyInBaseline(names(compared.dropped))}</>}
    </>
  )
}
