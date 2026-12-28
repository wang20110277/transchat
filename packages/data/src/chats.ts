// Mock 数据：消息中心会话
// 来源：ChatPage.tsx 原有 MOCK_CHATS，原样迁移。

import type { Chat } from '@transchat/types';

export const MOCK_CHATS: Chat[] = [
  { id: '1', name: '张小帅', avatar: 'https://picsum.photos/seed/p1/100', type: 'person', lastMessage: '那我们明天下午见？', time: '14:20', unread: 2, online: true },
  { id: '2', name: 'GPT-4o 助手', avatar: 'https://picsum.photos/seed/ai1/100', type: 'ai', lastMessage: '我已经为您整理好了方案，请查收。', time: '12:05', unread: 0, online: true, status: 'Gemini-1.5-Pro' },
  { id: '3', name: '设计灵感群', avatar: 'https://picsum.photos/seed/g1/100', type: 'group', lastMessage: '王五: 这个配色方案不错', time: '10:45', unread: 15, online: false },
  { id: '4', name: '文件管理 Agent', avatar: 'https://picsum.photos/seed/ag1/100', type: 'agent', lastMessage: '任务完成：已将 12 个文件归类到“设计”文件夹', time: '昨天', unread: 0, online: true },
  { id: '5', name: '李漂亮', avatar: 'https://picsum.photos/seed/p2/100', type: 'person', lastMessage: '[语音 5"]', time: '昨天', unread: 0, online: false },
  { id: '6', name: '虚拟主播-艾米', avatar: 'https://picsum.photos/seed/dh1/100', type: 'digital-human', lastMessage: '正在直播中，快来看看吧！', time: '18:30', unread: 1, online: true },
];
