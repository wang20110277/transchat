// Mock 数据:虚拟世界(基于地理区域的虚拟空间原型)
// M3-3:每个区域带 geo 经纬度,支撑地图选点 → 附近空间检索 → 进入对应
// 物理环境。居民坐标由页面内 tick 模拟「实时渲染」;M4 接真实 API 时改为
// 服务端下发。头像一律用首字母 Avatar(avatarSeed),不引入外链图片。
//
// 地理坐标为「示意真实」:城市级坐标真实,点位级为合理虚构,便于原型演示
// 跨城市选点。距离按 haversine 大圆距离计算(见 WorldMap)。

import type { WorldArea, WorldResident } from '@transchat/types';

/** 居民工厂:少打字 */
function r(
  id: string,
  name: string,
  tagline: string,
  position: { x: number; y: number },
  opts: Partial<WorldResident> = {},
): WorldResident {
  return {
    id,
    name,
    avatarSeed: name.slice(0, 1),
    tagline,
    isDigitalHuman: false,
    presence: 'online',
    position,
    heading: opts.heading ?? 45,
    friendState: 'none',
    visibilityMeters: 800,
    ...opts,
  };
}

export const MOCK_WORLD_AREAS: WorldArea[] = [
  {
    id: 'area-hq',
    name: '南山区 · 传书总部',
    address: '深圳市南山区科技园 · 距你 120m',
    geo: { lat: 22.5405, lng: 113.9344 },
    vibe: 'office',
    onlineCount: 6,
    anchors: [
      { id: 'an1', name: '沙发角', cell: [1, 2], kind: 'sofa' },
      { id: 'an2', name: '咖啡吧', cell: [4, 1], kind: 'coffee' },
      { id: 'an3', name: '脑暴白板', cell: [6, 3], kind: 'whiteboard' },
      { id: 'an4', name: '小舞台', cell: [3, 4], kind: 'stage' },
      { id: 'an5', name: '绿植角', cell: [7, 0], kind: 'plant' },
    ],
    residents: [
      r('wr1', '阿强', '产品经理 · 在找午饭搭子', { x: 0.3, y: 0.55 }),
      r('wr2', '李博', '正在写代码,勿扰但可打招呼', { x: 0.62, y: 0.34 }, { friendState: 'pending', heading: 200 }),
      r('wr3', '陈静', '设计即生活', { x: 0.48, y: 0.72 }, { friendState: 'friends', heading: 120 }),
      r('wr4', '小艾', '数字人 · 为你介绍空间布局', { x: 0.82, y: 0.6 }, { isDigitalHuman: true, heading: 270, visibilityMeters: 2000 }),
      r('wr5', '张伟', '想去大理', { x: 0.18, y: 0.28 }, { presence: 'idle', heading: 90 }),
    ],
  },
  {
    id: 'area-cafe',
    name: '科技园 · M 记咖啡',
    address: '深圳市南山区科苑路 · 距你 450m',
    geo: { lat: 22.5432, lng: 113.9501 },
    vibe: 'community',
    onlineCount: 3,
    anchors: [
      { id: 'cn1', name: '窗边卡座', cell: [1, 1], kind: 'sofa' },
      { id: 'cn2', name: '手冲吧台', cell: [4, 2], kind: 'coffee' },
      { id: 'cn3', name: '绿植角', cell: [6, 0], kind: 'plant' },
    ],
    residents: [
      r('cr1', '王敏', '忙碌中,有事留言', { x: 0.4, y: 0.4 }, { visibilityMeters: 400 }),
      r('cr2', '赵六', '早点下班', { x: 0.7, y: 0.65 }, { presence: 'away', heading: 160, visibilityMeters: 400 }),
    ],
  },
  {
    id: 'area-cowork-sz',
    name: '深圳湾 · 万象共创空间',
    address: '深圳市南山区深圳湾万象城',
    geo: { lat: 22.5211, lng: 113.9363 },
    vibe: 'coworking',
    onlineCount: 9,
    anchors: [
      { id: 'cw1', name: '共享长桌', cell: [2, 1], kind: 'whiteboard' },
      { id: 'cw2', name: '咖啡吧', cell: [5, 1], kind: 'coffee' },
      { id: 'cw3', name: '休息沙发', cell: [1, 4], kind: 'sofa' },
      { id: 'cw4', name: '路演小台', cell: [6, 4], kind: 'stage' },
      { id: 'cw5', name: '绿植墙', cell: [7, 0], kind: 'plant' },
    ],
    residents: [
      r('cw1r', '林深', '独立开发者 · 做 AI 工具', { x: 0.35, y: 0.3 }),
      r('cw2r', '苏叶', '自由插画师,接商稿', { x: 0.6, y: 0.55 }, { friendState: 'friends' }),
      r('cw3r', '大熊', '正在 pitch,勿念', { x: 0.75, y: 0.25 }, { presence: 'idle' }),
      r('cw4r', '小米', '数字人 · 共创空间导览', { x: 0.2, y: 0.7 }, { isDigitalHuman: true, visibilityMeters: 2000 }),
      r('cw5r', '叶子', '找设计合伙人', { x: 0.5, y: 0.8 }),
    ],
  },
  {
    id: 'area-bj-zgc',
    name: '中关村 · 创业大街',
    address: '北京市海淀区中关村创业大街',
    geo: { lat: 39.9809, lng: 116.3067 },
    vibe: 'coworking',
    onlineCount: 7,
    anchors: [
      { id: 'zgc1', name: '路演台', cell: [4, 1], kind: 'stage' },
      { id: 'zgc2', name: '咖啡吧', cell: [1, 2], kind: 'coffee' },
      { id: 'zgc3', name: '白板区', cell: [6, 2], kind: 'whiteboard' },
      { id: 'zgc4', name: '讨论沙发', cell: [2, 4], kind: 'sofa' },
      { id: 'zgc5', name: '绿植角', cell: [7, 0], kind: 'plant' },
    ],
    residents: [
      r('zgc1r', '老周', '连续创业者 · 第 4 次', { x: 0.3, y: 0.4 }),
      r('zgc2r', '阿蓝', '在看 SaaS 项目', { x: 0.65, y: 0.35 }, { friendState: 'pending' }),
      r('zgc3r', '简简', 'VC 投资经理', { x: 0.55, y: 0.7 }),
      r('zgc4r', '北辰', '想聊硬件创业', { x: 0.15, y: 0.2 }, { presence: 'idle' }),
    ],
  },
  {
    id: 'area-bj-wudaokou',
    name: '五道口 · 学院咖啡',
    address: '北京市海淀区成府路',
    geo: { lat: 39.9924, lng: 116.3377 },
    vibe: 'campus',
    onlineCount: 5,
    anchors: [
      { id: 'wdk1', name: '自习长桌', cell: [3, 1], kind: 'whiteboard' },
      { id: 'wdk2', name: '咖啡吧', cell: [6, 2], kind: 'coffee' },
      { id: 'wdk3', name: '窗边沙发', cell: [1, 3], kind: 'sofa' },
      { id: 'wdk4', name: '绿植角', cell: [7, 0], kind: 'plant' },
    ],
    residents: [
      r('wdk1r', '小蝶', '清北人在线等一个饭搭子', { x: 0.4, y: 0.5 }),
      r('wdk2r', '沐言', '考研二战,占座中', { x: 0.7, y: 0.3 }, { presence: 'idle' }),
      r('wdk3r', '知远', '数字人 · 校园区导览', { x: 0.25, y: 0.75 }, { isDigitalHuman: true, visibilityMeters: 2000 }),
    ],
  },
  {
    id: 'area-sh-people',
    name: '人民广场 · 来福士',
    address: '上海市黄浦区人民广场',
    geo: { lat: 31.2334, lng: 121.4747 },
    vibe: 'landmark',
    onlineCount: 11,
    anchors: [
      { id: 'rfl1', name: '中庭休息岛', cell: [1, 2], kind: 'sofa' },
      { id: 'rfl2', name: '咖啡车', cell: [4, 1], kind: 'coffee' },
      { id: 'rfl3', name: '快闪舞台', cell: [6, 3], kind: 'stage' },
      { id: 'rfl4', name: '绿植装置', cell: [7, 0], kind: 'plant' },
    ],
    residents: [
      r('rfl1r', '薇薇', '逛累了歇脚', { x: 0.3, y: 0.3 }),
      r('rfl2r', '山风', '约了人还没到', { x: 0.6, y: 0.5 }, { friendState: 'friends' }),
      r('rfl3r', '阿伦', '帮朋友排队买联名', { x: 0.75, y: 0.7 }),
      r('rfl4r', '点点', '数字人 · 地标区导览', { x: 0.2, y: 0.6 }, { isDigitalHuman: true, visibilityMeters: 2000 }),
      r('rfl5r', '沙沙', '在附近上班,摸鱼中', { x: 0.45, y: 0.8 }, { presence: 'idle' }),
    ],
  },
  {
    id: 'area-hz-xihu',
    name: '西湖 · 断桥残雪',
    address: '杭州市西湖区北山街',
    geo: { lat: 30.2590, lng: 120.1489 },
    vibe: 'landmark',
    onlineCount: 8,
    anchors: [
      { id: 'xh1', name: '湖畔长椅', cell: [1, 1], kind: 'sofa' },
      { id: 'xh2', name: '茶饮小站', cell: [4, 2], kind: 'coffee' },
      { id: 'xh3', name: '写生画板', cell: [6, 1], kind: 'whiteboard' },
      { id: 'xh4', name: '小舞台', cell: [3, 4], kind: 'stage' },
      { id: 'xh5', name: '垂柳角', cell: [7, 0], kind: 'plant' },
    ],
    residents: [
      r('xh1r', '南南', '第一次来杭州求攻略', { x: 0.35, y: 0.35 }),
      r('xh2r', '老猫', '本地人,可带路', { x: 0.55, y: 0.55 }, { friendState: 'pending' }),
      r('xh3r', '青团', '在拍 vlog', { x: 0.75, y: 0.25 }),
      r('xh4r', '柳柳', '数字人 · 景区导览', { x: 0.2, y: 0.7 }, { isDigitalHuman: true, visibilityMeters: 2000 }),
    ],
  },
  {
    id: 'area-cd-taikoo',
    name: '太古里 · 方所书店',
    address: '成都市锦江区太古里',
    geo: { lat: 30.6510, lng: 104.0820 },
    vibe: 'landmark',
    onlineCount: 6,
    anchors: [
      { id: 'cd1', name: '阅读角沙发', cell: [1, 2], kind: 'sofa' },
      { id: 'cd2', name: '咖啡吧', cell: [5, 1], kind: 'coffee' },
      { id: 'cd3', name: '留言白板', cell: [6, 3], kind: 'whiteboard' },
      { id: 'cd4', name: '绿植角', cell: [7, 0], kind: 'plant' },
    ],
    residents: [
      r('cd1r', '竹里', '找本讲成都的书', { x: 0.4, y: 0.4 }),
      r('cd2r', '串串', '本地吃货,求搭子', { x: 0.65, y: 0.6 }, { friendState: 'friends' }),
      r('cd3r', '麻辣', '数字人 · 成都话陪聊', { x: 0.25, y: 0.75 }, { isDigitalHuman: true, visibilityMeters: 2000 }),
    ],
  },
  {
    id: 'area-wh-optics',
    name: '光谷 · 华科科技园',
    address: '武汉市东湖高新区珞喻路',
    geo: { lat: 30.5070, lng: 114.4130 },
    vibe: 'campus',
    onlineCount: 4,
    anchors: [
      { id: 'wh1', name: '实验室长桌', cell: [3, 1], kind: 'whiteboard' },
      { id: 'wh2', name: '咖啡角', cell: [6, 2], kind: 'coffee' },
      { id: 'wh3', name: '讨论沙发', cell: [1, 4], kind: 'sofa' },
      { id: 'wh4', name: '绿植角', cell: [7, 0], kind: 'plant' },
    ],
    residents: [
      r('wh1r', '阿振', '实验室搬砖中', { x: 0.45, y: 0.35 }),
      r('wh2r', '小蕊', '找实习内推', { x: 0.7, y: 0.55 }),
      r('wh3r', '东湖', '数字人 · 校园导览', { x: 0.2, y: 0.65 }, { isDigitalHuman: true, visibilityMeters: 2000 }),
    ],
  },
  {
    id: 'area-shibuya',
    name: '涩谷 · 十字路口',
    address: '東京都渋谷区道玄坂',
    geo: { lat: 35.6595, lng: 139.7005 },
    vibe: 'travel',
    onlineCount: 12,
    anchors: [
      { id: 'sby1', name: '旅行者沙发', cell: [1, 2], kind: 'sofa' },
      { id: 'sby2', name: '咖啡吧', cell: [4, 1], kind: 'coffee' },
      { id: 'sby3', name: '攻略白板', cell: [6, 2], kind: 'whiteboard' },
      { id: 'sby4', name: '街头小舞台', cell: [3, 4], kind: 'stage' },
      { id: 'sby5', name: '绿植角', cell: [7, 0], kind: 'plant' },
    ],
    residents: [
      r('sby1r', 'Kiki', '自由行第 7 天', { x: 0.3, y: 0.4 }),
      r('sby2r', '阿宁', '求拉面搭子', { x: 0.6, y: 0.3 }),
      r('sby3r', 'Momo', '数字人 · 会中文的向导', { x: 0.8, y: 0.6 }, { isDigitalHuman: true, visibilityMeters: 2000 }),
      r('sby4r', '陈太太', '跟团游,自由活动中', { x: 0.45, y: 0.75 }, { presence: 'idle' }),
      r('sby5r', '阿哲', '出差转机,逛 3 小时', { x: 0.15, y: 0.2 }, { friendState: 'friends' }),
    ],
  },
];
