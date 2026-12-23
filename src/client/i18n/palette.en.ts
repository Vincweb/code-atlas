import { plural } from './plural'

/** The words of the search opened with ⌘K, and of the check it can run. */
export const paletteEn = {
  title: 'Search',
  placeholder: 'Feature, file, rule…',
  projectPlaceholder: 'Project or folder…',
  open: 'Search the project',
  groups: {
    features: 'Features',
    files: 'Files',
    rules: 'Rules',
    pages: 'Pages',
    actions: 'Actions',
  },
  nothing: (query: string) => `Nothing matches “${query}”.`,
  lines: (n: number) => plural(n, 'line', 'lines'),
  failing: (n: number) => plural(n, 'failing rule', 'failing rules'),
  passes: 'passes',
  notRun: 'not run',
  actions: {
    reanalyseHint: 'Reads the code again and recomputes the scores',
    check: 'Check like the CI',
    checkHint: 'Compares the analysis with the baseline, as --check does',
    projects: 'Open another project',
    projectsHint: 'Back to the start page',
  },
  hints: { move: 'move', open: 'open', editor: 'open in the editor' },
  check: {
    running: 'Comparing with the baseline…',
    pass: 'No regression',
    fail: (n: number) => plural(n, 'regression', 'regressions'),
    against: (when: string, commit: string | null) =>
      `Against the baseline of ${when}${commit ? ` (${commit})` : ''}.`,
    noBaseline:
      'No baseline is recorded: every violation counts as new. Record one with npx @vincweb/code-atlas --update-baseline.',
    change: (before: number, after: number) => `${before} → ${after}`,
    inPackage: (name: string) => `in ${name}`,
    newRules: (n: number) =>
      `${plural(n, 'rule', 'rules')} the baseline never counted: reported, not checked.`,
    skipped: (n: number) =>
      `${plural(n, 'command', 'commands')} not run (lint, tests…): the page runs them on a click only. The CI runs them unless it passes --skip-commands.`,
    back: 'Back to the search',
  },
}
