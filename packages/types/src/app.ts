// 应用级类型（视图与用户）
// M1-3 引入路由后 ViewMode 将被移除，届时删除本类型即可。

/** 顶层视图模式（App.tsx 内部状态路由） */
export type ViewMode = 'chat' | 'contacts' | 'discovery' | 'ai' | 'agent' | 'profile' | 'settings';
