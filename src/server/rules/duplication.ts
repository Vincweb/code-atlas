import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { isAbsolute, join, relative } from 'node:path'
import type { DuplicationRuleConfig, ResolvedConfig } from '../../shared/config'
import { matchAny } from '../../shared/glob'
import { isSourceFile } from '../engine/project'
import type { DuplicationSetup, RuleResult, RunEvent, Violation } from '../../shared/types'
import { packageManager } from './defaults'
import { declaresJscpd, findJscpd } from './jscpd'
import { followProcess, stripAnsi } from './process'
import { finishRun } from './result'

/** One side of a clone as jscpd's JSON report gives it: a file and the lines of the block. */
type Side = { name?: unknown; start?: unknown; end?: unknown }
type Clone = { firstFile?: Side; secondFile?: Side }
type Place = { file: string; line: number; endLine: number }

const INSTALL: Record<string, string> = {
  pnpm: 'pnpm add -D jscpd',
  yarn: 'yarn add -D jscpd',
  bun: 'bun add -d jscpd',
  npm: 'npm install -D jscpd',
}

/** The command that adds jscpd to the project, with its own package manager. */
export const installCommand = (root: string) =>
  INSTALL[packageManager(root)] ?? 'npm install -D jscpd'

/** What the page needs to suggest the rule: whether jscpd is there, and which rule measures. */
export const duplicationSetup = (root: string, config: ResolvedConfig): DuplicationSetup => ({
  rule: config.rules.find((rule) => rule.kind === 'duplication')?.id ?? null,
  installed: findJscpd(root) !== null,
  declared: declaresJscpd(root),
  install: installCommand(root),
})

/**
 * The folders jscpd is given: what stands before the first wildcard of each included path, the
 * ones that exist, without a folder already inside another.
 */
