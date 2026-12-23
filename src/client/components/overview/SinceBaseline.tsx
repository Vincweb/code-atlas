import { comparable, compareScores, isPartial } from '../../../shared/compare'
import type { Baseline, Scores } from '../../../shared/types'
import { useT } from '../../i18n'
import { shortDate } from '../../util/format'
import { cx } from '../../util/cx'
import { diffText } from '../../util/score'
import { EqualIcon } from '../icons'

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
  if (!baseline || !compared) return null
  const names = (families: string[]) =>
    families.map((family) => t.families[family] ?? family).join(', ')
  const { diff } = compared
  return (
    <>
      <span
        className={cx(
          'inline-flex min-h-[26px] items-center gap-1.5 rounded-full border border-line bg-bg px-2.5 font-medium',
          diff !== 0 && diffText(diff),
        )}
      >
        {diff === 0 && <EqualIcon className="size-3.5 text-muted" />}
        {t.learn.baselineMove(diff, shortDate(baseline.savedAt, t.locale))}
      </span>
      {isPartial(compared) && (
        <span className="order-last basis-full text-[12px] text-muted">
          {t.learn.baselineOn(compared.common.length)}
          {compared.added.length > 0 && <> {t.learn.notInBaseline(names(compared.added))}</>}
          {compared.dropped.length > 0 && <> {t.learn.onlyInBaseline(names(compared.dropped))}</>}
        </span>
      )}
    </>
  )
}
