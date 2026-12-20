# Project Genesis implementation ledger

## Phase 0 · 18 December 2026
Local competition/startup-copilot at 802e32c, clean before work. React/Vite and Fastify share validation. Schema 4 stores append-only venture work records alongside knowledge revisions, proposals and eight module runs. Keep the Studio, venture lifecycle, provider abstraction, evidence, research, consistency, Cofounder, financial forecasts, Twin, execution and saved designs compatible. No personal DB inspection. Tests use memory or temporary files.

Node 25.0.0 baseline · 107/107 automated (7.11 s), production build (7.43 s, 284.94 kB JS / 470.51 kB CSS), Chrome 13/13 including parent (30.74 s). Mock inference only. Read the six core documents and phase 1E benchmark. Older archive and model reports are historical.

## Dependency and acceptance map
1. Preserve draft design through server publication, enforce proposal reviews, remove workspace overflow at mobile through widescreen sizes.
2. Validate versioned components, edit and export via one renderer. Verify legacy history, industry designs and fictional BiteRoute cart, booking and forms offline.
3. Derive a searchable provenance graph and historical comparisons from revisions. Interview must preview changes and never promote unsupported claims.
4. Isolate branches, reconcile integer-paise cash flows, reproduce event simulations and preview decision impacts.
5. Ground bounded Council roles in evidence, label synthetic research and connect experiments to execution.
6. Explain radar findings, validate dependencies, audit typed commands and persist approvable Autopilot stages.
7. Keep projections optional, data-labelled and motion accessible. Preserve default Studio.
8. Verify isolated IndexedDB demo under the Pages base with no backend calls. Recheck local mode, accessibility, security and performance before release.

Do not publish or commit. Keep credentials, legacy dist and private data out of builds. No replacement installation.

## Phase 1 · Verified core changes
- Reproduced saved accent #abc123 being replaced by #efb879, rejection of unsaved preferences, and misclassification of a hypothesis-prefixed founder limitation before changing production code.
- server/app.ts, server/design.ts, src/lib/useLocalAI.ts, src/components/Creation.tsx and Workspaces.tsx now carry validated founder-owned fields separately from the model prompt. New versions inherit saved styling even for older clients. The editor allows selective copy replacement. Generated versions still save immediately.
- src/lib/knowledge.ts, server/ventures.ts and src/components/BusinessKnowledge.tsx improve limitation detection, separate hypotheses from decisions, normalize whitespace and currency punctuation across review history, group topics and flag similar wording. Word overlap is a review hint only. Historical invalid proposals can be reviewed as constraints when that topic is empty.
- src/components/Output.tsx, local-ai.css and workspaces.css add collapsible navigation, wider content and a container-responsive board. At 1920px central width went from 864px to 1508px. Board overflow at 1024/375 went from 142/786px to zero. tests/genesis.browser.mjs measures document and board widths at all seven requested sizes and 683×384 and 320×480 for reflow. This is not a full zoom or assistive-technology audit.
- tests/ventures.test.mjs, tests/genesis.browser.mjs and package.json extend regression coverage. 110/110 automated checks after restoring the eight-section label. Original 13 Chrome results and new Chrome flow passed. Build 6.88 s, JS 286.92 kB. No migrations or user DB access.
- Remaining proposal work includes explicit conflicts, supersession and research task approval. The next Phase 2 checkpoint supersedes the immediate-save behavior for existing projects.

