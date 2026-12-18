export interface Model {
  name: string
  bytes?: number
}
export type Capabilities = { structured: boolean, streaming: boolean, thinking: boolean, contextLength?: number }
export type Options = {
  model: string
  prompt: string
  schema: object
  fullBudget?: boolean
  tokens: number
  timeoutMs: number
  signal: AbortSignal
  onChunk?: (text: string) => void
}
export type Usage = { effectiveLimit?: number, thinkingObserved?: boolean, inputTokens?: number, outputTokens?: number, durationMs?: number }
export interface Provider {
  health(signal?: AbortSignal): Promise<boolean>
  models(signal?: AbortSignal): Promise<Model[]>
  capabilities(model: string, signal?: AbortSignal): Promise<Capabilities>
  generate(options: Options): Promise<{ text: string, usage: Usage }>
}
export type Failure = 'offline' | 'timeout' | 'cancelled' | 'invalid_output' | 'missing_model' | 'unsupported' | 'truncated' | 'context_limit'
export class ProviderError extends Error {
  code: Failure
  usage?: Usage
  constructor(code: Failure, usage?: Usage) {
    super(code)
    this.code = code
    this.usage = usage
  }
}
export function failure(error: unknown): Failure {
  return error instanceof ProviderError ? error.code : 'offline'
}
