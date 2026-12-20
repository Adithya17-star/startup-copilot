import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

export function localDatabase() {
  const folder = join(homedir(), '.startup-copilot')
  mkdirSync(folder, { recursive: true, mode: 0o700 })
  return join(folder, 'ventures.sqlite')
}

import {initialize} from './schema.ts'
export {migrations,transaction} from './schema.ts'

export function openDatabase(path: string) {
  const db = new DatabaseSync(path, { enableForeignKeyConstraints: true })
  try {
    // One local server owns the file. A second process cannot recover live jobs.
    db.exec('PRAGMA locking_mode=EXCLUSIVE; PRAGMA synchronous=FULL')
    initialize(db)
    return db
  } catch (error) {
    db.close()
    throw error
  }
}
