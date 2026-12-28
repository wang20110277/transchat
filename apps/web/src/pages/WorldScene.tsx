import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Hand, MapPin, Sparkles, UserPlus } from 'lucide-react';

import type { WorldAnchor, WorldArea, WorldResident } from '@transchat/types';

/**
 * 虚拟世界 3D 场景（M3-2：three.js 物理空间渲染）
 *
 * 「微缩建筑模型 diorama」风格：暖白哑光材质 + 软阴影 + 莫兰迪家具，
 * 与站内中文编辑风（轻亮色）一致。居民 mesh 的位置由外部 React state 驱动
 * （父层 tick 模拟服务端插值下发，M4 换 WS），本组件负责：
 *   ① 把 state 渲染成 3D 并在两帧之间做平滑插值
 *   ② 拾取交互（点击/悬停居民与设施 → 挥手 / 加好友）
 *   ③ 惯性漫游相机（拖拽旋转 / 滚轮缩放 / 空闲自动巡游）
 *
 * three 体积较大，本文件仅由 WorldPage 引用 → vite 自动按需分包，不进主 bundle。
 */

// ---------------------------------------------------------------------------
// 常量与调色
// ---------------------------------------------------------------------------

/** 房间网格（与 data 层 anchor cell 对齐：col 0..7, row 0..5） */
const COLS = 8;
const ROWS = 6;
/** 单元边长（米） */
const TILE = 1.6;
const FLOOR_W = COLS * TILE;
const FLOOR_D = ROWS * TILE;

const PALETTE = {
  wood: 0xc8a588, // 家具木色
  woodDark: 0x9a7a5e,
  sofa: 0x9db4a8, // 莫兰迪绿
  sofaDark: 0x7d9a8e,
  cushion: 0xd8b9a3, // 陶土色
  coffee: 0x8b6f5a,
  white: 0xf6f4f0,
  metal: 0xb9b3ac,
  plant: 0x6a8f6b,
  plantPot: 0xb98f76,
  stage: 0xa28bb5, // 莫兰迪紫
  me: 0x1a73e8, // 品牌蓝
  friend: 0x7c3aed, // 品牌紫（好友）
  digitalHuman: 0x8b5cf6,
};

/** 各 vibe 的环境基底(地板/墙面配色 + 页面背景氛围) —— M3-3 环境差异化 */
interface EnvScheme {
  floor: number;
  tileA: number;
  tileB: number;
  wallA: number;
  wallB: number;
  /** 画布背后的 CSS 渐变(暖纸/冷灰/青绿……) */
  backdrop: string;
}

const ENV: Record<WorldArea['vibe'], EnvScheme> = {
  office: {
    floor: 0xf3f0eb, tileA: 0xe7e3dc, tileB: 0xded9d0,
    wallA: 0xefe9e2, wallB: 0xe7e0d8,
    backdrop: 'radial-gradient(ellipse 90% 70% at 50% 0%, #ffffff 0%, #f7f4ee 55%, #f1ede5 100%)',
  },
  coworking: {
    floor: 0xebebe9, tileA: 0xdfdfdc, tileB: 0xd6d6d2,
    wallA: 0xe4e6e9, wallB: 0xdadcdf,
    backdrop: 'radial-gradient(ellipse 90% 70% at 50% 0%, #ffffff 0%, #f0f2f4 55%, #e9ebee 100%)',
  },
  campus: {
    floor: 0xeef0e4, tileA: 0xe1e5d3, tileB: 0xd7dcc6,
    wallA: 0xf0ecdf, wallB: 0xe8e3d3,
    backdrop: 'radial-gradient(ellipse 90% 70% at 50% 0%, #ffffff 0%, #f2f5ea 55%, #ecf0e2 100%)',
  },
  community: {
    floor: 0xeadfcf, tileA: 0xdeccc0, tileB: 0xd4bda5,
    wallA: 0xf2e7d8, wallB: 0xeaddca,
    backdrop: 'radial-gradient(ellipse 90% 70% at 50% 0%, #fffdf8 0%, #f8f1e4 55%, #f2e9d9 100%)',
  },
  landmark: {
    floor: 0xe9e6e0, tileA: 0xdcd9d2, tileB: 0xd2cfc7,
    wallA: 0xf0ece5, wallB: 0xe8e4dc,
    backdrop: 'radial-gradient(ellipse 90% 70% at 50% 0%, #ffffff 0%, #f4f2ec 55%, #edeae2 100%)',
  },
  travel: {
    floor: 0xf0e8d9, tileA: 0xe5d7c1, tileB: 0xdacab1,
    wallA: 0xf4ebdb, wallB: 0xefe4d0,
    backdrop: 'radial-gradient(ellipse 90% 70% at 50% 0%, #fffdf6 0%, #faf3e3 55%, #f4ecda 100%)',
  },
};

/** 居民 presence → 头顶呼吸点颜色 */
const PRESENCE_COLOR: Record<WorldResident['presence'], number> = {
  online: 0x10b981,
  idle: 0xf59e0b,
  away: 0x9ca3af,
};

/** anchor kind → 主题色（设施地圈） */
const ANCHOR_TINT: Record<WorldAnchor['kind'], number> = {
  sofa: PALETTE.sofa,
  coffee: PALETTE.coffee,
  whiteboard: PALETTE.metal,
  stage: PALETTE.stage,
  plant: PALETTE.plant,
};

// ---------------------------------------------------------------------------
// 小工具
// ---------------------------------------------------------------------------

