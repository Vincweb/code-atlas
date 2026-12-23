import type { Analysis } from '../../../shared/types'
import { useT } from '../../i18n'

/** The size of what was analysed, on one line: the figures read as context, not as results. */
export const Figures = ({ analysis }: { analysis: Analysis }) => {
  const t = useT()
  const { stats } = analysis
  const nouns = t.learn.stats
  const figures: [number, string][] = [
    [stats.files, nouns.files(stats.files)],
    [stats.lines, nouns.lines(stats.lines)],
    [stats.imports, nouns.imports(stats.imports)],
    [stats.features, nouns.features(stats.features)],
    [stats.functions, nouns.functions(stats.functions)],
    [analysis.graph.cycles.length, nouns.cycles(analysis.graph.cycles.length)],
  ]
  return (
    <ul className="flex flex-wrap items-center gap-x-7 gap-y-2 rounded-xl border border-line bg-panel px-4 py-3">
      {figures.map(([value, noun]) => (
        <li key={noun} className="flex items-baseline gap-1.5">
          <span className="text-[16px] font-bold tabular-nums">
            {value.toLocaleString(t.locale)}
          </span>
          <span className="text-muted">{noun}</span>
        </li>
      ))}
    </ul>
  )
}

export const Glossary = () => {
  const t = useT()
  return (
    <details className="rounded-xl border border-line bg-panel px-4 py-3">
      <summary className="cursor-pointer font-semibold">{t.learn.glossaryTitle}</summary>
      <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
        {t.learn.glossary.map(([term, definition]) => (
          <div key={term}>
            <dt className="font-medium">{term}</dt>
            <dd className="text-[12px] leading-relaxed text-muted">{definition}</dd>
          </div>
        ))}
      </dl>
    </details>
  )
}
