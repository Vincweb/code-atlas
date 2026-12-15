import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Violation } from '../../shared/types'

/** The files that configure Dependabot or Renovate, by the bot they configure. */
const BOT_FILES: [string, string][] = [
  ['.github/dependabot.yml', 'Dependabot'],
  ['.github/dependabot.yaml', 'Dependabot'],
  ...[
    'renovate.json',
    'renovate.json5',
    '.renovaterc',
    '.renovaterc.json',
    '.renovaterc.json5',
    '.github/renovate.json',
    '.github/renovate.json5',
    '.gitlab/renovate.json',
    '.gitlab/renovate.json5',
  ].map((file): [string, string] => [file, 'Renovate']),
]

const renovateInPackageJson = (root: string) => {
  try {
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as Record<
      string,
      unknown
    >
    return pkg.renovate !== undefined
  } catch {
    return false
  }
}

/** The bot that keeps the project's dependencies up to date, and the file that configures it. */
export const updateBotOf = (root: string): { bot: string; file: string } | null => {
  const found = BOT_FILES.find(([file]) => existsSync(join(root, file)))
  if (found) return { bot: found[1], file: found[0] }
  return renovateInPackageJson(root) ? { bot: 'Renovate', file: 'package.json' } : null
}

/** One violation when nothing proposes dependency updates: neither Dependabot nor Renovate. */
export const updateBotViolations = (root: string): Violation[] =>
  updateBotOf(root)
    ? []
    : [
        {
          file: null,
          line: null,
          message:
            'No Dependabot or Renovate config: dependency updates wait until someone looks for them',
        },
      ]
