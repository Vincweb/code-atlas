import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { ANY_PATTERN } from '../src/shared/config'
import { TABS } from '../src/shared/routes'
import { analyzeProject } from '../src/server/project'
import { defaultTitle } from '../src/server/rules/static'
import { NAV_GROUPS, navBadge } from '../src/client/components/nav/model'
import { trendOf } from '../src/client/components/overview/model'
import { snapshotOf } from '../src/client/components/welcome/snapshot'

const root = path.resolve('test/fixtures/layered')
const stateDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-nav-'))
const analysis = analyzeProject(root, { root: null, config: null, state: stateDir() })

test('the menu lists every page once, config apart', () => {
  const listed = NAV_GROUPS.flatMap((group) => group.tabs)
  assert.deepEqual([...listed, 'config'].sort(), [...TABS].sort())
  assert.equal(new Set(listed).size, listed.length)
})

test('a page shows its score, its count or nothing', () => {
  assert.equal(navBadge('rules', undefined), null)
  assert.deepEqual(navBadge('overview', analysis), {
    kind: 'score',
    value: analysis.scores.overall,
  })
  const failing = analysis.rules.filter(
    (rule) => rule.status === 'fail' || rule.status === 'error',
  ).length
  assert.ok(failing > 0)
  assert.deepEqual(navBadge('rules', analysis), { kind: 'count', value: failing, tone: 'bad' })
  // A count of zero says nothing, and a page without a count never does.
  assert.equal(navBadge('rules', { ...analysis, rules: [] }), null)
  assert.equal(navBadge('metrics', analysis), null)
  // The default config asks to be replaced; a config file does not.
  assert.deepEqual(navBadge('config', { ...analysis, configSource: 'default' }), { kind: 'dot' })
  assert.equal(navBadge('config', { ...analysis, configSource: 'file' }), null)
})

test('the start page keeps how a project stood', () => {
  const kept = snapshotOf(analysis)
  assert.equal(kept.root, analysis.root)
  assert.equal(kept.overall, analysis.scores.overall)
  assert.equal(kept.detail?.rules, analysis.rules.length)
  assert.deepEqual(
    kept.detail?.families.map((family) => family.family),
    analysis.scores.families.filter((family) => !family.beta).map((family) => family.family),
  )
  // Without a baseline nothing compares; against its own scores the project has not moved.
  assert.equal(snapshotOf({ ...analysis, baseline: null }).detail?.sinceBaseline, null)
  const baseline = {
    commit: null,
    savedAt: analysis.analyzedAt,
    scores: analysis.scores,
    violations: {},
  }
  assert.equal(snapshotOf({ ...analysis, baseline }).detail?.sinceBaseline, 0)
  // It is small enough to keep eight of them in the browser.
  assert.ok(JSON.stringify(kept).length < 1000)
})

test('the history draws a second line only where the analyses scored different families', () => {
  const entry = (overall: number, families: Record<string, number | null>, at: string) => ({
    at,
    commit: null,
    dirty: false,
    overall,
    families,
    violations: {},
  })
  const check = entry(99, { architecture: 100, 'clean-code': 98 }, '2026-12-01T10:00:00.000Z')
  const page = entry(
    87,
    { architecture: 100, 'clean-code': 98, ai: 62 },
    '2026-12-02T10:00:00.000Z',
  )
  // Same families everywhere: the recorded scores are already comparable.
  assert.deepEqual(trendOf([check, check], []).scope, [])
  // The page counted the audits: on the families both scored, nothing moved.
  const uneven = trendOf([check, page], [])
  assert.deepEqual(uneven.scope, ['architecture', 'clean-code'])
  assert.deepEqual(
    uneven.points.map((point) => [point.recorded, point.scoped]),
    [
      [99, 99],
      [87, 99],
    ],
  )
  // A family in beta is out of the overall score, so out of the scope too.
  assert.deepEqual(
    trendOf([check, { ...page, families: { ...check.families, db: 40 } }], ['db']).scope,
    [],
  )
  // An analysis without a score is no point.
  assert.equal(trendOf([check, { ...page, overall: null }], []).points.length, 1)
})

test('the default rule on any has a name, another pattern shows its expression', () => {
  const rule = { id: 'X', family: 'clean-code', severity: 'high', kind: 'pattern' } as const
  assert.equal(defaultTitle({ ...rule, pattern: ANY_PATTERN }), 'The any type')
  assert.equal(defaultTitle({ ...rule, pattern: 'TODO' }), 'Pattern /TODO/')
})
