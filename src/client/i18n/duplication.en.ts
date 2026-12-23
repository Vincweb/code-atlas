import { plural } from './plural'

/** The words of the duplicated-code rule: its cases, and the suggestion to measure it. */
export const duplicationEn = {
  title: 'Duplicated code',
  suggestion: 'Suggestion',
  missing: 'jscpd, not installed yet',
  unruled: 'jscpd, no rule yet',
  lines: (n: number) => plural(n, 'line', 'lines'),
  tally: (blocks: number, lines: number | null) =>
    lines === null
      ? plural(blocks, 'block', 'blocks')
      : `${plural(blocks, 'block', 'blocks')}, ${plural(lines, 'line', 'lines')} written twice`,
  sides: 'The two places of the block',
  also: (lines: number, where: string) =>
    `${plural(lines, 'line', 'lines')} written again in ${where}`,
  sameFiles: (blocks: number, lines: number) =>
    `${blocks} blocks link these two files, ${lines} lines in common.`,
  setup: {
    title: 'Measure duplicated code',
    lead: 'jscpd counts the blocks of code written twice: the same blocks, at the same lines, at each run. Code Atlas runs the one installed in your project and shows both places of each block.',
    dismiss: 'Dismiss',
    steps: 'Three steps',
    install: {
      title: 'Install jscpd in the project',
      text: 'MIT licence. Code Atlas installs nothing itself and never downloads it.',
      declared: 'package.json already asks for jscpd: install the dependencies.',
      done: 'jscpd is installed in this project.',
    },
    rule: {
      title: 'Add the rule',
      auto: 'Nothing to add: code-atlas.json lists no rule, so this one comes by itself at the next analysis.',
      maybe:
        'If code-atlas.json lists its rules, add this one to "rules". Otherwise it comes by itself at the next analysis.',
      needed: 'code-atlas.json lists its rules: add this one to "rules", then analyse again.',
    },
    baseline: {
      title: 'Record the baseline',
      text: 'The project most likely holds duplicated code already. Until the baseline has counted the rule, the check reports it and blocks nothing, so your CI stays as it is. Run the rule, then record the baseline: the CI then fails on new blocks only.',
    },
  },
}
