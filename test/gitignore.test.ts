import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { ensureGitignore } from '../src/server/project/gitignore'

const repo = () => {
  const root = mkdtempSync(join(tmpdir(), 'atlas-ignore-'))
  execFileSync('git', ['init', '-q'], { cwd: root })
  return root
}
const read = (root: string) => readFileSync(join(root, '.gitignore'), 'utf8')

test('creates a .gitignore with the runs folder, the baseline left versioned', () => {
  const root = repo()
  const result = ensureGitignore(root, join(root, '.code-atlas'))
  assert.deepEqual(result, { added: '/.code-atlas/runs/', baselineIgnored: false })
  assert.match(read(root), /^# code-atlas: .*\n\/\.code-atlas\/runs\/\n$/)
})

test('appends after existing lines, keeps them, and never twice', () => {
  const root = repo()
  writeFileSync(join(root, '.gitignore'), 'node_modules\ndist')
  ensureGitignore(root, join(root, '.code-atlas'))
  const once = read(root)
  assert.ok(once.startsWith('node_modules\ndist\n\n# code-atlas'))
  assert.equal(ensureGitignore(root, join(root, '.code-atlas')).added, null)
  assert.equal(read(root), once)
})

test('writes nothing when another rule already ignores the runs', () => {
  const root = repo()
  writeFileSync(join(root, '.gitignore'), '**/runs/\n')
  assert.equal(ensureGitignore(root, join(root, '.code-atlas')).added, null)
  assert.equal(read(root), '**/runs/\n')
})

test('flags a baseline the project ignores, and does not rewrite the rule', () => {
  const root = repo()
  writeFileSync(join(root, '.gitignore'), '.code-atlas/\n')
  assert.deepEqual(ensureGitignore(root, join(root, '.code-atlas')), {
    added: null,
    baselineIgnored: true,
  })
  assert.equal(read(root), '.code-atlas/\n')
})

test('keeps CRLF line endings', () => {
  const root = repo()
  writeFileSync(join(root, '.gitignore'), 'node_modules\r\n')
  ensureGitignore(root, join(root, '.code-atlas'))
  assert.equal(read(root).split('\n').length, read(root).split('\r\n').length)
})

test('does nothing outside git or for a state folder outside the project', () => {
  const plain = mkdtempSync(join(tmpdir(), 'atlas-nogit-'))
  assert.deepEqual(ensureGitignore(plain, join(plain, '.code-atlas')), {
    added: null,
    baselineIgnored: null,
  })
  const root = repo()
  const outside = mkdtempSync(join(tmpdir(), 'atlas-state-'))
  assert.equal(ensureGitignore(root, outside).added, null)
})

test('a custom state folder inside the project gets its own anchored line', () => {
  const root = repo()
  assert.equal(ensureGitignore(root, join(root, 'tmp', 'atlas')).added, '/tmp/atlas/runs/')
})
