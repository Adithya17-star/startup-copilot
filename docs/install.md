# Installation

For a browser-only trial, [open the Public Demo](https://adithya17-star.github.io/startup-copilot/). Use fictional information. No installation is required. To preview locally, run npm ci, npm run build:pages and npm run preview -- --outDir build-pages.

## Full Local Mode

1. Stop any existing Startup Copilot server. Copy the entire ~/.startup-copilot directory, including SQLite sidecars, to a private backup. Test upgrades against a separate OS account if needed. The new database schema cannot be opened with older builds.
2. Clone the repository or extract the source ZIP into a new directory. Use Node with native TypeScript stripping and node:sqlite. The verified toolchain used Node 25.0.0. Use npm with the included lockfile. Dependency installation needs registry access or a populated npm cache.
3. From the extracted directory run the following commands. On Windows PowerShell use npm.cmd if script execution is restricted.

```sh
npm ci
npm run build
npm start
```

4. Open http://127.0.0.1:8787/startup-copilot/ in a current browser. The server creates or migrates ~/.startup-copilot/ventures.sqlite on startup. Run only one server. Never expose the port through forwarding or a public proxy.
5. For AI tools start the local Ollama service on 127.0.0.1 port 11434. Select an already installed schema-capable model such as qwen3:4b in Local AI settings. Start with Quick on a constrained CPU. No model is included or downloaded. Without a model, worksheets, records, simulations and manual project editing still work.
6. Open a venture, record an observation in Evidence and approve only reviewed decisions. Save a Financial Engine scenario before using Digital Twin stress controls. Use Creation Studio to edit a project, save a version and export its source. Extract the whole archive including the studio assets and open index.html. Interactive states reset on navigation between exported pages.

Run npm run typecheck, npm run lint, npm test, npm run build and npm run test:browser for verification. The browser suite requires installed Chrome. Automated tests use isolated databases and provider fixtures. For development run npm run dev:api and npm run dev in separate terminals. Both normal development and production servers use the personal database.

If migration fails, preserve the original files and stop all servers. Inspect access, locks, file ownership and schema compatibility before recovery. To roll back, use a complete pre-upgrade backup with the matching older source in a separate directory or account. Keep a copy of newer work before restoring.
