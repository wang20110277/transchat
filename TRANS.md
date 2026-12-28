# TRANS.md

## Project Overview

TransChat (传书) is a next-generation instant-messaging frontend that blends human social networking with AI agents, digital humans, and knowledge bases. It is an npm-workspaces monorepo: shared domain code lives in `packages/*` and each deployable target is an app under `apps/*`. The web app is a React 19 + TypeScript + Vite + Tailwind CSS v4 single-page app with a Chinese-language, editorial (light) aesthetic. The current build is a pure frontend mock — all chats, contacts, users, and AI entities are hard-coded `MOCK_*` data with no real backend API.

## Commands

Run from the repo root (they delegate to `apps/web`):

```bash
npm install          # install all workspace dependencies
npm run dev          # start web dev server on http://localhost:3000 (--host=0.0.0.0)
npm run build        # production build of the web app (vite build)
npm run preview      # preview the production build
npm run lint         # TypeScript typecheck (tsc --noEmit) in every workspace
npm run clean        # remove dist/ in all workspaces + root node_modules
```

There is no test suite. `lint` is the only static check and is typecheck-only.

## Monorepo Layout

```
transchat/
├─ apps/
│  └─ web/               # Web 端（Vite SPA）：页面、应用外壳、样式
├─ packages/
│  ├─ types/             # @transchat/types —— 实体类型唯一来源
│  ├─ data/              # @transchat/data —— 全部 MOCK_* 数据（M4 换真实 API 只动这层）
│  ├─ services/          # @transchat/services —— AIProvider 接口 + MockProvider
│  └─ store/             # @transchat/store —— 全局状态占位（M1-2 引入 Zustand 切片）
├─ tsconfig.base.json    # 共享 TS 编译选项（各 tsconfig 继承）
└─ package.json          # workspaces 声明与根 scripts
```

**Adding another target** (desktop, mini-program, mobile): create `apps/<name>/` with its own `package.json` (workspace name `@transchat/<name>`) and tsconfig extending `../../tsconfig.base.json`, add `@transchat/types` / `@transchat/data` / `@transchat/store` / `@transchat/services` to its dependencies, then add a root script like `"dev:<name>": "npm run dev -w apps/<name>"`. Shared packages are consumed as raw TS sources (`main: src/index.ts`) — bundlers (Vite/Tamper/Electron) compile them together with the app; no build step per package.

## Architecture

### apps/web

- `src/main.tsx` — React entry, mounts `<App/>` into `#root` under `StrictMode`.
- `src/App.tsx` — app shell: auth gating (`isAuthenticated`), view routing via `ViewMode`, responsive nav (desktop left icon rail / mobile bottom tab bar), and page transitions via `AnimatePresence`.
- `src/index.css` — Tailwind v4 theme tokens (`--color-primary`, `--color-accent`, `--color-surface`, text/border colors) and shared gradient utilities (`gradient-editorial`, `ai-gradient-*`).
- `src/features/hub/` — Intelligence Hub, split from the former 826-line single file: `index.tsx` (shell + create modal + skill repo drawer), `AssistantView.tsx`, `AgentView.tsx`, `components/TaskMonitor.tsx` (shared task/asset/metric widgets).
- `src/pages/` — one thin view component per page:
  - `AuthPage.tsx` — login/register (phone/email/QR).
  - `ChatPage.tsx` — chat list + thread, resizable sidebar, AI typing animation.
  - `ContactsPage.tsx` — contacts and shortcuts.
  - `DiscoveryPage.tsx` — social feed, recommended users, user profile.
  - `DigitalHumanPage.tsx` — digital human cards (also reused by the hub).
  - `SettingsPage.tsx` — profile + settings + logout.
- `vite.config.ts` wires React + Tailwind plugins and injects `process.env.GEMINI_API_KEY`.

### packages

- `packages/types/src/` — entity types split by domain (`app`, `user`, `chat`, `contact`, `ai`, `agent`, `digital-human`, `social`); re-exported from `index.ts`. Imported as `@transchat/types`.
- `packages/data/src/` — all `MOCK_*` constants (`chats`, `contacts`, `social`, `hub`, `digitalHumans`, `currentUser`); re-exported from `index.ts`. Imported as `@transchat/data`. Swapped for a real API layer in M4.
- `packages/services/src/` — `AIProvider` interface (`streamChat`) plus `MockProvider`; `GeminiProvider` lands in M2.
- `packages/store/src/` — global state placeholder (Zustand slices arrive in M1-2).

## Conventions

- **Workspace boundaries**: apps never reach into another app's or a package's file paths — cross-boundary imports use the `@transchat/*` package names only. In-app imports are relative (`./`, `../../`). The old root-level `@/src/...` alias is gone; `apps/web` keeps no path alias.
- **Components**: function components with PascalCase; page files export a single default component. Small helper components live in the same file (`SidebarNavItem`, `PlusMenuItem`, `SettingsItem`, `TaskDetailStep`, etc.).
- **Styling**: Tailwind utility classes with the custom theme tokens; brand colors blue `#1a73e8` / purple `#7c3aed`. Chinese labels in UI copy.
- **Data**: all mock data lives in `packages/data/src/` (one file per domain, re-exported from `index.ts`). Do not add new `MOCK_*` constants inside page or app files.
- **Types**: entity types live in `packages/types/src/` (one file per domain); code imports `@transchat/types` rather than redeclaring. Icon props typed as `any`.
- **Icons**: `lucide-react`; passed as `icon: Icon` and rendered `<Icon size={n}/>`.
- **Commits**: Conventional Commits (e.g. `feat: initialize TransChat project`).
