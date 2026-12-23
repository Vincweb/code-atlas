import { useSyncExternalStore } from 'react'
import { storedStore } from './stored'

/**
 * The editors the page can open a file in. Each registers a link scheme with the system, so the
 * page only writes a link: code-atlas starts no program, and the browser asks before it opens one.
 */
export const EDITORS = [
  { id: 'vscode', name: 'VS Code' },
  { id: 'cursor', name: 'Cursor' },
  { id: 'windsurf', name: 'Windsurf' },
  { id: 'zed', name: 'Zed' },
  { id: 'webstorm', name: 'WebStorm' },
  { id: 'idea', name: 'IntelliJ IDEA' },
] as const

export type EditorId = (typeof EDITORS)[number]['id']

export const DEFAULT_EDITOR: EditorId = 'vscode'

export const isEditor = (value: string | null): value is EditorId =>
  EDITORS.some((editor) => editor.id === value)

export const editorName = (id: EditorId) => EDITORS.find((editor) => editor.id === id)?.name ?? id

/** The JetBrains editors take the file and the line as a query, the others as a path. */
const BY_QUERY: EditorId[] = ['webstorm', 'idea']

/** A project file's place on the disk, with the slashes a link takes. */
export const absolutePath = (root: string, file: string) =>
  `${root.replaceAll('\\', '/').replace(/\/+$/, '')}/${file}`

/** The link that opens a file in an editor, at a line when there is one. */
export const editorUrl = (editor: EditorId, file: string, line: number | null) => {
  if (BY_QUERY.includes(editor))
    return `${editor}://open?file=${encodeURIComponent(file)}${line ? `&line=${line}` : ''}`
  const rooted = file.startsWith('/') ? file : `/${file}`
  const path = encodeURI(rooted).replaceAll('#', '%23').replaceAll('?', '%3F')
  return `${editor}://file${path}${line ? `:${line}` : ''}`
}

/** The editor « Open in… » opens files in; kept from one visit to the next. */
const store = storedStore<EditorId>({
  key: 'code-atlas.editor',
  parse: (saved) => (isEditor(saved) ? saved : DEFAULT_EDITOR),
  serialize: (editor) => (editor === DEFAULT_EDITOR ? null : editor),
})

export const useEditor = () => useSyncExternalStore(store.subscribe, store.get)

export const setEditor = (editor: EditorId) => store.set(editor)
