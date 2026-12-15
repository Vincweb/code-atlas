import { spawn } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { isAbsolute, join, relative } from 'node:path'
import type { OutdatedRuleConfig } from '../../shared/config'
import type { RuleResult, RunEvent, Violation } from '../../shared/types'
import { packageManager } from './defaults'
import { followProcess, stripAnsi } from './process'
import { finishRun } from './result'

/** One dependency as `npm outdated --json` or `pnpm outdated --json` reports it. */
type Entry = {
  current?: string
  latest?: string
  isDeprecated?: boolean
  dependentPackages?: { name?: string; location?: string }[]
}

/** The command that lists the outdated dependencies, as JSON; null for an unsupported manager. */
export const outdatedCommand = (root: string): string | null => {
  const pm = packageManager(root)
  if (pm === 'npm') return 'npm outdated --json'
  if (pm === 'pnpm')
    return existsSync(join(root, 'pnpm-workspace.yaml'))
      ? 'pnpm -r outdated --json'
      : 'pnpm outdated --json'
  return null
}

const numbers = (version: string) =>
  (/(\d+)\.(\d+)/.exec(version) ?? []).slice(1).map((part) => Number(part))

/** Whether `latest` breaks what `current` allows: a new major, or a new minor below 1.0. */
export const isBehindMajor = (current: string, latest: string) => {
  const [major = 0, minor = 0] = numbers(current)
  const [nextMajor = 0, nextMinor = 0] = numbers(latest)
  if (nextMajor !== major) return nextMajor > major
  return major === 0 && nextMinor > minor
}

/** The package.json that declares a dependency, relative to the root, and the line naming it. */
const declaredIn = (root: string, entry: Entry, name: string) => {
  const location = entry.dependentPackages?.[0]?.location
  const dir = location ? (isAbsolute(location) ? relative(root, location) : location) : ''
  const file =
    dir && !dir.startsWith('..') ? `${dir.split('\\').join('/')}/package.json` : 'package.json'
  try {
    const index = readFileSync(join(root, file), 'utf8')
      .split('\n')
      .findIndex((line) => line.includes(`"${name}"`))
    return { file, line: index >= 0 ? index + 1 : null }
  } catch {
    return { file: null, line: null }
  }
}

/** The dependencies behind their latest major, or deprecated, one violation each. */
export const parseOutdated = (root: string, json: string): Violation[] => {
  const report = JSON.parse(json || '{}') as Record<string, Entry | Entry[]>
  return Object.entries(report).flatMap(([name, value]) => {
    const entry = Array.isArray(value) ? value[0] : value
    if (!entry?.current || !entry.latest) return []
    const behind = isBehindMajor(entry.current, entry.latest)
    if (!behind && !entry.isDeprecated) return []
    const deprecated = entry.isDeprecated ? ' (deprecated)' : ''
    return [
      {
        ...declaredIn(root, entry, name),
        message: `${name} ${entry.current} → ${entry.latest}${deprecated}`,
      },
    ]
  })
}

/**
 * Asks the package manager which dependencies are outdated. It reads the registry, so it needs the
 * network; an exit code of 1 only says that something is outdated.
 */
export const runOutdated = async (
  root: string,
  rule: OutdatedRuleConfig,
  opts: { commit: string | null; onEvent: (e: RunEvent) => void; signal?: AbortSignal },
): Promise<RuleResult> => {
  const command = outdatedCommand(root)
  if (!command)
    return finishRun(rule, opts.commit, {
      error: `${packageManager(root)} is not supported: outdated dependencies are read from npm or pnpm`,
    })
  opts.onEvent({ type: 'progress', message: command })
  const child = spawn(command, {
    cwd: root,
    shell: true,
    detached: process.platform !== 'win32',
    env: { ...process.env, FORCE_COLOR: '0', CI: '1' },
  })
  const out: string[] = []
  const err: string[] = []
  const end = await followProcess(child, {
    signal: opts.signal,
    timeoutMs: (rule.timeoutSec ?? 120) * 1000,
    onLine: (line, source) => (source === 'out' ? out : err).push(stripAnsi(line)),
  })
  const failure = end.failure ?? end.spawnError?.message ?? null
  if (failure) return finishRun(rule, opts.commit, { error: failure })
  const text = out.join('\n').trim()
  try {
    if (!text && end.code !== 0) throw new Error('no report')
    return finishRun(rule, opts.commit, { violations: parseOutdated(root, text) })
  } catch {
    const said = err.slice(-10).join('\n').trim() || out.slice(-10).join('\n').trim()
    return finishRun(rule, opts.commit, {
      error: `${command} exited with ${end.code ?? 'no code'}: ${said || 'no output'}`,
    })
  }
}
