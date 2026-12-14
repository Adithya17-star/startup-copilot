import { randomUUID } from 'node:crypto'
import { businessContext } from '../src/lib/context.ts'
import type { Context } from '../src/lib/context.ts'
import type { Generation, Section } from '../src/lib/local.ts'
import type { Activity, Management, Summary, Venture, VentureRef } from '../src/lib/ventures.ts'
import { openDatabase, transaction } from './database.ts'

export class VentureError extends Error {
  constructor(code: string) { super(code) }
}
const now = () => new Date().toISOString()
const modified = (previous: string) => new Date(Math.max(Date.now(),Date.parse(previous)+1)).toISOString()
const nameOf = (c: Context) => c.fields.identity.trim() ||
  [c.fields.location,c.fields.offering].filter(Boolean).join(' ') || c.original.slice(0,80)

export function repository(path: string) {
  const db = openDatabase(path)
  function summary(id: string): Summary & { idea: string } {
    const row = db.prepare(`SELECT id,idea,coalesce(displayName,name) AS name,revision,createdAt,updatedAt,archivedAt
      FROM ventures WHERE id=?`).get(id)
    if (!row) throw new VentureError('missing_venture')
    return row as Summary & { idea: string }
  }
  function current(ref: VentureRef) {
    const row = summary(ref.id)
    if (row.archivedAt) throw new VentureError('archived_venture')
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
    list: () => db.prepare(`SELECT v.id,coalesce(v.displayName,v.name) AS name,v.revision,v.createdAt,v.updatedAt,v.archivedAt,
      r.status AS lastStatus,r.section AS lastSection,r.contextRevision AS lastRevision
      FROM ventures v LEFT JOIN runs r ON r.seq=(SELECT max(seq) FROM runs WHERE venture=v.id)
      ORDER BY v.updatedAt DESC,v.rowid DESC`).all() as Summary[],
    manage: (id: string, updatedAt: string, change: Management) => transaction(db, () => {
      const row = summary(id)
      if (db.prepare("SELECT 1 FROM runs WHERE venture=? AND status='running'").get(id))
        throw new VentureError('busy')
      if (row.updatedAt !== updatedAt) throw new VentureError('stale_venture')
      const time = modified(updatedAt)
      if (change.action === 'delete') {
        if (!row.archivedAt || change.confirmId !== id) throw new VentureError('confirmation_required')
        db.prepare('DELETE FROM runs WHERE venture=?').run(id)
        db.prepare('DELETE FROM briefs WHERE venture=?').run(id)
        db.prepare('DELETE FROM ventures WHERE id=?').run(id)
        return null
      }
      if (change.action === 'rename') {
        db.prepare('UPDATE ventures SET displayName=?,updatedAt=? WHERE id=?').run(change.name,time,id)
      } else {
        if (!!row.archivedAt !== (change.action === 'restore')) throw new VentureError('stale_venture')
        db.prepare('UPDATE ventures SET archivedAt=?,updatedAt=? WHERE id=?')
          .run(change.action === 'archive' ? time : null,time,id)
      }
      return get(id)
    }),
    create: (context: Context) => transaction(db, () => {
      const id = randomUUID()
      const time = now()
      db.prepare('INSERT INTO ventures(id,idea,name,revision,createdAt,updatedAt) VALUES (?,?,?,1,?,?)')
        .run(id,context.original,nameOf(context),time,time)
      return brief(id,1,context,time)
    }),
    update: (ref: VentureRef, context: Context) => transaction(db, () => {
      const {id,revision,updatedAt} = current(ref)
      const time = modified(updatedAt)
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
      const venture = summary(id)
      const stale = venture.revision !== run.contextRevision
      const error = stale ? 'stale_context' : reason ?? data?.errors[key]
      const status = stale ? 'stale' : data?.cancelled || error === 'cancelled' ? 'cancelled'
        : !error && data?.results[key] && diagnostic?.reason === 'completed' ? 'completed' : 'failed'
      const time = modified(venture.updatedAt)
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
