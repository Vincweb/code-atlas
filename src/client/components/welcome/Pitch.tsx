import type { ReactNode } from 'react'
import { useT } from '../../i18n'
import { MCP_INSTALL } from '../../util/claudePrompt'
import { CopyButton } from '../ui'

const Icon = ({ children }: { children: ReactNode }) => (
  <svg
    viewBox="0 0 24 24"
    className="size-5"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.7}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
)

const ICONS = [
  <Icon key="graph">
    <circle cx="5" cy="6" r="2.2" />
    <circle cx="5" cy="18" r="2.2" />
    <circle cx="19" cy="12" r="2.2" />
    <path d="M7.1 6.8 16.9 11.2M7.1 17.2l9.8-4.4" />
  </Icon>,
  <Icon key="rules">
    <path d="M9 6h11M9 12h11M9 18h11" />
    <path d="m3.5 6 1.2 1.2L7 5M3.5 12l1.2 1.2L7 11M3.5 18l1.2 1.2L7 17" />
  </Icon>,
  <Icon key="terminal">
    <rect x="3" y="4" width="18" height="16" rx="2.5" />
    <path d="m7 9 3 3-3 3M13 15h4" />
  </Icon>,
  <Icon key="shield">
    <path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6L12 3Z" />
    <path d="m9 12 2.2 2.2L15.5 10" />
  </Icon>,
]

const HEADING =
  'flex min-h-7 items-center text-[11px] font-semibold tracking-wider text-muted uppercase'
const CARD = 'rounded-xl border border-line bg-panel p-4'

/** What the tool shows, where the recent projects will be: only on a first launch. */
export const Features = () => {
  const t = useT()
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className={HEADING}>{t.landing.featuresTitle}</h2>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {t.landing.features.map((feature, index) => (
          <article key={feature.title} className={`flex flex-col gap-2 ${CARD}`}>
            <span className="flex size-9 items-center justify-center rounded-lg bg-accent/10 text-accent">
              {ICONS[index]}
            </span>
            <h3 className="text-[14px] font-semibold">{feature.title}</h3>
            <p className="leading-relaxed text-muted">{feature.text}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

export const Steps = ({ first }: { first: boolean }) => {
  const t = useT()
  return (
    <section className={`mt-auto ${CARD}`}>
      <h2 className="text-[14px] font-semibold">
        {first ? t.landing.stepsTitle : t.landing.stepsTitleNew}
      </h2>
      <ol className="mt-3.5 flex flex-col gap-2.5">
        {t.landing.steps.map((step, index) => (
          <li key={step.title} className="flex items-start gap-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-[12px] font-semibold text-white">
              {index + 1}
            </span>
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="font-semibold">{step.title}</span>
              <code className="rounded bg-code-bg px-1.5 py-0.5 font-mono text-[12px] break-all">
                {step.command}
              </code>
              <span className="text-muted">{step.text}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}

export const ClaudeCode = () => {
  const t = useT()
  const words = t.landing.mcp
  return (
    <section className={CARD}>
      <h2 className="text-[14px] font-semibold">{words.title}</h2>
      <p className="mt-1.5 leading-relaxed text-muted">{words.text}</p>
      <span className="mt-2.5 flex items-start gap-2">
        <code className="min-w-0 flex-1 rounded-lg border border-line bg-code-bg px-2.5 py-1.5 font-mono text-[12px] break-all">
          {MCP_INSTALL}
        </code>
        <CopyButton text={MCP_INSTALL} />
      </span>
    </section>
  )
}

export const Trust = () => {
  const t = useT()
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1.5">
      {t.landing.trust.map((item) => (
        <li key={item} className="flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-good" aria-hidden="true" />
          {item}
        </li>
      ))}
    </ul>
  )
}
