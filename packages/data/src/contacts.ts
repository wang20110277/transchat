// Mock 数据：通讯录
// 来源：ContactsPage.tsx 原有 MOCK_CONTACTS，原样迁移。

import type { Contact } from '@transchat/types';

export const MOCK_CONTACTS: Contact[] = [
  { id: '1', name: '阿强', avatar: 'https://picsum.photos/seed/a1/100', tagline: '保持饥饿，保持愚蠢。', status: 'online' },
  { id: '2', name: '李博', avatar: 'https://picsum.photos/seed/l1/100', tagline: '正在写代码...', status: 'away' },
  { id: '3', name: '王敏', avatar: 'https://picsum.photos/seed/w1/100', tagline: '忙碌中，有事留言。', status: 'offline', lastSeen: '2小时前' },
  { id: '4', name: '张伟', avatar: 'https://picsum.photos/seed/z1/100', tagline: '想去大理。', status: 'online' },
  { id: '5', name: '陈静', avatar: 'https://picsum.photos/seed/c1/100', tagline: '设计即生活。', status: 'online' },
  { id: '6', name: '赵六', avatar: 'https://picsum.photos/seed/z2/100', tagline: '早点下班。', status: 'offline', lastSeen: '昨天' },
];
