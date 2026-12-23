import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { FamilyScore, RuleResult, Violation } from '../src/shared/types'
import {
  casesOf,
  fileCount,
  filterShowing,
  groupRules,
  sinceBaseline,
  splitPath,
  startFilter,
  stepCase,
} from '../src/client/components/rules/model'
import { absolutePath, editorUrl, isEditor } from '../src/client/state/editor'
import { highlight } from '../src/client/util/highlight'

const rule = (id: string, status: RuleResult['status'], extra: Partial<RuleResult> = {}) =>
  ({
    id,
    family: 'clean-code',
    severity: 'medium',
    kind: 'pattern',
    title: id,
    status,
    count: status === 'fail' ? 1 : 0,
    score: status === 'not-run' ? null : status === 'fail' ? 60 : 100,
    violations: [],
    ...extra,
  }) as RuleResult

const family = (name: string): FamilyScore => ({
  family: name,
  score: 90,
  rules: 1,
  failing: 0,
  pending: 0,
  beta: false,
})

const at = (file: string | null, line: number | null, message = 'm'): Violation => ({
  file,
  line,
  message,
})

test('the list opens on what fails, and a link to any rule still shows it', () => {
  const failing = rule('A', 'fail')
  const passing = rule('B', 'pass')
  const pending = rule('C', 'not-run')
  assert.equal(startFilter([failing, passing]), 'fail')
  assert.equal(startFilter([passing, pending]), 'all')
  // A link names a passing rule while the list shows the failing ones: the list widens.
  assert.equal(filterShowing(passing, 'fail'), 'all')
  assert.equal(filterShowing(pending, 'fail'), 'all')
  assert.equal(filterShowing(failing, 'fail'), 'fail')
  // No rule named, or an id the project does not have: the chosen filter stands.
  assert.equal(filterShowing(undefined, 'pass'), 'pass')
})

test('the rules are grouped by family, worst first, without the empty families', () => {
  const rules = [
    rule('PASS', 'pass'),
    rule('FAIL', 'fail'),
    rule('ARCH', 'fail', { family: 'architecture' }),
  ]
  const groups = groupRules(
    [family('architecture'), family('clean-code'), family('tooling')],
    rules,
  )
  assert.deepEqual(
    groups.map((group) => [group.family.family, group.rules.map((member) => member.id)]),
    [
      ['architecture', ['ARCH']],
      ['clean-code', ['FAIL', 'PASS']],
    ],
  )
})

test('the cases read file by file, the busiest file first', () => {
  const cases = casesOf([at('a.ts', 3), at('b.ts', 1), at(null, null), at('b.ts', 9)])
  assert.deepEqual(
    cases.map((violation) => `${violation.file}:${violation.line}`),
    ['b.ts:1', 'b.ts:9', 'a.ts:3', 'null:null'],
  )
  assert.equal(fileCount(cases), 2)
  assert.deepEqual(splitPath('src/cart/Drawer.tsx'), { dir: 'src/cart', name: 'Drawer.tsx' })
  assert.deepEqual(splitPath('README.md'), { dir: '', name: 'README.md' })
})

test('J and K stop at both ends', () => {
  assert.equal(stepCase(0, -1, 3), 0)
  assert.equal(stepCase(0, 1, 3), 1)
  assert.equal(stepCase(2, 1, 3), 2)
})

test('a rule compares with the baseline only when both hold a count', () => {
  const baseline = { violations: { A: 3 } }
  assert.equal(sinceBaseline(rule('A', 'fail', { count: 5 }), baseline), 2)
  assert.equal(sinceBaseline(rule('A', 'pass'), baseline), -3)
  assert.equal(sinceBaseline(rule('NEW', 'fail'), baseline), null)
  assert.equal(sinceBaseline(rule('A', 'not-run'), baseline), undefined)
  assert.equal(sinceBaseline(rule('A', 'fail'), null), undefined)
})

test('an editor link names the file on the disk, and the line when there is one', () => {
  const file = absolutePath('/work/my app/', 'src/a b.ts')
  assert.equal(file, '/work/my app/src/a b.ts')
  assert.equal(editorUrl('vscode', file, 12), 'vscode://file/work/my%20app/src/a%20b.ts:12')
  assert.equal(editorUrl('zed', file, null), 'zed://file/work/my%20app/src/a%20b.ts')
  assert.equal(
    editorUrl('webstorm', file, 12),
    'webstorm://open?file=%2Fwork%2Fmy%20app%2Fsrc%2Fa%20b.ts&line=12',
  )
  // A Windows root: forward slashes, and a slash before the drive.
  assert.equal(
    editorUrl('cursor', absolutePath('C:\\work\\app', 'src/a.ts'), 1),
    'cursor://file/C:/work/app/src/a.ts:1',
  )
  assert.equal(editorUrl('vscode', '/w/a#b.ts', null), 'vscode://file/w/a%23b.ts')
  assert.equal(isEditor('zed'), true)
  assert.equal(isEditor('notepad'), false)
  assert.equal(isEditor(null), false)
})

test('code is cut into comments, strings, keywords and numbers', () => {
  const [line] = highlight(`const a = 'x' + 42 // why`, 'a.ts')
  assert.deepEqual(
    line?.filter((token) => token.kind).map((token) => [token.kind, token.text]),
    [
      ['keyword', 'const'],
      ['string', `'x'`],
      ['number', '42'],
      ['comment', '// why'],
    ],
  )
  // The tokens of a line put back together are the line.
  assert.equal(line?.map((token) => token.text).join(''), `const a = 'x' + 42 // why`)
})

test('a block comment runs over lines until it closes', () => {
  const lines = highlight('a /* one\ntwo\nthree */ const b = 1\n/**/ let c', 'a.tsx')
  assert.deepEqual(
    lines.map((tokens) => tokens.map((token) => token.kind ?? '-').join(' ')),
    ['- comment', 'comment', 'comment - keyword - number', 'comment - keyword -'],
  )
})

test('a file that is not code, or too long, is shown plain', () => {
  assert.deepEqual(highlight('# const title', 'README.md'), [
    [{ text: '# const title', kind: null }],
  ])
  const long = highlight('const a = 1\n'.repeat(4001), 'a.ts')
  assert.equal(long[0]?.length, 1)
})
