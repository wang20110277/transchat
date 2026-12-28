// 虚拟世界实体（M3-1 原型 / M3-3 地图选点扩展）
// 基于真实地理区域(area)的虚拟空间:同区域的人进入同一间「3D 物理空间」,
// 彼此可见、可打招呼、可加好友。M3-3 起区域带 geo 经纬度,地图选点 → 检索
// 附近空间 → 进入对应物理环境。当前为纯前端 mock 原型,M4 换真实 API 时
// 位置上报改为后端下发,坐标由服务端插值驱动(本原型用本地 tick 模拟)。

/** 虚拟世界区域成员状态 */
export type WorldPresence = 'online' | 'idle' | 'away';

/** 空间内坐标(等距网格单位,0~1 的相对坐标) */
export interface WorldPosition {
  /** 横向位置 0~1(对应房间宽度) */
  x: number;
  /** 纵向位置 0~1(对应房间深度) */
  y: number;
}

/** 虚拟世界居民(区域内的一个真人/AI 数字人) */
export interface WorldResident {
  id: string;
  /** 昵称 */
  name: string;
  /** 头像种子(用于本地生成首字母 Avatar,不走外链) */
  avatarSeed: string;
  /** 一句话签名 */
  tagline: string;
  /** 是否 AI 数字人(数字人可驻留空间) */
  isDigitalHuman: boolean;
  /** 在场状态 */
  presence: WorldPresence;
  /** 空间坐标 */
  position: WorldPosition;
  /** 朝向(度,渲染时决定小三角指向) */
  heading: number;
  /** 与「我」的好友状态 */
  friendState: 'none' | 'pending' | 'friends';
  /** 位置共享可见距离(米),同区域可见 */
  visibilityMeters: number;
}

/** 虚拟空间内的设施(沙发/咖啡角/白板等兴趣锚点) */
export interface WorldAnchor {
  id: string;
  name: string;
  /** 等距网格坐标(网格单元格,如 2x3) */
  cell: [number, number];
  /** 主题图标 key:sofa | coffee | whiteboard | stage | plant */
  kind: 'sofa' | 'coffee' | 'whiteboard' | 'stage' | 'plant';
}

/**
 * 地理坐标(地图选点用,WGS84)。
 * 地图原型阶段仅作「示意平面坐标」投影渲染,不对接瓦片地图服务(零外链原则);
 * M4 真实化时可无缝换成高德/Leaflet 真实瓦片。
 */
export interface WorldGeo {
  /** 纬度 */
  lat: number;
  /** 经度 */
  lng: number;
}

/** 空间主题类型(渲染氛围 + 物理环境风格) */
export type WorldVibe =
  | 'office' // 写字楼 / 同事
  | 'campus' // 校园 / 园区
  | 'community' // 社区咖啡馆
  | 'coworking' // 共创空间
  | 'landmark' // 城市地标(景点/商圈)
  | 'travel'; // 旅途驿站(青旅/机场)

/** 虚拟世界区域(一个地理坐标 → 一个虚拟空间) */
export interface WorldArea {
  id: string;
  /** 区域名(如公司/园区名) */
  name: string;
  /** 地址摘要 */
  address: string;
  /** 地理坐标(M3-3:地图选点/附近检索) */
  geo: WorldGeo;
  /** 主题类型(渲染氛围) */
  vibe: WorldVibe;
  /** 当前在线居民数 */
  onlineCount: number;
  /** 空间设施 */
  anchors: WorldAnchor[];
  /** 居民(含「我」) */
  residents: WorldResident[];
}
