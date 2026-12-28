# TransChat（传书）

> 新一代智能即时通讯平台，融合真人社交与 AI Agent，开启通讯新纪元。

TransChat 是一个现代化的即时通讯（IM）前端应用，在传统真人社交的基础上，深度集成 **AI 助手、AI 智能体（Agent）、数字人（Digital Human）与知识库** 等能力，提供统一的社交与智能交互体验。

## 技术栈

| 类别 | 技术 |
| --- | --- |
| 工程 | npm workspaces monorepo（`apps/*` 部署端 + `packages/*` 共享域代码） |
| 框架 | React 19 + TypeScript 5.8 |
| 构建 | Vite 6 + `@vitejs/plugin-react` |
| 样式 | Tailwind CSS v4（`@tailwindcss/vite`） |
| 动画 | motion（framer-motion） |
| 图标 | lucide-react |
| 语言 | 简体中文 UI |

> 前端运行时依赖为 React / motion / lucide-react / three（虚拟世界 3D，经 lazy 分包）与本仓 `@transchat/*` 工作区包；`@google/genai`（M2 GeminiProvider）与后端依赖（M4）届时再随对应包安装。

## 功能特性

### 🔐 登录 / 注册（AuthPage）
- 手机号 / 邮箱 / 扫码三种登录方式，支持注册切换
- 第三方登录入口，纯前端模拟校验

### 💬 消息中心（ChatPage）
- 会话列表支持 **6 种筛选 Tab**：全部 / 真人 / AI 助手 / 智能体 / 数字人 / 群组
- 5 类会话实体：`person` / `ai` / `agent` / `group` / `digital-human`，各自有独立头像角标与状态展示
- 聊天气泡流、AI 打字机动画
- 侧栏宽度可拖拽调整；移动端列表 / 详情双栏切换
- 会话搜索、未读计数、在线状态

### 👥 通讯录（ContactsPage）
- 快捷入口：新的申请 / 群组 / 常用联系人 / 附近的人
- 联系人列表展示

### 🧭 社交圈（DiscoveryPage）
- 特别推荐用户、动态信息流（点赞 / 评论交互）
- 用户主页、附近的人

### 🌐 虚拟世界（WorldPage）
- 两段式导航：世界地图选点 → 进入同区域 3D 物理空间
- 基于真实地理坐标（haversine 距离），覆盖多城市 vibe 主题空间（office / campus / community / coworking / landmark / travel）
- three.js 实时 3D 场景：拖拽旋转、滚轮缩放、点击场景中的人互动
- 在场居民名单、打招呼 / 加好友、位置共享与可见半径隐私说明
- 入口在智能中心「虚拟世界」Tab（three.js 经 lazy 分包，不占主 bundle）

### ✨ 智能中心（IntelligenceHub）
- **AI 助手**：我的助手（私有化）/ 推荐助手社区，支持订阅与贡献，可挂载知识库，标注底层模型（Gemini / GPT-4o / Claude 等）
- **自动化智能体**：运行状态监控（运行中 / 空闲 / 离线）、任务进度与实时日志、算力与资产面板
- **技能仓库**：全网搜索、Python 执行、SQL 查询、PDF 处理、图像生成、API 调用等可插拔技能
- **数字人**：虚拟主播 / 业务专家 / 情感陪伴三大类（复用 `DigitalHumanPage`）

### ⚙️ 个人设置（SettingsPage）
- 个人资料、AI 模型与 API 密钥配置、隐私与安全、退出登录

### 📱 响应式设计
- 断点 **1024px**：桌面端左侧图标导航栏（带动画高亮指示条），移动端底部标签栏
- 页面切换带 AnimatePresence 过渡动画

## 快速开始

### 环境要求

- Node.js 20+（根 `package.json` 的 `engines` 约束）
- 包管理器：npm

### 安装依赖

```bash
npm install
```

依赖会安装到根 `node_modules`（npm workspaces 提升），首次安装后无需在每个子包重复安装。

### 本地开发

```bash
npm run dev
```

默认启动于 `http://localhost:3000`（`--host=0.0.0.0`）。

### 构建与预览

```bash
npm run build
npm run preview
```

### 类型检查与清理

```bash
npm run lint    # 逐个 workspace 执行 tsc --noEmit 类型检查
npm run clean   # 删除各 workspace 的 dist/ 与根 node_modules
```

> `lint` 脚本实际执行 `npm run lint --workspaces --if-present`，在每个 workspace 内跑 `tsc --noEmit`，是项目唯一的静态检查；当前无测试套件。

## 环境变量

复制 `apps/web/.env.example` 中的变量，在同目录创建 `.env` 进行配置：

| 变量 | 说明 |
| --- | --- |
| `GEMINI_API_KEY` | Gemini AI API 调用所需的密钥（运行时由 AI Studio 从用户密钥注入） |
| `APP_URL` | 应用托管地址，用于自引用链接、OAuth 回调与 API 端点 |

- `GEMINI_API_KEY` 通过 `apps/web/vite.config.ts` 的 `define` 注入为 `process.env.GEMINI_API_KEY`，供后续 AI 调用使用；`.env` 放在 `apps/web/` 下（vite 以其目录为 cwd 加载）
- `.env` 文件已被 `.gitignore` 忽略，请勿提交真实密钥

## 项目结构

采用 **npm workspaces monorepo**，共享域代码与可部署端分离，便于后续接入桌面端、小程序端等多端部署：

