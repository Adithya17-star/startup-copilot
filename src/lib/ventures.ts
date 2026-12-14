import type { Context } from './context'
import type { Diagnostic, Section } from './local'
import type { Blueprint } from '../types'

export type VentureRef = { id: string, revision: number }
export type Summary = VentureRef & { name: string, createdAt: string, updatedAt: string }
export type RunStatus = 'running'|'completed'|'failed'|'cancelled'|'interrupted'|'stale'
export type Activity = {
  status: RunStatus, contextRevision: number, model: string, startedAt: string,
  finishedAt?: string, diagnostic?: Diagnostic, error?: string
}
export type Source = { model: string, contextRevision: number, resultRevision: number }
export type Venture = Summary & {
  context: Context
  results: Partial<Blueprint>
  sources: Partial<Record<Section, Source>>
  activity: Partial<Record<Section, Activity>>
}
