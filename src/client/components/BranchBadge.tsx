import type { Analysis } from '../../shared/types'
import { useT } from '../i18n'
import { Badge } from './ui'

/** The branch analysed, in the warning colour when it is not the default one. */
export const BranchBadge = ({
  analysis,
}: {
  analysis: Pick<Analysis, 'branch' | 'defaultBranch'>
}) => {
  const t = useT()
  const { branch, defaultBranch } = analysis
  if (!branch) return null
  if (defaultBranch && branch !== defaultBranch)
    return (
      <span className="flex min-w-0" title={t.project.offDefault(branch, defaultBranch)}>
        <Badge className="max-w-[16rem] truncate border-warn-line bg-warn-bg font-mono text-warn">
          ⚠ {branch}
        </Badge>
      </span>
    )
  return (
    <code
      className="hidden max-w-[16rem] truncate font-mono sm:inline"
      title={t.project.branch(branch)}
    >
      {branch}
    </code>
  )
}
