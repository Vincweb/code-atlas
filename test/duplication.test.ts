import assert from 'node:assert/strict'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { loadConfig } from '../src/server/config'
import { evaluate, isNewToBaseline, makeBaseline, runCheck, runRule } from '../src/server/rules'
import { regressionsOf } from '../src/server/rules/baseline'
import { defaultRules } from '../src/server/rules/defaults'
import {
  duplicationSetup,
  ignoreList,
  installCommand,
  parseDuplication,
  scanPaths,
} from '../src/server/rules/duplication'
import { findJscpd } from '../src/server/rules/jscpd'
import { computeScores } from '../src/server/rules/score'
import { readRun, writeBaseline } from '../src/server/rules/state'
import type { DuplicationRuleConfig, RuleConfig } from '../src/shared/config'
import type { EngineResult, RuleResult } from '../src/shared/types'

const RULE: DuplicationRuleConfig = {
  id: 'CC-DUP',
  family: 'clean-code',
  severity: 'low',
  kind: 'duplication',
}

const FILES = {
  'src/cart/total.ts': 'export const a = 1\n'.repeat(20),
  'src/checkout/amount.ts': 'export const a = 1\n'.repeat(20),
  'src/lib/price.ts': 'export const a = 1\n'.repeat(20),
  'src/lib/price.test.ts': 'export const a = 1\n'.repeat(20),
  'src/lib/price.css': '.a { color: red }\n'.repeat(20),
  'scripts/build.ts': 'export const a = 1\n'.repeat(20),
}

/** A project folder of its own repository, so the search for jscpd stops at it. */
const project = (files: Record<string, string> = FILES, pkg: object = {}) => {
  const root = mkdtempSync(join(tmpdir(), 'atlas-dup-'))
  mkdirSync(join(root, '.git'))
  writeFileSync(join(root, 'package.json'), JSON.stringify({ name: 'shop', ...pkg }))
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true })
    writeFileSync(join(root, file), text)
  }
  return root
}

const side = (name: string, start: number, end: number) => ({ name, start, end })

/**
 * A stand-in for jscpd in the project's node_modules: it writes what it was asked and the clones
 * given, as jscpd's JSON reporter does, into the folder `--output` names.
 */
const installFake = (root: string, clones: object[] | null, exit = 0) => {
  const bin = join(root, 'node_modules', 'jscpd', 'bin', 'jscpd')
  mkdirSync(dirname(bin), { recursive: true })
  writeFileSync(
    join(root, 'node_modules', 'jscpd', 'package.json'),
    JSON.stringify({ name: 'jscpd', version: '9.9.9', bin: { jscpd: './bin/jscpd' } }),
  )
  const report = clones === null ? 'null' : JSON.stringify(JSON.stringify({ duplicates: clones }))
  writeFileSync(
    bin,
    [
      '#!/usr/bin/env node',
      "const fs = require('node:fs')",
      "const path = require('node:path')",
      'const args = process.argv.slice(2)',
      "const out = args[args.indexOf('--output') + 1]",
      "fs.writeFileSync(path.join(__dirname, 'asked.json'), JSON.stringify({ args, cwd: process.cwd() }))",
      `const report = ${report}`,
      "if (report) fs.writeFileSync(path.join(out, 'jscpd-report.json'), report)",
      "console.log('fake jscpd ran')",
      `process.exit(${exit})`,
    ].join('\n'),
  )
}

const engineOf = (files: string[]): EngineResult => ({
  ts: { version: '5', projects: [] },
  files: files.map((path) => ({ path, feature: dirname(path), package: null, lines: 20 })),
  imports: [],
  graph: { layers: [], features: [], edges: [], cycles: [] },
  functions: [],
  stats: { files: files.length, lines: 0, imports: 0, typeImports: 0, features: 0, functions: 0 },
  packages: [],
  database: null,
  docs: [],
  warnings: [],
})

const resultOf = (count: number): RuleResult => ({
  id: RULE.id,
  family: RULE.family,
  severity: RULE.severity,
  kind: 'duplication',
  title: 'Duplicated code',
  status: count ? 'fail' : 'pass',
  count,
  score: 50,
  violations: [],
  ranAt: new Date().toISOString(),
  commit: null,
  stale: false,
  error: null,
})

