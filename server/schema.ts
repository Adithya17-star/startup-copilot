import {fromBrief} from '../src/lib/knowledge.ts'
import type {Knowledge} from '../src/lib/knowledge.ts'

// The local server and the static demo share the same migrations and transaction boundaries.
export type Cell = string | number | null | Uint8Array | bigint
type Row = Record<string, Cell>
export interface Connection {
  readonly isTransaction:boolean
  exec(sql:string):void
  close():void
  prepare(sql:string):{
    get(...args:Cell[]):Row|undefined
    all(...args:Cell[]):Row[]
    iterate(...args:Cell[]):Iterable<Row>
    run(...args:Cell[]):{lastInsertRowid:number|bigint}
  }
}

export function transaction<T>(db: Connection, work: () => T): T {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = work()
    db.exec('COMMIT')
    return result
  } catch (error) {
    if (db.isTransaction) db.exec('ROLLBACK')
    throw error
  }
}

// Append migrations only. Each index corresponds to the previous user_version.
export const migrations = [`
  PRAGMA application_id = 1396920144;
  CREATE TABLE ventures (
    id TEXT PRIMARY KEY, idea TEXT NOT NULL, name TEXT NOT NULL,
    revision INTEGER NOT NULL, createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL
  ) STRICT;
  CREATE INDEX recent ON ventures(updatedAt DESC);
  CREATE TABLE briefs (
    venture TEXT NOT NULL REFERENCES ventures(id), revision INTEGER NOT NULL,
    fields TEXT NOT NULL CHECK(json_valid(fields)), createdAt TEXT NOT NULL,
    PRIMARY KEY(venture, revision)
  ) STRICT;
  CREATE TABLE runs (
    seq INTEGER PRIMARY KEY, venture TEXT NOT NULL, contextRevision INTEGER NOT NULL,
    section TEXT NOT NULL, model TEXT NOT NULL, startedAt TEXT NOT NULL, finishedAt TEXT,
    status TEXT NOT NULL CHECK(status IN ('running','completed','failed','cancelled','interrupted','stale')),
    error TEXT, diagnostic TEXT CHECK(json_valid(diagnostic)), resultRevision INTEGER,
    result TEXT CHECK(json_valid(result)),
    CHECK((status='completed') = (result IS NOT NULL AND resultRevision IS NOT NULL)),
    FOREIGN KEY(venture,contextRevision) REFERENCES briefs(venture,revision),
    UNIQUE(venture,section,resultRevision)
  ) STRICT;
  CREATE INDEX latest ON runs(venture,section,seq DESC);
  CREATE INDEX pending ON runs(status) WHERE status='running';
`, `
  ALTER TABLE ventures ADD COLUMN displayName TEXT;
  ALTER TABLE ventures ADD COLUMN archivedAt TEXT;
  CREATE INDEX venture_state ON ventures(archivedAt,updatedAt DESC);
  CREATE INDEX recent_run ON runs(venture,seq DESC);
`, `
  ALTER TABLE runs ADD COLUMN knowledgeRevision INTEGER;
  CREATE TABLE knowledge (
    venture TEXT NOT NULL, revision INTEGER NOT NULL, snapshot TEXT NOT NULL CHECK(json_valid(snapshot)),
    createdAt TEXT NOT NULL, PRIMARY KEY(venture,revision),
    FOREIGN KEY(venture,revision) REFERENCES briefs(venture,revision) ON DELETE CASCADE
  ) STRICT;
  CREATE TABLE proposals (
    id TEXT PRIMARY KEY, venture TEXT NOT NULL, revision INTEGER NOT NULL, run INTEGER NOT NULL,
    key TEXT NOT NULL, value TEXT NOT NULL, createdAt TEXT NOT NULL, reviewedAt TEXT,
    status TEXT NOT NULL CHECK(status IN ('pending','confirmed','rejected')),
    FOREIGN KEY(venture,revision) REFERENCES knowledge(venture,revision) ON DELETE CASCADE,
    FOREIGN KEY(run) REFERENCES runs(seq) ON DELETE CASCADE,
    UNIQUE(venture,key,value COLLATE NOCASE)
  ) STRICT;
  CREATE INDEX proposal_review ON proposals(venture,status,createdAt DESC);
`, `
  ALTER TABLE runs ADD COLUMN workVersion INTEGER;
  CREATE TABLE work (
    venture TEXT NOT NULL REFERENCES ventures(id) ON DELETE CASCADE,
    version INTEGER NOT NULL, id TEXT NOT NULL, kind TEXT NOT NULL, revision INTEGER NOT NULL,
    at TEXT NOT NULL, model TEXT, data TEXT NOT NULL CHECK(json_valid(data)),
    PRIMARY KEY(venture,version),
    FOREIGN KEY(venture,revision) REFERENCES knowledge(venture,revision) ON DELETE CASCADE
  ) STRICT;
  CREATE INDEX work_history ON work(venture,id,version DESC);
`, `
  CREATE TABLE decision_notes (
    venture TEXT NOT NULL, revision INTEGER NOT NULL, note TEXT NOT NULL CHECK(json_valid(note)),
    PRIMARY KEY(venture,revision),
    FOREIGN KEY(venture,revision) REFERENCES knowledge(venture,revision) ON DELETE CASCADE
  ) STRICT;
  CREATE TABLE brain_state (
    venture TEXT PRIMARY KEY REFERENCES ventures(id) ON DELETE CASCADE,
    version INTEGER NOT NULL, state TEXT NOT NULL CHECK(json_valid(state))
  ) STRICT;
`]

function migrateBriefs(db: Connection) {
  const insert = db.prepare('INSERT INTO knowledge VALUES (?,?,?,?)')
  let previous: Knowledge | undefined
  let venture = ''
  for (const row of db.prepare('SELECT * FROM briefs ORDER BY venture,revision').iterate()) {
    if (venture !== row.venture) previous = undefined
    venture = String(row.venture)
    previous = fromBrief(venture,JSON.parse(String(row.fields)),Number(row.revision),String(row.createdAt),previous)
    insert.run(venture,row.revision,JSON.stringify(previous),row.createdAt)
  }
}

export function initialize(db:Connection) {
  transaction(db, () => {
    const version = Number(db.prepare('PRAGMA user_version').get()?.user_version)
    const app = db.prepare('PRAGMA application_id').get()?.application_id
    if (version < 0 || version > migrations.length ||
        (version === 0 ? app !== 0 || db.prepare('SELECT 1 FROM sqlite_schema LIMIT 1').get() : app !== 1396920144))
      throw Error('Unrecognized or incompatible venture database')
    for (let i = version; i < migrations.length; i++) {
      db.exec(migrations[i])
      if (i === 2) migrateBriefs(db)
      db.exec('PRAGMA user_version=' + (i + 1))
    }
    db.prepare("UPDATE runs SET status='interrupted', finishedAt=? WHERE status='running'").run(new Date().toISOString())
  })
}