## Phase 2 · Component editing and fictional food pilot checkpoint
- Added src/lib/composition.ts, src/components/Composer.tsx and src/lib/foodPilot.ts. Extended src/lib/work.ts and creation.ts, src/components/Creation.tsx, Workspaces.tsx and workspaces.css. Shared v1 validation and markup support up to 20 extra blocks before or after the four existing page bodies. Blocks support drag swapping, keyboard controls, copy, removal, locking, surface and alignment. Project typography and spacing apply to preview and export. Expand editor uses the browser Fullscreen API when available. The default Founder Studio and navigation destinations are unchanged.
- Food pilot is an opt-in component with an editable fictional menu. Filters, basket quantities, ₹30 delivery per nonempty basket, PILOT10 rounded to paise, manual WhatsApp text draft and simulated checkout/tracking run locally. Export storage depends on the browser and origin. Sandboxed preview uses memory and resets on remount. No real messages, partner data, payment or fulfilment.
- server/app.ts, server/design.ts, src/lib/useLocalAI.ts and editor components implement approval for saved-project regeneration. Reviewed data is scoped to the venture, record and original revision pair. The client drops discarded tokens. Server memory is bounded to eight drafts with a 15-minute validity window. First generations still save directly. No SQL changes. Schema 4 reads and writes the optional component string in work.data. Old records omit it. Do not use an older application to edit new project data.
- Updated README.md and docs/architecture.md. Added tests/composition.test.mjs and extended tests/genesis.browser.mjs and tests/ventures.test.mjs. Includes server restart, duplication, historical restoration, rejected payloads, scoped approval and stale writes, form validation, frame selection, preserved styling, standalone demo quantities and totals. Chrome tested intercepted static files and in-process Fastify with memory SQLite. No live model or personal data.
- TypeScript and ESLint passed. Automated 113/113 in 8.26 s. Build 7.46 s, JS 305.26 kB (98.90 gzip), CSS 472.74 kB (342.02 gzip). Chrome 15/15 including parent in 33.04 s before further zoom and booking assertions. Single measurements, not a benchmark. Inspected screenshots for board, editor and expanded layers. Automated overflow checks at 1920×1080, 1440×900, 1366×768, 1024×768, 768×1024, 390×844, 375×812, 683×384 and 320×480. No screenshot pixel-diff baseline or screen reader certification.

Final Chrome rerun passed 15/15 in 30.53 s including booking date validation, no-send confirmation and navigation toggling at 150% and 200% Chromium emulated visual zoom. Narrow layout reflow was measured separately. Updated browser test lint and Git whitespace checks passed.

## Phase 2 continuation · 18 December 2026

The working tree still builds on 802e32c. No commit, database migration or deployment. The optional v1 component document now accepts up to 850,000 characters and up to eight extra pages. Work and assist body limits are 1,250,000 bytes. Older records remain readable. New optional fields require this client and server together.

- src/lib/composition.ts, creation.ts, work.ts, src/components/Creation.tsx, Composer.tsx and new PageTools.tsx implement nested grids (four levels), independent desktop/tablet/mobile column counts, custom navigation links, page layer duplication, independent reusable section copies, heading editing on the canvas, typography scale and galleries. Browser uploads are decoded, resized to 960 pixels on the long edge, encoded as JPEG and embedded in the project. Vertical focal point controls the crop. The project cap includes all images.
- src/components/Workspaces.tsx and new src/lib/industries.ts and photos.ts add 15 selectable fictional starter designs. One generated 16-tile photo atlas was cut into local JPEG tiles. No external requests or API keys are required for the exported sites. The new blank default is Paper. Fashion, footwear and produce offer size or weight choices. Catalog search and booking time selection run locally. BiteRoute adds a food-led hero and illustrated menu. Images are representative, not proof of any product or partner.
- Creation.tsx autosaves changed drafts after 500 ms to unencrypted browser localStorage scoped by venture, record and saved revision. Earlier revision keys may remain locally until browser storage is cleared. Unsaved new projects share a single recovery slot per venture. Explicit recovery is required. src/lib/useVentures.ts clears matching browser keys on successful deletion from this browser. Revision comparison shows field changes and flags changed component data. Edit requests include selected current copy and up to two prior accepted instructions when the brief budget permits. The existing approved schema and review flow remain authoritative.
- BusinessKnowledge.tsx and Output.tsx compare same-topic proposals and support explicit research task approval. server/ventures.ts checks proposal ownership and eligibility. Duplicate links are blocked and approval leaves knowledge unconfirmed. Tests added in tests/knowledge-lifecycle.test.mjs, composition.test.mjs and genesis.browser.mjs. server/app.ts adjusts the bounded payload limits.
- Remaining acceptance gaps include synchronized reusable symbols, free navigation ordering and editing of built-in pages, full inline body editing, per-device styling beyond columns, image library and free crop, persistent conversational layout patches, fine-grained component diffs, semantic conflict resolution and explicit supersession history. Industry starters share interaction families. The general catalog lacks priced checkout. Booking does not manage shared availability. BiteRoute lacks dedicated restaurant and product routes. No screen reader certification. Optimize the large photo bundle and test multi-tab draft conflicts before declaring Phase 2 complete. Phase 3 has not started.