test('a report becomes one violation per block, with the place of its double', () => {
  const root = project()
  const at = (file: string) => join(root, file)
  const report = JSON.stringify({
    duplicates: [
      // Given second side first: the pair is told from its first side in path order.
      {
        firstFile: side(at('src/lib/price.ts'), 1, 11),
        secondFile: side(at('src/cart/total.ts'), 3, 13),
      },
      {
        firstFile: side(at('src/cart/total.ts'), 3, 13),
        secondFile: side(at('src/checkout/amount.ts'), 1, 11),
      },
      // The same pair again, the other way round: counted once.
      {
        firstFile: side(at('src/checkout/amount.ts'), 1, 11),
        secondFile: side(at('src/cart/total.ts'), 3, 13),
      },
      // A path the project does not hold, and one outside it: left out.
      { firstFile: side(at('src/gone.ts'), 1, 9), secondFile: side(at('src/lib/price.ts'), 1, 9) },
      { firstFile: side('/etc/hosts', 1, 9), secondFile: side(at('src/lib/price.ts'), 1, 9) },
      // A relative name, as an older jscpd writes it.
      { firstFile: side('src/lib/price.ts', 14, 19), secondFile: side('src/lib/price.ts', 2, 7) },
    ],
  })
  const violations = parseDuplication(root, report)
  assert.deepEqual(
    violations.map((v) => [v.file, v.line, v.endLine, v.other?.file, v.other?.line]),
    [
      ['src/cart/total.ts', 3, 13, 'src/checkout/amount.ts', 1],
      ['src/cart/total.ts', 3, 13, 'src/lib/price.ts', 1],
      ['src/lib/price.ts', 2, 7, 'src/lib/price.ts', 14],
    ],
  )
  assert.equal(violations[0]?.message, '11 lines also in src/checkout/amount.ts:1')
  // Two runs over the same code store the same thing, whatever order jscpd lists the clones in.
  const shuffled = JSON.parse(report) as { duplicates: unknown[] }
  shuffled.duplicates.reverse()
  assert.deepEqual(parseDuplication(root, JSON.stringify(shuffled)), violations)
  // A block counts only when both its places are files the analysis covers.
  const scoped = parseDuplication(root, report, (file) => !file.startsWith('src/checkout/'))
  assert.equal(scoped.length, 2)
  assert.throws(() => parseDuplication(root, '{}'), /duplicates/)
})

test('jscpd is given the folders the analysis includes', () => {
  const root = project({ 'src/a.ts': '', 'packages/a/src/x.ts': '', 'packages/b/lib/y.ts': '' })
  assert.deepEqual(scanPaths(root, ['src/**']), ['src'])
  assert.deepEqual(scanPaths(root, ['./src/**/*.{ts,tsx}', 'missing/**']), ['src'])
  assert.deepEqual(scanPaths(root, ['packages/*/src/**', 'packages/b/lib/**']), ['packages'])
  assert.deepEqual(scanPaths(root, ['**', 'src/**']), ['.'])
  assert.deepEqual(scanPaths(root, ['missing/**']), [])
})

test('the rule is a default only for a project that has jscpd', () => {
  const without = project()
  assert.equal(
    defaultRules(without, []).some((rule) => rule.kind === 'duplication'),
    false,
  )
  assert.deepEqual(duplicationSetup(without, loadConfig(without).config), {
    rule: null,
    installed: false,
    declared: false,
    install: 'npm install -D jscpd',
  })

  const declared = project(FILES, { devDependencies: { jscpd: '^5.0.0' } })
  writeFileSync(join(declared, 'pnpm-lock.yaml'), '')
  const rule = defaultRules(declared, []).find((candidate) => candidate.kind === 'duplication')
  assert.deepEqual(rule, RULE)
  assert.equal(installCommand(declared), 'pnpm add -D jscpd')
  const setup = duplicationSetup(declared, loadConfig(declared).config)
  assert.deepEqual([setup.rule, setup.installed, setup.declared], ['CC-DUP', false, true])

  // Installed without being declared, as in a package of a larger repository.
  const installed = project()
  installFake(installed, [])
  assert.ok(defaultRules(installed, []).some((candidate) => candidate.kind === 'duplication'))
  assert.equal(findJscpd(installed)?.version, '9.9.9')
  // A jscpd above the repository is not the project's.
  const inner = join(installed, 'nested')
  mkdirSync(join(inner, '.git'), { recursive: true })
  assert.equal(findJscpd(inner), null)
})

