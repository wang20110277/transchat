// Mock 数据：社交圈
// 来源：DiscoveryPage.tsx 原有 DISCOVERY_USERS / INTEREST_TAGS / 帖子内联数据。

import type { Post, User } from '@transchat/types';

export const DISCOVERY_USERS: User[] = [
  {
    id: 'u1',
    name: '林深时见鹿',
    avatar: 'https://picsum.photos/seed/u1/100',
    cover: 'https://picsum.photos/seed/c1/800/400',
    tagline: '热衷于探索 AI 与设计的边界。',
    tags: ['UI/UX', '摄影', '极简主义'],
    friends: 124,
    posts: 15,
    location: '上海'
  },
  {
    id: 'u2',
    name: '代码极客',
    avatar: 'https://picsum.photos/seed/u2/100',
    cover: 'https://picsum.photos/seed/c2/800/400',
    tagline: '终身学习者，喜欢构建有用的工具。',
    tags: ['React', 'AI Agent', '健身'],
    friends: 342,
    posts: 42,
    location: '深圳'
  },
  {
    id: 'u3',
    name: '半夏',
    avatar: 'https://picsum.photos/seed/u3/100',
    cover: 'https://picsum.photos/seed/c3/800/400',
    tagline: '记录生活中的美好瞬间。',
    tags: ['读书', '音乐', '旅行'],
    friends: 89,
    posts: 128,
    location: '成都'
  },
  {
    id: 'u4',
    name: '未来之眼',
    avatar: 'https://picsum.photos/seed/u4/100',
    cover: 'https://picsum.photos/seed/c4/800/400',
    tagline: '科技发烧友，最爱 AI 眼镜。',
    tags: ['科技', '数码', '未来感'],
    friends: 156,
    posts: 3,
    location: '杭州'
  },
];

export const INTEREST_TAGS = ['推荐', '技术', '设计', '摄影', '音乐', '运动', '美食', '电影'];

/** 社交圈动态信息流 */
export const MOCK_POSTS: Post[] = [
  {
    id: 1,
    user: DISCOVERY_USERS[0],
    content: '今天上海的天气不错，适合出来拍外景。AI 辅助修图的效率越来越高了，感觉未来的设计流程会完全重塑。✨',
    images: ['https://picsum.photos/seed/moment1/800/600'],
    time: '10分钟前',
    likes: 24,
    comments: 5
  },
  {
    id: 2,
    user: DISCOVERY_USERS[1],
    content: '终于调通了新的 Agent 的推理引擎，长文本的处理能力有了质的飞跃。接下来准备尝试集成多模态输入。',
    images: ['https://picsum.photos/seed/moment2/800/600', 'https://picsum.photos/seed/moment3/800/600'],
    time: '2小时前',
    likes: 42,
    comments: 12
  },
  {
    id: 3,
    user: DISCOVERY_USERS[2],
    content: '午间阅读时间。📖 《AI 提示工程指南》确实给了不少启发。在这个时代，提出好问题的能力比回答问题的能力更重要。',
    images: [],
    time: '5小时前',
    likes: 18,
    comments: 3
  }
];