```
transchat/
├── apps/
│   └── web/                  # Web 端（Vite SPA）
│       ├── index.html        # HTML 入口
│       ├── vite.config.ts    # Vite 配置（React + Tailwind 插件、GEMINI_API_KEY 注入）
│       └── src/
│           ├── main.tsx      # React 入口（StrictMode）
│           ├── App.tsx       # 应用外壳：认证路由 + 侧边栏/底部导航 + AnimatePresence 视图切换
│           ├── index.css     # Tailwind 主题与全局样式（自定义色板、渐变工具类）
│           ├── features/hub/ # 智能中心（从 826 行单文件拆出：index.tsx 外壳 + AssistantView / AgentView / components/TaskMonitor）
│           └── pages/        # 视图层薄壳
│               ├── AuthPage.tsx         # 登录 / 注册（手机号 / 邮箱 / 扫码）
│               ├── ChatPage.tsx         # 消息中心（会话列表 + 聊天线程）
│               ├── ContactsPage.tsx     # 通讯录
│               ├── DiscoveryPage.tsx    # 社交圈（推荐用户 / 动态流 / 用户主页）
│               ├── DigitalHumanPage.tsx # 数字人列表（被 IntelligenceHub 内嵌复用）
│               ├── WorldPage.tsx        # 虚拟世界入口（地图选点 + 在场居民）
│               ├── WorldMap.tsx         # 地图示意投影 + 附近空间检索（haversine）
│               ├── WorldScene.tsx       # three.js 3D 物理空间（lazy 分包）
│               └── SettingsPage.tsx     # 个人设置
├── packages/
│   ├── types/                # @transchat/types —— 实体类型唯一来源（按域拆分，含 world 虚拟世界域）
│   ├── data/                 # @transchat/data —— 全部 MOCK_* 数据（M4 切真实 API 时只换这层，含 MOCK_WORLD_AREAS）
│   ├── services/             # @transchat/services —— AIProvider 接口 + MockProvider（M2 接 Gemini）
│   └── store/                # @transchat/store —— 全局状态占位（切片注册表 + localStorage 键约定，M1-2 引入 Zustand）
├── tsconfig.base.json        # 共享 TS 编译选项（各包 tsconfig 继承）
├── metadata.json             # 应用元数据（帧权限：camera / microphone）
├── docs/                     # ROADMAP.md（迭代计划）、trans-agent-proposal.md（Trans 智能体方案）
└── package.json              # workspaces 声明与根 scripts（dev / build / preview 转发到 apps/web；lint / clean 遍历全部 workspace）
```

**新增一个部署端**：在 `apps/` 下新建 workspace（如 `apps/desktop`），依赖 `@transchat/types` / `@transchat/data` / `@transchat/store` / `@transchat/services`，即可复用全部领域代码；共享包以 TS 源码形式被引用（`main: src/index.ts`），由各端的打包器统一编译，无需逐包构建。

## 设计系统

全局样式定义在 `apps/web/src/index.css` 中，自定义 Tailwind 主题变量包括：

- 主色 `--color-primary: #1a73e8`（蓝）
- 强调色 `--color-accent: #7c3aed`（紫）
- 表面色 `--color-surface`、文本色 `--color-text-main / --color-text-muted`、边框色 `--color-border-base`
- 蓝紫渐变辅助类：`gradient-editorial`、`ai-gradient-bg` 等
- AI 相关元素使用专属渐变样式，与真人社交元素形成视觉区分

## 开发说明

- 当前版本为 **纯前端 Mock 实现**：会话、联系人、用户、数字人、AI 助手与智能体等数据统一放在 `packages/data/src/`，尚未接入真实后端 API
- 视图切换基于组件内部 `ViewMode` 状态而非路由，刷新页面会回到默认视图（登录态也会重置）
- `apps/web/vite.config.ts` 支持 `DISABLE_HMR=true` 环境变量关闭热更新（AI Studio 场景使用）

## Roadmap

完整的迭代计划（范围、验收标准、依赖、风险与待决策事项）见 [docs/ROADMAP.md](docs/ROADMAP.md)。下面是里程碑总览，状态与该文档保持同步：

- [ ] **M0 工程基线** — 开启 TS strict、引入 ESLint / Prettier 与 CI、字体与头像资源本地化
- [ ] **M1 数据层与路由** — ~~抽离 `MOCK_*` 数据到统一状态管理~~（已随 monorepo 重组完成：`@transchat/types` + `@transchat/data`）；待做：zustand 状态切片、前端路由（刷新保持状态与深链接）、Vitest 测试基线
- [ ] **M2 真实 AI 对话** — 接入真实 Gemini API，让 AI 助手可实际对话（流式输出、会话持久化、密钥安全策略）；`AIProvider` / `MockProvider` 已随重组落地，`GeminiProvider` 待接入
- [ ] **M3 Trans 智能体** — 目标驱动执行、Sentinel 审批流、身份与记忆、后台运行（方案见 [docs/trans-agent-proposal.md](docs/trans-agent-proposal.md)）；~~拆分 IntelligenceHub 单文件~~（已随重组完成：`apps/web/src/features/hub/`）
- [ ] **M4 后端与真人消息** — 搭建后端服务（Node / Express + WebSocket 实时消息）、AI 服务端代理
- [ ] **M5 知识库与数字人** — 知识库上传与 RAG 检索、数字人语音交互
- [ ] **M6 上线准备** — 安全与合规、可观测性与 E2E、性能与部署
- [ ] **M7 虚拟世界** — 基于地理区域的虚拟社交空间（地图选点 → 同区域 3D 空间 → 打招呼 / 加好友）；~~地图 + three.js 3D 空间原型~~（已随 `470fa79` 完成：`WorldPage` / `WorldMap` / `WorldScene`）；待做：地图与空间真实化、位置上报与在场状态、同区域社交打通