test('a baseline that never counted the rule does not turn the check red', () => {
  const rules = [resultOf(3)]
  const scores = computeScores([])
  const before = makeBaseline([], scores, { commit: 'old' })
  assert.equal(isNewToBaseline(rules[0] as RuleResult, before), true)
  assert.deepEqual(regressionsOf(rules, before, []), [])
  // Once a baseline holds it, a block more is a regression like any other.
  const counted = makeBaseline([resultOf(2)], scores, { commit: 'old' })
  assert.equal(counted.violations['CC-DUP'], 2)
  assert.deepEqual(regressionsOf(rules, counted, []), [{ id: 'CC-DUP', before: 2, after: 3 }])
  assert.deepEqual(regressionsOf([resultOf(2)], counted, []), [])
  // No baseline at all has not counted it either; every other rule still compares with zero.
  assert.equal(isNewToBaseline(rules[0] as RuleResult, null), true)
  assert.deepEqual(regressionsOf(rules, null, []), [])
  const lines: RuleResult = { ...resultOf(1), id: 'CC-LINES', kind: 'max-lines' }
  assert.deepEqual(regressionsOf([lines], null, []), [{ id: 'CC-LINES', before: 0, after: 1 }])
})

test('running the rule asks the project’s jscpd and leaves nothing in the project', async () => {
  const root = project()
  const at = (file: string) => join(root, file)
  installFake(
    root,
    [
      {
        firstFile: side(at('src/cart/total.ts'), 3, 13),
        secondFile: side(at('src/lib/price.ts'), 1, 11),
      },
      // A test file and a script are outside what the analysis covers.
      {
        firstFile: side(at('src/lib/price.test.ts'), 1, 11),
        secondFile: side(at('src/lib/price.ts'), 1, 11),
      },
      {
        firstFile: side(at('scripts/build.ts'), 1, 11),
        secondFile: side(at('src/lib/price.ts'), 1, 11),
      },
      // jscpd reads styles too; the analysis is of the TypeScript and JavaScript.
      {
        firstFile: side(at('src/lib/price.css'), 1, 11),
        secondFile: side(at('src/lib/price.css'), 12, 20),
      },
    ],
    // A threshold in the project's jscpd config fails the run; the report is whole all the same.
    1,
  )
  const { config } = loadConfig(root)
  const stateDir = join(root, '.code-atlas')
  const before = readdirSync(root).sort()
  const result = await runRule({
    root,
    config: { ...config, rules: [RULE] },
    rule: RULE,
    stateDir,
    commit: 'abc',
    onEvent: () => {},
  })
  assert.equal(result.status, 'fail')
  assert.equal(result.count, 1)
  assert.deepEqual(result.violations[0]?.other, { file: 'src/lib/price.ts', line: 1, endLine: 11 })
  assert.equal(readRun(stateDir, RULE)?.count, 1)

  const asked = JSON.parse(
    readFileSync(join(root, 'node_modules/jscpd/bin/asked.json'), 'utf8'),
  ) as {
    args: string[]
    cwd: string
  }
  assert.deepEqual(asked.args.slice(0, 3), ['src', '--reporters', 'json'])
  assert.ok(asked.args.includes('--absolute'))
  // What the analysis excludes is not scanned, as far as one list split on commas can say it.
  assert.equal(
    asked.args[asked.args.indexOf('--ignore') + 1],
    '**/node_modules/**,**/*.test.*,**/*.spec.*,**/*.d.ts,**/dist/**',
  )
  assert.equal(ignoreList(['a/**', '**/*.{test,spec}.*', 'a/**']), '**/node_modules/**,a/**')
  const out = asked.args[asked.args.indexOf('--output') + 1] as string
  // The report was written outside the project, and its folder is gone.
  assert.equal(out.startsWith(root), false)
  assert.equal(existsSync(out), false)
  assert.deepEqual(readdirSync(root).sort(), [...before, '.code-atlas'].sort())

  // The stored run is what the next analysis shows.
  const read = evaluate({
    root,
    config: { ...config, rules: [RULE] },
    engine: engineOf(Object.keys(FILES)),
    stateDir,
    git: { commit: 'abc', dirty: false },
  })
  assert.equal(read.rules[0]?.count, 1)
})

