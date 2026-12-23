import { plural } from './plural'

export const landingEn = {
  eyebrow: 'Architecture · Clean code · AI audits',
  title: 'See the shape of your code.',
  titleAccent: 'And where it is slipping.',
  lead: 'code-atlas reads your TypeScript project with its own compiler, groups files into features, places them in your layers and flags every dependency that climbs back up or goes round in circles. Scripted rules, your project’s commands and AI audits add up to one score per family.',
  /** The lead once projects are listed below: the page is then a way back in, not a pitch. */
  leadShort:
    'code-atlas reads your TypeScript project with its own compiler, groups files into features, places them in your layers and flags every dependency that climbs back up or goes round in circles.',
  cta: 'Open a project',
  copyCommand: 'Copy the command',
  copied: 'Copied',
  art: 'A feature graph in three layers: one dependency climbs back up, in red; two sibling features depend on each other, in amber.',
  scores: { architecture: 'Architecture', cleanCode: 'Clean code', tooling: 'Tooling' },
  featuresTitle: 'What it shows you',
  features: [
    {
      title: 'The feature graph',
      text: 'Folders become features, sorted into your layers. In red: what climbs back up a layer or loops between two features.',
    },
    {
      title: 'Rules that measure',
      text: 'Layers, cycles, complexity, size, forbidden patterns — computed on every analysis, down to the file and the line.',
    },
    {
      title: 'Your commands, and Claude',
      text: 'Lint, types, tests: your scripts become rules. AI audits read the code through Claude Code, read-only.',
    },
    {
      title: 'A score and a guard',
      text: 'One score per family, a baseline you commit, and a CI check that fails only when things get worse.',
    },
  ],
  stepsTitle: 'Up and running in three steps',
  stepsTitleNew: 'Three steps to start on a new project',
  steps: [
    { title: 'Run it', command: 'npx @vincweb/code-atlas', text: 'in your project’s folder.' },
    {
      title: 'Describe your layers',
      command: 'code-atlas.json',
      text: 'or start from the draft generated from your graph.',
    },
    {
      title: 'Lock it in',
      command: 'npx @vincweb/code-atlas --check',
      text: 'in CI, against the baseline you saved.',
    },
  ],
  trust: [
    '100% local',
    'Zero dependencies',
    'Your project’s own TypeScript',
    'AI through your Claude Code',
  ],
  openFolder: 'Open a folder',
  recent: {
    failing: (failing: number, total: number) =>
      failing === 0
        ? `${plural(total, 'rule', 'rules')}, none failing`
        : `${failing} of ${plural(total, 'rule', 'rules')} failing`,
    notRun: 'not run',
    same: 'same as the baseline',
    moved: (diff: number) =>
      `${diff > 0 ? '+' : ''}${diff} ${Math.abs(diff) === 1 ? 'point' : 'points'} since the baseline`,
    stale: (n: number) => plural(n, 'stale result', 'stale results'),
    note: (max: number) => `The last ${max} projects opened, kept in this browser.`,
    remove: (name: string) => `Remove ${name} from recent projects`,
  },
  mcp: {
    title: 'Give Claude Code the map',
    text: 'code-atlas is also an MCP server: Claude Code reads the graph, the violations and the scores while it works. One command, from the project’s folder:',
  },
}
