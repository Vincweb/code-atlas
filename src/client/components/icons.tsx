import type { ReactNode } from 'react'
import { cx } from '../util/cx'

const Svg = ({ className, children }: { className?: string; children: ReactNode }) => (
  <svg
    viewBox="0 0 24 24"
    className={cx('shrink-0', className)}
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

export const FolderIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M3.5 7.5A2 2 0 0 1 5.5 5.5h3.6l2 2.2h7.4a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7.5Z" />
  </Svg>
)

export const FileIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M13.5 3.5h-6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-10l-5-5Z" />
    <path d="M13.5 3.5v5h5" />
  </Svg>
)

export const HomeIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M4 11 12 4.5 20 11M6 9.5V19h4.5v-5h3v5H18V9.5" />
  </Svg>
)

export const TerminalIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
    <path d="m7.5 9.5 2.5 2.5-2.5 2.5M12.5 14.5h4" />
  </Svg>
)

export const PencilIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M14.5 5.5 18.5 9.5M4 20l1-4.5L15.5 5a1.4 1.4 0 0 1 2 0l1.5 1.5a1.4 1.4 0 0 1 0 2L8.5 19 4 20Z" />
  </Svg>
)

export const ArrowUpIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M12 19V5M6 11l6-6 6 6" />
  </Svg>
)

export const ChevronIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="m9.5 6 6 6-6 6" />
  </Svg>
)

export const SearchIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <circle cx="11" cy="11" r="6" />
    <path d="m19.5 19.5-4-4" />
  </Svg>
)

export const FilePlusIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5l-5-5Z" />
    <path d="M14 3.5v5h5M12 11.5v6M9 14.5h6" />
  </Svg>
)

export const SparkIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M11 4.5 12.8 9.2 17.5 11l-4.7 1.8L11 17.5l-1.8-4.7L4.5 11l4.7-1.8L11 4.5Z" />
    <path d="M18 15.5v4M16 17.5h4" />
  </Svg>
)

export const MenuIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Svg>
)

/** A window with its side panel: folds and unfolds the project's menu. */
export const PanelIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
    <path d="M9 4.5v15" />
  </Svg>
)

export const RefreshIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M20 11a8 8 0 0 0-14.3-4.3L4 8.5M4 4v4.5h4.5M4 13a8 8 0 0 0 14.3 4.3L20 15.5M20 20v-4.5h-4.5" />
  </Svg>
)

export const CloseIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Svg>
)

export const CopyIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V6a2 2 0 0 1 2-2h9" />
  </Svg>
)

export const BranchIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <circle cx="6" cy="5" r="2" />
    <circle cx="6" cy="19" r="2" />
    <circle cx="18" cy="8" r="2" />
    <path d="M6 7v10M18 10c0 4-6 3-6 7" />
  </Svg>
)

export const ClockIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </Svg>
)

export const EqualIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M5 9h14M5 15h14" />
  </Svg>
)

export const CheckIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Svg>
)

export const ExternalIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M14 5h5v5" />
    <path d="M19 5 11 13" />
    <path d="M18 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4" />
  </Svg>
)
