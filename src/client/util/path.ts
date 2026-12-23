/** A path under the home folder, written from `~`: shorter, and the same on every machine. */
export const tildePath = (path: string, home: string | undefined) =>
  home && (path === home || path.startsWith(`${home}/`)) ? `~${path.slice(home.length)}` : path
