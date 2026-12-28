// Mock 数据：数字人
// 来源：DigitalHumanPage.tsx 原有 MOCK_HUMANS，原样迁移。

import type { DigitalHuman } from '@transchat/types';

export const MOCK_HUMANS: DigitalHuman[] = [
  {
    id: '1',
    name: '艾米 (Amy)',
    avatar: 'https://picsum.photos/seed/dh1/300',
    category: '虚拟主播',
    description: '擅长互动直播、情感咨询与双语服务。',
    status: 'online',
    capabilities: ['实时渲染', '语音识别', '情感陪伴']
  },
  {
    id: '2',
    name: '小川 (Chuan)',
    avatar: 'https://picsum.photos/seed/dh2/300',
    category: '品牌代言人',
    description: '专业的品牌推广大使，支持 24/7 在线业务咨询。',
    status: 'busy',
    capabilities: ['业务引导', '知识问答']
  },
  {
    id: '3',
    name: '灵儿',
    avatar: 'https://picsum.photos/seed/dh3/300',
    category: '数字导游',
    description: '带你云游四方，深度解读各地文化底蕴。',
    status: 'online',
    capabilities: ['多国语言', 'AR互动']
  }
];
