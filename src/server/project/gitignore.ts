import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const HEADER = '# code-atlas: runs and score history, kept per machine (commit the baseline)'

export type GitignoreResult = {
  /** The line appended to `.gitignore`, or null when nothing was written. */
  added: string | null
  /** Whether git ignores the baseline, which the CI needs committed. Null outside git. */
  baselineIgnored: boolean | null
}

const inGit = (root: string) => {
  try {
    execFileSync('git', ['rev-parse', '--git-dir'], { cwd: root, stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}

const ignored = (root: string, relative: string) => {
  try {
    execFileSync('git', ['check-ignore', '-q', '--no-index', relative], {
      cwd: root,
      stdio: 'ignore',
    })
    return true
  } catch {
    return false
  }
}

/**
 * Makes git ignore what code-atlas writes per machine — the runs, the score history, Strix's
 * reports, all under `<state>/runs/` — by appending one anchored line to the project's
 * `.gitignore`. Idempotent: nothing is written when git already ignores that folder, by any rule
 * in any ignore file, and the file's existing lines are never touched. The config and the
 * baseline stay versioned: the CI compares with the committed baseline. Does nothing outside a
 * git repository or when the state folder lies outside the project.
 */
export const ensureGitignore = (root: string, stateDir: string): GitignoreResult => {
  const state = path.relative(root, stateDir).split(path.sep).join('/')
  if (!state || state.startsWith('..') || path.isAbsolute(state) || !inGit(root))
    return { added: null, baselineIgnored: null }
  const baselineIgnored = ignored(root, `${state}/baseline.json`)
  if (ignored(root, `${state}/runs/`)) return { added: null, baselineIgnored }

  const entry = `/${state}/runs/`
  const file = path.join(root, '.gitignore')
  const before = existsSync(file) ? readFileSync(file, 'utf8') : ''
  if (before.split(/\r?\n/).some((line) => line.trim() === entry))
    return { added: null, baselineIgnored }
  const eol = before.includes('\r\n') ? '\r\n' : '\n'
  const separator = before === '' ? '' : before.endsWith('\n') ? eol : eol + eol
  writeFileSync(file, `${before}${separator}${HEADER}${eol}${entry}${eol}`)
  return { added: entry, baselineIgnored }
}