/** 世界坐标：网格单元中心（col/row 允许小数 = 插值位置） */
function cellToWorld(col: number, row: number) {
  return { x: (col - (COLS - 1) / 2) * TILE, z: (row - (ROWS - 1) / 2) * TILE };
}

/** 归一化坐标(0~1) → 世界坐标 */
function posToWorld(p: { x: number; y: number }) {
  return cellToWorld(p.x * (COLS - 1), p.y * (ROWS - 1));
}

function matLambert(color: number) {
  return new THREE.MeshLambertMaterial({ color });
}

function castShadow(m: THREE.Mesh) {
  m.castShadow = true;
  m.receiveShadow = true;
}

/** canvas 画首字母圆形头像 → 贴图（本地生成，零外链） */
function makeAvatarTexture(seed: string, bg: string): THREE.CanvasTexture {
  const S = 128;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${S * 0.44}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(seed.slice(0, 1), S / 2, S / 2 + S * 0.04);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** canvas 画姓名条 → 贴图 */
function makeNameplateTexture(text: string, opts: { bg: string; badge?: string }): THREE.CanvasTexture {
  const W = 256;
  const H = 72;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = opts.bg;
    ctx.beginPath();
    ctx.roundRect(4, 4, W - 8, H - 8, 20);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 34px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textW = ctx.measureText(text).width;
    const badge = opts.badge ?? '';
    ctx.fillText(text + badge, W / 2 + (badge ? 6 : 0), H / 2 + 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 设施悬浮主题牌贴图 */
function makeAnchorPlateTexture(name: string): THREE.CanvasTexture {
  const W = 256;
  const H = 64;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'rgba(31,41,51,0.88)';
    ctx.beginPath();
    ctx.roundRect(4, 4, W - 8, H - 8, 16);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 28px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, W / 2, H / 2 + 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 头像背景色（与 2D 版 SeedAvatar palette 一致） */
const AVATAR_BG = ['#059669', '#10b981', '#0ea5e9', '#8b5cf6', '#f59e0b', '#ef4444'];
function avatarBg(seed: string) {
  return AVATAR_BG[(seed.codePointAt(0) || 0) % AVATAR_BG.length];
}

// ---------------------------------------------------------------------------
// 场景搭建（纯 three 侧）
// ---------------------------------------------------------------------------

interface ResidentRuntime {
  group: THREE.Group; // 平移载体
  body: THREE.Group; // 朝向/呼吸载体
  target: THREE.Vector3; // 插值目标
  presenceDot: THREE.Mesh;
  presenceDotMat: THREE.MeshBasicMaterial;
  shadowBlobMat: THREE.MeshBasicMaterial;
  torsoMat: THREE.MeshLambertMaterial;
  headMat: THREE.MeshBasicMaterial;
  halo: THREE.Mesh | null;
  haloMat: THREE.MeshBasicMaterial | null;
  nameplateMat: THREE.MeshBasicMaterial;
  data: WorldResident;
}

interface SceneRefs {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  raycaster: THREE.Raycaster;
  residents: ResidentRuntime[];
  billboards: THREE.Object3D[];
  orbit: {
    angle: number; dist: number; height: number;
    vAngle: number; vDist: number; vHeight: number;
    lastUser: number;
  };
  dispose: () => void;
}

function initialOrbit() {
  return { angle: -Math.PI / 5, dist: 16, height: 9.5, vAngle: 0, vDist: 0, vHeight: 0, lastUser: performance.now() };
}

/** 地面 + 交错瓷砖(vibe 配色) */
function buildFloor(parent: THREE.Object3D, env: EnvScheme) {
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(FLOOR_W + 0.4, 0.18, FLOOR_D + 0.4),
    matLambert(env.floor),
  );
  floor.position.y = -0.09;
  floor.receiveShadow = true;
  parent.add(floor);

  const tileGeo = new THREE.BoxGeometry(TILE - 0.04, 0.02, TILE - 0.04);
  const matA = matLambert(env.tileA);
  const matB = matLambert(env.tileB);
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const { x, z } = cellToWorld(col, row);
      const tile = new THREE.Mesh(tileGeo, (col + row) % 2 === 0 ? matA : matB);
      tile.position.set(x, 0.01, z);
      tile.receiveShadow = true;
      parent.add(tile);
    }
  }
}

/** 低矮背景墙(北 + 西,有边界不挡视线)+ 窗 + 踢脚线(vibe 配色) */
function buildWalls(parent: THREE.Object3D, env: EnvScheme) {
  const h = 2.6;
  const north = new THREE.Mesh(new THREE.BoxGeometry(FLOOR_W + 0.4, h, 0.3), matLambert(env.wallA));
  north.position.set(0, h / 2, -FLOOR_D / 2 - 0.15);
  north.receiveShadow = true;
  parent.add(north);

  const west = new THREE.Mesh(new THREE.BoxGeometry(0.3, h, FLOOR_D + 0.4), matLambert(env.wallB));
  west.position.set(-FLOOR_W / 2 - 0.15, h / 2, 0);
  west.receiveShadow = true;
  parent.add(west);

  const winMat = matLambert(0xdceef7);
  for (const wx of [-FLOOR_W / 4, FLOOR_W / 4]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 0.06), winMat);
    win.position.set(wx, 1.5, -FLOOR_D / 2 + 0.02);
    parent.add(win);
  }

  const skirtMat = matLambert(0xd8d2c8);
  const skirtN = new THREE.Mesh(new THREE.BoxGeometry(FLOOR_W + 0.4, 0.12, 0.34), skirtMat);
  skirtN.position.set(0, 0.06, -FLOOR_D / 2 - 0.15);
  parent.add(skirtN);
  const skirtW = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, FLOOR_D + 0.4), skirtMat);
  skirtW.position.set(-FLOOR_W / 2 - 0.15, 0.06, 0);
  parent.add(skirtW);
}

