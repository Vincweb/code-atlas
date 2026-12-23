import { compareScores, isPartial } from '../../../shared/compare'
import type { Comparison } from '../../../shared/compare'
import type { HistoryEntry } from '../../../shared/types'
import { cx } from '../../util/cx'
import { useT } from '../../i18n'
import { bandOf, diffText } from '../../util/score'
import type { Band } from '../../util/score'
import { trendOf, without } from './model'
import type { TrendPoint } from './model'

const WIDTH = 320
const HEIGHT = 64
const PAD = 6
const MAX_POINTS = 30

const STROKE: Record<Band, string> = {
  good: 'stroke-good',
  warn: 'stroke-warn',
  bad: 'stroke-bad',
  none: 'stroke-muted',
}

const FILL: Record<Band, string> = {
  good: 'fill-good',
  warn: 'fill-warn',
  bad: 'fill-bad',
  none: 'fill-muted',
}

/** A score axis never narrower than this, so that noise of a point or two stays flat. */
const MIN_SPAN = 20
const MARGIN = 4

/** The axis around the scores shown, within 0–100: a flat line at 79 would hide a drop to 72. */
const axisOf = (scores: number[]) => {
  const min = Math.min(...scores)
  const max = Math.max(...scores)
  const middle = (min + max) / 2
  const half = Math.max(MIN_SPAN, max - min + 2 * MARGIN) / 2
  const low = Math.max(0, Math.min(100 - 2 * half, middle - half))
  return { low, high: Math.min(100, low + 2 * half) }
}

/** Where each point sits: one column per analysis, the height read on a shared axis. */
const placer = (points: TrendPoint[]) => {
  const scores = points.flatMap((point) =>
    point.scoped === null ? [point.recorded] : [point.recorded, point.scoped],
  )
  const { low, high } = axisOf(scores)
  const step = points.length > 1 ? (WIDTH - 2 * PAD) / (points.length - 1) : 0
  return {
    x: (index: number) => PAD + index * step,
    y: (score: number) => PAD + ((high - score) / (high - low)) * (HEIGHT - 2 * PAD),
  }
}

/**
 * The move between the last two points, on the families both analyses scored: a `--check` that
 * skips the commands and the page that counts the audits do not record the same families.
 */
const LastMove = ({
  last,
  previous,
  beta,
}: {
  last: TrendPoint
  previous: TrendPoint
  /** The families the overall score leaves out. */
  beta: string[]
}) => {
  const t = useT()
  const words = t.learn.trend
  const compared: Comparison | null = compareScores(
    without(last.entry.families, beta),
    without(previous.entry.families, beta),
  )
  const partial = compared !== null && isPartial(compared)
  const diff = compared ? compared.diff : last.recorded - previous.recorded
  const names = (families: string[]) =>
    families.map((family) => t.families[family] ?? family).join(', ')
  return (
    <span
      className={cx('font-medium', diffText(diff))}
      title={
        partial
          ? words.scope(names(compared.common), names([...compared.added, ...compared.dropped]))
          : undefined
      }
    >
      {words.sincePrevious(diff, previous.entry.commit)}
      {partial && ` ${words.sameFamilies}`}
    </span>
  )
}

const Frame = ({
  count,
  dashed,
  children,
}: {
  count: number
  dashed?: boolean
  children: React.ReactNode
}) => {
  const words = useT().learn.trend
  return (
    <div
      className={cx(
        'flex min-w-0 flex-[2_1_320px] flex-col gap-2 rounded-xl border border-line px-4 py-3.5',
        dashed && 'border-dashed',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-wider text-muted uppercase">
          {words.title}
        </span>
        <span className="text-[12px] text-muted">{words.recorded(count)}</span>
      </div>
      {children}
    </div>
  )
}

/**
 * The score at each recorded commit, oldest first: the direction the code takes, which one number
 * cannot show. Where the analyses did not score the same families, the solid line is their mean
 * on the families all of them scored, and the recorded scores stay beside it, dotted.
 */
export const Trend = ({ history, beta }: { history: HistoryEntry[]; beta: string[] }) => {
  const t = useT()
  const words = t.learn.trend
  const { scope, points } = trendOf(history.slice(-MAX_POINTS), beta)
  const last = points[points.length - 1]
  const previous = points[points.length - 2]
  if (!last || !previous)
    return (
      <Frame count={points.length} dashed>
        <p className="text-[12px] leading-relaxed text-pretty text-muted">{words.noneYet}</p>
      </Frame>
    )

  const place = placer(points)
  const main = (point: TrendPoint) => point.scoped ?? point.recorded
  const band = bandOf(main(last))
  const lineOf = (read: (point: TrendPoint) => number) =>
    points.map((point, index) => `${place.x(index)},${place.y(read(point))}`).join(' ')
  const line = lineOf(main)
  const floor = HEIGHT - PAD
  const area = `${line} ${place.x(points.length - 1)},${floor} ${place.x(0)},${floor}`
  const scores = points.map((point) => point.recorded)
  const summary = words.label(points.length, Math.min(...scores), Math.max(...scores))
  const names = scope.map((family) => t.families[family] ?? family).join(', ')

  return (
    <Frame count={points.length}>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={summary}
        className="h-16 w-full"
        preserveAspectRatio="none"
      >
        <title>{summary}</title>
        <polygon points={area} className={cx(FILL[band], 'opacity-10')} />
        {scope.length > 0 && (
          <polyline
            points={lineOf((point) => point.recorded)}
            fill="none"
            strokeWidth="1.5"
            strokeDasharray="1 4"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className="stroke-muted"
          />
        )}
        <polyline
          points={line}
          fill="none"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className={STROKE[band]}
        />
        {points.map((point, index) => (
          <circle
            key={point.entry.at}
            cx={place.x(index)}
            cy={place.y(main(point))}
            r={point === last ? 3.5 : 2}
            className={cx(FILL[band], point === last ? '' : 'opacity-50')}
          >
            <title>
              {words.point(point.entry, point.recorded)}
              {point.scoped !== null && ` · ${words.onScope(point.scoped)}`}
            </title>
          </circle>
        ))}
      </svg>
      <p className="text-[12px] text-muted">
        <LastMove last={last} previous={previous} beta={beta} />
        {scope.length > 0 && <> · {words.constant(names)}</>}
      </p>
    </Frame>
  )
}
