import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { isBehindMajor, outdatedCommand, parseOutdated } from '../src/server/rules/outdated'
import { updateBotOf, updateBotViolations } from '../src/server/rules/updates'

const project = (files: Record<string, string>) => {
  const root = mkdtempSync(join(tmpdir(), 'atlas-deps-'))
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true })
    writeFileSync(join(root, file), content)
  }
  return root
}

test('finds Dependabot or Renovate, wherever it is configured', () => {
  assert.deepEqual(updateBotOf(project({ '.github/dependabot.yml': 'version: 2' })), {
    bot: 'Dependabot',
    file: '.github/dependabot.yml',
  })
  assert.equal(updateBotOf(project({ '.renovaterc.json': '{}' }))?.bot, 'Renovate')
  assert.deepEqual(updateBotOf(project({ 'package.json': '{"renovate":{"extends":[]}}' })), {
    bot: 'Renovate',
    file: 'package.json',
  })
  assert.equal(updateBotViolations(project({ 'package.json': '{}' })).length, 1)
  assert.equal(updateBotViolations(project({ 'renovate.json': '{}' })).length, 0)
})

test('a major behind, or a minor below 1.0, is outdated', () => {
  assert.equal(isBehindMajor('18.3.1', '19.0.0'), true)
  assert.equal(isBehindMajor('18.2.0', '18.3.1'), false)
  assert.equal(isBehindMajor('0.3.4', '0.4.0'), true)
  assert.equal(isBehindMajor('0.3.4', '0.3.9'), false)
  assert.equal(isBehindMajor('2.0.0', '1.9.0'), false)
})

test('reads npm and pnpm reports, with the package.json line of each dependency', () => {
  const root = project({
    'package.json': '{\n  "dependencies": {\n    "react": "^18.3.1",\n    "zod": "^3.22.0"\n  }\n}',
    'packages/web/package.json': '{\n  "devDependencies": {\n    "request": "^2.88.0"\n  }\n}',
  })
  const npm = JSON.stringify({
    react: { current: '18.3.1', wanted: '18.3.1', latest: '19.2.0' },
    zod: { current: '3.22.0', wanted: '3.25.0', latest: '3.25.0' },
    missing: { wanted: '1.0.0', latest: '2.0.0' },
  })
  assert.deepEqual(parseOutdated(root, npm), [
    { file: 'package.json', line: 3, message: 'react 18.3.1 → 19.2.0' },
  ])
  const pnpm = JSON.stringify({
    request: {
      current: '2.88.2',
      latest: '2.88.2',
      isDeprecated: true,
      dependentPackages: [{ name: 'web', location: join(root, 'packages/web') }],
    },
  })
  assert.deepEqual(parseOutdated(root, pnpm), [
    { file: 'packages/web/package.json', line: 3, message: 'request 2.88.2 → 2.88.2 (deprecated)' },
  ])
  assert.deepEqual(parseOutdated(root, ''), [])
})

test('asks npm or pnpm, recursively in a pnpm workspace', () => {
  assert.equal(outdatedCommand(project({ 'package.json': '{}' })), 'npm outdated --json')
  assert.equal(
    outdatedCommand(project({ 'pnpm-lock.yaml': '', 'pnpm-workspace.yaml': '' })),
    'pnpm -r outdated --json',
  )
  assert.equal(outdatedCommand(project({ 'yarn.lock': '' })), null)
})
