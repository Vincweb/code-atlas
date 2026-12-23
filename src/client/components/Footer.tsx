import { useT } from '../i18n'
import { useProjects } from '../state/queries'
import { cx } from '../util/cx'
import { LINKS } from '../util/links'
import { Mark } from './welcome/Mark'
import { Trust } from './welcome/Pitch'

/** The code-atlas that serves the page; empty until the server has answered. */
export const useVersion = () => useProjects().data?.version ?? ''

type Props = {
  /** The start page also says what the tool promises. */
  pitch?: boolean
  /** The width of the page above, so the foot lines up with it. */
  width: string
  className?: string
}

/** The foot of every page: which code-atlas this is, and where to read more or say something. */
export const Footer = ({ pitch = false, width, className }: Props) => {
  const t = useT()
  const version = useVersion()
  const words = t.footer
  const links: [string, string][] = [
    [words.docs, LINKS.docs],
    [words.news, LINKS.releases],
    ['GitHub', LINKS.repo],
    ['npm', LINKS.npm],
    [words.issue, LINKS.issues],
    [words.license, LINKS.license],
  ]
  return (
    <footer className={cx('border-t border-line text-muted', className)}>
      <div className={cx('mx-auto flex w-full flex-col px-4 sm:px-6', width)}>
        {pitch && (
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5 border-b border-line py-3.5">
            <Trust />
            <span>{t.welcome.localOnly}</span>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3.5">
          <span className="flex items-center gap-2">
            <Mark className="size-5" />
            <span className="font-semibold text-text">code-atlas</span>
            {version && <span className="font-mono text-[12px]">v{version}</span>}
          </span>
          <nav aria-label={words.label}>
            <ul className="flex flex-wrap gap-x-4 gap-y-1">
              {links.map(([label, href]) => (
                <li key={href}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-text hover:underline"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  )
}
