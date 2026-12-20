# Startup Copilot

**Project GENESIS · Phase 3B**

[Open the public demo](https://adithya17-star.github.io/startup-copilot/) · [Install locally](docs/install.md) · [Explore the workspaces](docs/workspaces.md) · [Architecture](docs/architecture.md)

Startup Copilot helps founders turn a business idea into a plan, test its assumptions and keep a record of the decisions behind it. Use the public demo with fictional data or run the full application on your own computer. Neither mode requires a paid API.

## Try a venture

1. Open the [Founder Studio](https://adithya17-star.github.io/startup-copilot/) and choose **Try a sample venture**. Open **BiteRoute** for a food delivery pilot or **Forma** for a clothing store. Choose **Start with an Idea** to write your own brief.
2. Open **Business Knowledge → Open Venture Brain**. Inspect the evidence behind a decision, compare revisions in **Timeline**, or test a shorter launch horizon in **Alternatives**. Promoting selected changes requires approval.
3. Open **Financial Engine** to compare costs, demand and capacity. Use **Digital Twin** to stress-test a saved scenario and **Execution Center** to review blocked work.
4. In **Creation Studio**, open the sample project or select an industry starter. Edit the layout, copy and imagery. Use **Export source ZIP**, extract the entire archive and open `index.html`.

## Choose a runtime

| Capability | Public Demo | Full Local |
| --- | --- | --- |
| Runtime | GitHub Pages in a modern browser | React, Fastify and Node.js on loopback |
| Storage | IndexedDB with SQLite WebAssembly and browser draft storage | Device-local SQLite and browser draft storage |
| Planning | Deterministic worksheets and labeled sample responses | Worksheets plus optional inference with a compatible Ollama model |
| Decision history | Revisions, evidence, memory, comparisons and selective restoration | Same domain rules and revision checks |
| Website editor | Industry starters, visual editing, rule-based changes and independent exports | Also supports optional local model proposals |
| Data lifetime | Clearing site data or resetting the demo removes browser records | Back up the local database directory separately |

Use fictional details on the public site. The demo does not call a model, upload ventures or connect to the local API. Browser storage is tied to the origin and profile, can be cleared or evicted, and is not an encrypted vault. Open **Public demo settings → Reset demo data** to restore the samples. The two modes do not synchronize.

## What you can build

- **Business plan** — Pitch, Market, Product, Roadmap, Technology, Financials, Go-to-market and Landing page. Review proposals before adding them to shared knowledge.
- **Venture Brain** — Explore dependencies, record founder preferences and constraints, compare historical evidence and restore earlier values in a new revision. The Cofounder can look up recorded decisions and flag missing information.
- **Research and operations** — Record interviews, compare competitors, review inconsistencies and turn approved recommendations into research or execution tasks.
- **Web experiences** — Start from 15 industry designs, organize pages and nested components, adjust typography and images, recover drafts and export editable HTML, CSS, JavaScript and assets.

Business projections depend on the assumptions entered. The sample storefronts, bookings, order tracking and messaging flows simulate interactions. They do not process transactions or submit real orders. Inspect exported copy and images before sharing.

## Run Full Local

Use Node.js 24.12+ or 25 with built-in TypeScript support, npm and a current browser. Back up the entire `~/.startup-copilot` directory with the API stopped before upgrading an existing installation.

```sh
git clone https://github.com/Adithya17-star/startup-copilot.git
cd startup-copilot
npm ci
npm run build
npm start
```

Open [the local application](http://127.0.0.1:8787/startup-copilot/). For development, stop the production server, run `npm run dev:api` and `npm run dev` in separate terminals, then open [Vite](http://127.0.0.1:5173/startup-copilot/). Both local entry points use the same private database. Only one API process should own it.

For optional inference, see [Local AI](LOCAL_AI.md). Select an installed model from **Local AI settings**. The application never installs one automatically. Keep credentials out of client configuration. Revoke any provider key previously used in legacy client builds at the provider.

## Verify and publish

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run test:browser
npm run build:pages
npm run test:pages
```

Chrome checks use isolated fictional data. The Pages test runs the static output at the repository subpath, blocks unexpected network calls and exercises browser persistence, revision approval, ZIP export and reset. Preview it manually with `npm run preview -- --outDir build-pages`.

The [release workflow](.github/workflows/deploy.yml) verifies changes and publishes only `build-pages/` from `main`. The Full Local build, database, environment files and legacy distribution are excluded. See the [implementation ledger](docs/GENESIS-IMPLEMENTATION.md) for phase history and limitations.

## License

[MIT](LICENSE) · Created by [Adithya17-star](https://github.com/Adithya17-star).
