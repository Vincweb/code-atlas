# Roadmap

Ideas not built yet. Each entry says what code-atlas would show or check, not how.

## Front-end storage (idea)

Map what the front ends keep in the browser: `localStorage`, `sessionStorage`, IndexedDB, and the
data that Web Workers (and Service Workers) read and write.

- **Inventory**: every key, store and database the code touches, by feature, with who reads it and
  who writes it.
- **IndexedDB schemas**: read the stores, key paths, indexes and versions from source (`idb`,
  Dexie, raw `indexedDB.open`), and show them like the Drizzle schema in the Database tab.
- **Audit rules**: say when data sits in the wrong place, such as a token or personal data in
  `localStorage`, large or structured data in `localStorage` that belongs in IndexedDB, state that
  should not outlive the tab kept outside `sessionStorage`, or a key written by one feature and
  read by another.
