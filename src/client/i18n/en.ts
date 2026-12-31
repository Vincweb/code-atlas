import type { EdgeClass } from '../../shared/types'
import { landingEn } from './landing.en'
import { learnEn } from './learn.en'
import { paletteEn } from './palette.en'
import { duplicationEn } from './duplication.en'
import { rulesEn } from './rules.en'
import { configHelpEn } from './configHelp.en'
import { auditsEn } from './audits.en'
import { securityEn } from './security.en'
import { packagesEn } from './packages.en'
import { databaseEn } from './database.en'
import { docsEn } from './docs.en'
import { navEn } from './nav.en'

/**
 * Every word the page shows, in English. The French file mirrors this object key for key, and the
 * type check keeps the two in step. Strings that need a number or a name are functions.
 */
export const en = {
  locale: 'en-GB',

  titles: { welcome: 'code-atlas — map and audit a TypeScript codebase' },

  common: {
    retry: 'Retry',
    cancel: 'Cancel',
    copy: 'Copy',
    copied: 'Copied',
    loading: 'Loading…',
    notRun: 'not run',
    unlayered: 'Unlayered',
    none: 'none',
  },

  footer: {
    label: 'About code-atlas',
    docs: 'Documentation',
    news: 'What’s new',
    issue: 'Report a problem',
    license: 'MIT licence',
  },

  welcome: {
    hasConfig: 'configured',
    localOnly: 'Reads your code locally; writes only under .code-atlas/ when you run a rule.',
  },

  prefs: {
    theme: 'Theme',
    themes: { light: 'Light', system: 'System', dark: 'Dark' },
    language: 'Language',
  },

  recent: { title: 'Recent projects' },

  explorer: {
    places: 'Places',
    home: 'Home',
    filter: 'Filter this folder…',
    editPath: 'Type a path',
    pathLabel: 'Folder path',
    go: 'Go',
    up: 'Parent folder',
    open: 'Open',
    thisIsProject: 'This folder is a TypeScript project.',
    empty: 'No subfolders here.',
    noMatch: 'No folder matches.',
    project: 'TypeScript',
    git: 'git',
    hint: '↑ ↓ to move · Enter to go in · ⌘/Ctrl + Enter to open · ⌫ to go up',
  },

  landing: landingEn,

  project: {
    back: 'Projects',
    analysing: 'Analysing the project…',
    modified: 'modified',
    branch: (branch: string) => `branch ${branch}`,
    offDefault: (branch: string, defaultBranch: string) =>
      `Not the default branch (${defaultBranch}): the scores and the history are ${branch}'s`,
    analysedIn: (duration: string) => `analysed in ${duration}`,
    reanalyse: 'Re-analyse',
    exported: (when: string) => `read-only export · ${when}`,
  },

  tabs: {
    label: 'Project sections',
    overview: 'Overview',
    graph: 'Graph',
    docs: 'Docs',
    rules: 'Rules',
    audits: 'AI audits',
    security: 'Security',
    metrics: 'Metrics',
    database: 'Database',
    config: 'Configuration',
  },

  families: {
    architecture: 'Architecture',
    'clean-code': 'Clean code',
    tooling: 'Tooling',
    database: 'Database',
    ai: 'AI audits',
  } as Record<string, string>,

  severity: { critical: 'critical', high: 'high', medium: 'medium', low: 'low' },

  status: { pass: 'pass', fail: 'fail', 'not-run': 'not run', error: 'error' },

  ruleTitles: {
    layers: 'Upward imports',
    mutual: 'Mutual dependencies',
    siblings: 'Sibling coupling',
    noCycle: 'Import cycles',
    forbid: (from: string, to: string) => `Forbidden imports ${from} → ${to}`,
    maxLines: (max: number) => `Files over ${max} lines`,
    complexity: (max: number) => `Functions over complexity ${max}`,
    maxParams: (max: number) => `Functions with more than ${max} parameters`,
    dependencyUpdates: 'Dependency updates automated (Dependabot, Renovate)',
    outdated: 'Dependencies a major version behind, or deprecated',
    duplication: 'Duplicated code',
    pattern: (pattern: string) => `Pattern /${pattern}/`,
    any: 'The any type',
    aiArch: 'Architecture review by Claude',
    aiClean: 'Clean code review by Claude',
  },

  learn: learnEn,

  overview: {
    overall: 'Overall score',
    warnings: (n: number) => `${n} ${n === 1 ? 'warning' : 'warnings'}`,
    incomplete: (n: number) =>
      `⚠ ${n} ${n === 1 ? 'warning' : 'warnings'}: the analysis may be incomplete`,
  },

  packages: packagesEn,

  rules: rulesEn,
  palette: paletteEn,
  duplication: duplicationEn,

  metrics: {
    intro:
      'The raw numbers of the code: size, complexity and coupling of each part. They score nothing on their own; the rules build on them.',
    tiles: {
      files: 'Files',
      filesHint: 'source files analysed',
      lines: 'Lines',
      linesHint: (avg: string) => `${avg} per file on average`,
      functions: 'Functions',
      complexity: 'Average complexity',
      complexityHint: (max: number) => `max ${max}`,
      features: 'Features',
      featuresHint: (n: number) => `${n} ${n === 1 ? 'layer' : 'layers'}`,
      noLayers: 'no layers',
      instability: 'Average instability',
      instabilityHint: '0 stable · 1 unstable',
    },
    complexityTitle: 'Function complexity',
    complexityText:
      'The number of possible paths through a function (if, loops, ?:, &&…). Past 10 it is hard to test, past 15 hard to read.',
    sizeTitle: 'File size',
    sizeText: 'A long file usually mixes several responsibilities.',
    aboveLimit: (n: number, max: number, id: string) => `${n} above ${max} (rule ${id})`,
    bucket: (min: number, max: number | null) => (max === null ? `${min}+` : `${min}–${max}`),
    countFunctions: (n: number) => `${n} ${n === 1 ? 'function' : 'functions'}`,
    countFiles: (n: number) => `${n} ${n === 1 ? 'file' : 'files'}`,
    features: 'Features',
    featuresText:
      'Each feature with its size and coupling. “Used by” (Ca): how many features depend on it. “Depends on” (Ce): how many it depends on. Instability = Ce / (Ca + Ce): near 0, a foundation everything depends on; near 1, a feature that depends on everything and nothing uses.',
    search: 'Filter features…',
    feature: 'Feature',
    layer: 'Layer',
    files: 'Files',
    lines: 'Lines',
    ca: 'Used by',
    ce: 'Depends on',
    instability: 'Instability',
    topFunctions: 'Most complex functions',
    topFunctionsText: 'The top 30; the mark shows the complexity rule’s limit.',
    largestFiles: 'Largest files',
    largestFilesText: 'The top 20; the mark shows the file size rule’s limit.',
    limit: (max: number) => `limit ${max}`,
    paramsCount: (n: number) => `${n} params`,
    linesCount: (n: number) => `${n} lines`,
  },

  claude: {
    open: 'Open in Claude Code',
    opened: 'Opened in the Claude app',
    failed: (reason: string) =>
      `The Claude app did not open (${reason}). Check that it is installed, or copy the prompt.`,
    copy: 'Copy the prompt',
    copied: 'Prompt copied',
    show: 'See the prompt',
    hide: 'Hide the prompt',
    exportHint: 'Copy it into a Claude Code session on the project.',
    hint: 'The button opens a session in the Code tab of the Claude app, with this prompt ready to send; the app asks you to confirm the folder. Otherwise, copy it into any Claude conversation.',
  },

  audits: auditsEn,

  security: securityEn,
  database: databaseEn,
  docs: docsEn,
  nav: navEn,

  configHelp: configHelpEn,

  config: {
    sources: {
      file: 'Read from the project’s config file',
      cli: 'Read from a file given on the command line',
      default: 'Default configuration (no config file found)',
    },
    generate: 'Generate a draft',
    draftHint: (file: string) => `Save it as ${file} at the project root, then correct it.`,
  },

  viewer: {
    close: 'Close',
    gone: 'This file is not in the project any more. If a finding led here, run its rule again to bring it up to date.',
    refused:
      'code-atlas does not show this file: it shows the project’s own files, under 2 MB, neither hidden nor in node_modules.',
  },

  edgeClass: {
    down: 'down',
    up: 'up',
    mutual: 'mutual',
    sibling: 'sibling',
    lateral: 'lateral',
    allowed: 'allowed',
    unlayered: 'unlayered',
    junction: 'via a junction table',
  } satisfies Record<EdgeClass, string>,

  graph: {
    unlayered: 'Unlayered',
    depth: (n: number) => `Level ${n + 1}`,
    edgeTitle: (from: string, to: string, weight: number) =>
      `${from} → ${to} · ${weight} ${weight === 1 ? 'import' : 'imports'}`,
    files: (n: number) => `${n} ${n === 1 ? 'file' : 'files'}`,
    unitLabel: 'Files',
    sizeLabel: 'Lines',
    instabilityHelp:
      'outgoing / (incoming + outgoing): 0 when everything depends on it, 1 when it depends on everything.',
    dependsOn: (n: number) => `Depends on (${n})`,
    usedBy: (n: number) => `Used by (${n})`,
    incoming: 'Incoming',
    outgoing: 'Outgoing',
    failingHere: 'Failing rules here',
    clickHint: 'Hover a feature to see its links; click it for the details.',
    close: 'Close',
    mostCoupled: 'Most coupled features',
    coupling: (ca: number, ce: number) => `${ca} incoming · ${ce} outgoing`,
    cycles: (n: number) => `File cycles (${n})`,
    noCycles: 'No file cycle.',
    redEdges: (n: number) => `Red edges (${n})`,
    noRedEdges: 'No upward or mutual dependency.',
    noLayersBanner:
      'No layers configured: each band is a dependency level, and level 1 holds what nothing depends on. Describe your layers to see what climbs back up.',
    openConfig: 'Open the config',
    packagesBanner:
      'One node per package, one edge per package that imports another; red when two packages import each other. Click a package, then open it to see its own features and layers.',
    modes: { all: 'All', problems: 'Problems only' },
    minWeight: (n: number) => `Min. imports: ${n}`,
    minWeightHelp: 'Hide the grey links with fewer imports than this. Red and amber stay.',
    search: 'Find a feature…',
    showHelp: 'How to read this graph',
    hideHelp: 'Hide the help',
    panel: 'Details',
    collapsePanel: 'Collapse the panel',
    expandPanel: 'Open the panel',
    empty: 'No feature found.',
    help: [
      ['A box is a feature', 'A folder grouping one piece of functionality, with its file count.'],
      [
        'An arrow is an import',
        'From the feature that imports to the one it imports. The thicker it is, the more import statements behind it.',
      ],
      [
        'Red, amber, grey',
        'Red climbs back up a layer or goes both ways. Amber links two sibling features. Grey is a normal dependency; dashed, an allowed one.',
      ],
      [
        'Hover, click, search',
        'Hovering a feature isolates its links and shows their weight. Clicking opens its details. The search dims everything else.',
      ],
    ] as [string, string][],
    helpLayers: [
      'Bands are your layers',
      'From the top of the stack, at the top, down to the foundation, at the bottom. A healthy arrow always points down.',
    ] as [string, string],
    helpDepth: [
      'Bands are levels',
      'Without layers, a feature sits one band below the deepest feature importing it. Arcs inside one band go both ways.',
    ] as [string, string],
    legend: {
      red: 'climbs back up / both ways',
      amber: 'between siblings',
      grey: 'normal',
      light: 'allowed / unlayered',
      flagged: 'feature involved in a red edge',
    },
  },
}

export type Strings = typeof en
