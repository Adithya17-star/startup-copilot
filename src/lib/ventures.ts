import type { Context } from './context'
import type { Knowledge, Proposal } from './knowledge'
import type { Workspace } from './work'
import type { Diagnostic, Section } from './local'
import type { Blueprint } from '../types'

export type VentureRef = { id: string, revision: number }
export type Summary = VentureRef & {
  name: string, createdAt: string, updatedAt: string, archivedAt: string | null
  lastStatus?: RunStatus | null, lastSection?: Section | null, lastRevision?: number | null
}
export type Management = {action:'rename',name:string} | {action:'archive'|'restore'} |
  {action:'delete',confirmId:string}
export type RunStatus = 'running'|'completed'|'failed'|'cancelled'|'interrupted'|'stale'
export type Activity = {
  status: RunStatus, contextRevision: number, knowledgeRevision: number|null, model: string, startedAt: string,
  finishedAt?: string, diagnostic?: Diagnostic, error?: string
}
export type Source = { model: string, contextRevision: number, knowledgeRevision:number|null, resultRevision: number, workVersion:number|null }
export type Venture = Summary & {
  memory?:import('./memory.ts').Memory
  workspace:Workspace
  knowledge: Knowledge
  proposals: Proposal[]
  context: Context
  results: Partial<Blueprint>
  sources: Partial<Record<Section, Source>>
  activity: Partial<Record<Section, Activity>>
}
