// AI 助手与技能仓库实体

/** 智能中心内嵌的可插拔技能 */
export interface Skill {
  id: string;
  name: string;
  /** lucide 图标组件（按项目约定 icon props 记为 any） */
  icon: any;
  description: string;
  category: 'web' | 'data' | 'system' | 'ai';
}

/** AI 助手（我的助手 / 推荐助手社区） */
export interface AIBot {
  id: string;
  name: string;
  avatar: string;
  description: string;
  model: string;
  knowledgeBases: number;
  status: 'online' | 'offline';
  category: '我的助手' | '推荐助手';
  isPrivate: boolean;
  /** 已贡献到推荐助手社区 */
  isContributed?: boolean;
  /** 已从社区订阅 */
  isSubscribed?: boolean;
}