Final verification · 114/114 Node tests (10.17 s), 16/16 Chrome results including parent (44.69 s), typecheck, lint and whitespace checks passed. Build 8.32 s. Vite warned about 1,076.64 kB JS (673.69 kB gzip) including the photos. Chrome exercised grid creation, inline heading edit, upload, crop, persistence and draft recovery. All 15 starter home pages rendered at 1440 and 375 CSS pixels. Existing nine-size shell and zoom checks passed. See GENESIS_SHOTS outputs expanded.png, nested-editor.png and starter names followed by width. The local Ollama tags endpoint was unreachable twice, so provider verification used fixtures only. No model installation or personal database access.

## Phase 2.5 · 19 December 2026

Continued from the working tree on competition/startup-copilot at 802e32c. No schema migration, personal database access, model installation, commit, push or deployment. Founder Studio retains its cinematic design. Phase 3 is deferred.

### Design and interaction changes

The previous industry screenshots used a shared split hero and three cards. New starters use an optional direction in the v1 component document. A document without a direction keeps the earlier renderer. Open **Edit layers → Design assistant** to preview a new direction for an existing project. Selecting changes updates the preview. **Apply selected** updates the draft. **Save version** creates durable history. Export reads the accepted draft.

- **BiteRoute** opens on area selection, search, kitchen discovery and a photographed menu. Each of six fixture dishes has its own artwork. Choose a kitchen, customize spice, add a dish and review the unsent WhatsApp draft. Switch to App simulation to check out and advance through delivery. Exported restaurant views support hash links and basket recovery where local storage is available. The editor sandbox keeps the basket in memory. The mobile view collapses filters and fixes navigation and basket access to the bottom.
- **Forma** uses a centered masthead, asymmetric photography and a lookbook. Save a look, browse a full product detail view or quick-view drawer, select size and colour, then add to the bag and simulate checkout.
- **Willow** puts specialties and appointment controls together. A fictional provider, visit type, date and sample slot lead to review and confirmation. The new starter requests no patient details. Slot reservations last for the current page session.
- **Lattice** makes a working sample dashboard the main visual. Explore activity, simulate integrations, compare plans and complete onboarding tasks to update the analytics.
- **Elsewhere** starts with a photographic panorama and a destination, date and traveler bar. Compare day trips, change the route via cards or schematic map pins, calculate the group estimate and simulate booking.

The other ten starters use the same composition engine and retain the existing Explore flows. See src/lib/directions.ts, experiences.ts, experienceStyle.ts and journeys.ts. The ten selectable directions include full-bleed, editorial, marketplace, appointment, dashboard, collection, expedition, bento, professional studio and portfolio arrangements. The local suggestion ranks explicit requests and venture signals including offering, customers and revenue. This is keyword-based. Founders can choose a different layout. Existing fields, copy approval and the locked block data are retained.

The responsive editor separates layers, canvas and properties. Project assets can be reused between galleries. Canvas buttons appear on hover or keyboard focus. Select blocks, edit unlocked headings, swap unlocked siblings and adjust width with a handle or slider. Inspector controls include padding, radius, tint, shadow and device-specific grid columns. The host checks the iframe source, permitted bounds and lock state. Canvas controls are omitted from public markup.

The design assistant supports local rules and a provider-backed /api/design-plan endpoint. Only known enum choices pass the structured schema and project validator. Model output cannot supply executable code. The brief used for local matching stays out of the export. The model request includes the design instruction, selected design context and up to two prior accepted requests. Apply a subset, discard a plan, undo, or restore a saved revision. In-editor request history is transient.

### Measurements and verification

| Production output | Previous | Current |
| --- | ---: | ---: |
| Startup JavaScript | 1,076.64 kB | 299.26 kB |
| Startup JavaScript gzip | 673.69 kB | 97.82 kB |
| Lazy editor JavaScript | included | 68.20 kB (24.12 kB gzip) |

Vite finished in 8.96 s without the previous chunk warning. CSS remains 473.40 kB (342.16 kB gzip). The production server uses the Vite manifest to allow the editor chunk. The 56 WebP files in public/studio total 1,036,382 bytes across 28 images and two widths. Photography is requested by the rendered site, with responsive sources and lazy loading below the opening area. The earlier photos.ts is preserved and no longer imported. ZIP export includes each referenced file once. Extract the entire ZIP before opening index.html.

