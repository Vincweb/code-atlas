import { useState } from 'react'
import type { Analysis } from '../../../shared/types'
import { cx } from '../../util/cx'
import { useT } from '../../i18n'
import { BAND_BOX, BAND_TEXT, bandOf } from '../../util/score'
import type { Band } from '../../util/score'
import { SinceBaseline } from './SinceBaseline'
import { Trend } from './Trend'

const RING: Record<Band, string> = {
  good: 'stroke-good',
  warn: 'stroke-warn',
  bad: 'stroke-bad',
  none: 'stroke-none',
}

const RADIUS = 52
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

const ScoreRing = ({ score }: { score: number | null }) => {
  const band = bandOf(score)
  const filled = ((score ?? 0) / 100) * CIRCUMFERENCE
  return (
    <svg viewBox="0 0 128 128" className="size-28 shrink-0" aria-hidden="true">
      <circle cx="64" cy="64" r={RADIUS} fill="none" strokeWidth="10" className="stroke-line" />
      <circle
        cx="64"
        cy="64"
        r={RADIUS}
        fill="none"
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${filled} ${CIRCUMFERENCE}`}
        transform="rotate(-90 64 64)"
        className={RING[band]}
      />
      <text
        x="64"
        y="72"
        textAnchor="middle"
        className={cx('text-[30px] font-semibold', `fill-current ${BAND_TEXT[band]}`)}
      >
        {score ?? '–'}
      </text>
    </svg>
  )
}

const SEVERITY_ROWS = [
  ['critical', 1, 8],
  ['high', 3, 4],
  ['medium', 6, 2],
  ['low', 12, 1],
] as const

/** How a score is computed, for whoever asks: it stays folded so the page fits one screen. */
const How = () => {
  const t = useT()
  return (
    <div className="flex basis-full flex-col gap-3 rounded-xl border border-line bg-bg p-4 leading-relaxed">
      {t.learn.how.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <table className="w-fit text-[12px]">
        <thead>
          <tr className="text-left text-muted">
            {t.learn.tableHead.map((label) => (
              <th key={label} className="pr-6 pb-1 font-medium">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SEVERITY_ROWS.map(([severity, half, weight]) => (
            <tr key={severity}>
              <td className="pr-6 font-medium">{t.severity[severity]}</td>
              <td className="pr-6 tabular-nums">{t.learn.problems(half)}</td>
              <td className="tabular-nums">×{weight}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-muted">{t.learn.scale}</p>
    </div>
  )
}

/** The page's answer in one card: the score, what it means, how it moved, where it comes from. */
export const Summary = ({
  analysis,
  packages,
  scope,
}: {
  analysis: Analysis
  /** In a monorepo's whole view, how many packages the score averages. */
  packages?: number | undefined
  /** In a package's view, its name. */
  scope?: string | undefined
}) => {
  const t = useT()
  const [how, setHow] = useState(false)
  const { scores, baseline, rules } = analysis
  const band = bandOf(scores.overall)
  const failing = rules.filter((rule) => rule.status === 'fail').length
  const pending = rules.filter((rule) => rule.status === 'not-run').length

  return (
    <section className="flex flex-wrap gap-6 rounded-2xl border border-line bg-panel px-5 py-5">
      <div className="flex min-w-0 flex-[3_1_460px] flex-wrap items-center gap-6">
        <ScoreRing score={scores.overall} />
        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cx(
                'rounded-full border px-2 text-[12px] leading-5 font-medium',
                BAND_BOX[band],
                BAND_TEXT[band],
              )}
            >
              {t.learn.bands[band]}
            </span>
            <span className="text-muted">
              {scope ? t.packages.score(scope) : t.overview.overall}
            </span>
          </div>
          <h2 className="text-[20px] leading-[1.3] font-bold text-pretty">
            {t.learn.verdict[band]}
          </h2>
          <p className="text-muted">
            {t.learn.tally(failing, rules.length, pending)}
            {packages !== undefined && <> {t.packages.weighted(packages)}</>}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3.5 gap-y-2">
            <SinceBaseline scores={scores} baseline={baseline} />
            <button
              type="button"
              aria-expanded={how}
              onClick={() => setHow(!how)}
              className="font-medium text-accent hover:underline"
            >
              {t.learn.howTitle}
            </button>
            {how && <How />}
          </div>
        </div>
      </div>
      <Trend
        history={analysis.history}
        beta={scores.families.filter((family) => family.beta).map((family) => family.family)}
      />
    </section>
  )
}
