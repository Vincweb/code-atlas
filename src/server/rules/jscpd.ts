import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const readJson = (path: string): Record<string, unknown> => {
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>
  } catch {
    return {}
  }
}

export type Jscpd = { script: string; version: string | null }

/** The script jscpd's package.json names as its command, relative to the package. */
const commandOf = (pkg: Record<string, unknown>) => {
  const { bin } = pkg
  if (typeof bin === 'string') return bin
  const named = typeof bin === 'object' && bin !== null ? (bin as { jscpd?: unknown }).jscpd : null
  return typeof named === 'string' ? named : null
}

/**
 * The jscpd installed for a project: in its own node_modules, or in a parent's when the project
 * is a package of a repository. The search stops at the repository, so a jscpd that happens to
 * sit higher on the machine is never taken for the project's. What is found is the script of the
 * package, run with this very Node: the shims of `.bin` need a shell on Windows.
 */
export const findJscpd = (root: string): Jscpd | null => {
  for (let dir = root; ; dir = dirname(dir)) {
    const home = join(dir, 'node_modules', 'jscpd')
    const pkg = readJson(join(home, 'package.json'))
    const command = commandOf(pkg)
    if (command && existsSync(join(home, command)))
      return {
        script: join(home, command),
        version: typeof pkg.version === 'string' ? pkg.version : null,
      }
    if (existsSync(join(dir, '.git')) || dirname(dir) === dir) return null
  }
}

/** Whether the project's package.json asks for jscpd, installed or not. */
export const declaresJscpd = (root: string) => {
  const pkg = readJson(join(root, 'package.json'))
  return ['dependencies', 'devDependencies'].some((field) => {
    const deps = pkg[field]
    return typeof deps === 'object' && deps !== null && 'jscpd' in deps
  })
}

/** Whether duplication can be measured here: a default rule is added then, and only then. */
export const usesJscpd = (root: string) => declaresJscpd(root) || findJscpd(root) !== null