/**
 * 环境道具:按 vibe 摆差异化「背景物件」,让不同空间一眼可辨。
 * 摆在网格外围/墙边,不与 anchors 的 cell 冲突(anchors cell 均在 0..7 × 0..5)。
 */
function buildEnvProps(parent: THREE.Object3D, vibe: WorldArea['vibe']) {
  const g = new THREE.Group();

  /** 靠北墙摆一排(给定列,z 固定北边缘) */
  const atNorth = (col: number) => {
    const { x } = cellToWorld(col, 0);
    return { x, z: -FLOOR_D / 2 + 0.55 };
  };

  switch (vibe) {
    case 'office': {
      // 双屏工位桌 + 咖啡杯(打工人氛围)
      for (const col of [1, 2, 5, 6]) {
        const { x, z } = atNorth(col);
        const desk = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.6), matLambert(PALETTE.wood));
        desk.position.set(x, 0.72, z); castShadow(desk); g.add(desk);
        for (const lx of [-0.5, 0.5]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.06), matLambert(PALETTE.metal));
          leg.position.set(x + lx, 0.36, z); g.add(leg);
        }
        for (const mx of [-0.22, 0.22]) {
          const mon = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.03), matLambert(0x2f3a44));
          mon.position.set(x + mx, 0.95, z - 0.1); castShadow(mon); g.add(mon);
          const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.12, 8), matLambert(PALETTE.metal));
          stand.position.set(x + mx, 0.81, z - 0.1); g.add(stand);
        }
        const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.09, 10), matLambert(PALETTE.cushion));
        mug.position.set(x + 0.5, 0.8, z + 0.15); g.add(mug);
      }
      break;
    }
    case 'coworking': {
      // 长共享桌(笔记本阵) + 玻璃隔断
      const table = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.07, 1.1), matLambert(PALETTE.wood));
      table.position.set(0, 0.74, -FLOOR_D / 2 + 0.8); castShadow(table); g.add(table);
      for (const lx of [-2.8, -0.95, 0.95, 2.8]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.74, 10), matLambert(PALETTE.metal));
        leg.position.set(lx, 0.37, -FLOOR_D / 2 + 0.8); g.add(leg);
      }
      for (let i = 0; i < 5; i++) {
        const lapt = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.26), matLambert(0x3a4550));
        lapt.position.set(-2.4 + i * 1.2, 0.79, -FLOOR_D / 2 + 0.8); castShadow(lapt); g.add(lapt);
        const screen = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.015), matLambert(0x4d5a66));
        screen.position.set(-2.4 + i * 1.2, 0.9, -FLOOR_D / 2 + 0.68);
        screen.rotation.x = -0.28; g.add(screen);
      }
      const glass = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.9, 0.05), new THREE.MeshLambertMaterial({ color: 0xd7e6ee, transparent: true, opacity: 0.45 }));
      glass.position.set(FLOOR_W / 2 - 1.2, 0.95, -FLOOR_D / 2 + 0.5); g.add(glass);
      break;
    }
    case 'campus': {
      // 自习长桌 + 书堆 + 公告板
      const table = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.07, 1.0), matLambert(PALETTE.wood));
      table.position.set(-0.6, 0.74, -FLOOR_D / 2 + 0.8); castShadow(table); g.add(table);
      for (const lx of [-2.4, -0.8, 0.8, 2.4]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.74, 0.08), matLambert(PALETTE.woodDark));
        leg.position.set(-0.6 + lx, 0.37, -FLOOR_D / 2 + 0.8); g.add(leg);
      }
      const bookColors = [0xd88f6c, 0x7fa28c, 0xb9a2cc, 0x8ea6c9];
      for (let i = 0; i < 4; i++) {
        const book = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.22), matLambert(bookColors[i]));
        book.position.set(-2.2 + i * 0.5, 0.81, -FLOOR_D / 2 + 0.85); castShadow(book); g.add(book);
      }
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.1, 0.08), matLambert(0xc9a97e));
      board.position.set(FLOOR_W / 2 - 1.3, 1.5, -FLOOR_D / 2 + 0.35); castShadow(board); g.add(board);
      for (let i = 0; i < 4; i++) {
        const note = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.02), matLambert([0xfbbf24, 0x34d399, 0x60a5fa, 0xf472b6][i]));
        note.position.set(FLOOR_W / 2 - 2.0 + i * 0.44, 1.5, -FLOOR_D / 2 + 0.4); g.add(note);
      }
      break;
    }
    case 'community': {
      // 弧形吧台感:吊灯阵 + 书架墙 + 伞座
      for (let i = 0; i < 3; i++) {
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.7, 6), matLambert(0x6b6258));
        cord.position.set(-1.6 + i * 1.6, 2.25, -FLOOR_D / 2 + 1.1); g.add(cord);
        const shade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 12, 1, true), new THREE.MeshLambertMaterial({ color: 0xd8b9a3, side: THREE.DoubleSide }));
        shade.position.set(-1.6 + i * 1.6, 1.85, -FLOOR_D / 2 + 1.1); castShadow(shade); g.add(shade);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe9b8 }));
        bulb.position.set(-1.6 + i * 1.6, 1.76, -FLOOR_D / 2 + 1.1); g.add(bulb);
      }
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.4), matLambert(PALETTE.wood));
      shelf.position.set(FLOOR_W / 2 - 1.5, 1.3, -FLOOR_D / 2 + 0.35); castShadow(shelf); g.add(shelf);
      const shelf2 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.4), matLambert(PALETTE.wood));
      shelf2.position.set(FLOOR_W / 2 - 1.5, 1.75, -FLOOR_D / 2 + 0.35); castShadow(shelf2); g.add(shelf2);
      for (let i = 0; i < 5; i++) {
        const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 10), matLambert([0xd88f6c, 0x7fa28c, 0xb9a2cc, 0x8ea6c9, 0xc9a97e][i]));
        jar.position.set(FLOOR_W / 2 - 2.4 + i * 0.45, 1.42, -FLOOR_D / 2 + 0.35); g.add(jar);
      }
      break;
    }
    case 'landmark': {
      // 商圈氛围:立式招牌 + 人群条凳 + 绿植立柱
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.3, 0.12), matLambert(0x2f3a44));
      sign.position.set(-FLOOR_W / 2 + 1.0, 1.5, -FLOOR_D / 2 + 0.5); castShadow(sign); g.add(sign);
      const signFace = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), new THREE.MeshBasicMaterial({ map: makeSignTexture('CITY') }));
      signFace.position.set(-FLOOR_W / 2 + 1.0, 1.65, -FLOOR_D / 2 + 0.57); g.add(signFace);
      for (const bx of [0.5, 2.2]) {
        const bench = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.42), matLambert(PALETTE.wood));
        bench.position.set(bx, 0.45, -FLOOR_D / 2 + 0.8); castShadow(bench); g.add(bench);
        for (const lx of [-0.6, 0.6]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.45, 0.07), matLambert(PALETTE.metal));
          leg.position.set(bx + lx, 0.22, -FLOOR_D / 2 + 0.8); g.add(leg);
        }
      }
      for (let i = 0; i < 2; i++) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.15, 10), matLambert(PALETTE.plantPot));
        pillar.position.set(FLOOR_W / 2 - 0.9, 0.57, -FLOOR_D / 2 + 0.9 + i * 1.4); castShadow(pillar); g.add(pillar);
        const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), matLambert(PALETTE.plant));
        bush.position.set(FLOOR_W / 2 - 0.9, 1.3, -FLOOR_D / 2 + 0.9 + i * 1.4); castShadow(bush); g.add(bush);
      }
      break;
    }
    case 'travel': {
      // 车站/青旅氛围:行李箱堆 + 时刻牌 + 落地灯
      const casesColors = [0xc95d4e, 0x4e7fc9, 0xc9a24e];
      casesColors.forEach((c, i) => {
        const suitcase = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.66, 0.26), matLambert(c));
        suitcase.position.set(-FLOOR_W / 2 + 0.9, 0.33 + (i === 1 ? 0.66 : 0), -FLOOR_D / 2 + 0.7 + (i === 2 ? 0.5 : 0));
        castShadow(suitcase); g.add(suitcase);
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 6, 12, Math.PI), matLambert(0x3a3a3a));
        handle.position.set(-FLOOR_W / 2 + 0.9, 0.7 + (i === 1 ? 0.66 : 0), -FLOOR_D / 2 + 0.7 + (i === 2 ? 0.5 : 0));
        g.add(handle);
      });
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 0.08), matLambert(0x2f3a44));
      board.position.set(FLOOR_W / 2 - 1.3, 1.8, -FLOOR_D / 2 + 0.4); castShadow(board); g.add(board);
      const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), new THREE.MeshBasicMaterial({ map: makeSignTexture('出发 →') }));
      boardFace.position.set(FLOOR_W / 2 - 1.3, 1.8, -FLOOR_D / 2 + 0.45); g.add(boardFace);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 8), matLambert(PALETTE.metal));
      pole.position.set(0, 0.8, -FLOOR_D / 2 + 0.6); g.add(pole);
      const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.28, 12, 1, true), new THREE.MeshLambertMaterial({ color: 0xd8b9a3, side: THREE.DoubleSide }));
      lampShade.position.set(0, 1.7, -FLOOR_D / 2 + 0.6); castShadow(lampShade); g.add(lampShade);
      break;
    }
  }

  parent.add(g);
}

