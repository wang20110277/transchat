// Mock 数据：当前用户（「我」）
// 统一了此前分散在 App.tsx / ChatPage.tsx / DiscoveryPage.tsx / SettingsPage.tsx 的四份「我」。

import type { UserProfile } from '@transchat/types';

export const CURRENT_USER: UserProfile = {
  id: 'me',
  name: 'AI 用户',
  title: 'Premium Agent Protocol',
  avatar: 'https://picsum.photos/seed/me/100',
  avatarLarge: 'https://picsum.photos/seed/me/400',
};

/** 消息气泡右侧的发送者头像（与「我」一致，M0-2 替换为本地 Avatar） */
export const CURRENT_USER_AVATAR = CURRENT_USER.avatar;
