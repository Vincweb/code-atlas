import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { gitState, offDefaultBranch } from '../src/server/project/git'

const run = (root: string, args: string[]) =>
  execFileSync('git', args, { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] })

test('the tool’s own state folder never dirties the project it measures', () => {
  const root = mkdtempSync(join(tmpdir(), 'atlas-git-'))
  run(root, ['init', '-q'])
  run(root, [
    '-c',
    'user.name=t',
    '-c',
    'user.email=t@t',
    'commit',
    '-q',
    '--allow-empty',
    '-m',
    'init',
  ])
  const clean = gitState(root)
  assert.ok(clean.commit)
  assert.equal(clean.dirty, false)

  mkdirSync(join(root, '.code-atlas', 'runs'), { recursive: true })
  writeFileSync(join(root, '.code-atlas', 'runs', 'history.jsonl'), '{}\n')
  writeFileSync(join(root, '.code-atlas', 'baseline.json'), '{}\n')
  assert.equal(gitState(root).dirty, false)

  writeFileSync(join(root, 'a.ts'), 'export {}\n')
  assert.equal(gitState(root).dirty, true)
})

test('outside git there is no commit, no branch and nothing is dirty', () => {
  assert.deepEqual(gitState(mkdtempSync(join(tmpdir(), 'atlas-nogit-'))), {
    commit: null,
    dirty: false,
    branch: null,
    defaultBranch: null,
  })
})

const CI_VARS = ['GITHUB_HEAD_REF', 'GITHUB_REF_NAME', 'CI_COMMIT_REF_NAME'] as const

/** Runs with the CI's branch variables as given, the others unset. */
const withCi = <T>(vars: Partial<Record<(typeof CI_VARS)[number], string>>, body: () => T): T => {
  const saved = CI_VARS.map((name) => [name, process.env[name]] as const)
  for (const name of CI_VARS) {
    const value = vars[name]
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
  try {
    return body()
  } finally {
    for (const [name, value] of saved)
      if (value === undefined) delete process.env[name]
      else process.env[name] = value
  }
}

const repo = (branch: string) => {
  const root = mkdtempSync(join(tmpdir(), 'atlas-branch-'))
  run(root, ['init', '-q', '-b', branch])
  run(root, [
    '-c',
    'user.name=t',
    '-c',
    'user.email=t@t',
    'commit',
    '-q',
    '--allow-empty',
    '-m',
    'init',
  ])
  return root
}

test('the branch checked out, and main as the default branch without a remote', () => {
  withCi({}, () => {
    const root = repo('main')
    assert.deepEqual(
      [gitState(root).branch, gitState(root).defaultBranch, offDefaultBranch(gitState(root))],
      ['main', 'main', false],
    )
    run(root, ['switch', '-q', '-c', 'feature/x'])
    const state = gitState(root)
    assert.deepEqual([state.branch, state.defaultBranch], ['feature/x', 'main'])
    assert.equal(offDefaultBranch(state), true)
  })
})

test('the remote’s HEAD names the default branch', () => {
  withCi({}, () => {
    const root = repo('develop')
    const commit = run(root, ['rev-parse', 'HEAD']).toString().trim()
    run(root, ['update-ref', 'refs/remotes/origin/develop', commit])
    run(root, ['symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/develop'])
    assert.equal(gitState(root).defaultBranch, 'develop')
  })
})

test('on a detached HEAD the branch is the CI’s, else none', () => {
  const root = repo('main')
  run(root, ['switch', '-q', '--detach'])
  withCi({}, () => assert.equal(gitState(root).branch, null))
  withCi({ GITHUB_REF_NAME: 'main', GITHUB_HEAD_REF: 'feature/pr' }, () =>
    assert.equal(gitState(root).branch, 'feature/pr'),
  )
  withCi({ GITHUB_HEAD_REF: '', GITHUB_REF_NAME: 'main' }, () =>
    assert.equal(gitState(root).branch, 'main'),
  )
})

test('no branch, or no default branch, is no warning', () => {
  assert.equal(offDefaultBranch({ branch: null, defaultBranch: 'main' }), false)
  assert.equal(offDefaultBranch({ branch: 'feature', defaultBranch: null }), false)
})
