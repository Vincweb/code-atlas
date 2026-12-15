import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import type { CiCheck, CiProvider } from '../../shared/types'

const MAX_CI_BYTES = 200_000

const CI_FILES: [string, CiProvider][] = [
  ['.gitlab-ci.yml', 'gitlab'],
  ['Jenkinsfile', 'jenkins'],
  ['.circleci/config.yml', 'circleci'],
  ['bitbucket-pipelines.yml', 'bitbucket'],
  ['azure-pipelines.yml', 'azure'],
]

/** The pipeline files a project may have: its GitHub workflows, then one file per other provider. */
export const ciCandidates = (root: string): [string, CiProvider][] => {
  let workflows: string[] = []
  try {
    workflows = readdirSync(path.join(root, '.github', 'workflows'))
      .filter((name) => /\.ya?ml$/.test(name))
      .map((name) => `.github/workflows/${name}`)
  } catch {
    // no GitHub workflows
  }
  return [...workflows.map((file): [string, CiProvider] => [file, 'github']), ...CI_FILES]
}

/** A file's text, or null when it is missing or too large to be a pipeline. */
export const readSmall = (file: string) => {
  try {
    const content = readFileSync(file, 'utf8')
    return content.length > MAX_CI_BYTES ? null : content
  } catch {
    return null
  }
}

/** `code-atlas … --check`, whatever runs it: npx, pnpm dlx, yarn, a local bin. */
const CHECK = /(^|[\s;&|'"(/@])code-atlas(\.js)?\b[^\n]*\s--check\b/
/** A script the package manager runs: `npm run x`, `pnpm x`, `yarn run x`, `bun run x`. */
const RUN_SCRIPT = /\b(?:npm|pnpm|yarn|bun)\s+(?:run\s+|-r\s+|--recursive\s+|-w\s+)*([\w:.-]+)/g
const NOT_SCRIPTS = new Set(['install', 'i', 'ci', 'add', 'exec', 'dlx', 'x', 'run'])

/** `--root elsewhere`: the line checks another project, a fixture for instance, not this one. */
const OTHER_ROOT = /\s--root[ =](?!\.\/?(\s|$))\S/

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

type PackageJson = { name?: unknown; bin?: unknown; scripts?: Record<string, unknown> }

const packageJsonOf = (root: string): PackageJson => {
  try {
    return JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')) as PackageJson
  } catch {
    return {}
  }
}

/** code-atlas's own repository runs its build, `node dist/cli.js --check`, not the package. */
const selfBins = (pkg: PackageJson): RegExp[] => {
  if (pkg.name !== '@vincweb/code-atlas') return []
  const bins = typeof pkg.bin === 'string' ? [pkg.bin] : Object.values(pkg.bin ?? {})
  return bins
    .filter((bin): bin is string => typeof bin === 'string')
    .map(
      (bin) =>
        new RegExp(
          String.raw`\bnode\s+(\./)?${escape(bin.replace(/^\.\//, ''))}\b[^\n]*\s--check\b`,
        ),
    )
}

const checker = (pkg: PackageJson) => {
  const patterns = [CHECK, ...selfBins(pkg)]
  return (text: string) =>
    !OTHER_ROOT.test(` ${text} `) && patterns.some((pattern) => pattern.test(` ${text} `))
}

/** The package.json scripts that run `code-atlas --check`, by name. */
export const checkScriptsOf = (
  pkg: PackageJson,
  isCheck: (text: string) => boolean = checker(pkg),
): Set<string> => {
  const scripts = Object.entries(pkg.scripts ?? {}).filter(
    (entry): entry is [string, string] => typeof entry[1] === 'string',
  )
  const found = new Set(scripts.filter(([, run]) => isCheck(run)).map(([name]) => name))
  // A script may call another one that runs the check: follow those a few levels deep.
  for (let depth = 0; depth < 3; depth++)
    for (const [name, run] of scripts)
      if (!found.has(name) && [...scriptsIn(run)].some((called) => found.has(called)))
        found.add(name)
  return found
}

const scriptsIn = (line: string) =>
  new Set(
    [...line.matchAll(RUN_SCRIPT)]
      .map((match) => match[1] ?? '')
      .filter((name) => name && !NOT_SCRIPTS.has(name)),
  )

/** The lines of a pipeline file that run the check, directly or through one of `scripts`. */
export const checkLinesIn = (
  file: string,
  provider: CiProvider,
  content: string,
  { scripts, isCheck = checker({}) }: { scripts: Set<string>; isCheck?: (text: string) => boolean },
): CiCheck[] =>
  content.split('\n').flatMap((line, index): CiCheck[] => {
    if (/^\s*#/.test(line)) return []
    if (isCheck(line)) return [{ file, line: index + 1, provider, script: null }]
    const script = [...scriptsIn(line)].find((name) => scripts.has(name))
    return script ? [{ file, line: index + 1, provider, script }] : []
  })

/** Where the project's pipelines run `code-atlas --check`: empty when none does. */
export const findCheckInCi = (root: string): CiCheck[] => {
  const pkg = packageJsonOf(root)
  const isCheck = checker(pkg)
  const scripts = checkScriptsOf(pkg, isCheck)
  return ciCandidates(root).flatMap(([file, provider]) => {
    const content = readSmall(path.join(root, file))
    return content === null ? [] : checkLinesIn(file, provider, content, { scripts, isCheck })
  })
}