test('without jscpd, or without a report, the result is an error that says why', async () => {
  const root = project()
  const { config } = loadConfig(root)
  const run = (at: string) =>
    runRule({
      root: at,
      config: { ...config, rules: [RULE] },
      rule: RULE,
      stateDir: join(at, '.code-atlas'),
      commit: null,
      onEvent: () => {},
    })
  const missing = await run(root)
  assert.equal(missing.status, 'error')
  assert.match(missing.error ?? '', /not installed.*npm install -D jscpd/)

  const silent = project()
  installFake(silent, null, 2)
  const failed = await run(silent)
  assert.equal(failed.status, 'error')
  assert.match(failed.error ?? '', /jscpd 9\.9\.9 wrote no JSON report \(exit code 2\)/)
  assert.match(failed.error ?? '', /fake jscpd ran/)
})

test('the check runs the rule unless commands are skipped, and an error counts once it gates', async () => {
  const root = project()
  const at = (file: string) => join(root, file)
  installFake(root, [
    {
      firstFile: side(at('src/cart/total.ts'), 3, 13),
      secondFile: side(at('src/lib/price.ts'), 1, 11),
    },
  ])
  const { config: loaded } = loadConfig(root)
  const rules: RuleConfig[] = [
    RULE,
    { id: 'LINES', family: 'clean-code', severity: 'low', kind: 'max-lines', max: 400 },
  ]
  const config = { ...loaded, rules }
  const stateDir = join(root, '.code-atlas')
  const opts = {
    root,
    config,
    engine: engineOf(Object.keys(FILES)),
    stateDir,
    git: { commit: 'abc', dirty: false },
    log: () => {},
  }

  // Skipping commands skips jscpd too: nothing runs, nothing is stored.
  const skipped = await runCheck({ ...opts, skipCommands: true })
  assert.deepEqual(
    skipped.rules.map((rule) => rule.id),
    ['LINES'],
  )
  assert.equal(readRun(stateDir, RULE), null)

  // A first baseline from the page holds the static rules only, and reading is not running.
  const seeded = evaluate({ ...opts, seedBaseline: true })
  assert.deepEqual(Object.keys(seeded.baseline?.violations ?? {}), ['LINES'])
  assert.equal(seeded.rules[0]?.status, 'not-run')

  // Run by the check, the block is reported and not held against a baseline that never saw it.
  const first = await runCheck({ ...opts, skipCommands: false })
  assert.equal(first.rules.find((rule) => rule.id === 'CC-DUP')?.count, 1)
  assert.equal(first.ok, true)

  // No jscpd in the CI: only reported while the baseline does not hold the rule…
  const bare = project()
  const bareOpts = { ...opts, root: bare, stateDir: join(bare, '.code-atlas') }
  evaluate({ ...bareOpts, seedBaseline: true })
  const unmeasured = await runCheck({ ...bareOpts, skipCommands: false })
  assert.equal(unmeasured.rules.find((rule) => rule.id === 'CC-DUP')?.status, 'error')
  assert.equal(unmeasured.ok, true)
  // …and a failure once it does: the count it guards can no longer be read.
  const gated = project()
  const gatedOpts = { ...opts, root: gated, stateDir: join(gated, '.code-atlas') }
  writeBaseline(
    gatedOpts.stateDir,
    makeBaseline([resultOf(1)], computeScores([]), { commit: 'old' }),
  )
  assert.equal((await runCheck({ ...gatedOpts, skipCommands: false })).ok, false)
})