/** canvas 画招牌字 → 贴图(landmark/travel 氛围道具) */
function makeSignTexture(text: string): THREE.CanvasTexture {
  const W = 256;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fff6e0';
    ctx.font = `900 56px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2, H / 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 设施家具（每个 kind 手工拼装体块） */
function buildAnchor(parent: THREE.Object3D, anchor: WorldAnchor, pickables: THREE.Object3D[], billboards: THREE.Object3D[]) {
  const { x, z } = cellToWorld(anchor.cell[0], anchor.cell[1]);
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  switch (anchor.kind) {
    case 'sofa': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.38, 0.85), matLambert(PALETTE.sofa));
      base.position.y = 0.19; castShadow(base); group.add(base);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.55, 0.22), matLambert(PALETTE.sofaDark));
      back.position.set(0, 0.62, -0.32); castShadow(back); group.add(back);
      for (const ax of [-0.86, 0.86]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.85), matLambert(PALETTE.sofaDark));
        arm.position.set(ax, 0.45, 0); castShadow(arm); group.add(arm);
      }
      for (const cx of [-0.45, 0.45]) {
        const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.62), matLambert(PALETTE.cushion));
        cushion.position.set(cx, 0.44, 0.04); castShadow(cushion); group.add(cushion);
      }
      break;
    }
    case 'coffee': {
      const counter = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.9, 0.6), matLambert(PALETTE.wood));
      counter.position.y = 0.45; castShadow(counter); group.add(counter);
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.75), matLambert(PALETTE.woodDark));
      top.position.y = 0.94; castShadow(top); group.add(top);
      const machine = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.34), matLambert(PALETTE.metal));
      machine.position.set(-0.45, 1.2, 0); castShadow(machine); group.add(machine);
      for (const sx of [0.75, 1.15]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.55, 8), matLambert(PALETTE.metal));
        leg.position.set(sx, 0.28, 0.55); castShadow(leg); group.add(leg);
        const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 12), matLambert(PALETTE.cushion));
        seat.position.set(sx, 0.6, 0.55); castShadow(seat); group.add(seat);
      }
      break;
    }
    case 'whiteboard': {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 8), matLambert(PALETTE.metal));
      pole.position.set(0, 0.52, 0); castShadow(pole); group.add(pole);
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 0.08), matLambert(PALETTE.white));
      board.position.set(0, 1.5, 0); castShadow(board); group.add(board);
      const noteColors = [0xfbbf24, 0x34d399, 0x60a5fa];
      [-0.5, -0.05, 0.42].forEach((nx, i) => {
        const note = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.02), matLambert(noteColors[i]));
        note.position.set(nx, 1.62, 0.06);
        group.add(note);
      });
      break;
    }
    case 'stage': {
      const platform = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.28, 24), matLambert(PALETTE.stage));
      platform.position.y = 0.14; castShadow(platform); group.add(platform);
      const micPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.3, 8), matLambert(PALETTE.metal));
      micPole.position.set(0, 0.9, -0.1); castShadow(micPole); group.add(micPole);
      const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), matLambert(0x37474f));
      micHead.position.set(0.06, 1.55, -0.1); castShadow(micHead); group.add(micHead);
      break;
    }
    case 'plant': {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.5, 12), matLambert(PALETTE.plantPot));
      pot.position.y = 0.25; castShadow(pot); group.add(pot);
      const leafMat = matLambert(PALETTE.plant);
      for (let i = 0; i < 3; i++) {
        const r = 0.42 - i * 0.1;
        const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leafMat);
        leaf.position.set(i === 1 ? 0.14 : 0, 0.72 + i * 0.34, i === 2 ? -0.1 : 0);
        castShadow(leaf);
        group.add(leaf);
      }
      break;
    }
  }

  // 主题色地圈（提示设施范围，吸引聚集）
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.06, 32),
    new THREE.MeshBasicMaterial({ color: ANCHOR_TINT[anchor.kind], transparent: true, opacity: 0.5, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  group.add(ring);

  // 悬浮主题牌（每帧面向相机）
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(1.35, 0.34),
    new THREE.MeshBasicMaterial({ map: makeAnchorPlateTexture(anchor.name), transparent: true, depthWrite: false }),
  );
  plate.position.set(0, 2.15, 0);
  group.add(plate);
  billboards.push(plate);

  group.userData = { kind: 'anchor', id: anchor.id, name: anchor.name, anchorKind: anchor.kind };
  pickables.push(group);
  parent.add(group);
}

/** 居民：胶囊身体 + 头像圆牌 + 状态呼吸点 + 姓名牌 + 脚下软影 */
function buildResident(
  parent: THREE.Object3D,
  r: WorldResident,
  isMe: boolean,
  pickables: THREE.Object3D[],
  billboards: THREE.Object3D[],
): ResidentRuntime {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const { x, z } = posToWorld(r.position);
  group.position.set(x, 0, z);

  const isFriend = r.friendState === 'friends';
  const bodyColor = isMe ? PALETTE.me : r.isDigitalHuman ? PALETTE.digitalHuman : 0x5b6770;

  // 身体
  const torsoMat = matLambert(bodyColor);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.62, 14), torsoMat);
  torso.position.y = 0.62;
  castShadow(torso);
  body.add(torso);

  // 头部：贴首字母头像的圆牌（始终面向相机）
  const headMat = new THREE.MeshBasicMaterial({ map: makeAvatarTexture(r.avatarSeed, avatarBg(r.avatarSeed)) });
  const head = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24), headMat);
  head.position.y = 1.28;
  body.add(head);
  billboards.push(head);

  // 好友/我 → 顶部光环
  let halo: THREE.Mesh | null = null;
  let haloMat: THREE.MeshBasicMaterial | null = null;
  if (isMe || isFriend) {
    haloMat = new THREE.MeshBasicMaterial({ color: isMe ? PALETTE.me : PALETTE.friend });
    halo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 8, 24), haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 1.62;
    body.add(halo);
  }

  // 在场状态呼吸点
  const presenceDotMat = new THREE.MeshBasicMaterial({ color: PRESENCE_COLOR[r.presence], transparent: true });
  const presenceDot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), presenceDotMat);
  presenceDot.position.set(0.18, 1.52, 0.1);
  body.add(presenceDot);

  // 姓名牌
  const nameplateMat = new THREE.MeshBasicMaterial({
    map: makeNameplateTexture(r.name, {
      bg: isMe ? 'rgba(26,115,232,0.92)' : r.isDigitalHuman ? 'rgba(139,92,246,0.92)' : 'rgba(31,41,51,0.85)',
      badge: isFriend ? '✓' : undefined,
    }),
    transparent: true,
    depthWrite: false,
  });
  const nameplate = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.24), nameplateMat);
  nameplate.position.y = 1.88;
  body.add(nameplate);
  billboards.push(nameplate);

  // 脚下软影
  const shadowBlobMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.16 });
  const shadowBlob = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), shadowBlobMat);
  shadowBlob.rotation.x = -Math.PI / 2;
  shadowBlob.position.y = 0.02;
  group.add(shadowBlob);

  parent.add(group);
  if (!isMe) pickables.push(group);

  return { group, body, target: new THREE.Vector3(x, 0, z), presenceDot, presenceDotMat, shadowBlobMat, torsoMat, headMat, halo, haloMat, nameplateMat, data: r };
}

// ---------------------------------------------------------------------------
// React 组件
// ---------------------------------------------------------------------------

interface HoverCard {
  x: number; // 画布内像素
  y: number;
  flip: boolean; // 靠右时向左展开
  label: string;
  sub: string;
  kind: 'resident' | 'anchor';
  id: string;
}

export default function WorldScene({
  area,
  residents,
  onGreet,
  onBefriend,
}: {
  area: WorldArea;
  residents: WorldResident[];
  onGreet: (id: string) => void;
  onBefriend: (id: string) => void;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const refsRef = useRef<SceneRefs | null>(null);
  const [hover, setHover] = useState<HoverCard | null>(null);
  const [engineHint, setEngineHint] = useState(false);

  // —— 初始化（区域切换时整场景重建）——
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);
    const el = renderer.domElement;
    el.style.touchAction = 'none';
    mount.appendChild(el);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, mount.clientWidth / mount.clientHeight, 0.1, 200);
    const clock = new THREE.Clock();
    const raycaster = new THREE.Raycaster();
    const pickables: THREE.Object3D[] = [];
    const billboards: THREE.Object3D[] = [];
    const residentsRt: ResidentRuntime[] = [];

    // 灯光：环境 + 半球 + 主平行光（软阴影）+ 冷色补光
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    scene.add(new THREE.HemisphereLight(0xfff6e8, 0xd9d2c8, 0.5));
    const key = new THREE.DirectionalLight(0xfff2df, 1.0);
    key.position.set(9, 14, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -14;
    key.shadow.camera.right = 14;
    key.shadow.camera.top = 14;
    key.shadow.camera.bottom = -14;
    key.shadow.camera.far = 40;
    key.shadow.radius = 4;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xdcebff, 0.25);
    fill.position.set(-8, 6, -4);
    scene.add(fill);

    // 场景体(vibe 决定环境基底与道具 → 不同物理环境一眼可辨)
    const env = ENV[area.vibe];
    buildFloor(scene, env);
    buildWalls(scene, env);
    buildEnvProps(scene, area.vibe);
    area.anchors.forEach(a => buildAnchor(scene, a, pickables, billboards));
    area.residents.forEach(r => residentsRt.push(buildResident(scene, r, false, pickables, billboards)));
    // 「我」固定在 (2,3)
    const meCell = cellToWorld(2, 3);
    const me = buildResident(
      scene,
      {
        id: 'me', name: '我', avatarSeed: '我', tagline: '',
        isDigitalHuman: false, presence: 'online',
        position: { x: 2 / (COLS - 1), y: 3 / (ROWS - 1) },
        heading: 160, friendState: 'none', visibilityMeters: 800,
      },
      true,
      pickables,
      billboards,
    );
    me.group.position.set(meCell.x, 0, meCell.z);
    me.target.set(meCell.x, 0, meCell.z);
    residentsRt.push(me);

    // —— 交互：拖拽旋转 / 滚轮+双指捏合缩放 / 悬停拾取 / 点击拾取 ——
    const orbit = initialOrbit();
    let dragging = false;
    let moved = 0;
    let lastX = 0;
    let lastY = 0;
    let lastHoverSet = 0;
    // 双指捏合缩放：activePointers 记录触点，pinchStart 缩放起始状态
    const activePointers = new Map<number, { x: number; y: number }>();
    let pinching = false;
    let pinchDist = 0;

    /** 当前两触点间距（不足两指返回 null） */
    const pinchSpan = () => {
      if (activePointers.size < 2) return null;
      const [a, b] = activePointers.values();
      return Math.hypot(a.x - b.x, a.y - b.y);
    };

    /** 直接施加距离变化到轨道（捏合中每帧调用，实时生效） */
    const applyPinch = (prevSpan: number, span: number) => {
      const factor = span / Math.max(prevSpan, 1);
      // 拉远两指 → factor>1 → dist 变大（拉远相机）——与滚轮方向语义一致
      orbit.dist = THREE.MathUtils.clamp(orbit.dist / factor, 7, 26);
      orbit.lastUser = performance.now();
    };

    /** 触点状态变更后同步 pinching 标记 */
    const syncPinchState = () => {
      const now = activePointers.size >= 2;
      if (now && !pinching) {
        // 进入捏合：清掉拖拽/滚轮残余惯性，避免捏合过程中相机漂移
        orbit.vAngle = 0;
        orbit.vDist = 0;
        orbit.vHeight = 0;
      }
      pinching = now;
      if (!pinching) pinchDist = 0;
    };

    /** 射线拾取顶层的居民/设施组 */
    const pickAt = (clientX: number, clientY: number) => {
      const rect = el.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(pickables, true);
      for (const hit of hits) {
        let o: THREE.Object3D | null = hit.object;
        while (o && !(o.userData && (o.userData.kind === 'anchor' || o.userData.kind === 'resident'))) {
          o = o.parent;
        }
        if (o) return { o, rect };
      }
      return null;
    };

    const toHoverCard = (o: THREE.Object3D, clientX: number, clientY: number, rect: DOMRect): HoverCard | null => {
      const d = o.userData;
      if (d.kind === 'anchor') {
        return {
          x: clientX - rect.left, y: clientY - rect.top,
          flip: clientX - rect.left > rect.width * 0.62,
          label: d.name as string,
          sub: '兴趣锚点 · 停留的人更容易认识',
          kind: 'anchor', id: d.id as string,
        };
      }
      const r = area.residents.find(rr => rr.id === d.id);
      if (!r) return null;
      return {
        x: clientX - rect.left, y: clientY - rect.top,
        flip: clientX - rect.left > rect.width * 0.62,
        label: r.name,
        sub: r.isDigitalHuman ? `数字人 · ${r.tagline}` : r.tagline,
        kind: 'resident', id: r.id,
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      syncPinchState();
      if (pinching) {
        // 进入捏合：抬手前单指拖拽轨迹全部作废
        dragging = false;
        moved = 6;
        pinchDist = pinchSpan() ?? 0;
        return;
      }
      dragging = true;
      moved = 0;
      lastX = e.clientX;
      lastY = e.clientY;
      el.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      const p = activePointers.get(e.pointerId);
      if (p) {
        p.x = e.clientX;
        p.y = e.clientY;
      }
      if (pinching) {
        const span = pinchSpan();
        if (span != null && pinchDist > 0) {
          applyPinch(pinchDist, span);
          pinchDist = span;
        }
        return;
      }
      if (dragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        moved += Math.abs(dx) + Math.abs(dy);
        lastX = e.clientX;
        lastY = e.clientY;
        orbit.vAngle = -dx * 0.0035;
        orbit.vHeight = dy * 0.02;
        orbit.angle += orbit.vAngle;
        orbit.height = THREE.MathUtils.clamp(orbit.height + orbit.vHeight, 2.5, 16);
        orbit.lastUser = performance.now();
        return;
      }
      // 悬停（限频 ~90ms，避免高频 setState）
      const now = performance.now();
      if (now - lastHoverSet < 90) return;
      lastHoverSet = now;
      const hit = pickAt(e.clientX, e.clientY);
      if (hit) {
        const card = toHoverCard(hit.o, e.clientX, e.clientY, hit.rect);
        setHover(card);
      } else {
        setHover(null);
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      const hadPointer = activePointers.delete(e.pointerId);
      syncPinchState();
      if (hadPointer && activePointers.size === 1) {
        // 捏合结束剩一指：无缝接管为拖拽
        const [r] = activePointers.values();
        dragging = true;
        moved = 6;
        lastX = r.x;
        lastY = r.y;
        orbit.vAngle = 0;
        orbit.vHeight = 0;
        orbit.lastUser = performance.now();
        return;
      }
      const wasDragging = dragging;
      dragging = false;
      if (wasDragging && moved < 6) {
        // 视为点击（非拖拽）→ 拾取
        const hit = pickAt(e.clientX, e.clientY);
        setHover(hit ? toHoverCard(hit.o, e.clientX, e.clientY, hit.rect) : null);
      }
    };
    const onPointerCancel = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      syncPinchState();
      dragging = false;
      moved = 6;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      orbit.vDist = e.deltaY * 0.01;
      orbit.lastUser = performance.now();
    };
    const onLeave = () => {
      if (!dragging) setHover(null);
    };

    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointercancel', onPointerCancel);
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('pointerleave', onLeave);

    // —— 渲染循环 ——
    let raf = 0;
    const tmpV = new THREE.Vector3();

    const tick = () => {
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;

      // 轨道惯性（无拖拽时衰减）
      if (!dragging) {
        orbit.angle += orbit.vAngle;
        orbit.dist += orbit.vDist;
        orbit.height += orbit.vHeight;
        orbit.vAngle *= 0.9;
        orbit.vDist *= 0.88;
        orbit.vHeight *= 0.82;
      }
      orbit.dist = THREE.MathUtils.clamp(orbit.dist, 7, 26);
      orbit.height = THREE.MathUtils.clamp(orbit.height, 2.5, 16);
      // 空闲 8s 后缓慢自动巡游（展示「空间是活的」）
      if (performance.now() - orbit.lastUser > 8000) orbit.angle += dt * 0.05;

      camera.position.set(
        Math.sin(orbit.angle) * orbit.dist,
        orbit.height,
        Math.cos(orbit.angle) * orbit.dist,
      );
      camera.lookAt(0, 0.8, 0);

      // 居民：位置插值 + 呼吸 + 朝向
      for (const rt of residentsRt) {
        rt.group.position.lerp(rt.target, 1 - Math.pow(0.001, dt));
        const breathe = Math.sin(t * 2.2 + rt.group.position.x * 3);
        rt.body.position.y = breathe * 0.035;
        rt.body.rotation.y = THREE.MathUtils.degToRad(rt.data.heading + breathe * 4);
        rt.presenceDotMat.opacity = 0.55 + 0.45 * Math.sin(t * 3 + rt.group.position.z);
        rt.shadowBlobMat.opacity = 0.14 + 0.05 * (1 - Math.abs(breathe));
      }

      // billboard：姓名牌/头像/设施牌面向相机
      for (const b of billboards) {
        b.lookAt(camera.position);
      }

      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    tick();

    // resize 自适应
    const ro = new ResizeObserver(() => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      if (w && h) {
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
    });
    ro.observe(mount);

    // 引擎存活提示（延时一次性）
    const hintTimer = setTimeout(() => setEngineHint(true), 120);

    const dispose = () => {
      clearTimeout(hintTimer);
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointercancel', onPointerCancel);
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('pointerleave', onLeave);
      setHover(null);
      scene.traverse(o => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          const m = o.material as THREE.Material | THREE.Material[];
          if (Array.isArray(m)) m.forEach(mm => mm.dispose());
          else m.dispose();
        }
      });
      renderer.dispose();
      el.remove();
    };

    refsRef.current = { renderer, scene, camera, raycaster, residents: residentsRt, billboards, orbit, dispose };
    return dispose;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area.id]);

  // —— 居民 state 变化 → 更新插值目标与外观（不重建场景）——
  useEffect(() => {
    const refs = refsRef.current;
    if (!refs) return;
    for (const rt of refs.residents) {
      const next = residents.find(r => r.id === rt.data.id);
      if (!next) continue;
      rt.data = next;
      const w = posToWorld(next.position);
      rt.target.set(w.x, 0, w.z);
      // 外观随状态更新
      rt.presenceDotMat.color.setHex(PRESENCE_COLOR[next.presence]);
      const isFriend = next.friendState === 'friends';
      if (rt.halo && rt.haloMat) {
        rt.halo.visible = isFriend;
        rt.haloMat.color.setHex(PALETTE.friend);
      }
      if (next.friendState === 'pending' || next.presence === 'away') {
        rt.torsoMat.transparent = true;
        rt.torsoMat.opacity = next.presence === 'away' ? 0.5 : 0.85;
      } else {
        rt.torsoMat.opacity = 1;
        rt.torsoMat.transparent = false;
      }
      rt.nameplateMat.map?.dispose();
      rt.nameplateMat.map = makeNameplateTexture(next.name, {
        bg: next.isDigitalHuman ? 'rgba(139,92,246,0.92)' : 'rgba(31,41,51,0.85)',
        badge: isFriend ? '✓' : undefined,
      });
      rt.nameplateMat.needsUpdate = true;
    }
  }, [residents]);

  const hoverActions = useMemo(() => {
    if (!hover || hover.kind !== 'resident') return null;
    return (
      <>
        <button
          onClick={() => { onGreet(hover.id); setHover(null); }}
          className="px-2.5 py-1.5 rounded-lg bg-white/95 text-text-main text-[10px] font-black hover:bg-primary hover:text-white transition-colors flex items-center gap-1"
        >
          <Hand size={11} strokeWidth={2.5} /> 挥手
        </button>
        <button
          onClick={() => { onBefriend(hover.id); setHover(null); }}
          className="px-2.5 py-1.5 rounded-lg bg-primary text-white text-[10px] font-black hover:bg-primary/85 transition-colors flex items-center gap-1"
        >
          <UserPlus size={11} strokeWidth={2.5} /> 加好友
        </button>
      </>
    );
  }, [hover, onGreet, onBefriend]);

  return (
    <div className="relative w-full" style={{ height: 560, background: ENV[area.vibe].backdrop }}>
      {/* 3D 画布 */}
      <div ref={mountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />

      {/* 左上角:场景浮签 */}
      <div className="absolute top-3 left-3 z-10 px-3 py-2 rounded-xl bg-white/90 backdrop-blur border border-border-base shadow-sm pointer-events-none">
        <div className="flex items-center gap-1.5">
          <MapPin size={12} className="text-primary" />
          <span className="text-[11px] font-black text-text-main tracking-tight">{area.name} · 3D 空间</span>
        </div>
        <div className="text-[9px] text-text-muted font-black uppercase tracking-[0.2em] mt-0.5">
          {engineHint ? 'three.js WebGL' : 'WebGL'} · 拖拽旋转 · 滚轮缩放 · 点击人物
        </div>
      </div>

      {/* 右上角:操作图例 */}
      <div className="absolute top-3 right-3 z-10 hidden sm:flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/90 backdrop-blur border border-border-base shadow-sm pointer-events-none">
        <span className="flex items-center gap-1 text-[9px] font-black text-text-muted"><span className="w-2 h-2 rounded-full bg-emerald-500" />在线</span>
        <span className="flex items-center gap-1 text-[9px] font-black text-text-muted"><span className="w-2 h-2 rounded-full bg-amber-400" />摸鱼</span>
        <span className="flex items-center gap-1 text-[9px] font-black text-text-muted"><span className="w-2 h-2 rounded-full bg-gray-300" />离开</span>
      </div>

      {/* 悬浮交互卡（跟随光标 / 点击处） */}
      {hover && (
        <div
          className="absolute z-20"
          style={{ left: hover.x + (hover.flip ? -14 : 14), top: hover.y + 12, transform: hover.flip ? 'translateX(-100%)' : undefined }}
        >
          <div className="px-3.5 py-2.5 rounded-2xl bg-text-main/90 backdrop-blur text-white shadow-xl shadow-black/25 min-w-[150px]">
            <div className="text-xs font-black tracking-tight">{hover.label}</div>
            <div className="text-[10px] text-white/70 font-medium mt-0.5 leading-snug">{hover.sub}</div>
            {hoverActions && <div className="mt-2.5 flex items-center gap-1.5">{hoverActions}</div>}
            {hover.kind === 'anchor' && (
              <div className="mt-2 flex items-center gap-1 text-[9px] text-white/50 font-black uppercase tracking-widest">
                <Sparkles size={10} /> 兴趣锚点
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