export const scanPaths = (root: string, include: readonly string[]) => {
  const folders = include.map((pattern) => {
    const fixed: string[] = []
    for (const part of pattern.replace(/^\.\//, '').split('/')) {
      if (/[*?{[]/.test(part)) break
      fixed.push(part)
    }
    return fixed.join('/') || '.'
  })
  const found = [...new Set(folders)].filter((folder) => existsSync(join(root, folder)))
  if (found.includes('.')) return ['.']
  return found.filter((folder) => !found.some((other) => folder.startsWith(`${other}/`)))
}

/**
 * The excluded paths jscpd can skip while it scans, so a project analysed from its root does not
 * have its dependencies read. jscpd takes them as one list split on commas, so a pattern that
 * holds a comma stays out of it: the report is filtered by every exclusion after the run anyway.
 */
export const ignoreList = (exclude: readonly string[]) =>
  [...new Set(['**/node_modules/**', ...exclude])]
    .filter((pattern) => !/[,{]/.test(pattern))
    .join(',')

const realPath = (path: string) => {
  try {
    return realpathSync(path)
  } catch {
    return path
  }
}

/** A side of a clone as a place in the project; null when it is outside, or not a block. */
const placeOf = (side: Side | undefined, roots: string[]): Place | null => {
  if (typeof side?.name !== 'string' || typeof side.start !== 'number') return null
  const end = typeof side.end === 'number' ? side.end : side.start
  for (const root of roots) {
    const path = isAbsolute(side.name) ? relative(root, side.name) : side.name
    if (path.startsWith('..') || isAbsolute(path) || !existsSync(join(root, path))) continue
    return {
      file: path.split('\\').join('/'),
      line: side.start,
      endLine: Math.max(end, side.start),
    }
  }
  return null
}

/** By code unit, not by locale: the first side owns the block, on every machine the same. */
const byPath = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

const before = (a: Place, b: Place) => byPath(a.file, b.file) || a.line - b.line

/**
 * The clones of a jscpd JSON report, one violation each: the block, and where the same code
 * stands again. Both sides must be files the analysis covers: its TypeScript and JavaScript, not
 * the styles or the data jscpd reads beside them. A pair is told from its first side
 * in path order, and the list is sorted, so two runs over the same code store the same thing.
 */
export const parseDuplication = (
  root: string,
  json: string,
  inScope: (file: string) => boolean = () => true,
): Violation[] => {
  const report = JSON.parse(json) as { duplicates?: Clone[] }
  if (!Array.isArray(report.duplicates)) throw new Error('no "duplicates" list in the report')
  const roots = [...new Set([root, realPath(root)])]
  const seen = new Set<string>()
  const pairs: [Place, Place][] = []
  for (const clone of report.duplicates) {
    const first = placeOf(clone.firstFile, roots)
    const second = placeOf(clone.secondFile, roots)
    if (!first || !second || !inScope(first.file) || !inScope(second.file)) continue
    const pair: [Place, Place] = before(first, second) <= 0 ? [first, second] : [second, first]
    const key = pair.map((place) => `${place.file}:${place.line}`).join(' ')
    if (seen.has(key)) continue
    seen.add(key)
    pairs.push(pair)
  }
  return pairs
    .sort((a, b) => before(a[0], b[0]) || before(a[1], b[1]))
    .map(([block, other]) => {
      const lines = block.endLine - block.line + 1
      return {
        file: block.file,
        line: block.line,
        endLine: block.endLine,
        other,
        message: `${lines} ${lines === 1 ? 'line' : 'lines'} also in ${other.file}:${other.line}`,
      }
    })
}

/**
 * Runs the project's own jscpd over the analysed folders and reads its JSON report, written to a
 * folder outside the project and removed after. The report decides, not the exit code: a
 * threshold in the project's jscpd config may fail a run whose report is whole. jscpd is never
 * downloaded: without it in node_modules the result is an error that says how to add it.
 */
export const runDuplication = async (
  root: string,
  rule: DuplicationRuleConfig,
  config: ResolvedConfig,
  opts: { commit: string | null; onEvent: (e: RunEvent) => void; signal?: AbortSignal },
): Promise<RuleResult> => {
  const fail = (error: string) => finishRun(rule, opts.commit, { error })
  const tool = findJscpd(root)
  if (!tool) return fail(`jscpd is not installed in this project. Add it: ${installCommand(root)}`)
  const paths = scanPaths(root, config.include)
  if (!paths.length) return fail('no included folder to scan for duplicated code')
  const out = mkdtempSync(join(tmpdir(), 'code-atlas-jscpd-'))
  try {
    const args = [...paths, '--reporters', 'json', '--output', out, '--absolute']
    const ignored = ignoreList(config.exclude)
    if (ignored) args.push('--ignore', ignored)
    opts.onEvent({ type: 'progress', message: `jscpd ${paths.join(' ')}` })
    const child = spawn(tool.bin, args, {
      cwd: root,
      shell: process.platform === 'win32',
      detached: process.platform !== 'win32',
      env: { ...process.env, FORCE_COLOR: '0', CI: '1' },
    })
    const said: string[] = []
    const end = await followProcess(child, {
      signal: opts.signal,
      timeoutMs: (rule.timeoutSec ?? 300) * 1000,
      onLine: (line) => {
        said.push(stripAnsi(line))
        if (said.length > 40) said.shift()
      },
    })
    const failure = end.failure ?? end.spawnError?.message ?? null
    if (failure) return fail(failure)
    const report = readdirSync(out).find((name) => name.endsWith('.json'))
    const version = `jscpd${tool.version ? ` ${tool.version}` : ''}`
    if (!report) {
      const tail = said.slice(-10).join('\n').trim() || 'no output'
      return fail(`${version} wrote no JSON report (exit code ${end.code ?? 'none'}): ${tail}`)
    }
    const inScope = (file: string) =>
      isSourceFile(file) &&
      !file.endsWith('.d.ts') &&
      matchAny(file, config.include) &&
      !matchAny(file, config.exclude)
    try {
      const violations = parseDuplication(root, readFileSync(join(out, report), 'utf8'), inScope)
      return finishRun(rule, opts.commit, { violations })
    } catch (error) {
      return fail(`the JSON report of ${version} could not be read: ${(error as Error).message}`)
    }
  } finally {
    rmSync(out, { recursive: true, force: true })
  }
}
