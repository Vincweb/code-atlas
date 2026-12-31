/** The words of the Rules page, and of the code it shows. */
export const rulesEn = {
  filters: { fail: 'Failing', pass: 'Passing', pending: 'To run', all: 'All' },
  back: 'All the rules',
  none: 'No rule here.',
  cases: (n: number) => `${n} ${n === 1 ? 'case' : 'cases'}`,
  tally: (count: number, files: number) =>
    files === 0
      ? `${count} ${count === 1 ? 'violation' : 'violations'}`
      : `${count} ${count === 1 ? 'violation' : 'violations'} in ${files} ${files === 1 ? 'file' : 'files'}`,
  sameAsBaseline: 'same as the baseline',
  sinceBaseline: (diff: number) => `${diff > 0 ? '+' : ''}${diff} since the baseline`,
  offBaseline: 'not in the baseline',
  passing: 'No violation: the rule passes.',
  notRunYet: 'This rule has not run yet: it runs on a click, never by itself.',
  casesTitle: 'Violations',
  keys: 'J and K move from one violation to the next',
  caseOf: (index: number, total: number) => `${index} of ${total}`,
  previous: 'Previous violation',
  next: 'Next violation',
  notExported: 'An exported page does not hold the code of the project.',
  noFile: 'This finding names no file.',
  seeGraph: 'See in the graph',
  editor: {
    open: (name: string) => `Open in ${name}`,
    choose: 'Choose the editor',
  },
  never: 'never run',
  lastRun: (when: string) => `ran ${when}`,
  fixTitle: 'Fix with Claude',
  fixText: 'Claude gets the rule, how to fix it and the list of cases, then fixes the code.',
  fixPrompt: (p: {
    root: string
    id: string
    title: string
    what: string
    fix: string
    describe: string
    count: number
    list: string
  }) =>
    [
      `In the project ${p.root}, fix the violations of the code-atlas rule ${p.id} — ${p.title}.`,
      `What it reports: ${p.what}`,
      `How to fix it: ${p.fix}`,
      `For context (layers, edges, rules), run: ${p.describe}`,
      '',
      `Violations (${p.count}):`,
      p.list,
      '',
      'Fix the code, not code-atlas.json. Keep the behaviour identical and check with the project’s lint and tests. Then run the command again to confirm the violations are gone, and sum up your changes.',
    ].join('\n'),
  queued: 'Waiting for the run before it…',
  cancelled: 'Cancelled.',
  running: 'Running…',
  cancel: 'Cancel',
  stale: 'stale',
  staleHint: (commit: string | null, when: string) =>
    `Ran ${when}${commit ? `, on commit ${commit}` : ''}. The code has moved since: run it again to bring it up to date.`,
  gone: 'no longer exists',
  goneHint:
    'This file is not in the project any more: run the rule again to bring the finding up to date.',
  goneCount: (findings: number, files: number) =>
    `${findings} of them on ${files === 1 ? 'a file that no longer exists' : `${files} files that no longer exist`}`,
  violations: (n: number) => `${n} ${n === 1 ? 'violation' : 'violations'}`,
  run: 'Run',
  showing: (shown: number, total: number) => `Showing ${shown} of ${total}`,
  runAllCommands: 'Run all commands',
  cancelAll: (left: number) => `Cancel the run (${left} left)`,
}
