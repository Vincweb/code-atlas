import { useState } from 'react'
import { useT } from '../../i18n'
import { cx } from '../../util/cx'
import { CopyIcon } from '../icons'
import { AtlasArt } from './AtlasArt'

const COMMAND = 'npx @vincweb/code-atlas'

const CommandChip = () => {
  const t = useT()
  const [copied, setCopied] = useState(false)
  const copy = () => {
    void navigator.clipboard.writeText(COMMAND).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }
  return (
    <button
      type="button"
      onClick={copy}
      title={t.landing.copyCommand}
      aria-label={t.landing.copyCommand}
      className="inline-flex h-9 items-center gap-2.5 rounded-lg border border-line bg-code-bg px-3 font-mono text-[12px] hover:bg-hover"
    >
      <span className="text-muted select-none">$</span>
      <span>{COMMAND}</span>
      {copied ? (
        <span className="font-sans text-[11px] text-muted">{t.landing.copied}</span>
      ) : (
        <CopyIcon className="size-3.5 text-muted" />
      )}
    </button>
  )
}

const ScorePill = ({ label, score, tone }: { label: string; score: number; tone: string }) => (
  <span className={`flex items-baseline gap-2 rounded-lg border px-2.5 py-1 ${tone}`}>
    <span className="text-[12px]">{label}</span>
    <span className="text-[15px] font-semibold tabular-nums">{score}</span>
  </span>
)

/**
 * What code-atlas is, in one band. It shrinks once projects are listed under it: someone coming
 * back wants their project, and the pitch has already been read.
 */
export const Hero = ({ first, onOpen }: { first: boolean; onOpen: () => void }) => {
  const t = useT()
  return (
    <section
      className={cx(
        'grid grid-cols-1 items-center gap-x-10 gap-y-6',
        first ? 'lg:grid-cols-[minmax(0,1fr)_470px]' : 'lg:grid-cols-[minmax(0,1fr)_380px]',
      )}
    >
      <div className={cx('flex flex-col items-start', first ? 'gap-4' : 'gap-3')}>
        <span className="rounded-full border border-line bg-panel px-2.5 py-0.5 text-[12px] text-muted">
          {t.landing.eyebrow}
        </span>
        <h1
          className={cx(
            'leading-[1.15] font-bold tracking-tight',
            first ? 'text-[32px] sm:text-[38px]' : 'text-[26px] sm:text-[30px]',
          )}
        >
          {t.landing.title}
          <span className="block text-accent">{t.landing.titleAccent}</span>
        </h1>
        <p className="max-w-[600px] text-[14px] leading-[22px] text-pretty text-muted">
          {first ? t.landing.lead : t.landing.leadShort}
        </p>
        <div className="flex max-w-full flex-wrap items-center gap-2.5">
          {first && (
            <button
              type="button"
              onClick={onOpen}
              className="h-9 rounded-lg bg-accent px-4 text-[13px] font-medium text-white hover:opacity-90"
            >
              {t.landing.cta}
            </button>
          )}
          <CommandChip />
        </div>
      </div>

      <div
        className={cx(
          'atlas-grid rounded-2xl border border-line bg-panel',
          first ? 'p-4' : 'p-3.5',
        )}
      >
        <AtlasArt />
        <div className={cx('flex flex-wrap gap-2', first ? 'mt-3' : 'mt-2')}>
          <ScorePill
            label={t.landing.scores.architecture}
            score={42}
            tone="border-bad-line bg-bad-bg text-bad"
          />
          <ScorePill
            label={t.landing.scores.cleanCode}
            score={58}
            tone="border-warn-line bg-warn-bg text-warn"
          />
          <ScorePill
            label={t.landing.scores.tooling}
            score={100}
            tone="border-good-line bg-good-bg text-good"
          />
        </div>
      </div>
    </section>
  )
}
