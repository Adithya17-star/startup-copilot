# Integrated verification report

## Creation Studio follow-up · December 18, 2026

This working-tree verification supersedes the original archive results below for Creation Studio. The original ZIP remains unchanged. Typecheck, lint, Vite production build, 107 automated tests, 13 browser results and Git whitespace checks passed. The opt-in command node tests/creation.browser.mjs --live uses installed Chrome, isolated in-memory SQLite and local qwen3:4b.

The Vijayawada BiteRoute stress brief reproduced invalid_output with complete JSON containing numerical availability and delivery claims. The final Balanced run used 186 input and 107 output tokens for the first draft, then 267 input and 43 output tokens to repair offerings and About. The full request took 30.676 seconds under a 120-second deadline. Neither attempt used thinking. Only the revalidated version was saved. Chrome verified navigation, editing, undo/redo, saving, reopening, full-screen previews at 1366, 820 and 375 pixels, and ZIP download. Fixture tests independently checked exported page interactions, a 4,000-character brief, over-limit input, error preservation and keyboard navigation at five viewport sizes.

Generated copy can still imply unverified service readiness or qualitative speed. Review before sharing. Context checks may reject long multibyte briefs. No live long-brief or general model reliability benchmark was performed.

## Original archive checkpoint

Local baseline 48da91e151af0746a7db94d8cb4a8521ecb4d912 on competition/startup-copilot. The archive contains the working source and lockfile with the integrated additions. No personal SQLite files, Git metadata, installed dependencies, legacy dist assets or deployment workflow are needed. Advanced changes remain uncommitted.

## Executed checks

| Check | Observed outcome |
| --- | --- |
| Node / npm | 25.0.0 / 11.6.2 on Windows |
| npm run typecheck | Both TypeScript projects passed |
| npm run lint | Passed without diagnostics |
| npm test | 103 passed, zero failed or skipped. Includes the 96 existing checks |
| npm run build | Vite 6.4.6 succeeded. 1,505 modules, JS 282.67 kB and CSS 469.14 kB including inlined assets |
| npm run test:browser | 13 passed including parent suite, zero failures. Includes the original 10 results |
| git diff --check | Passed. Windows line-ending notices appeared during review |
| npm audit | Zero reported vulnerabilities after lockfile updates. Initially 21 advisories in development dependencies |
| Ollama model discovery | Zero available local models. qwen3:4b unavailable |

Tests used temporary or in-memory SQLite databases. Browser checks ran in installed headless Chrome with requests routed to the production Fastify application in process. Model fixtures were confined to tests. No personal database upgrade, live benchmark, model download, remote push or deployment was performed.

## Coverage and boundaries

- **Database and knowledge.** Existing migration, ownership, rollback, isolation and generation checks passed. A seeded version 3 database retained identity and knowledge through migration to version 4. New tests checked source revision history across reopening, stale writes, cross-venture references, founder confirmation and alerts after source changes. Back up the complete database directory before first startup.
- **Creation Studio.** Tested structured provider output and rejection of script markup, HTML escaping, archive structure, editing, undo/redo, phone preview, add/remove selection, download and reopening saved history. Chrome also opened files from the exported ZIP via intercepted requests and exercised independent navigation and catalog behavior. Booking and task-board interactions were not individually exercised in Chrome. This is a constrained four-page component editor with three interactive prototype patterns. Free-form code generation, arbitrary layouts, production backends and live checkout are outside this implementation.
- **Evidence, research and consistency.** Tested observation capture, prompt inclusion and website exclusion, unknown citation rejection, synthesis and source-change warnings. Market research uses founder-provided sources. No web crawling or verification of external claims occurs. Quality labels are founder assessments. Source references establish provenance, not factual entailment. Semantic and contradiction checks use rules and can miss paraphrases or raise false positives. Individual market forms and all combinations of semantic rules were not exhaustively exercised.
- **Financial Engine and Digital Twin.** Covered all four revenue models, cash gaps, break-even, runway, churn, capacity constraints, sizing and a browser flow from commission inputs to simulated demand stress and reset. Estimates are deterministic and depend on supplied assumptions. No automatic bank integrations or probabilistic forecasting. Saved snapshots capture venture state, while slider changes are transient.
- **Cofounder and execution.** Tested bounded conversational history, rejection of forged replies, late-response isolation, review before task creation, movement into progress, dependency cycles, outcome checks and server-derived snapshots. Milestones group tasks and each task supports one prerequisite. The roadmap conversion UI and every task state transition were not independently exercised in Chrome.
- **Interface.** Original navigation, phone/tablet/desktop studio checks, cancellation, retained drafts, refresh recovery, knowledge editing and venture lifecycle passed. Advanced flows were exercised primarily on desktop. A full mobile visual audit, keyboard-only audit and screen-reader audit remain unverified.
- **AI and performance.** Production uses the existing local Ollama adapter and native JSON schema enforcement. Live generation and response quality for the added workflows remain unverified because the local service returned no installed models. Actual latency and RAM on Ryzen 5 5625U with 16 GB were not measured. Context and per-request output are bounded. Very large records, long histories and simultaneous edits may require reopening, shorter prompts or later pagination. Record lists currently load all latest records for the active venture.
- **Security.** Loopback, request checks, provider restrictions and previous validators remain in place. Preview is sandboxed with escaped content and fixed scripts. The application assumes a trusted single-user computer. Local SQLite and exported files are unencrypted. Do not enter credentials, sensitive customer data or private URL tokens. npm advisory review and pattern checks cannot certify the absence of all vulnerabilities. No independent penetration test or fresh-machine install was performed.

## Release verification

The packaging check allowlists project source, documentation, tests, configuration, license and the approved artwork. It scans common credential signatures, excludes legacy deployment files and verifies ZIP integrity and byte equality against the workspace. See the delivery message for the archive digest.
