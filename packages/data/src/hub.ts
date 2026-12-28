// Mock 数据：AI 助手、自动化智能体、技能仓库
// 来源：IntelligenceHub.tsx 原有 MOCK_BOTS / MOCK_AGENTS / AVAILABLE_SKILLS，原样迁移。

import {
  Code2,
  Database,
  FileText,
  Globe2,
  Image as ImageIcon,
  Plug,
} from 'lucide-react';

import type { AIBot, Skill } from '@transchat/types';
import type { Agent } from '@transchat/types';

export const AVAILABLE_SKILLS: Skill[] = [
  { id: 's1', name: '全网搜索', icon: Globe2, description: '接入 Google Search 实时获取网络资讯', category: 'web' },
  { id: 's2', name: 'Python 执行', icon: Code2, description: '在安全沙箱中运行 Python 代码', category: 'system' },
  { id: 's3', name: 'SQL 查询', icon: Database, description: '执行结构化查询并生成分析图表', category: 'data' },
  { id: 's4', name: 'PDF 处理', icon: FileText, description: '深度解析 PDF 文档内容与结构', category: 'data' },
  { id: 's5', name: '图像生成', icon: ImageIcon, description: '调用 Imagen 3 生成高质量图像', category: 'ai' },
  { id: 's6', name: 'API 调用', icon: Plug, description: '通过 OpenAPI 定义接入第三方服务', category: 'web' },
];

export const MOCK_BOTS: AIBot[] = [
  { id: 'b1', name: '法律顾问 - 律小能', avatar: 'https://picsum.photos/seed/b1/100', description: '专精于合同法与民事纠纷，为您提供专业的法律意见。', model: 'Gemini-1.5-Pro', knowledgeBases: 12, status: 'online', category: '推荐助手', isPrivate: false, isSubscribed: true },
  { id: 'b2', name: '极速翻译官', avatar: 'https://picsum.photos/seed/b2/100', description: '支持 50+ 语言实时互译，精准捕捉行文语气。', model: 'GPT-4o', knowledgeBases: 0, status: 'online', category: '我的助手', isPrivate: true, isContributed: false },
  { id: 'b3', name: '代码评审专家', avatar: 'https://picsum.photos/seed/b3/100', description: '深度理解 Git 差异，为您提供重构与优化建议。', model: 'Claude-3.5-Sonnet', knowledgeBases: 5, status: 'offline', category: '推荐助手', isPrivate: false, isSubscribed: false },
  { id: 'b4', name: '资产配置官', avatar: 'https://picsum.photos/seed/b4/100', description: '基于现代组合理论，为您定制家庭资产配置方案。', model: 'Gemini-1.5-Flash', knowledgeBases: 2, status: 'online', category: '我的助手', isPrivate: true, isContributed: true },
];

export const MOCK_AGENTS: Agent[] = [
  { id: 'a1', name: '数据分析官', avatar: 'https://picsum.photos/seed/a1/100', description: '自动处理 CSV/Excel，提取关键指标并生成可视化报告。', status: 'running', skills: ['文件管理', '代码执行'], lastTask: '正在生成 Q1 营收趋势图...' },
  { id: 'a2', name: '信息采集员', avatar: 'https://picsum.photos/seed/a2/100', description: '全网检索资讯，自动去重并按主题分类归档。', status: 'idle', skills: ['浏览器控制', 'API调用'], lastTask: '10 分钟前完成了“低代码行业动态”采集' },
];
