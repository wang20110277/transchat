// 会话实体

/** 会话实体类型：真人 / AI 助手 / 智能体 / 群组 / 数字人 */
export type ChatType = 'person' | 'ai' | 'agent' | 'group' | 'digital-human';

/** 消息中心的一个会话（列表项级数据） */
export interface Chat {
  id: string;
  name: string;
  avatar: string;
  type: ChatType;
  lastMessage: string;
  time: string;
  unread: number;
  online: boolean;
  /** AI 会话展示的底层模型名 */
  status?: string;
}
