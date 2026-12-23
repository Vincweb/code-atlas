import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const BIN = process.platform === 'win32' ? 'jscpd.cmd' : 'jscpd'

const readJson = (path: string): Record<string, unknown> => {
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>
  } catch {
    return {}
  }
}

export type Jscpd = { bin: string; version: string | null }

/**
 * The jscpd installed for a project: in its own node_modules, or in a parent's when the project
 * is a package of a repository. The search stops at the repository, so a jscpd that happens to
 * sit higher on the machine is never taken for the project's.
 */
export const findJscpd = (root: string): Jscpd | null => {
  for (let dir = root; ; dir = dirname(dir)) {
    const modules = join(dir, 'node_modules')
    if (existsSync(join(modules, '.bin', BIN))) {
      const version = readJson(join(modules, 'jscpd', 'package.json')).version
      return {
        bin: join(modules, '.bin', BIN),
        version: typeof version === 'string' ? version : null,
      }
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