- TypeScript, ESLint, production build and Git whitespace checks passed. 117/117 Node tests passed in 10.40 s, including legacy component loading, SQLite migration and revision preservation, locked settings and invalid model output.
- 34/34 Chrome results including parent suites passed in 57.55 s. tests/directions.browser.mjs runs each of the five journeys in the editing iframe, sandbox preview and extracted archive. An ephemeral loopback server serves the in-memory archive without a Copilot API, Ollama or database. This also avoids missed eager iframe requests with browser interception. Tests check image decoding, 375/768/1440 px reflow, button names, form labels, alt attributes, reduced-motion operation and the absence of public editing controls. The existing shell checks cover nine sizes, navigation at 150% and 200% visual zoom and all 15 starter layouts at desktop and phone widths. Tests use fictional data with memory or temporary databases.
- The Ollama tags endpoint returned HTTP 200 with an empty model list on the final check. Live inference was unavailable. Provider tests used fixtures.
- Local GENESIS_SHOTS output in phase25 contains Studio.png and each reference brand followed by -1440.png, -375.png and -complete.png. Review.html pairs these captures with the earlier genesis directory. The local review file and screenshots are outside the repository. Set GENESIS_SHOTS to a separate directory to recapture the PNGs.

### Remaining limits

These are interactive simulations. No payments, messages, real appointments or live map requests occur. Restaurant and product detail views use in-page routes with sandbox equivalents. Sample amounts, dishes, provider profiles and travel inventory are illustrative. Custom menu names without matching artwork omit the photograph. The product gallery cycles the sample collection and zooms the current image. It does not contain multiple camera angles per garment. Some starter compositions use fixed demo content and the other ten industries share interaction families. Responsive style overrides are limited to grid columns and an earlier compact breakpoint. Freeform canvas positioning, synchronized reusable symbols, arbitrary inline body editing, free crop, full interaction authoring and multi-tab conflict handling remain open. Accessibility checks are targeted Chrome checks, without screen-reader or WCAG certification. Live model quality and cross-browser behavior remain unverified.

## Phase 3A · Living Venture Brain · 19 December 2026

Continued from the Phase 2.5 working tree on competition/startup-copilot, HEAD 802e32c. The ledger and existing Vite build recorded 117 Node tests, 34 Chrome results and 299.26 kB entry JavaScript. The original 117 Node tests passed during implementation. The final run included all previous suites. Founder Studio and the accessible knowledge list remain in place. No personal database migration, model download, paid dependency, commit, push or deployment.

### Architecture and implementation

- Business Knowledge, the brief, proposals and section runs already maintain venture identity, revisions and provenance. Evidence, assumptions, research, financial scenarios, Twin snapshots, task links, conversations and Creation Studio documents live in versioned work records. The graph projects these sources instead of storing another copy. Existing Consistency findings feed the risk view. No external graph database.
- SQLite schema 5 appends decision_notes keyed to venture and knowledge revision, and brain_state keyed to venture. The first stores rationale, the founder statement, alternative choices and record references. The second stores interview deferrals, evidence checks by source version, review acknowledgements and proposal dispositions. Writes use the existing transaction and validate venture, knowledge, work and state versions. Older snapshots are compared to reconstruct changes. Missing reasons stay explicitly unrecorded. Existing versions remain available. Schema 4 migration success and rollback on a deliberately injected table collision were tested in disposable files.
- The graph uses venture-prefixed identifiers, typed edges with reasons, forward and reverse traversal, ownership checks, cycle guards and duplicate suppression. The client reconciles unchanged node, edge and adjacency objects when refreshing. It still scans the current projection. Stable identities allow selection and review across revisions. Dependency rules use section inputs, record types, explicit links and commercial wording where available. Relationships indicate review candidates, not measured causal effects.
- Open **Business Knowledge → Open Venture Brain**. Overview, Graph, Evidence, Timeline, Interview and Risks & reviews are optional. The SVG displays up to eight neighbors with keyboard selection, pan, zoom, fit, filters, focus, expansion, evidence and conflict highlights, a contextual inspector and an equivalent list. The main panel is lazy-loaded. The original list provides proposal comparison, rejection, reclassification for validation, explicit supersession and research task approval.
- The interview prioritizes unknowns affecting blocked tasks. Skip defers a topic. Approved answers and skips survive restart. The preview accepts multiple field labels and a bounded set of capital phrases. The test statement with ₹2 lakh and a ₹50,000 emergency reserve yields ₹1,50,000 potentially allocatable using integer paise. New scenario defaults and consistency checks respect a recognized reserve. Existing scenarios are preserved. Confirmation records intent. Customer demand remains a hypothesis. A founder can verify a direct or replicated observation with documented limitations for that source version only.
- The timeline compares a previous revision with the current revision. Decision previews list direct and indirect dependencies. Review approval acknowledges an individual record version without editing its contents. Changing or regenerating downstream work remains an explicit workspace action. Changes since generation continue to trigger the existing review warnings.
- AI Cofounder and research use deterministic context selection by owner, workspace, question, evidence links, verification, recency and model capacity. The service reserves output and prompt space, bounds the context with UTF-8 byte counts and labels untrusted material. It includes a scoring extension point without embeddings. Public website generation retains its restricted field selection. No private observations are added to public copy prompts.

