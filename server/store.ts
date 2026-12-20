import {atRevision,prepareAction} from './timeMachine.ts'
import {memory,prepare,persist} from './memory.ts'
import type {Note} from '../src/lib/memory.ts'
import {allocation} from '../src/lib/memory.ts'
import { businessContext, labels } from '../src/lib/context.ts'
import { fromBrief, proposalReview, equivalentProposal } from '../src/lib/knowledge.ts'
import type { Decision, Knowledge, Proposal, Topic } from '../src/lib/knowledge.ts'
import type { Context } from '../src/lib/context.ts'
import type { Generation, Section } from '../src/lib/local.ts'
import type { Activity, Management, Summary, Venture, VentureRef } from '../src/lib/ventures.ts'
import {transaction, type Connection} from './schema.ts'
import { validateEntry, twin, overdue } from '../src/lib/work.ts'
import type { Entry, Kind, Values } from '../src/lib/work.ts'

export class VentureError extends Error {
  constructor(code: string) { super(code) }
}
const now = () => new Date().toISOString()
const modified = (previous: string) => new Date(Math.max(Date.now(),Date.parse(previous)+1)).toISOString()
const nameOf = (c: Context) => c.fields.identity.trim() ||
  [c.fields.location,c.fields.offering].filter(Boolean).join(' ') || c.original.slice(0,80)

