<div align="center">

# ⚡ Startup Copilot

### Local venture workspaces and optional Ollama

[![Built With](https://img.shields.io/badge/Built%20With-React%20%2B%20TypeScript-14B8A6?style=for-the-badge)](https://react.dev/)
[![License](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge)](LICENSE)

</div>

---

## 🧠 What is Startup Copilot?

Enter an idea, open the worksheet and use Edit Idea to return to your draft. The eight tabs cover pitch, market, product, roadmap, technology, finance, go-to-market and an HTML landing page. The worksheet works without a model. Open a blueprint, check the Local AI panel, select an installed model and explicitly generate one tab or all eight. The Financial Engine calculates scenarios separately. Research uses founder-supplied evidence. Review and edit the Business brief before generation. The downloaded draft uses the offering and location. Review it before sharing.

See [Installation](docs/install.md), [Architecture](docs/architecture.md) and [Verification](docs/verification.md). Open a saved venture and scroll the workspace rail or search for Creation Studio, Evidence, Consistency, Financial Engine, Market Research, AI Cofounder, Digital Twin or Execution Center.

## Saved ventures

Run the local API even when using worksheets without Ollama. Open **Manage ventures** on the Studio venture panel, or use search or Ctrl/Cmd+K. Choose **New venture** to start a separate project, even with the same idea. Opening a new idea saves it immediately. Changing the original idea creates a separate venture. Use **Apply brief** to persist edits. The browser remembers the last active venture ID per origin and model preferences.

Search by display name in Active or Archived. Renaming overrides the displayed name independently of the business brief. The latest run status describes one generation attempt. Switching is disabled during generation. Archive retains history and closes the current venture if selected. Restore returns it to Active. Permanent deletion is available only from Archived and requires typing DELETE. This removes the venture, all brief revisions and all runs from the local database. Independent backups and exported files are unaffected.

## Business Knowledge

Open **Business Knowledge** in the workspace to review founder information, pending proposals, confirmed decisions and unresolved questions. Edit a topic to see which modules use it. Clear the value to mark it unknown. Changes to shared brief fields appear in both views. Save or cancel an open edit before changing the other view.

Only eligible proposals can become founder decisions through confirmation. Customer needs and pricing experiments require independent review. Record findings directly in the relevant field. Confirming a planned capability still leaves it planned. The app does not verify customer demand, credentials or product availability.

Schema version 4 adds workspace history and generation provenance. Version 3 backfills venture-scoped knowledge snapshots from historical briefs. Earlier AI runs retain their original results with an untracked knowledge revision. New runs record the shared revision and cannot publish results against a superseded revision. The first server startup applies migrations transactionally. Back up your database before upgrading.

The local server owns one SQLite file at `~/.startup-copilot/ventures.sqlite`. Stop the server before copying the entire folder for backup. Only one server can own the file at a time. If startup fails, check permissions, locks and version compatibility. Preserve the original file and journals. The database is local and unencrypted. Anyone with access to the local account or API can read ventures. Keep secrets out of ideas and briefs.

The server appends brief revisions and generation attempts. The latest successful result remains available when a later attempt fails. Earlier drafts are marked after a brief change. A server restart marks unfinished attempts interrupted without retrying. A refreshed browser opens the Studio and can reopen the latest saved results.

- GET and POST `/api/ventures` list summaries and create a venture from an idea.
- POST `/api/ventures/:id/manage` accepts the latest updatedAt and action (rename with name, archive, restore, or delete with matching confirmId). A concurrent change or running generation returns HTTP 409.
- GET `/api/ventures/:id` loads the current brief, latest successful results and latest activity per module.
- GET `/api/ventures/:id/knowledge` returns the current revision, facts and proposals. Append a revision number to retrieve the corresponding historical facts.
- POST `/api/ventures/:id/knowledge` requires the current revision and either a field edit (set or confirm with key and value) or a proposal review (accept or reject with proposalId).
- POST `/api/ventures/:id/brief` accepts the expected revision and complete fields.
- POST `/api/generate/:section` with id (request ID), ventureId, revision and settings runs validation and saves one module atomically. The Studio submits all eight sequentially. Legacy idea-based calls remain stateless.
- GET `/api/ventures/:id/results/:section` reads a module. Clients cannot upload arbitrary generated output. A stale revision returns HTTP 409.

## 🖥️ Tech Stack

- **Frontend** — React 18 + TypeScript
- **Build Tool** — Vite 6
- **Styling** — Custom CSS and inline styles
- **Deployment** — Disabled during stabilization
- **Architecture** — Fastify 5 handles local HTTP routing and request limits. The development dependency @types/node supplies runtime types. Node runs TypeScript directly.

---

## 🚀 Getting Started

### Prerequisites
- Node.js 24.12+ for native TypeScript execution
- npm

### Run Locally

```bash
git clone https://github.com/Adithya17-star/startup-copilot.git
cd startup-copilot
npm ci
npm run dev:api
```

In a second terminal run npm run dev. Open http://127.0.0.1:5173/startup-copilot/ (the Vite proxy forwards /api/ to Fastify). Stop both with Ctrl+C.

### Build for Production

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm start
```

Open http://127.0.0.1:8787/startup-copilot/ after stopping the development API. Both use the same local port. Ctrl+C stops the server and cancels active work. See [local API contracts and modes](LOCAL_AI.md).

---

## 📁 Project Structure

```text
startup-copilot/
├── server/
├── src/
│   ├── components/
│   │   ├── LocalAI.tsx
│   │   ├── Hero.tsx
│   │   ├── Loading.tsx
│   │   ├── Output.tsx
│   │   ├── ui.tsx
│   │   └── panels/
│   │       ├── PitchPanel.tsx
│   │       ├── MarketPanel.tsx
│   │       ├── ProductPanel.tsx
│   │       ├── RoadmapPanel.tsx
│   │       ├── TechPanel.tsx
│   │       ├── FinancePanel.tsx
│   │       ├── GTMPanel.tsx
│   │       └── WebsitePanel.tsx
│   ├── lib/
│   │   ├── api.ts
│   │   ├── local.ts
│   │   ├── download.ts
│   │   └── response.ts
│   ├── types/
│   │   └── index.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── index.html
├── vite.config.ts
└── tsconfig.json
```

---

## Release hold and owner actions

No provider configuration is required. Vite skips environment files and builds into build-local/. The checks-only workflow has no publishing step. Keep the legacy dist/ tree out of previews and releases. Use npm start after a fresh build. Vite preview alone serves only the static worksheet.

Treat any key used by previous client builds as potentially public. The account owner should revoke it at Groq, review usage and remove stale local and Actions configuration. Do not put a replacement in frontend configuration. Check for earlier Pages deployments, unpublish obsolete versions and remove old artifacts and cached copies where possible. Review tracked distribution files and repository history with the owner before any cleanup. Revocation is still necessary even if copies are removed. No history rewrite or remote cleanup is part of this change.

The response parser accepts structured plan JSON for future integration tests. It discards unknown fields including HTML. The worksheet runs without a model and renders its own escaped page.

---

## 🤝 Contributing

Contributions are welcome! Feel free to open an issue or submit a pull request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m "Add amazing feature"`)
4. Push to the branch (`git push origin main`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

Made with ❤️ by [Adithya17-star](https://github.com/Adithya17-star)

</div>