### Files touched at this checkpoint

- Persistence, provider and APIs — server/database.ts, ventures.ts, memory.ts, app.ts, assistant.ts, contextSelection.ts, quality.ts and ollama.ts.
- Shared logic — src/lib/brain.ts, impact.ts, memory.ts, knowledge.ts, ventures.ts, review.ts and useLocalAI.ts.
- UI — src/components/BusinessKnowledge.tsx, VentureBrain.tsx, BrainMap.tsx, brain.css, Workspaces.tsx and LocalAI.tsx.
- BiteRoute — src/lib/foodPilot.ts and experienceStyle.ts. Tests and scripts — package.json, tests/brain.fixture.mjs, brain.test.mjs, brain.browser.mjs, directions.browser.mjs and ventures.test.mjs. This ledger and README contain usage notes.

### Verified results

The isolated Vijayawada fixture uses six months, ₹2 lakh, no experience, office workers and students, restaurant partners, WhatsApp coordination and commission revenue. It includes conflicting observations, a disputed assumption, a blocked task, a financial scenario and a website. Chrome selected capital by keyboard, previewed ₹1 lakh, cancelled and compared the entire saved venture with the baseline. It also approved a separate reserve decision, restarted the isolated application, verified history and acknowledged a review. No live data was used.

| Check | Result |
| --- | --- |
| TypeScript, ESLint, Git whitespace | Passed |
| Node | 125/125 in 7.08 s |
| Chrome | 35/35 including parent results in 60.34 s |
| Vite | 6.76 s, startup 304.45 kB (99.76 kB gzip), lazy Brain 36.00 kB (11.87 kB gzip), lazy editor 68.65 kB (24.23 kB gzip) |
| 56 nodes / 256 edges | Projection 2.24 ms, traversal 0.16 ms |
| 2,556 nodes / 5,256 edges | Projection 53.75 ms, traversal 4.56 ms |

Graph timings are single in-process samples from the final Node run. The large fixture adds 2,500 fictional observations. Timings exclude database reads, React layout and painting. Chrome checked the six views at 768, 390, 375 and 320 px, keyboard activation, reduced motion, SVG size, cancellation, persistence and prior Studio regressions. These checks do not establish WCAG compliance or cross-browser parity. Local phase3a/Review.html links Overview.png, Graph.png, Inspector.png, Evidence.png, Timeline.png, Interview.png, Impact.png and Mobile.png. The gallery and captures are outside the repository.

### Ollama diagnostic

The provider is pinned to loopback port 11434. Ollama 0.30.6 owned the expected listener. The version request succeeded, tags and running models were empty, and the Qwen metadata request returned 404. Service startup metadata identified the default model directory. The shell's OLLAMA_MODELS points to a different directory containing two manifests, including qwen3:4b and its referenced layers. A temporary loopback-only service using those existing files returned a correct structured hypothesis classification for one fictional demand question (12 output tokens). It was stopped. The original listener remained in place. No downloads, reinstallation or permanent configuration changes.

