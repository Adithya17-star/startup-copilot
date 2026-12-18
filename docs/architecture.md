# Local venture workspaces

## Runtime and storage

React shares the existing founder studio, venture selection, model settings and lifecycle navigation. Workspaces.tsx renders venture-specific records through the shared field definitions and validation in src/lib/work.ts. FinancialLab and Creation encapsulate live calculations and project editing. The browser keeps editor drafts in memory. Only submitted records survive a reload. Preferences and the active venture pointer retain their existing local storage behavior.

Fastify listens on IPv4 loopback with host, origin, content-type and request-size checks. The server owns SQLite. Migration 4 adds runs.workVersion and the STRICT work table. Its primary key is (venture, version). Each write appends a record revision with a stable logical ID, kind, knowledge revision, timestamp, optional model and validated JSON. Foreign keys bind entries to the owning venture and knowledge snapshot. The history index covers venture, ID and descending version. Deleting a venture cascades through its history. Archiving preserves it.

- GET /api/ventures/:id includes the latest version of each workspace record.
- GET /api/ventures/:id/work/:record reads that venture's revision history for one record.
- POST /api/ventures/:id/work takes revision, version, kind, data and an optional record ID. Snapshots are derived by the server. Chat and research records can only be written through inference.
- POST /api/ventures/:id/assist takes a request UUID, revision, version, tool, question and settings. Creation accepts layout and optionally a project ID.
- POST /api/ventures/:id/knowledge supports founder confirmation linked to an evidence ID and version.

Transactions verify current knowledge and workspace versions. Concurrent edits invalidate old writes even if unrelated. Refresh or reopen before retrying. Generation never holds the database transaction while waiting for Ollama. Only one model task runs at once. Ordinary workspace writes use no model. The CPU profile retains bounded context, fixed section limits, deterministic decoding and thinking disabled on supported thinking models.

## Intelligence boundary

The server calls local Ollama through the existing provider. Native schemas constrain creation, research and cofounder replies. The parser checks the entire JSON response, exact keys, lengths, selected content rules and supplied citation IDs. Creation accepts design briefs up to 4,000 UTF-16 code units. It reserves the website output allowance and uses context up to the smaller of the model window and 8,192 tokens, with a conservative UTF-8 byte estimate. A draft with semantic violations gets at most one constrained repair for the affected fields under the same deadline. Both attempts use the website budget. Only a fully revalidated version is saved. Truncated or malformed JSON fails closed. Conversations and source synthesis use the product budget. Older turns and optional context can be removed for space. Very large prompts can still hit the context guard. At most three earlier conversation turns and four current observations enter assistant context. Internal blueprint sections can receive up to two relevant unexpired observations. Public website prompts and Creation exclude raw evidence notes. Review knowledge and public copy for private content before exporting.

Evidence includes interviews, experiments, source links, limitations, review dates and manually assessed quality. Assumptions link supporting and contrary evidence. A founder can review a source and explicitly confirm a decision. Changing or expiring a source raises a consistency finding. AI cannot apply decisions or execute tasks autonomously. A proposed action opens an editable task for approval. Findings combine saved draft comparisons, semantic patterns, knowledge freshness, cash and dependency rules. Review notes preserve the founder's judgment.

## Calculations and outputs

The Financial Engine uses integer paise, per-unit fee rounding, bounded monthly growth and a one-to-sixty-month horizon. Commission applies to order value. Retail and service recognize unit prices. Subscription retains prior served subscribers after rounded churn and adds new demand. Capacity caps served units. Net unit contribution is earned revenue less processing and variable costs. Operating break-even rounds fixed costs divided by positive contribution upward. Runway counts months before the first negative closing balance, including a possible setup shortfall. Funding gap uses the minimum balance. The model assumes immediate settlement and excludes tax, credit, financing and depreciation.

Digital Twin combines actuals, dated snapshots, task status, decisions and risks. Stress sliders recalculate demand, price, capacity and variable costs with operating profit and cash impact. Market sizing applies annual spend to potential buyers, then reach and capture shares in sequence. Price ranges group identical units. Execution uses a milestone label per task, one prerequisite per task, circularity checks, deadlines, outcomes and explicit movement between Kanban columns.

Creation accepts structured copy and renders escaped text through fixed website, catalog, booking or task-board components. User-selected styles and color are constrained. Preview runs only bundled interaction code in a sandboxed opaque-origin iframe with restrictive CSP. The source ZIP contains four self-contained HTML files with inline CSS and JS. Undo/redo is session-local and bounded to 100 states. Saved versions can be loaded and saved as new revisions. There is no arbitrary model-generated code execution, payment processing, server deployment or live order submission.
