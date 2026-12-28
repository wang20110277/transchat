# TransChat 个人 AI 智能体（Trans）功能方案

> 目标：在 TransChat 现有的「智能中心 → 智能体」基础上，验证「个人 AI 智能体 Trans」——用户**交办目标**，智能体**模拟拆解任务、逐步执行、遇到敏感操作先审批、跨页面恢复进度**，而不是一问一答的聊天机器人。
>
> 更新于 2026-12-28：本文描述 M3 的**纯前端交互原型**，不会调用真实工具，也不代表浏览器关闭后仍有任务运行。真实规划、工具执行、服务端后台任务和权限校验见 [ROADMAP](ROADMAP.md) M4-5。

---

## 一、现状盘点

`apps/web/src/features/hub/` 已有能力（原 `IntelligenceHub.tsx` 已拆分）：

- 主 Tab：AI 助手 / 智能体 / 数字人。
- `AgentView`：左侧「存量任务列表」（`MOCK_AGENTS`）+ 右侧详情（工作流卡、`TaskDetailStep` 任务步骤、实时系统日志、关联资产、算力消耗）。
- 技能仓库 `AVAILABLE_SKILLS` + 新建智能体弹窗（可选技能）。
- 但**任务流程是硬编码死数据**（写死 `Q1 营收审计及深度清洗`），没有「下达目标 → 执行」的交互，也没有审批、记忆、后台运行。

Trans 的核心差异点（动作导向 + 后台运行 + 权限审批 + 记忆），正是本方案要补齐的部分。

---

## 二、产品概念映射

| Trans 概念 | TransChat 落地 |
| --- | --- |
| 交办而非问答 | 智能体详情页顶部的「目标输入框」，一句话下达任务 |
| 自动拆解任务 | 智能体生成 `AgentStep[]` 计划，逐步点亮 |
| 后台运行（云端 VM） | M3 仅用全局 store + 定时器模拟，切页不中断、刷新可恢复；真实后台执行属于 M4-5 |
| Sentinel 哨兵审批 | 「待审批」卡片 + 敏感操作弹窗（批准/拒绝） |
| Soul 行为设定 | 智能体「身份」页：行为规则 + 边界 |
| 长期记忆 Memory | 智能体跨任务的记忆列表（用户可遗忘） |
| Connectors 连接器 | 已接入服务列表（Gmail/日历/Spotify…只读/可写） |

---

## 三、数据模型（新增/扩展，沿用现有 `interface` 约定）

```ts
// 智能体扩展字段
interface Agent {
  id: string;
  name: string;
  avatar: string;
  description: string;
  status: 'idle' | 'running' | 'offline';
  skills: string[];
  lastTask: string;
  // 新增
  soul: string;                       // 行为设定（Soul）
  memories: string[];                 // 长期记忆
  connectors: AgentConnector[];       // 已连接服务
}

interface AgentConnector {
  name: string;                       // 如 Gmail、日历
  permission: 'read' | 'write';       // 只读 / 可写
}

// 一次「交办」生成的目标 + 执行计划
interface AgentGoal {
  id: string;
  agentId: string;
  title: string;                      // 用户原始目标原文
  status: 'planning' | 'running' | 'awaiting_approval' | 'paused' | 'done' | 'failed';
  plan: AgentStep[];
  createdAt: number;
  updatedAt: number;
}

interface AgentStep {
  id: string;
  label: string;                      // 步骤描述
  detail?: string;                    // 该步正在做什么（用于日志）
  status: 'pending' | 'active' | 'done' | 'failed' | 'blocked';
  startTime?: string;
  endTime?: string;
  requiresApproval?: boolean;         // 是否触发审批
}

// Sentinel 审批请求
interface ApprovalRequest {
  id: string;
  goalId: string;
  agentId: string;
  action: string;                     // 如「发送邮件」「完成支付」「预订酒店」
  detail: string;                     // 具体动作说明
  riskLevel: 'low' | 'medium' | 'high';
  status: 'pending' | 'approved' | 'rejected';
  createdAt: number;
}
```

---

## 四、交互闭环（核心）

