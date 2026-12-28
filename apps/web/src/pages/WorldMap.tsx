import { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Compass,
  Crosshair,
  Globe,
  Locate,
  MapPin,
  Navigation,
  Search,
  Users,
} from 'lucide-react';

import { MOCK_WORLD_AREAS } from '@transchat/data';
import type { WorldArea, WorldVibe } from '@transchat/types';

/**
 * 虚拟世界 · 地图选点（M3-3）
 *
 * 「制图师手绘地图」风格:纸面色系 + 手绘等高线 + 网格经纬线,与站内
 * 中文编辑风一致。选点 → 附近空间检索(半径滑杆 10~5000km) → 进入
 * 对应 3D 物理环境。
 *
 * 地图为「示意平面坐标」投影渲染(零外链,不请求瓦片服务):经纬度按
 * 线性投影到 canvas 画布;M4 真实化时可无缝换真实地图瓦片,数据层的
 * geo 字段即真实坐标。
 */

// ---------------------------------------------------------------------------
// 几何与检索工具
// ---------------------------------------------------------------------------

/** haversine 大圆距离(km) */
export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const la = (a.lat * Math.PI) / 180;
  const lb = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la) * Math.cos(lb) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** 距离可读化 */
export function fmtDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)}m`;
  if (km < 100) return `${km.toFixed(1)}km`;
  return `${Math.round(km)}km`;
}

/** 投影:把经纬度线性映射到 0~1 的画布相对坐标(示意投影,带内边距) */
export function project(geo: { lat: number; lng: number }) {
  const PAD = 0.09;
  const X_MIN = 73, X_MAX = 146, Y_MIN = 18, Y_MAX = 55; // 东亚范围,覆盖全部 mock 点
  const x = PAD + (geo.lng - X_MIN) / (X_MAX - X_MIN) * (1 - 2 * PAD);
  const y = (1 - PAD) - (geo.lat - Y_MIN) / (Y_MAX - Y_MIN) * (1 - 2 * PAD);
  return { x: Math.min(0.98, Math.max(0.02, x)), y: Math.min(0.98, Math.max(0.02, y)) };
}

// ---------------------------------------------------------------------------
// vibe 主题(与 WorldPage/WorldScene 共用视觉语言)
// ---------------------------------------------------------------------------

export const VIBE_META: Record<WorldVibe, { label: string; dot: string; icon: typeof Globe; hint: string }> = {
  office: { label: '写字楼', dot: 'bg-sky-500', icon: MapPin, hint: '同事在场 · 轻办公' },
  campus: { label: '校园', dot: 'bg-violet-500', icon: Globe, hint: '学生党 · 漫步交友' },
  community: { label: '社区咖啡', dot: 'bg-amber-500', icon: Compass, hint: '社区 · 轻社交' },
  coworking: { label: '共创空间', dot: 'bg-emerald-500', icon: Users, hint: '独立开发者 · 找搭子' },
  landmark: { label: '城市地标', dot: 'bg-rose-500', icon: Navigation, hint: '景点/商圈 · 陌生社交' },
  travel: { label: '旅途驿站', dot: 'bg-teal-500', icon: Locate, hint: '旅行者 · 求搭子' },
};

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

export default function WorldMap({
  areas,
  currentAreaId,
  onEnter,
}: {
  areas: WorldArea[];
  currentAreaId: string;
  onEnter: (areaId: string) => void;
}) {
  const [selected, setSelected] = useState<{ geo: { lat: number; lng: number }; label?: string } | null>(null);
  const [radiusKm, setRadiusKm] = useState(50);
  const [query, setQuery] = useState('');
  const [hoverId, setHoverId] = useState<string | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  // 画布尺寸(半径圈要按像素画)
  useMemo(() => {
    const el = mapRef.current;
    if (el && (el.clientWidth !== size.w || el.clientHeight !== size.h)) {
      setSize({ w: el.clientWidth, h: el.clientHeight });
    }
  }, [size.w, size.h]);

  /** 选点像素位置 */
  const pinPx = useMemo(
    () => (selected ? project(selected.geo) : null),
    [selected],
  );

  /** 半径圈像素半径:按「纬度跨度 ≈ 3700km」把 km 换算成画布像素 */
  const radiusPx = useMemo(() => {
    if (!pinPx || size.h === 0) return 0;
    const pxPerKm = size.h / 3700;
    return Math.max(3, Math.min(size.w, radiusKm * pxPerKm));
  }, [pinPx, radiusKm, size.w, size.h]);

  /** 附近空间:按 haversine 距离升序 */
  const nearby = useMemo(() => {
    if (!selected) return [];
    return areas
      .map(a => ({ area: a, km: haversineKm(selected.geo, a.geo) }))
      .sort((p, q) => p.km - q.km);
  }, [areas, selected]);

  /** 搜索结果(名称/地址/城市模糊匹配) */
  const searchHits = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    return areas.filter(a => a.name.includes(q) || a.address.includes(q)).slice(0, 6);
  }, [query, areas]);

  const radiusLabel =
    radiusKm >= 5000 ? '全球' : radiusKm >= 1000 ? `${(radiusKm / 1000).toFixed(0)}千公里` : `${radiusKm}km`;

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;
    // 反投影:0~1 → 经纬度(与 project 互逆,含 clamp)
    const PAD = 0.09;
    const X_MIN = 73, X_MAX = 146, Y_MIN = 18, Y_MAX = 55;
    const lng = X_MIN + (rx - PAD) / (1 - 2 * PAD) * (X_MAX - X_MIN);
    const lat = Y_MIN + ((1 - PAD) - ry) / (1 - 2 * PAD) * (Y_MAX - Y_MIN);
    setSelected({ geo: { lat, lng } });
  };

  return (
    <div className="grid lg:grid-cols-[1fr_340px] gap-6 items-start">
      {/* ── 左:手绘风地图 ─────────────────────────────────────────── */}
      <div className="bg-white rounded-[1.5rem] border border-border-base overflow-hidden">
        <div className="px-5 py-4 border-b border-border-base flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-text-main tracking-tight flex items-center gap-2">
              <Compass size={15} className="text-primary" />
              世界地图 · 选一个坐标
            </h3>
            <p className="text-[10px] text-text-muted font-medium mt-0.5">
              点击地图任意位置落一枚图钉,检索这枚钉子附近活跃的虚拟空间
            </p>
          </div>
          {selected && (
            <button
              onClick={() => setSelected(null)}
              className="px-3 py-1.5 rounded-xl bg-surface text-text-muted hover:text-text-main text-[10px] font-black flex items-center gap-1 transition-colors flex-shrink-0"
            >
              <Crosshair size={12} /> 拔掉图钉
            </button>
          )}
        </div>

        <div
          ref={mapRef}
          onClick={handleMapClick}
          className={`relative w-full aspect-[4/3] cursor-crosshair select-none ${selected ? '' : 'group'}`}
          style={{
            background: `
              radial-gradient(ellipse 120% 90% at 70% 8%, rgba(255,252,245,0.9) 0%, transparent 55%),
              radial-gradient(ellipse 70% 55% at 22% 86%, rgba(196,222,239,0.38) 0%, transparent 70%),
              linear-gradient(160deg, #f7f3ea 0%, #f3eee2 48%, #eee8db 100%)
            `,
          }}
        >
          {/* 纸面网格(经纬线感) */}
          <div
            className="absolute inset-0 opacity-[0.35]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(120,108,88,0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(120,108,88,0.18) 1px, transparent 1px)',
              backgroundSize: '44px 44px',
            }}
          />
          {/* 手绘等高线(装饰,纯 CSS) */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {[
              { l: '9%', t: '12%', s: '46% 32%', c: 'rgba(158,178,146,0.20)' },
              { l: '18%', t: '26%', s: '30% 22%', c: 'rgba(158,178,146,0.16)' },
              { l: '62%', t: '52%', s: '40% 30%', c: 'rgba(160,170,150,0.16)' },
              { l: '70%', t: '64%', s: '22% 16%', c: 'rgba(160,170,150,0.22)' },
              { l: '36%', t: '70%', s: '28% 20%', c: 'rgba(196,178,150,0.18)' },
            ].map((o, i) => (
              <div
                key={i}
                className="absolute rounded-[50%]"
                style={{ left: o.l, top: o.t, width: o.s.split(' ')[0], height: o.s.split(' ')[1], border: `1.5px solid ${o.c}` }}
              />
            ))}
          </div>

          {/* 空间锚点 */}
          {areas.map(a => {
            const p = project(a.geo);
            const isCurrent = a.id === currentAreaId;
            const meta = VIBE_META[a.vibe];
            return (
              <button
                key={a.id}
                onClick={e => { e.stopPropagation(); onEnter(a.id); }}
                onMouseEnter={() => setHoverId(a.id)}
                onMouseLeave={() => setHoverId(null)}
                className="absolute -translate-x-1/2 -translate-y-1/2 group/pin z-10"
                style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
              >
                <span className={`relative flex h-3 w-3 ${isCurrent ? 'scale-125' : ''} transition-transform`}>
                  {isCurrent && (
                    <span className="absolute inline-flex h-full w-full rounded-full bg-primary opacity-60 animate-ping" />
                  )}
                  <span className={`relative inline-flex rounded-full h-3 w-3 border-2 border-white shadow-md ${meta.dot}`} />
                </span>
                {/* 悬停地名牌 */}
                <AnimatePresence>
                  {(hoverId === a.id || isCurrent) && (
                    <motion.div
                      initial={{ opacity: 0, y: 4, scale: 0.94 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 2, scale: 0.96 }}
                      className="absolute left-1/2 -translate-x-1/2 -top-9 whitespace-nowrap px-2.5 py-1.5 rounded-lg bg-text-main/90 text-white text-[10px] font-black shadow-lg pointer-events-none z-20"
                    >
                      {a.name} · {a.onlineCount} 人
                    </motion.div>
                  )}
                </AnimatePresence>
              </button>
            );
          })}

          {/* 选点图钉 + 半径圈 */}
          <AnimatePresence>
            {pinPx && (
              <>
                <motion.div
                  key="ring"
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.6 }}
                  className="absolute rounded-full border-2 border-dashed border-primary/70 z-0 pointer-events-none"
                  style={{
                    left: `${pinPx.x * 100}%`,
                    top: `${pinPx.y * 100}%`,
                    width: radiusPx * 2,
                    height: radiusPx * 2,
                    transform: 'translate(-50%, -50%)',
                    background: 'radial-gradient(circle, rgba(26,115,232,0.10) 0%, rgba(26,115,232,0.03) 70%, transparent 75%)',
                  }}
                />
                <motion.div
                  key="pin"
                  initial={{ opacity: 0, y: -14, scale: 0.7 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.8 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                  className="absolute -translate-x-1/2 -translate-y-full z-20 pointer-events-none"
                  style={{ left: `${pinPx.x * 100}%`, top: `${pinPx.y * 100}%` }}
                >
                  <MapPin size={30} className="text-primary fill-primary/15" strokeWidth={2.4} />
                </motion.div>
              </>
            )}
          </AnimatePresence>

          {/* 指北针 + 图例 */}
          <div className="absolute top-3 right-3 flex flex-col items-end gap-2 pointer-events-none">
            <div className="w-10 h-10 rounded-full bg-white/85 backdrop-blur border border-border-base flex flex-col items-center justify-center shadow-sm">
              <span className="text-[8px] font-black text-rose-500 leading-none">N</span>
              <span className="text-[6px] text-text-muted leading-none mt-0.5">↑</span>
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-white/85 backdrop-blur border border-border-base shadow-sm">
              <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                {(Object.keys(VIBE_META) as WorldVibe[]).map(v => (
                  <span key={v} className="flex items-center gap-1 text-[8px] font-black text-text-muted">
                    <span className={`w-1.5 h-1.5 rounded-full ${VIBE_META[v].dot}`} />
                    {VIBE_META[v].label}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* 未选点提示 */}
          <AnimatePresence>
            {!selected && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute left-1/2 -translate-x-1/2 bottom-5 z-10 px-4 py-2 rounded-full bg-text-main/80 text-white text-[11px] font-black backdrop-blur shadow-lg"
              >
                点击地图任意位置 · 检索附近的人与空间
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── 右:选点结果面板 ────────────────────────────────────────── */}
      <div className="space-y-4">
        {/* 搜索 */}
        <div className="bg-white rounded-[1.5rem] border border-border-base p-4">
          <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-surface border border-border-base/70 focus-within:border-primary/50 transition-colors">
            <Search size={14} className="text-text-muted flex-shrink-0" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="搜索空间 / 地址(如:西湖、涩谷、创业大街)"
              className="bg-transparent outline-none text-xs font-semibold text-text-main placeholder:text-text-muted/70 w-full"
            />
            {query && (
              <button onClick={() => setQuery('')} className="text-text-muted hover:text-text-main text-[10px] font-black flex-shrink-0">
                清空
              </button>
            )}
          </div>
          {searchHits.length > 0 && (
            <div className="mt-2 divide-y divide-border-base/60">
              {searchHits.map(a => (
                <button
                  key={a.id}
                  onClick={() => onEnter(a.id)}
                  className="w-full text-left px-3 py-2.5 hover:bg-surface/60 transition-colors flex items-center gap-2"
                >
                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${VIBE_META[a.vibe].dot}`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-black text-text-main truncate">{a.name}</div>
                    <div className="text-[10px] text-text-muted font-medium truncate">{a.address}</div>
                  </div>
                  <span className="text-[10px] font-black text-primary flex-shrink-0">进入</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 选点详情 */}
        <div className="bg-white rounded-[1.5rem] border border-border-base overflow-hidden">
          <div className="px-5 py-4 border-b border-border-base">
            <h3 className="text-sm font-black text-text-main tracking-tight flex items-center gap-2">
              <MapPin size={15} className="text-primary" />
              {selected ? '附近的虚拟空间' : '还没有选点'}
            </h3>
            {selected && (
              <p className="text-[10px] text-text-muted font-medium mt-0.5">
                {selected.label ? `以「${selected.label}」为中心` : `坐标 ${selected.geo.lat.toFixed(2)}, ${selected.geo.lng.toFixed(2)}`} · 按距离排序
              </p>
            )}
          </div>

          {selected ? (
            <div className="p-4">
              {/* 检索半径 */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-black text-text-muted uppercase tracking-widest">检索半径</span>
                  <span className="text-[10px] font-black text-primary">{radiusLabel}</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={5000}
                  step={10}
                  value={radiusKm}
                  onChange={e => setRadiusKm(Number(e.target.value))}
                  className="w-full accent-primary"
                />
              </div>

              {/* 附近空间列表 */}
              <div className="space-y-2 max-h-[280px] overflow-y-auto no-scrollbar">
                {nearby
                  .filter(n => n.km <= radiusKm)
                  .map(({ area: a, km }) => {
                    const meta = VIBE_META[a.vibe];
                    const isCurrent = a.id === currentAreaId;
                    return (
                      <motion.button
                        key={a.id}
                        initial={{ opacity: 0, x: 12 }}
                        animate={{ opacity: 1, x: 0 }}
                        onClick={() => onEnter(a.id)}
                        className="w-full text-left p-3 rounded-xl border-2 transition-all hover:border-primary/40 hover:shadow-sm hover:shadow-primary/5 bg-white"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${meta.dot}`}>
                            <meta.icon size={14} className="text-white" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-black text-text-main truncate">{a.name}</span>
                              {isCurrent && <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[8px] font-black flex-shrink-0">当前</span>}
                            </div>
                            <div className="text-[10px] text-text-muted font-medium truncate">{a.address}</div>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <div className="text-[11px] font-black text-text-main">{fmtDistance(km)}</div>
                            <div className="flex items-center justify-end gap-0.5 text-[9px] font-black text-text-muted">
                              <Users size={9} />{a.onlineCount}
                            </div>
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                {nearby.filter(n => n.km <= radiusKm).length === 0 && (
                  <div className="py-8 text-center">
                    <div className="text-2xl mb-2">🗺️</div>
                    <p className="text-xs font-black text-text-muted">这个半径内暂无活跃空间</p>
                    <p className="text-[10px] text-text-muted/70 font-medium mt-1">试试拉大检索半径,或直接点地图上的彩点</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="py-10 px-5 text-center">
              <div className="text-2xl mb-2">📍</div>
              <p className="text-xs font-black text-text-muted">在地图上点一下,世界就会展开</p>
              <p className="text-[10px] text-text-muted/70 font-medium mt-1 leading-relaxed">
                也可以直接点击地图上的彩色圆点,立即进入那个空间
              </p>
            </div>
          )}
        </div>

        {/* 说明 */}
        <div className="bg-white rounded-[1.5rem] border border-border-base p-4 text-[10px] text-text-muted/80 font-medium leading-relaxed">
          原型说明:地图为示意投影渲染(不请求外部瓦片,零外链);距离按真实经纬度
          haversine 大圆距离计算。M4 接入真实地图服务与后端检索 API。
        </div>
      </div>
    </div>
  );
}
