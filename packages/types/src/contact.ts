// 通讯录实体

/** 联系人在线状态 */
export type ContactStatus = 'online' | 'offline' | 'away';

/** 通讯录联系人 */
export interface Contact {
  id: string;
  name: string;
  avatar: string;
  tagline: string;
  status: ContactStatus;
  lastSeen?: string;
}
