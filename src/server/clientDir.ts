import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

/** The built page: beside the bundled CLI, or in `dist/` when running from source. */
export const clientDir = fileURLToPath(
  new URL(
    import.meta.url.includes('/src/server/') ? '../../dist/client/' : './client/',
    import.meta.url,
  ),
)

export const clientIsBuilt = () => fs.existsSync(path.join(clientDir, 'index.html'))
