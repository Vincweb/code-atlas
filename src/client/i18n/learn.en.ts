import { plural } from './plural'
/** A move in points, signed: « +6 points », « -1 point ». */
const moved = (diff: number) =>
  `${diff > 0 ? '+' : ''}${diff} ${Math.abs(diff) === 1 ? 'point' : 'points'}`

export const learnEn = {
  bands: { good: 'Good', warn: 'Watch', bad: 'Needs work', none: 'Incomplete' },
  verdict: {
    good: 'The code is in good shape.',
    warn: 'The code holds, but some things are slipping.',
    bad: 'The code needs attention.',
    none: 'No rule has a result yet.',
  },
  tally: (failing: number, total: number, pending: number) =>
    `${plural(failing, 'rule', 'rules')} failing out of ${total}${
      pending ? `, ${pending} not run yet` : ''
    }.`,
  sinceBaseline: (diff: number) =>
    diff === 0 ? 'Same as the baseline.' : `${moved(diff)} since the baseline.`,
  /** The move since the baseline with its date, short enough for a pill. */
  baselineMove: (diff: number, date: string) =>
    diff === 0 ? `Same as the baseline of ${date}` : `${moved(diff)} since the baseline of ${date}`,
  baselineOn: (families: number) =>
    `Measured on the ${plural(families, 'family', 'families')} the baseline scores.`,
  notInBaseline: (families: string) => `Not in the baseline, so not compared: ${families}.`,
  onlyInBaseline: (families: string) =>
    `Scored in the baseline, without a result today: ${families}.`,
  offBaseline: 'Not in the baseline.',

  stale: {
    title: (n: number) =>
      n === 1 ? '1 result is older than the code' : `${n} results are older than the code`,
    kinds: {
      command: (n: number, when: string, together: boolean) =>
        together
          ? `${plural(n, 'command', 'commands')} run ${when}`
          : `${n} commands, the oldest run ${when}`,
      ai: (n: number, when: string, together: boolean) =>
        together
          ? `${plural(n, 'AI audit', 'AI audits')} run ${when}`
          : `${n} AI audits, the oldest run ${when}`,
      outdated: (n: number, when: string, together: boolean) =>
        together
          ? `${plural(n, 'dependency check', 'dependency checks')} run ${when}`
          : `${n} dependency checks, the oldest run ${when}`,
      duplication: (n: number, when: string, together: boolean) =>
        together
          ? `${plural(n, 'duplication measure', 'duplication measures')} run ${when}`
          : `${n} duplication measures, the oldest run ${when}`,
    },
    text: 'They ran on an earlier commit, and the score counts them as they were.',
    gone: (findings: number, files: number) =>
      `${plural(findings, 'finding names', 'findings name')} ${
        files === 1 ? 'a file that no longer exists' : `${files} files that no longer exist`
      }.`,
    seeAudits: 'See the AI audits',
    seeRules: 'See them in the rules',
  },

  trend: {
    noneYet:
      'The history starts here: the page records a point at each analysis, --check at each run, one per commit. The curve appears with the next commit.',
    label: (n: number, min: number, max: number) =>
      `Overall score over the last ${plural(n, 'recorded commit', 'recorded commits')}, from ${min} to ${max}`,
    title: 'Trend',
    recorded: (n: number) => plural(n, 'analysis recorded', 'analyses recorded'),
    constant: (families: string) =>
      `Solid line: ${families}, the families every analysis scored. Dotted: the score each one recorded.`,
    onScope: (score: number) => `${score} on the families every analysis scored`,
    point: (entry: { at: string; commit: string | null; dirty: boolean }, score: number) =>
      `${entry.at.slice(0, 10)} · ${entry.commit?.slice(0, 7) ?? 'no commit'}${
        entry.dirty ? ' (uncommitted changes)' : ''
      } · ${score}`,
    sincePrevious: (diff: number, commit: string | null) =>
      `${diff === 0 ? '±0' : `${diff > 0 ? '+' : ''}${diff}`} since ${commit?.slice(0, 7) ?? 'the previous analysis'}`,
    sameFamilies: 'on the families both scored',
    scope: (common: string, others: string) =>
      `Compared on ${common}. Left out, scored on one side only: ${others}.`,
  },

  howTitle: 'How is this score computed?',
  how: [
    'Every rule starts at 100 and loses half its score with each step of problems: 1 for a critical rule, 3 for a high one, 6 for a medium one, 12 for a low one. A score never reaches zero, so every fix shows.',
    'A family is the average of its rules, weighted by severity (critical ×8, high ×4, medium ×2, low ×1). A rule that has not run yet does not count.',
    'The overall score is the average of the families that have a result.',
  ],
  tableHead: ['Severity', 'Score halves every', 'Weight in its family'] as [string, string, string],
  problems: (n: number) => plural(n, 'problem', 'problems'),
  scale: '80 and above: good · 50 to 79: watch · below 50: needs work.',

  familiesTitle: 'The families',
  familyText: {
    architecture: 'Whether your layers hold: what climbs back up, what goes both ways, cycles.',
    'clean-code':
      'How readable the code is: file size, function complexity and signatures, banned patterns.',
    tooling: 'Your project’s own commands — lint, types, tests — run as rules.',
    database:
      'Whether the schema holds: foreign keys climbing back up a layer, two features nested in each other, siblings linked directly instead of through a junction table.',
    ai: 'Reviews by Claude, on demand, of what a rule cannot measure.',
  } as Record<string, string>,
  familyIdle: {
    tooling: 'Not run yet: commands run from the Rules page.',
    ai: 'Not run yet: an audit takes Claude a few minutes, so it runs on demand.',
    other: 'No result yet.',
  },
  seeRules: 'See the rules',
  moreRules: (n: number) => `+ ${n} more`,
  fewerRules: 'Show less',
  runCommands: 'Run the commands',
  rerunCommands: (n: number) => `Run again (${n} stale)`,
  commandsRunning: 'Running…',

  prioritiesTitle: 'Fix first',
  prioritiesText: 'The failing rules that weigh most on the score.',
  noPriorities: 'No failing rule: nothing urgent.',
  priorityHead: {
    rule: 'Rule',
    severity: 'Severity',
    cases: 'Cases',
    gain: 'Gain on its family',
    action: 'Action',
  },
  gain: (points: number) =>
    points < 1 ? 'under 1 point' : `+${plural(points, 'point', 'points')}`,
  open: 'Open',
  what: 'What it means',
  why: 'Why it matters',
  fix: 'How to fix it',
  kinds: {
    layers: {
      what: 'An import going from a lower layer up to a higher one.',
      why: 'The bottom of the stack should know nothing of the top, or changing a screen breaks the foundation.',
      fix: 'Move the shared code down, or invert the dependency (callback, injection, event).',
    },
    mutual: {
      what: 'Two features of the same layer importing each other.',
      why: 'They can no longer change, be tested or move separately.',
      fix: 'Extract what they share into a third feature, or keep a single direction.',
    },
    siblings: {
      what: 'A feature importing another one of its layer, where they should stay independent.',
      why: 'Each link between siblings makes the next one harder to isolate.',
      fix: 'Go through a lower layer (shared UI, state) instead of reaching into the neighbour.',
    },
    'no-cycle': {
      what: 'A loop of imports between files: A imports B, which ends up importing A.',
      why: 'Load order becomes fragile and the code impossible to split.',
      fix: 'Move the shared piece into a file both of them import.',
    },
    'forbid-import': {
      what: 'An import your config explicitly forbids.',
      why: 'It is a boundary you chose to protect.',
      fix: 'Cross it through the interface meant for it.',
    },
    'max-lines': {
      what: 'A file longer than the limit.',
      why: 'A long file usually mixes several responsibilities and reads poorly.',
      fix: 'Split it by responsibility: one component, hook or helper per file.',
    },
    complexity: {
      what: 'A function with too many possible paths (if, loops, ?:, &&…).',
      why: 'Each path is a case to understand and test; past 15, bugs hide there.',
      fix: 'Extract sub-functions, return early, replace conditions with a lookup table.',
    },
    'max-params': {
      what: 'A function taking too many parameters.',
      why: 'Calls become hard to read and argument order a source of mistakes.',
      fix: 'Group the parameters into one named object.',
    },
    pattern: {
      what: 'A code pattern you chose to ban (any, for instance).',
      why: 'It bypasses a guarantee, often the type system’s.',
      fix: 'Replace each occurrence with the safe form.',
    },
    command: {
      what: 'One of your project’s commands failed.',
      why: 'A red lint, type check or test is a problem your tools already found.',
      fix: 'Open the command’s output in the Rules page and fix the errors it lists.',
    },
    ai: {
      what: 'A problem Claude found while reading the code.',
      why: 'It covers what an automatic rule cannot measure: naming, responsibilities, intent.',
      fix: 'Read each finding: they are leads to weigh, not verdicts.',
    },
    docs: {
      what: 'A feature without a doc: no README.md, AGENTS.md or CLAUDE.md in its folder, nor where the config’s “docs” points.',
      why: 'What it is for lives only in the heads of those who wrote it: a newcomer, a reviewer or an agent has to rebuild it from the code.',
      fix: 'Add a short README.md to its folder — what it is for, its entry points, what it depends on. The Docs page has Claude Code draft it.',
    },
    'dependency-updates': {
      what: 'Nothing proposes dependency updates: no Dependabot or Renovate config.',
      why: 'Versions drift until a security fix or a major upgrade forces a big, risky jump.',
      fix: 'Add .github/dependabot.yml or a renovate.json: each update then arrives as a small pull request.',
    },
    outdated: {
      what: 'A dependency a major version behind its latest release, or deprecated by its authors.',
      why: 'The further behind, the harder the upgrade; a deprecated package gets no more fixes.',
      fix: 'Upgrade one package at a time, reading its changelog; replace the deprecated ones. Never gates --check.',
    },
    duplication: {
      what: 'A block of code written twice: the same lines, in two files or twice in one.',
      why: 'A fix made on one side is forgotten on the other, and the two copies drift apart.',
      fix: 'Keep one copy and call it from both places: a shared function, component or module, in the lower of the two layers. What counts as a block is set in jscpd’s own config.',
    },
    'db-layers': {
      what: 'A foreign key from a table of a lower database layer to a table of a higher one.',
      why: 'Reference tables should know nothing of the features built on them, or dropping a feature breaks the foundation.',
      fix: 'Move the key to the feature that depends on the other, or meet through a junction table.',
    },
    'db-mutual': {
      what: 'Two features whose tables reference each other directly, in both directions.',
      why: 'Neither can be loaded, migrated or removed without the other: they are one feature in two names.',
      fix: 'Keep a single direction, or link them through a junction table — which never counts as nesting.',
    },
    'db-siblings': {
      what: 'A direct foreign key between two tables of sibling features, which should stay independent.',
      why: 'A 1:N key nests one feature inside the other; the next key makes them harder still to separate.',
      fix: 'Replace the key with a junction table holding both keys under one composite primary key.',
    },
  } as Record<string, { what: string; why: string; fix: string }>,

  stepsTitle: 'Setting up',
  stepsDone: (done: number, total: number) => `${done} of ${total}`,
  steps: {
    layers: {
      title: 'Describe your layers',
      done: 'Your layers are described.',
      todo: 'Without layers, code-atlas cannot tell what is up and what is down. Start from the generated draft.',
      action: 'Open the config',
    },
    commands: {
      title: 'Run your commands',
      done: 'Your commands have run.',
      todo: 'Lint, types, tests: run them once to complete the tooling family.',
      action: 'Go to the rules',
    },
    ai: {
      title: 'Try an AI audit',
      done: 'An AI audit has run.',
      todo: 'Claude reads the code from one angle and reports what it found.',
      action: 'Go to the rules',
    },
    baseline: {
      title: 'Save a baseline',
      done: 'A baseline exists, in .code-atlas/baseline.json: commit it. Changes are measured against it; --update-baseline accepts a new state.',
      todo: 'Freeze the current state; from then on only a regression fails CI.',
    },
    ci: {
      title: 'Wire it into CI',
      done: 'Your pipeline runs the check:',
      todo: 'Add this to your pipeline: it fails as soon as a rule has more violations than the baseline.',
      viaScript: (script: string) => `through the ${script} script`,
    },
  },

  /** The noun after each figure of the project: "28 files", "1 import loop". */
  stats: {
    files: (n: number): string => (n === 1 ? 'file' : 'files'),
    lines: (n: number): string => (n === 1 ? 'line' : 'lines'),
    imports: (n: number): string => (n === 1 ? 'link between files' : 'links between files'),
    features: (n: number): string => (n === 1 ? 'feature' : 'features'),
    functions: (n: number): string => (n === 1 ? 'function measured' : 'functions measured'),
    cycles: (n: number): string => (n === 1 ? 'import loop' : 'import loops'),
  },

  glossaryTitle: 'Glossary',
  glossary: [
    [
      'Feature',
      'A folder grouping one piece of functionality, defined by the config’s “features” patterns.',
    ],
    ['Layer', 'A level of the architecture. A feature should only depend on the layers below it.'],
    ['Upward dependency', 'An import going from the bottom of the stack to the top.'],
    ['Mutual dependency', 'Two features importing each other.'],
    ['Sibling features', 'Features of one layer marked “siblings”, which should stay independent.'],
    [
      'Instability',
      'The share of outgoing dependencies: near 0, a foundation everything depends on; near 1, a feature that depends on everything.',
    ],
    ['Complexity', 'The number of execution paths through a function.'],
    ['Baseline', 'A committed snapshot of violations that --check compares against.'],
    [
      'Junction table',
      'A table whose composite key holds foreign keys to tables of two features: the accepted way for them to meet in the database.',
    ],
  ] as [string, string][],
}
