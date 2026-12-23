import type { ProjectsPayload } from '../../../shared/types'
import { useT } from '../../i18n'
import { ErrorBox, Spinner } from '../ui'
import { Explorer } from './Explorer'

type Props = {
  data: ProjectsPayload | undefined
  pending: boolean
  error: Error | null
  onRetry: () => void
}

/** The folders of the machine, always in view: opening a project is what the page is for. */
export const ProjectPicker = ({ data, pending, error, onRetry }: Props) => {
  const t = useT()
  return (
    <section id="open" className="flex min-w-0 scroll-mt-6 flex-col gap-2.5">
      <h2 className="flex min-h-7 items-center text-[11px] font-semibold tracking-wider text-muted uppercase">
        {t.landing.openFolder}
      </h2>
      {pending && (
        <p className="flex items-center gap-2 text-muted">
          <Spinner /> {t.common.loading}
        </p>
      )}
      {error && <ErrorBox message={error.message} onRetry={onRetry} />}
      <Explorer places={data?.places ?? []} home={data?.home} />
    </section>
  )
}
