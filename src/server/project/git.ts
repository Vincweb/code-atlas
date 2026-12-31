import { execFileSync } from 'node:child_process'
import { STATE_DIR } from '../../shared/config'

const git = (root: string, args: string[]) =>
  execFileSync('git', args, { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] })
    .toString()
    .trim()

/** A git answer, or null when git fails or says nothing. */
const ask = (root: string, args: string[]) => {
  try {
    return git(root, args) || null
  } catch {
    return null
  }
}

export type GitState = {
  commit: string | null
  dirty: boolean
  /** The checked-out branch; on a detached HEAD, the one the CI names, else null. */
  branch: string | null
  /** The branch the project's remote points at (origin/HEAD), else a local main or master. */
  defaultBranch: string | null
}

/** A porcelain line about the tool's own state folder: it must never dirty the project it measures. */
const isOwnState = (line: string) => {
  const file = line.slice(3).split(' -> ').pop() ?? ''
  return file === STATE_DIR || file === `${STATE_DIR}/` || file.startsWith(`${STATE_DIR}/`)
}

/** A CI checks out a commit, not a branch: the branch is in its environment. */
const ciBranch = () =>
  process.env.GITHUB_HEAD_REF ||
  process.env.GITHUB_REF_NAME ||
  process.env.CI_COMMIT_REF_NAME ||
  null

const branchOf = (root: string) =>
  ask(root, ['symbolic-ref', '--short', '-q', 'HEAD']) ?? ciBranch()

const defaultBranchOf = (root: string) => {
  const remote = ask(root, ['symbolic-ref', '--short', '-q', 'refs/remotes/origin/HEAD'])
  if (remote) return remote.replace(/^origin\//, '')
  return (
    ['main', 'master'].find((name) =>
      ask(root, ['rev-parse', '--verify', '-q', `refs/heads/${name}`]),
    ) ?? null
  )
}

export const gitState = (root: string): GitState => {
  try {
    const commit = git(root, ['rev-parse', 'HEAD'])
    const changes = git(root, ['status', '--porcelain'])
      .split('\n')
      .filter((line) => line.length > 0 && !isOwnState(line))
    return {
      commit: commit || null,
      dirty: changes.length > 0,
      branch: branchOf(root),
      defaultBranch: defaultBranchOf(root),
    }
  } catch {
    return { commit: null, dirty: false, branch: null, defaultBranch: null }
  }
}

/** The analysis is of a branch other than the default one: its scores are not the project's. */
export const offDefaultBranch = (state: Pick<GitState, 'branch' | 'defaultBranch'>) =>
  state.branch !== null && state.defaultBranch !== null && state.branch !== state.defaultBranch

export const offDefaultBranchWarning = (state: GitState) =>
  `analysing branch ${state.branch}, not the default branch ${state.defaultBranch}: the scores and the history are this branch's`

const GITHUB_REMOTE = /github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?\/?$/

/** Where a commit's files are on GitHub, for a project that has its remote there. */
export const sourceUrlOf = (root: string, commit: string | null) => {
  const repository = GITHUB_REMOTE.exec(ask(root, ['remote', 'get-url', 'origin']) ?? '')?.[1]
  if (!repository || !commit) return null
  const prefix = ask(root, ['rev-parse', '--show-prefix']) ?? ''
  return `https://github.com/${repository}/blob/${commit}/${encodeURI(prefix)}`
}
