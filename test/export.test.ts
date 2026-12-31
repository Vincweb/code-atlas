import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { SNAPSHOT_ID } from '../src/shared/snapshot'
import type { HistoryEntry } from '../src/shared/types'
import { localPathScrubber, makeSnapshot, renderPage } from '../src/server/export'
import { sourceUrlOf } from '../src/server/project/git'
import { mergeHistory, parseHistory } from '../src/server/rules/history'

const NONE = { root: null, config: null, state: null }

const temporary = () => realpathSync(mkdtempSync(join(tmpdir(), 'atlas-export-')))

/** A copy of the fixture in a git repository, under a folder standing for the user's home. */
const project = () => {
  const home = temporary()
  const root = join(home, 'work', 'layered')
  cpSync(fileURLToPath(new URL('./fixtures/layered', import.meta.url)), root, { recursive: true })
  // The analysis uses the project's own TypeScript, found from a folder above it.
  mkdirSync(join(home, 'node_modules'))
  symlinkSync(
    fileURLToPath(new URL('../node_modules/typescript', import.meta.url)),
    join(home, 'node_modules', 'typescript'),
  )
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root, stdio: 'pipe' })
  git('init', '-q', '-b', 'main')
  git('add', '.')
  git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'one')
  return { home, root, git }
}

const snapshotOf = (root: string, home: string, earlier: HistoryEntry[] = []) =>
  makeSnapshot({ root, overrides: NONE, earlier, version: '1.0.0', home })

const point = (commit: string, at: string, overall = 50, branch = 'main'): HistoryEntry => ({
  at,
  commit,
  dirty: false,
  branch,
  overall,
  families: {},
  violations: {},
})

test('a snapshot names no folder of the machine, and leaves the project as it was', () => {
  const { home, root } = project()
  const { snapshot } = snapshotOf(root, home)
  assert.ok(!JSON.stringify(snapshot).includes(home))
  assert.equal(snapshot.analysis.root, snapshot.analysis.label)
  assert.ok(snapshot.analysis.files.length > 0)
  assert.equal(existsSync(join(root, '.code-atlas', 'runs')), false)
})

test('a folder is taken out where it is a path, never inside a name', () => {
  const scrub = localPathScrubber('/app', '/root', 'shop')
  const texts: [string, string][] = [
    ['/app', 'shop'],
    ['/app/src/a.ts', 'src/a.ts'],
    ['see /app/src/a.ts:3\n/app/b.ts', 'see src/a.ts:3\nb.ts'],
    ['file:///app/src/a.ts', 'file://src/a.ts'],
    ['(/root/.cache) "/root"', '(~/.cache) "~"'],
    ['in /root.', 'in ~.'],
    ['src/app/root.tsx', 'src/app/root.tsx'],
    ['src/root/app', 'src/root/app'],
    ['./app/x ../root/y', './app/x ../root/y'],
    ['/app.ts /application /root-2', '/app.ts /application /root-2'],
    ['https://site.dev/app/x', 'https://site.dev/app/x'],
  ]
  for (const [text, expected] of texts) assert.equal(scrub(text), expected)
  assert.equal(localPathScrubber('/app', '/', 'shop')('/etc/x'), '/etc/x')
  const windows = localPathScrubber('C:\\work\\$app', 'C:\\Users\\me', 'shop')
  assert.equal(windows('C:\\work\\$app\\a.ts C:/work/$app/b.ts'), 'a.ts b.ts')
})

test('a snapshot carries on the earlier history, on its branch only', () => {
  const { home, root } = project()
  const earlier = [
    point('old', '2026-01-01T00:00:00.000Z'),
    point('side', '2026-01-02T00:00:00.000Z', 40, 'feature'),
  ]
  const { snapshot, history } = snapshotOf(root, home, earlier)
  assert.equal(history.length, 3)
  assert.deepEqual(
    snapshot.analysis.history.map((entry) => entry.commit),
    ['old', snapshot.analysis.commit],
  )
  assert.equal(snapshotOf(root, home, history).history.length, 3)
})

test('merged histories keep the latest entry of a commit on each branch, oldest first', () => {
  const merged = mergeHistory([
    point('b', '2026-01-03T00:00:00.000Z', 60),
    point('a', '2026-01-02T00:00:00.000Z', 55),
    point('a', '2026-01-01T00:00:00.000Z', 10),
    point('a', '2026-01-04T00:00:00.000Z', 70, 'feature'),
  ])
  assert.deepEqual(
    merged.map((entry) => [entry.commit, entry.branch, entry.overall]),
    [
      ['a', 'main', 55],
      ['b', 'main', 60],
      ['a', 'feature', 70],
    ],
  )
})

test('a broken history is refused, not replaced', () => {
  for (const text of ['', '{}', '[{"at":1}]', '<html>'])
    assert.throws(() => parseHistory(text, 'history.json'), /not a code-atlas history/)
  assert.deepEqual(parseHistory('[]', 'history.json'), [])
})

test('the source link follows a GitHub remote, by ssh or https, and nothing else', () => {
  const { root, git } = project()
  assert.equal(sourceUrlOf(root, 'abc'), null)
  git('remote', 'add', 'origin', 'git@github.com:me/app.git')
  assert.equal(sourceUrlOf(root, 'abc'), 'https://github.com/me/app/blob/abc/')
  assert.equal(sourceUrlOf(root, null), null)
  assert.equal(sourceUrlOf(join(root, 'src'), 'abc'), 'https://github.com/me/app/blob/abc/src/')
  git('remote', 'set-url', 'origin', 'https://token@github.com/me/app')
  assert.equal(sourceUrlOf(root, 'abc'), 'https://github.com/me/app/blob/abc/')
  git('remote', 'set-url', 'origin', 'https://gitlab.com/me/app.git')
  assert.equal(sourceUrlOf(root, 'abc'), null)
})

test('the page stands alone, and the data in it cannot end its script', () => {
  const { home, root } = project()
  const dir = temporary()
  const files: Record<string, string> = {
    'index.html': `<!doctype html><html><head><title>code-atlas</title>
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<script type="module" crossorigin src="/assets/a.js"></script>
<link rel="stylesheet" crossorigin href="/assets/a.css"></head><body><div id="root"></div></body></html>`,
    'favicon.svg': '<svg/>',
    'assets/a.js': 'const x = "</script><!-- $& \uFFFD";',
    'assets/a.css': 'body{color:red}',
  }
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true })
    writeFileSync(join(dir, name), text)
  }
  const { snapshot } = snapshotOf(root, home)
  snapshot.analysis.label = '</script><b>\uFFFD'
  const html = renderPage(snapshot, dir)
  assert.ok(!/(src|href)="\//.test(html))
  assert.ok(html.includes('const x = "\\x3c/script>\\x3c!-- $& \\uFFFD";'))
  assert.ok(!html.includes('</script><b>'))
  assert.ok(!html.replace(/<title>.*<\/title>/, '').includes('\uFFFD'))
  const data = html.split(`id="${SNAPSHOT_ID}">`)[1]?.split('</script>')[0] ?? ''
  assert.deepEqual(JSON.parse(data), JSON.parse(JSON.stringify(snapshot)))
})
