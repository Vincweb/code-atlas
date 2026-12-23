import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { TABS } from '../src/shared/routes'
import { analyzeProject } from '../src/server/project'
import { NAV_GROUPS, navBadge } from '../src/client/components/nav/model'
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
