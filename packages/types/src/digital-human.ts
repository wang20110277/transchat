// 数字人实体

/** 数字人状态 */
export type DigitalHumanStatus = 'online' | 'busy' | 'offline';

/** 数字人（虚拟主播 / 业务专家 / 情感陪伴） */
export interface DigitalHuman {
  id: string;
  name: string;
  avatar: string;
  category: string;
  description: string;
  status: DigitalHumanStatus;
  capabilities: string[];
}
