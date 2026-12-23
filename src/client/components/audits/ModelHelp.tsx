import { useT } from '../../i18n'
import { LINKS } from '../../util/links'

/** What the model setting takes. The list of models is Claude Code's: the page links to it. */
export const ModelHelp = () => {
  const help = useT().configHelp.ai
  return (
    <p className="leading-relaxed text-muted">
      {help.modelHelp}{' '}
      <a
        href={LINKS.claudeModels}
        target="_blank"
        rel="noreferrer"
        className="text-accent hover:underline"
      >
        {help.modelLink}
      </a>
    </p>
  )
}
