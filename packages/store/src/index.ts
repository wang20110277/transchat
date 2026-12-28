// 全局状态切片注册表（M1-2 骨架）
// 计划引入 Zustand，切片按页面域拆分：
//   session  —— 登录态（替代 App.tsx 的 isAuthenticated useState）
//   chats    —— 会话与消息（发消息后切页不丢）
//   contacts —— 通讯录
//   hub      —— 智能中心（M3-4 的智能体后台任务也挂在这里）
// 轻量状态持久化到 localStorage（带 schema 版本号）。
// 在此之前，页面继续直接读取 src/data/mock。

export type StoreSlice = 'session' | 'chats' | 'contacts' | 'hub';

export const PLANNED_SLICES: StoreSlice[] = ['session', 'chats', 'contacts', 'hub'];

/** localStorage 持久化键名与 schema 版本（结构变更时递增） */
export const STORAGE_KEY = 'transchat-state';
export const STORAGE_SCHEMA_VERSION = 1;
