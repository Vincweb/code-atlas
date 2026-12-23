import { useStoredState } from './stored'

/**
 * Whether a suggestion was set aside for a project; kept from one visit to the next, and per
 * project, since a suggestion declined for one says nothing of another.
 */
export const useDismissed = (name: string, root: string) =>
  useStoredState<boolean>({
    key: `code-atlas.dismissed.${name}:${root}`,
    parse: (saved) => saved === '1',
    serialize: (dismissed) => (dismissed ? '1' : null),
  })
