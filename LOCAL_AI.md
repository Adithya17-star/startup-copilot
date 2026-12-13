# Local AI in Phase 1D

Use the [startup commands](README.md) with Node 24.12+ or the tested Node 25.0.0. The browser calls same-origin /api paths. Fastify binds only to 127.0.0.1:8787. Vite development uses 127.0.0.1:5173. Local processes are trusted. There is no user authentication or project retention.

## Workflow

Open the worksheet first. The settings panel checks Ollama version and installed tags without loading a model. If offline, start your existing local Ollama service separately and click Test connection. If empty, make a compatible local chat model available separately. No download or service management happens here. Only the selected name, mode and timeout are stored in browser localStorage. Editing the idea clears results. Refresh clears all in-memory work.

The provider interface in server/provider.ts exposes health, discovery, capabilities and structured generation with optional streaming callbacks, AbortSignal and usage metadata. The Ollama implementation uses only http://127.0.0.1:11434, refuses redirects, filters cloud names and rejects models marked remote. Use a trusted installation with local weights. Models must report completion capability through /api/show. Structured requests use /api/generate with the section schema as the format object and temperature zero. Completion capability alone cannot prove schema support. A rejected format, unsupported model or incompatible thinking control leaves earlier results or the worksheet in place. There is no free-text fallback. The client validates the entire response and rejects truncation, trailing prose and extra fields. Thinking is disabled only for models reporting that capability. Other providers would implement the same interface and be passed to createApp.

Each request uses a single section schema and the founder idea. One generation runs at a time, with no retry for structural errors or provider failures. A semantic contradiction can trigger one correction within the original section deadline if enough time remains. The UI submits one section at a time even for Generate all so successes appear immediately. Invalid sections keep the previous result or local worksheet. Timeouts, cancellation or provider failure stop remaining work. A cancelled browser request discards the unfinished section. The adapter can stream NDJSON, but only complete validated sections are displayed.

| Section | Quick (1 suggestion) | Balanced (2) | Deep (3) |
|---|---:|---:|---:|
| Pitch | 220 | 400 | 640 |
| Market | 300 | 450 | 700 |
| Product | 400 | 600 | 900 |
| Roadmap | 350 | 500 | 800 |
| Technology | 300 | 450 | 700 |
| Finance | 400 | 600 | 900 |
| Go-to-market | 300 | 450 | 700 |
| Website | 350 | 500 | 800 |

GET /api/settings exposes modes[mode].tokens[section]. Diagnostics include tokenBudget per attempt, attempts with the effective limit and observed counts, and totals across attempts. A thinkingObserved flag records whether Ollama emitted thinking content without storing the content. The output allowance applies to generated tokens, including reasoning when emitted in the same decoding pass.

The adapter caps context at the smaller of 4096 and the reported model window. It reserves prompt UTF-8 bytes plus 128 tokens for chat framing, reduces the output limit to fit and rejects requests with no space. This conservative estimate is not an exact tokenizer count. Modes change breadth and budget, with no speed or quality guarantees. Singular fields use the first suggestion. Generation timeout is 10–600 seconds (default 120) per section including any bounded repair. Discovery and capability requests each have a separate five-second limit.

## HTTP contract

POST bodies require application/json and are limited to 16 KiB. Use a matching Host and Origin. Non-browser clients can omit Origin. Generation request example for an explicitly approved run, replacing the placeholder with an installed name:

```json
{
  "id": "example-job-001",
  "idea": "Shared workshop calendars",
  "settings": { "model": "installed-local-name", "mode": "Balanced", "timeout": 120 }
}
```

Use a fresh 8–64 character alphanumeric or hyphenated id. Ideas must contain non-whitespace text and fit within 2,000 characters. Settings have exactly the three keys above. The server stores no global model preference.

| Method and path | Result |
|---|---|
| GET /api/health | ok boolean |
| GET /api/ai/health | online boolean |
| GET /api/models | models array with name and optional bytes |
| GET /api/settings | defaults, modes, minTimeout and maxTimeout |
| POST /api/settings | Send the settings object alone to validate and return settings plus structured, streaming and thinking capabilities |
| POST /api/generate | Send the example body to process all eight sections sequentially |
| POST /api/generate/:section | Same body for pitch, market, product, roadmap, tech, finance, gtm or website |
| GET /api/status/:id | running boolean and current section when available |
| DELETE /api/generate/:id | cancelling boolean for a running request |

Generation returns results, errors, diagnostics and usage keyed by section, plus cancelled. Results follow the frontend Blueprint types. Usage can contain inputTokens, outputTokens and durationMs. Section errors include invalid_output, timeout, cancelled, unsupported, offline and missing_model. Inspect errors even on HTTP 200. Only in-flight jobs have status. Truncated responses are reported as truncated. Request failures return an error code with HTTP 400, 403, 404, 409, 413, 415 or 503. One busy request blocks another generation until completion.

The seven business cards are unverified suggestions. No numeric revenue forecasts, market metrics or viability scores are generated. The website uses an escaped offering and location and validated draft copy in a sandboxed static template. Text checks cannot establish truth. Review draft language and founder statements before sharing. No live inference is part of the test suite.

## Business brief and diagnostics

The server accepts an optional context field in a generation body. It must contain the complete flat Details object from src/lib/context.ts. If absent the server extracts it from idea. The server validates fields, derives normalized capital and horizon, and selects domain guidance independently. User edits apply in memory only. Existing AI results remain marked as earlier results until regenerated.

Use the Business brief disclosure to review the suggested domain, facts, assumptions and missing inputs. The deterministic extractor recognizes common English phrases, INR amounts and explicit durations. It does not verify facts. Proposed timelines divide the stated horizon into planning windows. Cost and revenue categories, customer experiments and pilot approaches are planning prompts. Market size, profit and viability require external evidence.

Manual routing is the default. The optional browser policy favors qwen2.5:3b for lighter writing tasks and qwen3:4b for complex planning, with one choice per batch and selected-model fallback. These preferences are unbenchmarked. API clients specify the model explicitly. Deterministic operations never require inference.

Diagnostics contain only model and section, elapsed milliseconds, token counts when supplied, normalized result reason, truncation, timeout, cancellation, repair count and fixed review messages. The UI shows the most recent report for each section. Aborting an HTTP request can prevent delivery of its server report. The browser still shows cancellation and elapsed batch time. There is no permanent log of briefs or responses.

### Controlled verification

Use npm test for mocked regression coverage. For a separately approved live run, start the API and frontend as above and paste the following example into the worksheet.

> I want to start a food delivery business in Vijayawada with ₹2 lakh, but I have no business experience. I want to partner with local restaurants and launch a profitable business within six months.

Confirm food, Vijayawada, INR 200000, no business experience, restaurants as partners and six months. Customers should be blank. Use Quick and manual model selection for a bounded run. Inspect the reports, open each section, compare the roadmap against the six-month limit and check the exported website for private founder details. Verify that forecasts, market size and viability remain unknown. Content checks are heuristic. A structurally successful run does not establish factual accuracy or performance.
