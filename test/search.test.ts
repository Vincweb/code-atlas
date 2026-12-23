import assert from 'node:assert/strict'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { paletteItems } from '../src/client/components/palette/items'
import { isSearchKey, search, stepResult } from '../src/client/components/palette/model'
import {
  defaultMinWeight,
  failingIn,
  nodeOfFile,
  stateOf,
  viewOf,
} from '../src/client/components/graph/view'
import { en } from '../src/client/i18n/en'
import { checkVerdict } from '../src/server/http/check'
import { analyzeProject } from '../src/server/project'
import { NO_GRAPH_VIEW, graphQuery, parseGraphView } from '../src/shared/routes'
import type { Graph } from '../src/shared/types'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, 'fixtures', 'layered')
const stateIn = (name: string) => fs.mkdtempSync(path.join(tmpdir(), `atlas-${name}-`))
const analysis = analyzeProject(
  root,
  { root, config: null, state: stateIn('search') },
  { record: false },
)

const paths = {
  page: (tab: string) => `/page/${tab}`,
  rule: (id: string) => `/rule/${id}`,
  node: (id: string) => `/node/${id}`,
  nodeOf: nodeOfFile(analysis, null),
}
const items = paletteItems(analysis, en, paths)

test('the search finds features, files, rules and pages, the file name first', () => {
  const file = analysis.files[0]
  assert.ok(file)
  const name = path.basename(file.path)
  const found = search(items, name.toLowerCase())
  assert.equal(found.find((item) => item.group === 'files')?.title, file.path)

  const rule = analysis.rules[0]
  assert.ok(rule)
  // A rule answers to its identifier as well as to its name.
  assert.ok(search(items, rule.id.toLowerCase()).some((item) => item.id === `rule:${rule.id}`))
  assert.ok(search(items, 'graph').some((item) => item.id === 'page:graph'))
  // Every word typed has to be there.
  assert.deepEqual(search(items, `${name} zzzz`), [])
})

test('nothing typed lists the pages and the actions, not the whole project', () => {
  const groups = new Set(search(items, '  ').map((item) => item.group))
  assert.deepEqual([...groups].sort(), ['actions', 'pages'])
})

test('a result shows something: only three actions run, and none of them is a rule', () => {
  for (const item of items) {
    if (item.group === 'actions') continue
    assert.notEqual(item.target.kind, 'action', item.id)
  }
  // A rule, an AI audit included, is a page to go to: it still starts on its own page, by a click.
  for (const rule of analysis.rules) {
    const item = items.find((candidate) => candidate.id === `rule:${rule.id}`)
    assert.deepEqual(item?.target, { kind: 'page', to: `/rule/${rule.id}` })
  }
  const actions = items.flatMap((item) =>
    item.target.kind === 'action' ? [item.target.action] : [],
  )
  assert.deepEqual(actions, ['reanalyse', 'check', 'projects'])
})

test('the arrows wrap around the results', () => {
  assert.equal(stepResult(0, -1, 4), 3)
  assert.equal(stepResult(3, 1, 4), 0)
  assert.equal(stepResult(0, 1, 0), 0)
})

test('⌘K opens the search on a Mac, Ctrl K elsewhere, and neither with another modifier', () => {
  const key = (extra: object) => ({
    key: 'k',
    metaKey: false,
    ctrlKey: false,
    altKey: false,
    shiftKey: false,
    ...extra,
  })
  assert.equal(isSearchKey(key({ metaKey: true }), true), true)
  assert.equal(isSearchKey(key({ key: 'K', ctrlKey: true }), false), true)
  // Ctrl K in a field on a Mac deletes to the end of the line: it stays the field's.
  assert.equal(isSearchKey(key({ ctrlKey: true }), true), false)
  assert.equal(isSearchKey(key({ metaKey: true, shiftKey: true }), true), false)
  assert.equal(isSearchKey(key({}), true), false)
})

test('the URL of the graph says only what differs from the graph by itself', () => {
  assert.equal(graphQuery(NO_GRAPH_VIEW), '')
  const view = { node: 'src/features/cart', problems: true, min: 3 }
  const query = graphQuery(view)
  assert.equal(query, '&node=src/features/cart&edges=problems&min=3')
  assert.deepEqual(parseGraphView(new URLSearchParams(query)), view)
  // What a URL cannot mean is left out rather than guessed.
  assert.deepEqual(parseGraphView(new URLSearchParams('node=&edges=all&min=zero')), NO_GRAPH_VIEW)
  assert.equal(parseGraphView(new URLSearchParams('min=0')).min, null)
})

test('a graph link survives the code it was made on', () => {
  const graph: Graph = analysis.graph
  const feature = graph.features[0]
  assert.ok(feature)
  const base = defaultMinWeight(graph)
  assert.deepEqual(stateOf(graph, NO_GRAPH_VIEW), { focus: null, mode: 'all', minWeight: base })
  // A feature that is gone is no selection; a threshold stays within the graph's weights.
  const stale = stateOf(graph, { node: 'src/gone', problems: true, min: 999 })
  assert.equal(stale.focus, null)
  assert.equal(stale.mode, 'problems')
  assert.ok(stale.minWeight < 999)
  const state = stateOf(graph, { node: feature.id, problems: false, min: null })
  assert.equal(state.focus, feature.id)
  assert.deepEqual(viewOf(graph, state), { node: feature.id, problems: false, min: null })
})

test('a feature lists the failing rules with a case in its files', () => {
  const nodeOf = nodeOfFile(analysis, null)
  const failing = analysis.rules.find(
    (rule) => rule.status === 'fail' && rule.violations.some((violation) => violation.file),
  )
  assert.ok(failing, 'the fixture has a failing rule that names a file')
  const file = failing.violations.find((violation) => violation.file)?.file ?? ''
  const node = nodeOf(file)
  assert.ok(node)
  const here = failingIn(analysis.rules, nodeOf, node)
  const entry = here.find(({ rule }) => rule.id === failing.id)
  assert.equal(
    entry?.count,
    failing.violations.filter((violation) => violation.file && nodeOf(violation.file) === node)
      .length,
  )
  assert.deepEqual(failingIn(analysis.rules, nodeOf, 'src/nowhere'), [])
  assert.equal(nodeOf('src/nowhere.ts'), null)
})

test('checking from the page runs no command and writes nothing', async () => {
  const state = stateIn('check')
  const overrides = { root, config: null, state }
  // No baseline yet: every violation is new, and the page says so rather than recording one.
  const first = await checkVerdict(root, overrides)
  assert.equal(first.baseline, null)
  assert.deepEqual(fs.readdirSync(state), [])

  analyzeProject(root, overrides, { record: true })
  const before = fs.readdirSync(path.join(state, 'runs')).map((name) => {
    const file = path.join(state, 'runs', name)
    return [name, fs.statSync(file).isFile() ? fs.readFileSync(file, 'utf8') : '']
  })
  const verdict = await checkVerdict(root, overrides)
  assert.equal(verdict.ok, true)
  assert.deepEqual(verdict.regressions, [])
  assert.ok(verdict.baseline)
  const after = fs.readdirSync(path.join(state, 'runs')).map((name) => {
    const file = path.join(state, 'runs', name)
    return [name, fs.statSync(file).isFile() ? fs.readFileSync(file, 'utf8') : '']
  })
  // Asking twice adds no point to the history.
  assert.deepEqual(after, before)
})
