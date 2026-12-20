# 🎨 Client Application (`App.client`)

> Modern React 19 Single Page Application (SPA) built with Vite, TypeScript, Tailwind CSS, Zustand, and react-i18next.

---

## 🌟 Architecture Overview

The frontend is structured using a **Feature-First Architecture** inside `src/`:

```text
App.client/src/
├── api/             # Axios interceptor, global error handling, and API client configuration
├── assets/          # Static icons, svgs, and fonts
├── components/      # Shared cross-cutting components (Layout, Navbar, Footer, Guards)
├── constants/       # Global constants, navigation links, and content schemas
├── features/        # Self-contained domain modules
│   ├── authentication/  # Auth store, JWT handling, login/register forms
│   ├── catalog/         # Catalog API, store, search bar, and item interfaces
│   ├── media/           # Media backoffice service and telemetry
│   ├── notifications/   # Real-time SignalR notifications and store
│   ├── settings/        # System configuration and site settings
│   ├── users/           # User and role administration
│   └── VisitorSubmissions/ # Inquiry and paperwork capture
├── hooks/           # Custom reusable React hooks
├── lib/             # Third-party adapters (i18next, SEO, telemetry)
├── locales/         # Multilingual JSON dictionaries (ar, en, fr)
├── Pages/           # Route views organized by module
├── router/          # AppRouter with secure-by-default route guards
├── stores/          # Cross-cutting UI stores (dialogs, language, debug)
└── types/           # Shared TypeScript contracts and DTO interfaces
```

---

## 🛠️ Scripts & Commands

| Command | Description |
|---|---|
| `npm run dev` | Start Vite development server with HMR |
| `npm run build` | Compile TypeScript (`tsc -b`) and build production bundle |
| `npm run postbuild` | Generate production favicons, webmanifest, sitemap.xml, and robots.txt |
| `npm run preview` | Locally preview the built production distribution |

---

## 🌐 Multilingual & RTL Support
- Supported locales: French (`fr` default), English (`en`), Arabic (`ar` with native `dir="rtl"`).
- Add new translations in `src/locales/*.json`.
