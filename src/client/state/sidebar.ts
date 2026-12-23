import { useSyncExternalStore } from 'react'
import { storedStore } from './stored'

/** Whether the project's menu is reduced to its icons; kept from one visit to the next. */
const store = storedStore<boolean>({
  key: 'code-atlas.sidebar',
  parse: (saved) => saved === 'collapsed',
  serialize: (collapsed) => (collapsed ? 'collapsed' : null),
})

export const useSidebarCollapsed = () => useSyncExternalStore(store.subscribe, store.get)

export const setSidebarCollapsed = (collapsed: boolean) => store.set(collapsed)