The app stores the model selection in browser-local startup-copilot.local-ai. A saved selection is independent of the service inventory. The settings UI now preserves and identifies an unavailable selection. The personal browser's stored value was not independently read. The live probe verified the model in isolation. Application verification used an offline provider and fixtures because the normal listener had no available model.

### Remaining limits and Phase 2.5 observations

- The interview uses rules and founder review. Unsaved text is transient. Skip order and approved decisions persist. Semantic matching is conservative and cannot settle competing business recommendations. Imported evidence is user-rated and scoped to its sample. Review acknowledgements do not auto-rewrite downstream records. Large histories still require a projection scan and the equivalent list is not virtualized.
- The previous desktop BiteRoute basket overlapped a product action. It now sits in normal flow on desktop with a sticky header summary. The mobile restaurant carousel lacked a clear scrolling affordance. It now has a swipe hint and named previous/next controls. Chrome checked scrolling and basket separation in all three rendering modes.
- Creation Studio still exposes pipe-delimited restaurant data. A visual product and menu editor, advanced responsive overrides, synchronized reusable components, unrestricted inline editing and comprehensive accessibility verification remain for a dedicated later checkpoint.
- Phase 3A only. No advanced financial simulation, Council, Founder Autopilot or holographic workspace work was started.

## Phase 3B · Business memory and Time Machine · 20 December 2026

Continued from Phase 3A on competition/startup-copilot at 802e32c with the prior local changes intact. The existing schema 5 stores the journal and saved alternatives in each venture's versioned brain_state. Older rows default to empty collections. No database migration, additional packages or persistent model configuration changes were required.

### Founder workflows

- Open Business Knowledge → Open Venture Brain → Timeline. Select either snapshot independently. The comparison identifies added, removed and modified fields, the recorded rationale and the evidence held at the save boundary. Each work record uses its last version strictly before the selected knowledge revision. Work tagged with the selected revision came after the save. A later refutation is shown separately, including when the assumption was reopened. Select historical values, give a reason and approve to append a new revision. Copying an unknown clears that field. Prior evidence remains attached to its original decision.
- In Memory, record a preference, constraint, open question or lesson. A lesson requires a verified observation at its current version within its review period. Correct or archive notes without deleting prior entries. The long-term view also reads decisions, reasons, previous experiments, historical constraints and rejected alternatives from existing records.
- In AI Cofounder, choose a question or type one and use Check business memory. Local lookup supports decision rationale, changes since a revision, weak assumptions, launch blockers, investigations and rejected suggestions. It labels observations, founder decisions, calculations and suggestions separately, and reports missing records. Supported history questions in chat use the same lookup. Other chat prompts can use bounded active notes and decision context. The public copy path remains separate.
- In Alternatives, compare up to eight distinct topics. Changes stay in the browser until explicitly saved. Graph traversal explains direct and indirect effects on sections and tasks. Rules surface possible conflicts, missing inputs and checks. A saved alternative retains its base revision. If the baseline changes, the comparison uses current values and displays a warning. Selecting a subset recalculates its impact. Only explicit approval with a reason appends a knowledge revision. Dropping an alternative leaves the venture's knowledge and work intact.
- Interview retains manual preview. Optional extraction asks the configured local provider for structured quotes, validates the topic, shape, size and verbatim text, and shows proposed fields for selection. Assumptions and conditional statements stay separate from operational decisions. A difference from a saved answer is shown during review. The existing impact, evidence and approval workflow controls writes.
- Recommendations explain why a claim, blocked task, open founder question or knowledge gap matters to the current objective. Review sources, impact, prerequisites, uncertainty and the suggested action. Choose Research or Execution, supply an owner and due date, then approve. Both create a planned task in Execution Center with a traceable milestone. The server recalculates eligible suggestions and rejects duplicates. Restore, promote and schedule use the existing transaction, ownership and revision guards.
- The existing graph, dependency inspector, evidence links and equivalent list remain available. The new comparison views use native buttons, checkboxes, labels and disclosure controls. Small screens stack columns and reduced-motion preferences suppress new transitions.

### Read-only Ollama diagnosis

The regular loopback listener on port 11434 returned an empty inventory. Its startup metadata pointed at `%USERPROFILE%\.ollama\models`. The persisted Windows user setting and current shell both point `OLLAMA_MODELS` at **`%USERPROFILE%\.ollama\models_hold`**, which contains the existing qwen3:4b manifest and working weights. The reason for the running process's different environment was not established.

