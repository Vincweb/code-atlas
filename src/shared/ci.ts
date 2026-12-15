export type CiProvider = 'github' | 'gitlab' | 'jenkins' | 'circleci' | 'bitbucket' | 'azure'

/** A pipeline line that runs `code-atlas --check`, itself or through a package.json script. */
export type CiCheck = {
  file: string
  line: number
  provider: CiProvider
  /** The script the line runs, which runs the check; null when the line calls code-atlas itself. */
  script: string | null
}
