import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { checkLinesIn, checkScriptsOf, findCheckInCi } from '../src/server/project/ci'

const project = (files: Record<string, string>) => {
  const root = mkdtempSync(join(tmpdir(), 'atlas-ci-'))
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true })
    writeFileSync(join(root, file), content)
  }
  return root
}

test('finds code-atlas --check however it is called', () => {
  const lines = (content: string) =>
    checkLinesIn('ci.yml', 'github', content, { scripts: new Set() }).map((check) => check.line)
  assert.deepEqual(lines('      - run: npx @vincweb/code-atlas --check'), [1])
  assert.deepEqual(
    lines('steps:\n  - run: pnpm dlx @vincweb/code-atlas@latest --check --skip-commands'),
    [2],
  )
  assert.deepEqual(lines('  script: node dist/cli.js --check'), [])
  assert.deepEqual(lines('  - run: node_modules/.bin/code-atlas --check'), [1])
  assert.deepEqual(lines('  - run: npx @vincweb/code-atlas --update-baseline'), [])
  assert.deepEqual(lines('  # - run: npx @vincweb/code-atlas --check'), [])
})

test('follows package.json scripts that run the check', () => {
  const root = project({
    'package.json': JSON.stringify({
      scripts: {
        atlas: 'code-atlas --check',
        verify: 'pnpm lint && pnpm run atlas',
        lint: 'eslint .',
      },
    }),
  })
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as object
  assert.deepEqual([...checkScriptsOf(pkg)].sort(), ['atlas', 'verify'])
  const checks = checkLinesIn(
    '.gitlab-ci.yml',
    'gitlab',
    'test:\n  script:\n    - pnpm verify\n    - pnpm lint',
    { scripts: checkScriptsOf(pkg) },
  )
  assert.deepEqual(checks, [
    { file: '.gitlab-ci.yml', line: 3, provider: 'gitlab', script: 'verify' },
  ])
})

test('reads every pipeline of the project', () => {
  const root = project({
    'package.json': JSON.stringify({ scripts: { test: 'tsx --test && code-atlas --check' } }),
    '.github/workflows/ci.yml': 'jobs:\n  build:\n    steps:\n      - run: npm test\n',
    '.github/workflows/release.yml': 'jobs:\n  publish:\n    steps:\n      - run: npm publish\n',
    'bitbucket-pipelines.yml':
      'pipelines:\n  default:\n    - step:\n        script:\n          - npx code-atlas --check\n',
  })
  assert.deepEqual(findCheckInCi(root), [
    { file: '.github/workflows/ci.yml', line: 4, provider: 'github', script: 'test' },
    { file: 'bitbucket-pipelines.yml', line: 5, provider: 'bitbucket', script: null },
  ])
  assert.deepEqual(findCheckInCi(project({})), [])
})

test('code-atlas checking itself runs its build; a check of another root does not count', () => {
  const root = project({
    'package.json': JSON.stringify({
      name: '@vincweb/code-atlas',
      bin: { 'code-atlas': 'dist/cli.js' },
    }),
    '.github/workflows/ci.yml': [
      '      - run: node dist/cli.js --check --skip-commands --format github',
      '      - run: node dist/cli.js --root test/fixtures/layered --check --skip-commands',
      '      - run: npx code-atlas --root . --check',
    ].join('\n'),
  })
  assert.deepEqual(
    findCheckInCi(root).map((check) => check.line),
    [1, 3],
  )
})