The safest first step is to keep that user setting, fully quit the Ollama tray app and relaunch it as the same account from a fresh Windows session. Sign out and back in if the parent process still has stale variables. Check `ollama list` and Test connection. If the inventory is still empty, inspect the launch account and any launcher override before authorizing a configuration change. See the [Ollama configuration FAQ](https://docs.ollama.com/faq). No move, second download, reinstallation or change to the normal listener was performed.

A temporary loopback-only service loaded the existing qwen3:4b files for the application interview endpoint using fictional data and an in-memory database. An initial model output treated a fleet constraint as a founder name. The strengthened validator rejected the repeat with HTTP 422. A two-field example returned HTTP 200 with the quoted customers and partners. The test listener was stopped. Chrome uses a fixture for a reproducible extraction preview.

### Verification

| Check | Result |
| --- | --- |
| Node 25 · isolated regression suite | 133/133 in 8.91 s, including all 125 prior checks and migration/rollback coverage |
| Chrome · production build | 36/36 including parent results in 55.81 s |
| TypeScript, ESLint and git diff --check | Passed |
| Vite | 5.74 s, main JS 307.67 kB, lazy Venture Brain 56.67 kB, CSS 480.57 kB |
| Graph · 56 nodes / 256 edges | Projection 1.06 ms, traversal 0.13 ms |
| Graph · 2,556 nodes / 5,256 edges | Projection 35.50 ms, traversal 4.16 ms |

Timings are individual runs on this machine. Chrome checked 1,600 px desktop and 768, 390 and 320 px widths with reduced motion, restart persistence, cancellation, approvals, independent exports, Studio and Creation Studio regressions. Nine new captures use GENESIS_SHOTS and fictional data. The filenames are TimeMachine, Restoration, Memory, Alternative, Promotion, MobileAlternative, InterviewAI, Recommendations and Cofounder with the .png extension.

### Limits and next checkpoint

History reconstructs saved knowledge and selected versioned work. It cannot reconstruct missing pre-save drafts, old display names or unrecorded reasons. Generated section history shows metadata. Chat and website bodies are excluded. Evidence verification is a founder assessment. Historical recall uses supported question patterns. Extraction validation cannot ensure a model understood the business, and invalid responses require manual preview. The explorer uses dependency and consistency rules. It has a 40-alternative limit per venture and unsaved scenarios are transient. The responsive and browser checks are not a comprehensive assistive-technology audit. No Phase 4 simulations or later work was started.

## Phase 3B · Recovery and verification checkpoint · 20 December 2026

Development paused. No new features or Phase 4A work. Before testing, Git reported 27 unstaged modifications, 93 untracked files and a clean index on competition/startup-copilot at `802e32ce5300a87ca232334c2ac8c87dccbd2e97`.

### Local recovery

- Snapshot folder is `%USERPROFILE%\StartupCopilot-GENESIS-Phase3B-Backup\20261220-105759`. The 180 working files matched their source bytes. This includes 87 tracked files, 93 untracked project files, the original ledger and the tracked dist/index.html. Private environment files, dependencies, build caches, personal databases and local Git configuration were excluded.
- `git/base.tar` stores the base tree. The binary-capable working patch applied in a separate copy and reproduced the tracked changes with line endings normalized. Original working bytes remain in `source`. The backup records the commit, status, untracked paths and restoration instructions. Run `node verify.cjs` in the snapshot directory. All 187 file digests passed twice. The SHA-256 of SHA256.json is `dd4778600bff0a1dcc35cf20d96b26f802eb19a8d8df5b3bd0b3c25c9693fe73`.
- Read RESTORE.md and recover into an empty directory or a separate clean checkout. Do not apply the patch over the complete source copy. This checkpoint entry postdates the snapshot.

### Verification results

| Single run | Result |
| --- | --- |
| Node 25.0.0 | 133/133 passed in 7.47 s |
| Chrome | 36/36 results including parent tests passed in 80.02 s |
| TypeScript and ESLint | Both passed |
| Vite production build | Passed in 5.60 s, 307.67 kB main JS |
| Graph with 2,556 nodes and 5,256 edges | Projection 32.10 ms and traversal 4.72 ms |

All eight generated sections were exercised with test providers including persistence and isolation. The Chrome suite covered venture lifecycle, brief and knowledge, component editing, uploads and crop position, undo/redo, recovery, independent exports, industry designs and simulated journeys, evidence and planning workflows, graph, history, memory, interview, alternatives, approvals and mobile layouts. The supplemental development walkthrough covered 22 views including Consistency, Market Research, Financial Engine, Digital Twin and Execution Center. Desktop and mobile checks are targeted. See the Phase 2.5 and 3B limits above.

The normal Ollama 0.30.6 listener was online with zero visible models. A temporary loopback-only process loaded the existing qwen3:4b files for one application interview request against fictional in-memory data. HTTP 200 in 29.22 seconds returned both customer and partner quotes. That listener was stopped. No model downloads, reinstallation, operating-system changes or personal venture access. No live generation sweep was performed.

At final handoff the normal listener had become unavailable. The app reported offline and port 11434 refused the inventory request. The cause was not established. The separate verification listener was already closed. Vite and Fastify remained healthy.

The development console showed a 404 for /favicon.ico. Three localStorage exceptions were caused by the screenshot harness injecting state into restricted frames. Rechecking the editor with origin-scoped storage left only the favicon request. No application exception or broken control surfaced in those checks.

### Manual review and reopening

The review folder is `%USERPROFILE%\StartupCopilot-Phase3B-Review-20261220-105759`. Open Review.html for 119 verified Chrome captures, including four comparisons with a temporary development preview of the archived original source. See Feature-inventory.md for the feature matrix, known limits, roadmap, logs and terminal instructions.

The normal npm dev and dev:api scripts were left running at http://127.0.0.1:5173/startup-copilot/ and loopback port 8787. Only the API process tree uses the review folder's sandbox profile. Manage ventures contains fictional Vijayawada food delivery and Pune pottery examples. After both servers stop, use `Start-Review.ps1` from the review folder to reopen the same isolated store. Avoid starting a second API against the default personal profile.

## Phase 3B · Public Demo release

The authorized release adds a static GitHub Pages build at the existing /startup-copilot/ subpath. Full Local Mode continues to use Fastify, the local SQLite file and optional Ollama. Both modes share migrations, venture records, approvals, source versioning, financial calculations, decision history and the component renderer. The public build uses a browser-only SQLite WebAssembly engine backed by IndexedDB with two fictional examples, manual creation, labeled sample responses and an explicit reset. Clearing the site's storage can remove work. No personal database, provider credentials or installed model is needed for the demo.

TypeScript, ESLint, 133 automated tests, both production builds and 36 Full Local Chrome results passed. A timing issue in the booking test required waiting for the new preview document before clicking its navigation. The additional static Chrome test blocked external and API requests, generated eight sample sections, promoted an alternative, checked the history view, exported a site, read a saved decision, reloaded a manual venture and reset only demo storage. The release workflow publishes only build-pages from main after verification. For the deployment result and published SHA, use the [Pages workflow history](https://github.com/Adithya17-star/startup-copilot/actions/workflows/deploy.yml).

The earlier recovery backup remains separate and unchanged. No advanced financial intelligence work was added.

## Continue from this checkout
1. Run `git status -sb` and inspect tracked and untracked changes. Do not reset. Use installed Node 25.0.0. Run `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test`, `npm.cmd run build`, `npm.cmd run test:browser` and `git diff --check`. The browser suite needs Chrome and the current build. Set GENESIS_SHOTS to a separate writable directory to capture fixture screenshots. Avoid npm start and dev:api during tests because they target the user's database.
2. For focused Phase 3A checks use `node --test tests/brain.test.mjs`, then after building use `node --test tests/brain.browser.mjs`. The latter creates a temporary fictional store and closes it before reopening. The PNGs use GENESIS_SHOTS. Keep the knowledge list, v1 project reader, locked edits, CSP, version guards, model abstraction and public-copy privacy boundary intact.
3. For focused Phase 3B verification run `node --test tests/time-machine.test.mjs` and, after building, `node --test tests/history.browser.mjs`. Use fictional data only. Keep the read-only history boundary, source versions, approval and revision checks intact.
4. Phase 3B is the stopping point. Review the limitations above before accepting a new scope. Never test migrations on a personal database. Do not change Ollama preferences, install models, commit, push or deploy without permission.
