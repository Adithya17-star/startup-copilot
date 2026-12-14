import { randomUUID } from 'node:crypto'
import { businessContext } from '../src/lib/context.ts'
import type { Context } from '../src/lib/context.ts'
import type { Generation, Section } from '../src/lib/local.ts'
import type { Activity, Summary, Venture, VentureRef } from '../src/lib/ventures.ts'
import { openDatabase, transaction } from './database.ts'

export class VentureError extends Error {
  constructor(code: string) { super(code) }
}
const now = () => new Date().toISOString()
const nameOf = (c: Context) => c.fields.identity.trim() ||
  [c.fields.location,c.fields.offering].filter(Boolean).join(' ') || c.original.slice(0,80)

export function repository(path: string) {
  const db = openDatabase(path)
  function summary(id: string): Summary & { idea: string } {
    const row = db.prepare('SELECT * FROM ventures WHERE id=?').get(id)
    if (!row) throw new VentureError('missing_venture')
    return row as Summary & { idea: string }
  }
  function current(ref: VentureRef) {
    const row = summary(ref.id)
    if (row.revision !== ref.revision) throw new VentureError('stale_context')
    return row
  }
  function get(id: string): Venture {
    const {idea,...row} = summary(id)
    const brief = db.prepare('SELECT fields FROM briefs WHERE venture=? AND revision=?').get(id,row.revision)
    const context = businessContext(idea,JSON.parse(String(brief?.fields)))
    const venture: Venture = { ...row, context, results:{}, sources:{}, activity:{} }
    const latest = db.prepare(`SELECT section,model,status,contextRevision,startedAt,finishedAt,error,diagnostic
      FROM runs WHERE seq IN (SELECT max(seq) FROM runs WHERE venture=? GROUP BY section)`).all(id)
    for (const entry of latest) {
      const {section,diagnostic,...rest} = entry
      venture.activity[section as Section] = {
        ...rest, diagnostic: diagnostic ? JSON.parse(String(diagnostic)) : undefined,
      } as Activity
    }
    const saved = db.prepare(`SELECT section,model,contextRevision,resultRevision,result FROM runs
      WHERE seq IN (SELECT max(seq) FROM runs WHERE venture=? AND status='completed' GROUP BY section)`).all(id)
    for (const item of saved) {
      const key = item.section as Section
      venture.results[key] = JSON.parse(String(item.result))
      venture.sources[key] = { model:String(item.model), contextRevision:Number(item.contextRevision),
        resultRevision:Number(item.resultRevision) }
    }
    return venture
  }
  function brief(id: string, revision: number, context: Context, time: string) {
    db.prepare('INSERT INTO briefs VALUES (?,?,?,?)').run(id,revision,JSON.stringify(context.fields),time)
    return get(id)
  }
  return {
    close: () => db.close(),
    get,
    list: () => db.prepare('SELECT id,name,revision,createdAt,updatedAt FROM ventures ORDER BY updatedAt DESC,rowid DESC').all() as Summary[],
    create: (context: Context) => transaction(db, () => {
      const id = randomUUID()
      const time = now()
      db.prepare('INSERT INTO ventures VALUES (?,?,?,1,?,?)').run(id,context.original,nameOf(context),time,time)
      return brief(id,1,context,time)
    }),
    update: (ref: VentureRef, context: Context) => transaction(db, () => {
      const {id,revision} = current(ref)
      const time = now()
      db.prepare('UPDATE ventures SET name=?,revision=revision+1,updatedAt=? WHERE id=?').run(nameOf(context),time,id)
      return brief(id,revision+1,context,time)
    }),
    start: (ref: VentureRef, section: Section, model: string) => transaction(db, () => {
      const {id,revision} = current(ref)
      const row = db.prepare(`INSERT INTO runs(venture,contextRevision,section,model,startedAt,status)
        VALUES(?,?,?,?,?,'running')`).run(id,revision,section,model,now())
      return Number(row.lastInsertRowid)
    }),
    finish: (seq: number, data: Generation | undefined, reason?: string) => transaction(db, () => {
      const run = db.prepare("SELECT * FROM runs WHERE seq=? AND status='running'").get(seq)
      if (!run) throw new VentureError('missing_run')
      const id = String(run.venture)
      const key = run.section as Section
      const diagnostic = data?.diagnostics[key]
      const stale = summary(id).revision !== run.contextRevision
      const error = stale ? 'stale_context' : reason ?? data?.errors[key]
      const status = stale ? 'stale' : data?.cancelled || error === 'cancelled' ? 'cancelled'
        : !error && data?.results[key] && diagnostic?.reason === 'completed' ? 'completed' : 'failed'
      const time = now()
      const revision = status === 'completed' ? Number(db.prepare(
        'SELECT coalesce(max(resultRevision),0)+1 AS n FROM runs WHERE venture=? AND section=?').get(id,key)?.n) : null
      db.prepare(`UPDATE runs SET status=?,error=?,finishedAt=?,diagnostic=?,resultRevision=?,result=? WHERE seq=?`)
        .run(status,error ?? null,time,diagnostic ? JSON.stringify(diagnostic) : null,revision,
          revision ? JSON.stringify(data?.results[key]) : null,seq)
      db.prepare('UPDATE ventures SET updatedAt=? WHERE id=?').run(time,id)
      return status
    }),
  }
}
