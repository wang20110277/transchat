// 自动化智能体实体

/** 智能体运行状态 */
export type AgentStatus = 'idle' | 'running' | 'offline';

/** 自动化智能体 */
export interface Agent {
  id: string;
  name: string;
  avatar: string;
  description: string;
  status: AgentStatus;
  skills: string[];
  lastTask: string;
}