1. **交办**：在智能体详情页顶部目标输入框输入一句话（如「帮我规划一次周末去杭州的两日行程，含交通和酒店预算」）。
2. **规划态**：智能体秒回「已理解目标」，渲染 `plan` 步骤列表，状态进入 `planning` → `running`。
3. **逐步执行**：前端用 `setInterval/setTimeout` 推进步骤状态 `pending → active → done`，同步刷新「实时系统日志」文案（复用现有 Terminal 日志卡）。
4. **审批**：执行到 `requiresApproval` 的步骤（如「完成酒店预订」）时暂停，弹出 Sentinel 审批卡（`riskLevel` 决定样式），并进入「待审批」列表。用户「批准」→ 继续执行；「拒绝」→ 该步 `blocked`，智能体调整计划或结束。
5. **完成**：所有步骤 `done` → 目标 `done`，产出「交付物」卡片（行程单/表格/报告，纯 mock）。
6. **后台运行（模拟）**：目标状态提升到 `@transchat/store`，切换 Tab / 页面不重复创建定时器；`localStorage` 只持久化带版本的目标与审批状态，刷新后按时间戳恢复模拟进度并清理旧定时器。界面必须说明浏览器关闭时没有真实任务运行。

---

## 五、UI 改造点（落在 `apps/web/src/features/hub/` 及共享领域包）

1. **目标输入框**：在 `AgentView` 详情顶部（唤醒按钮下方）加一条 `TransGoalInput`，样式对齐现有输入框（圆角 + 主色 focus ring），回车提交。
2. **工作流卡动态化**：把现有写死的 `TaskDetailStep` 四连，改为遍历 `selectedGoal.plan`；`TaskDetailStep` 已有 `done/active/pending` 三种态，直接复用。
3. **Sentinel 审批卡**：新组件 `ApprovalCard`，弹窗（复用现有 `AnimatePresence` 弹窗模式），按 `riskLevel` 显示绿/黄/红风险标签与「批准 / 拒绝」按钮。
4. **待审批入口**：`AgentView` 侧栏顶部加一个「待审批」角标（`Bell`/`ShieldAlert`），点击切到 `ApprovalsPanel`，列出 `pending` 审批（对应 Trans 的 Approvals 分页）。
5. **身份页**：在详情区加「身份 / Soul」子视图（或复用新建弹窗结构），展示 `soul`、`memories`、`connectors`，支持编辑与「遗忘」某条记忆。
6. **交付物卡片**：目标完成后渲染 `ArtifactCard`（文件图标 + 名称 + 下载/预览 mock）。

---

## 六、Mock 数据补充

新增 `MOCK_GOALS`（预置 2~3 个目标，对应现有 `MOCK_AGENTS`）与 `MOCK_APPROVALS`：

- `数据分析官`：目标「汇总近三月营收并生成趋势报告」→ 步骤含一个「发送报告到邮箱」审批项。
- `信息采集员`：目标「采集低代码行业本周动态并归档」→ 无需审批。
- 可再加一个 Trans 风格的生活目标示例（旅行规划），展示 `riskLevel` 分级审批。

---

## 七、分阶段实施

- **Phase 1 — 目标驱动执行（最小闭环）**
  数据模型 + `MOCK_GOALS` + 目标输入框 + 步骤动态推进动画 + 系统日志联动。让「交办 → 拆解 → 执行 → 完成」跑通。
- **Phase 2 — Sentinel 审批流**
  `ApprovalRequest` + 审批卡弹窗 + 待审批列表 + 批准/拒绝分支逻辑。
- **Phase 3 — 身份与记忆**
  Soul/记忆/连接器 UI + 「遗忘」交互。
- **Phase 4 — 恢复 + 模拟后台**
  目标状态提升 + 带版本的 `localStorage` 持久化；跨刷新恢复模拟进度，不宣称真实后台执行。

---

## 八、约束与说明

- 纯前端 mock，**不接真实后端/API**，执行用前端定时器模拟；本方案不依赖模型密钥。真实模型接入走 M2 的 `AIProvider`，不得使用 `vite define` 注入密钥；真实工具与审批属于 M4-5。
- UI 改动落在 `apps/web/src/features/hub/`（`TransGoalInput`、`ApprovalCard`、`ArtifactCard` 等独立组件），实体类型放 `@transchat/types`、Mock 放 `@transchat/data`、跨页面状态放 `@transchat/store`，不再受单文件约束。
- 复用现有设计令牌与 `ai-gradient-*`、`gradient-editorial` 渐变，保持 editorial 中文美学。
