<div align="center">

# ⚡ Startup Copilot

### Local worksheet and optional Ollama · Phase 1D

[![Built With](https://img.shields.io/badge/Built%20With-React%20%2B%20TypeScript-14B8A6?style=for-the-badge)](https://react.dev/)
[![License](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge)](LICENSE)

</div>

---

## 🧠 What is Startup Copilot?

Enter an idea, open the worksheet and use Edit Idea to return to your draft. The eight tabs cover pitch, market, product, roadmap, technology, finance, go-to-market and an HTML landing page. The worksheet works without a model. Open a blueprint, check the Local AI panel, select an installed model and explicitly generate one tab or all eight. The app performs no online research, scoring or financial calculations. Refreshing clears the blueprint. Review and edit the Business brief before generation. The downloaded draft uses the offering and location. Review it before sharing.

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