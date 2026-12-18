import { ProviderError } from './provider.ts'
import type { Provider, Options, Model, Capabilities } from './provider.ts'

const local = 'http://127.0.0.1:11434'
const invalid = () => new ProviderError('invalid_output')
const unsupported = (detail: unknown) => typeof detail === 'string' &&
  /\b(format|schema|grammar|structured outputs?|think(?:ing)?)\b/i.test(detail)
const count = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : undefined

async function object(response: Response) {
  const data = await response.json()
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw invalid()
  return data as Record<string, unknown>
}

// Byte count is a conservative prompt allowance for Qwen's byte-level tokenizer.
// The schema is passed as a decoding grammar. Reserve extra space for chat framing.
export function allocation(prompt: string, requested: number, modelWindow = 4096) {
  const num_ctx = Math.min(4096, modelWindow)
  const remaining = num_ctx - Buffer.byteLength(prompt, 'utf8') - 128
  if (!Number.isSafeInteger(num_ctx) || !Number.isSafeInteger(requested) || requested < 1 || remaining < 1)
    throw new ProviderError('context_limit')
  return { num_ctx, num_predict: Math.min(requested, remaining) }
}

// Reserve the full output budget and grow only for longer design briefs.
export function creationAllocation(prompt:string,tokens:number,window=4096) {
  const needed=Buffer.byteLength(prompt,'utf8')+128+tokens
  const num_ctx=Math.min(window,8192,Math.max(4096,Math.ceil(needed/512)*512))
  if (!Number.isSafeInteger(num_ctx) || needed>num_ctx) throw new ProviderError('context_limit')
  return {num_ctx,num_predict:tokens}
}

export function ollama(endpoint = local, request = fetch): Provider {
  if (endpoint !== local) throw new Error('Unsupported local endpoint')

  async function call<T>(path: string, signal: AbortSignal | undefined, body: object | undefined,
    read: (response: Response) => Promise<T>, ms = 5000): Promise<T> {
    const timeout = AbortSignal.timeout(ms)
    try {
      const response = await request(endpoint + '/api/' + path, {
        method: body ? 'POST' : 'GET', redirect: 'error',
        headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      })
      if (!response.ok) {
        if (path === 'generate') {
          const detail = await response.json().catch(() => null) as { error?: unknown } | null
          if (unsupported(detail?.error)) throw new ProviderError('unsupported')
        }
        throw new ProviderError(response.status === 404 ? 'missing_model' : 'offline')
      }
      return await read(response)
    } catch (error) {
      if (signal?.aborted) throw new ProviderError('cancelled')
      if (timeout.aborted) throw new ProviderError('timeout')
      if (error instanceof ProviderError) throw error
      if (error instanceof SyntaxError) throw invalid()
      throw new ProviderError('offline')
    }
  }

  async function models(signal?: AbortSignal): Promise<Model[]> {
    return call('tags', signal, undefined, async response => {
      const data = await object(response)
      if (!Array.isArray(data?.models)) throw invalid()
      const installed: Model[] = []
      for (const item of data.models) {
        if (typeof item?.name !== 'string') throw invalid()
        if (item.remote_model || item.remote_host || /cloud/i.test(item.name)) continue
        installed.push({ name: item.name, bytes: count(item.size) })
      }
      return installed
    })
  }

  async function capabilities(model: string, signal?: AbortSignal): Promise<Capabilities> {
    return call('show', signal, { model }, async response => {
      const data = await object(response)
      if (data?.remote_host || data?.remote_model || /cloud/i.test(model)) throw new ProviderError('unsupported')
      if (!Array.isArray(data?.capabilities)) throw new ProviderError('unsupported')
      const completion = data.capabilities.includes('completion')
      const thinking = data.capabilities.includes('thinking')
      const controls = data.thinking as { values?: unknown } | undefined
      const canDisable = !thinking || !Array.isArray(controls?.values) || controls.values.includes(false)
      const info = data.model_info as Record<string,unknown> | undefined
      const contextLength = count(info?.[String(info?.['general.architecture']) + '.context_length'])
      // /show has no explicit JSON Schema flag. A format rejection must fail closed.
      return { contextLength, structured: completion && canDisable, streaming: completion, thinking }
    })
  }

  let last: { model: string, caps: Capabilities, until: number } | undefined
  async function generate(o: Options) {
    const caps = last?.model === o.model && Date.now() < last.until ? last.caps : await capabilities(o.model, o.signal)
    if (last?.caps !== caps) last = { model: o.model, caps, until: Date.now() + 60000 }
    if (!caps.structured) throw new ProviderError('unsupported')
    const limits = o.fullBudget ? creationAllocation(o.prompt,o.tokens,caps.contextLength) : allocation(o.prompt, o.tokens, caps.contextLength)
    // Ollama 0.30.6 can defer chat constraints until thinking ends. Generate
    // forwards format to the decoder on the first pass, including with think=false.
    return call('generate', o.signal, {
      model: o.model, stream: !!o.onChunk, format: o.schema,
      ...(caps.thinking ? { think: false } : {}),
      options: { ...limits, temperature: 0 },
      prompt: o.prompt,
    }, async response => {
      let text = ''
      let done = false
      let thinkingObserved = false
      let usage = {}
      function consume(line: string) {
        const part = JSON.parse(line)
        if (unsupported(part?.error)) throw new ProviderError('unsupported')
        if (done || part?.error || typeof part?.done !== 'boolean') throw invalid()
        thinkingObserved ||= Boolean(part.thinking)
        done = part.done
        if (done) usage = {
          effectiveLimit: limits.num_predict, thinkingObserved,
          inputTokens: count(part.prompt_eval_count), outputTokens: count(part.eval_count),
          durationMs: (count(part.total_duration) ?? 0) / 1e6 || undefined,
        }
        if (part.done_reason === 'length') throw new ProviderError('truncated', usage)
        if (typeof part.response !== 'string' || (done && part.done_reason && part.done_reason !== 'stop'))
          throw new ProviderError('invalid_output', usage)
        text += part.response
        if (text.length > 16000) throw invalid()
        o.onChunk?.(part.response)
      }
      if (!o.onChunk) consume(await response.text())
      else {
        if (!response.body) throw invalid()
        const decoder = new TextDecoder()
        let pending = ''
        for await (const chunk of response.body) {
          pending += decoder.decode(chunk, { stream: true })
          const lines = pending.split('\n')
          pending = lines.pop() ?? ''
          for (const line of lines) if (line.trim()) consume(line)
          if (pending.length > 65536) throw invalid()
        }
        pending += decoder.decode()
        if (pending.trim()) consume(pending)
      }
      if (!done || !text.trim()) throw invalid()
      return { text, usage }
    }, o.timeoutMs)
  }

  return {
    models, capabilities, generate,
    async health(signal) {
      try {
        return await call('version', signal, undefined, async r => typeof (await object(r)).version === 'string')
      } catch { return false }
    },
  }
}