export function ventureStore(db:Connection) {
  function workVersion(id:string) {
    return Number(db.prepare('SELECT coalesce(max(version),0) n FROM work WHERE venture=?').get(id)?.n)
  }
  function entries(id:string, record?:string) {
    const sql = 'SELECT id,kind,revision,version,at,model,data FROM work WHERE venture=? AND ' +
      (record ? 'id=?' : 'version IN (SELECT max(version) FROM work WHERE venture=? GROUP BY id)') + ' ORDER BY version DESC'
    return db.prepare(sql).all(id,record ?? id).map(row => ({...row,data:JSON.parse(String(row.data))}) as Entry)
  }
  function snapshot(id:string, revision:number): Knowledge {
    const row = db.prepare('SELECT snapshot FROM knowledge WHERE venture=? AND revision=?').get(id,revision)
    if (!row) throw new VentureError('missing_revision')
    return JSON.parse(String(row.snapshot))
  }
  function propose(id:string, revision:number, seq:number, results:Generation['results'], time:string) {
    const facts = snapshot(id,revision)
    const insert = db.prepare(`INSERT INTO proposals(id,venture,revision,run,key,value,createdAt,status)
      VALUES (?,?,?,?,?,?,?,'pending') ON CONFLICT(venture,key,value) DO NOTHING`)
    const prior = db.prepare("SELECT value FROM proposals WHERE venture=? AND key=?")
    function add(key:Topic,value:string) {
      const text = value.trim()
      if (prior.all(id,key).some(row => equivalentProposal(String(row.value),text))) return
      if (proposalReview(key,text,facts).kind !== 'invalid' && text && text.length <= 160 && !facts[key].value && !/\p{Cc}/u.test(text))
        insert.run(crypto.randomUUID(),id,revision,seq,key,text,time)
    }
    if (results.pitch) add('needs',results.pitch.problem)
    for (const segment of results.market?.segments ?? []) {
      add('customers',segment.name)
      add('needs',segment.description)
    }
    if (results.product) {
      for (const feature of results.product.features) add('planned',feature.name)
      for (const stream of results.product.revenueStreams) add('revenue',stream)
      add('pricing',results.product.pricing)
    }
    for (const partner of results.gtm?.partnerships ?? []) add('partners',partner)
  }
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
    const proposals = db.prepare(`SELECT p.id,p.key,p.value,p.status,p.createdAt,p.reviewedAt,p.revision,r.section,r.model
      FROM proposals p JOIN runs r ON r.seq=p.run AND r.venture=p.venture
      WHERE p.venture=? ORDER BY p.createdAt DESC,p.rowid`).all(id) as Proposal[]
    const venture: Venture = { ...row, memory:memory(db,id),context, knowledge:snapshot(id,row.revision), proposals, results:{}, sources:{}, activity:{},
      workspace:{version:workVersion(id),entries:entries(id)} }
    const latest = db.prepare(`SELECT section,model,status,contextRevision,knowledgeRevision,startedAt,finishedAt,error,diagnostic
      FROM runs WHERE seq IN (SELECT max(seq) FROM runs WHERE venture=? GROUP BY section)`).all(id)
    for (const entry of latest) {
      const {section,diagnostic,...rest} = entry
      venture.activity[section as Section] = {
        ...rest, diagnostic: diagnostic ? JSON.parse(String(diagnostic)) : undefined,
      } as Activity
    }
    const saved = db.prepare(`SELECT section,model,contextRevision,knowledgeRevision,workVersion,resultRevision,result FROM runs
      WHERE seq IN (SELECT max(seq) FROM runs WHERE venture=? AND status='completed' GROUP BY section)`).all(id)
    for (const item of saved) {
      const key = item.section as Section
      venture.results[key] = JSON.parse(String(item.result))
      venture.sources[key] = { model:String(item.model), contextRevision:Number(item.contextRevision),
        workVersion:item.workVersion === null ? null : Number(item.workVersion),
        knowledgeRevision:item.knowledgeRevision === null ? null : Number(item.knowledgeRevision),
        resultRevision:Number(item.resultRevision) }
    }
    return venture
  }
  function brief(id: string, revision: number, context: Context, time: string, facts?:Knowledge,note?:Note) {
    db.prepare('INSERT INTO briefs VALUES (?,?,?,?)').run(id,revision,JSON.stringify(context.fields),time)
    const next = facts ?? fromBrief(id,context.fields,revision,time,revision > 1 ? snapshot(id,revision-1) : undefined)
    if((allocation(next)?.free??0)<0)throw new VentureError('invalid_knowledge')
    db.prepare('INSERT INTO knowledge VALUES (?,?,?,?)').run(id,revision,JSON.stringify(next),time)
    if(note)db.prepare('INSERT INTO decision_notes VALUES(?,?,?)').run(id,revision,JSON.stringify(note))
    return get(id)
  }
  return {
    close: () => db.close(),
    get,
    snapshot,
    moment:(id:string,revision:number)=>{
      const result=atRevision(db,id,revision)
      if(!result)throw new VentureError('missing_revision')
      return result
    },
    history: (id:string,record:string) => {
      const rows = entries(id,record)
      if (!rows.length) throw new VentureError('missing_record')
      return rows
    },
    save: (ref:VentureRef, version:number, kind:Kind, input:Values, record?:string, model?:string) => transaction(db, () => {
      const {id,revision,updatedAt} = current(ref)
      if (version !== workVersion(id)) throw new VentureError('stale_workspace')
      const rows = entries(id)
      if (record && !rows.some(e=>e.id===record && e.kind===kind)) throw new VentureError('missing_record')
      if (['chat','research'].includes(kind) && (!model || record)) throw new VentureError('invalid_work')
      if (kind==='snapshot' && record) throw new VentureError('invalid_work')
      if(kind==='task' && input.proposal){
        const v=get(id)
        const source=v.proposals.find(p=>p.id===input.proposal)
        if(!source || (!record && source.status!=='pending') ||
          !['research','hypothesis'].includes(v.memory?.classification[source.id]??proposalReview(source.key,source.value,v.knowledge).kind)) throw new VentureError('invalid_work')
      }
      const key = record ?? crypto.randomUUID()
      let data
      try {
        data = validateEntry(kind,kind==='snapshot' ? {name:input.name,summary:JSON.stringify(twin(get(id),rows))} : input,rows,key)
      } catch { throw new VentureError('invalid_work') }
      const time = modified(updatedAt)
      db.prepare('INSERT INTO work(venture,version,id,kind,revision,at,model,data) VALUES (?,?,?,?,?,?,?,?)')
        .run(id,version+1,key,kind,revision,time,model ?? null,JSON.stringify(data))
      db.prepare('UPDATE ventures SET updatedAt=? WHERE id=?').run(time,id)
      return get(id)
    }),
    decide: (ref:VentureRef,change:Decision) => transaction(db, () => {
      const {id,revision,updatedAt} = current(ref)
      const v=get(id)
      const {knowledge,proposals,context} = v
      let note:Note|undefined
      const time = modified(updatedAt)
      const fields = {...context.fields}
      const revise = (key:Topic,value:string,confirmed:boolean,proposalId?:string) => {
        if (Object.prototype.hasOwnProperty.call(labels,key)) Object.assign(fields,{[key]:value})
        knowledge[key] = { id:knowledge[key].id,value,revision:revision+1,updatedAt:time,
          state:!value ? 'unknown' : confirmed ? 'confirmed' : 'provided',
          origin:proposalId ? 'suggestion' : 'founder',proposalId }
      }
      if(change.action==='brain' && (change.op==='remember'||change.op==='archive'||change.op==='alternate'||change.op==='discard'||change.op==='restore'||change.op==='promote'||change.op==='schedule')){
        if(change.version!==v.memory!.version||change.work!==v.workspace.version)throw new VentureError('stale_context')
        const result=prepareAction(db,v,change,time,code=>{throw new VentureError(code)})
        persist(db,v)
        if(!result.edits){
          db.prepare('UPDATE ventures SET updatedAt=? WHERE id=?').run(time,id)
          return get(id)
        }
        note=result.note
        for(const edit of result.edits)revise(edit.key,edit.value,true)
      }else if(change.action==='brain'){
        note=prepare(db,v,change,code=>{throw new VentureError(code)})
        if(!note)return get(id)
        if(change.op==='supersede'){
          db.prepare("UPDATE proposals SET status='rejected',reviewedAt=? WHERE venture=? AND id=?").run(time,id,change.proposal)
        }else if(change.op==='confirm'){
          const source=v.workspace.entries.find(e=>e.id===change.source)
          for(const edit of change.edits){
            if(edit.key==='needs'&&proposalReview(edit.key,edit.value,knowledge).kind==='invalid')throw new VentureError('invalid_decision')
            revise(edit.key,edit.value.trim(),true)
            if(source)Object.assign(knowledge[edit.key],{sourceId:source.id,sourceVersion:source.version})
          }
          if((allocation(knowledge)?.free??0)<0)throw new VentureError('invalid_knowledge')
        }
      }else if ('proposalId' in change) {
        note={proposal:change.proposalId,action:change.action}
        const proposal = proposals.find(p => p.id === change.proposalId)
        if (!proposal) throw new VentureError('missing_proposal')
        if (proposal.status !== 'pending') throw new VentureError('already_reviewed')
        if (change.action === 'accept') {
          const prior = knowledge[proposal.key]
          if (prior.value || prior.revision > proposal.revision) throw new VentureError('stale_proposal')
          if (v.memory?.classification[proposal.id]||proposalReview(proposal.key,proposal.value,knowledge).kind !== 'decision') throw new VentureError('invalid_decision')
          revise(proposal.key,proposal.value,true,proposal.id)
        }
        db.prepare('UPDATE proposals SET status=?,reviewedAt=? WHERE venture=? AND id=?')
          .run(change.action === 'accept' ? 'confirmed' : 'rejected',time,id,proposal.id)
      } else {
        if(change.key==='needs' && change.value && proposalReview(change.key,change.value,knowledge).kind==='invalid')
          throw new VentureError('invalid_decision')
        revise(change.key,change.value,change.action === 'confirm')
        if (change.sourceId) {
          const source = entries(id,change.sourceId)[0]
          if (source?.kind !== 'source' || overdue(source) || source.version!==change.sourceVersion) throw new VentureError('stale_source')
          Object.assign(knowledge[change.key],{sourceId:source.id,sourceVersion:source.version})
        }
      }
      let next
      try { next = businessContext(context.original,fields) }
      catch { throw new VentureError('invalid_knowledge') }
      db.prepare('UPDATE ventures SET name=?,revision=revision+1,updatedAt=? WHERE id=?').run(nameOf(next),time,id)
      return brief(id,revision+1,next,time,knowledge,note)
    }),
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
      const id = crypto.randomUUID()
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
      const row = db.prepare(`INSERT INTO runs(venture,contextRevision,knowledgeRevision,section,model,startedAt,status,workVersion)
        VALUES(?,?,?,?,?,?,'running',?)`).run(id,revision,revision,section,model,now(),workVersion(id))
      return Number(row.lastInsertRowid)
    }),
    finish: (seq: number, data: Generation | undefined, reason?: string) => transaction(db, () => {
      const run = db.prepare("SELECT * FROM runs WHERE seq=? AND status='running'").get(seq)
      if (!run) throw new VentureError('missing_run')
      const id = String(run.venture)
      const key = run.section as Section
      const diagnostic = data?.diagnostics[key]
      const venture = summary(id)
      const stale = venture.revision !== run.contextRevision || run.workVersion !== workVersion(id)
      const error = stale ? 'stale_context' : reason ?? data?.errors[key]
      const status = stale ? 'stale' : data?.cancelled || error === 'cancelled' ? 'cancelled'
        : !error && data?.results[key] && diagnostic?.reason === 'completed' ? 'completed' : 'failed'
      const time = modified(venture.updatedAt)
      const revision = status === 'completed' ? Number(db.prepare(
        'SELECT coalesce(max(resultRevision),0)+1 AS n FROM runs WHERE venture=? AND section=?').get(id,key)?.n) : null
      db.prepare(`UPDATE runs SET status=?,error=?,finishedAt=?,diagnostic=?,resultRevision=?,result=? WHERE seq=?`)
        .run(status,error ?? null,time,diagnostic ? JSON.stringify(diagnostic) : null,revision,
          revision ? JSON.stringify(data?.results[key]) : null,seq)
      if (revision && data) propose(id,venture.revision,seq,data.results,time)
      db.prepare('UPDATE ventures SET updatedAt=? WHERE id=?').run(time,id)
      return status
    }),
  }
}
