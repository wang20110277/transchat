import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Check,
  Compass,
  Globe,
  Hand,
  MapPin,
  MessageCircle,
  Navigation,
  Radio,
  UserPlus,
  Users,
} from 'lucide-react';

import { MOCK_WORLD_AREAS } from '@transchat/data';
import type { WorldArea, WorldResident, WorldVibe } from '@transchat/types';

import WorldScene from './WorldScene';
import WorldMap, { VIBE_META, haversineKm, fmtDistance } from './WorldMap';

/**
 * 虚拟世界（M3-3：地图选点 + three.js 真 3D 物理空间）
 * 两段式导航:「世界地图」选任意地理位置 → 检索附近同物理世界的人与空间 →
 * 进入对应 vibe 的 3D 物理环境(office/campus/community/coworking/landmark/travel)。
 * 坐标仍由本地 tick 模拟「服务端插值下发」,M4 换 WS 后改为真实驱动。
 * 入口在智能中心(features/hub)的「虚拟世界」Tab,经 lazy 分包。
 */

// ---------------------------------------------------------------------------
// 工具
// ---------------------------------------------------------------------------

/** 首字母 Avatar（本地生成,不引入外链图片 —— 对齐 M0-2 收敛外链的原则） */
function SeedAvatar({ seed, size = 40, ring, muted }: { seed: string; size?: number; ring?: 'primary' | 'friends'; muted?: boolean }) {
  const palette = ['#059669', '#10b981', '#0ea5e9', '#8b5cf6', '#f59e0b', '#ef4444'];
  const bg = palette[(seed.codePointAt(0) || 0) % palette.length];
  return (
    <div
      className={`flex items-center justify-center rounded-full font-black text-white select-none flex-shrink-0 ${ring === 'primary' ? 'ring-2 ring-offset-2 ring-primary' : ring === 'friends' ? 'ring-2 ring-offset-2 ring-accent' : ''} ${muted ? 'opacity-40 grayscale' : ''}`}
      style={{ width: size, height: size, backgroundColor: bg, fontSize: size * 0.45 }}
    >
      {seed.slice(0, 1)}
    </div>
  );
}

const presenceDot: Record<WorldResident['presence'], string> = {
  online: 'bg-emerald-500',
  idle: 'bg-amber-400',
  away: 'bg-gray-300',
};

// ---------------------------------------------------------------------------
// 主页面
// ---------------------------------------------------------------------------

type WorldStage = 'map' | 'space';

export default function WorldPage() {
  const [stage, setStage] = useState<WorldStage>('map');
  const [activeAreaId, setActiveAreaId] = useState(MOCK_WORLD_AREAS[0].id);
  const [residents, setResidents] = useState<WorldResident[]>(MOCK_WORLD_AREAS[0].residents);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** 打招呼/加好友后的轻提示(替代 alert) */
  const showToast = (text: string) => {
    setToast(text);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  };

  // 切区域时重置居民(原型内不做跨区迁移)
  useEffect(() => {
    const area = MOCK_WORLD_AREAS.find(a => a.id === activeAreaId);
    setResidents(area ? [...area.residents] : []);
  }, [activeAreaId]);

  // 本地 tick:模拟服务端插值下发的实时坐标(M4 换 WS)
  useEffect(() => {
    const timer = setInterval(() => {
      setResidents(prev =>
        prev.map(r => {
          // 数字人驻留不动;away 的人几乎不动;其余小幅游走
          if (r.isDigitalHuman || r.presence === 'away') return r;
          const dx = (Math.random() - 0.5) * 0.02;
          const dy = (Math.random() - 0.5) * 0.02;
          return {
            ...r,
            position: {
              x: Math.min(0.92, Math.max(0.08, r.position.x + dx)),
              y: Math.min(0.92, Math.max(0.08, r.position.y + dy)),
            },
            heading: (r.heading + (Math.random() - 0.5) * 30 + 360) % 360,
          };
        }),
      );
    }, 1200);
    return () => clearInterval(timer);
  }, []);

  const area = useMemo(
    () => MOCK_WORLD_AREAS.find(a => a.id === activeAreaId) ?? MOCK_WORLD_AREAS[0],
    [activeAreaId],
  );

  const onlineCount = residents.filter(r => r.presence === 'online').length + 1; // +「我」

  /** 从地图进入某个空间 */
  const enterArea = (areaId: string) => {
    setActiveAreaId(areaId);
    setStage('space');
    const target = MOCK_WORLD_AREAS.find(a => a.id === areaId);
    if (target) showToast(`已进入「${target.name}」`);
  };

  const befriend = (id: string) => {
    setResidents(prev => prev.map(r => (r.id === id ? { ...r, friendState: 'pending' } : r)));
    showToast('已发送好友申请,待对方通过');
  };

  const greet = (id: string) => {
    const target = residents.find(r => r.id === id);
    showToast(target ? `已向 ${target.name} 挥手 👋` : '已挥手');
  };

  /** 我距当前空间多远(顶部面包屑展示) */
  const myGeo = MOCK_WORLD_AREAS[0].geo; // 原型:我常驻第一个区域坐标
  const distToArea = fmtDistance(haversineKm(myGeo, area.geo));

  return (
    <div className="flex-1 overflow-hidden flex flex-col bg-surface">
      {/* ── 顶栏:两段式导航 ─────────────────────────────────────────── */}
      <div className="bg-white px-4 md:px-8 pt-5 pb-4 border-b border-border-base flex-shrink-0 z-20">
        <div className="max-w-6xl mx-auto w-full">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-xl font-black text-text-main tracking-tighter flex items-center gap-2">
                <Globe className="text-primary" size={22} />
                虚拟世界
              </h1>
              <p className="text-[10px] text-text-muted font-black uppercase tracking-[0.2em] mt-0.5">
                Virtual World · 选一个坐标,遇见同一片地理的人
              </p>
            </div>
            <div className="flex items-center gap-2">
              {/* 两段式 stage 切换 */}
              <div className="flex items-center gap-0.5 p-1 rounded-xl bg-surface border border-border-base">
                <button
                  onClick={() => setStage('map')}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black flex items-center gap-1.5 transition-all ${stage === 'map' ? 'bg-white shadow-sm text-primary' : 'text-text-muted hover:text-text-main'}`}
                >
                  <Compass size={13} /> 地图
                </button>
                <button
                  onClick={() => setStage('space')}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black flex items-center gap-1.5 transition-all ${stage === 'space' ? 'bg-white shadow-sm text-primary' : 'text-text-muted hover:text-text-main'}`}
                >
                  <MapPin size={13} /> 空间
                </button>
              </div>
              {stage === 'space' && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-100 text-[10px] font-black text-emerald-700">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                  LIVE · {onlineCount} 人在线
                </div>
              )}
            </div>
          </div>

          {/* 面包屑:我的位置 → 当前空间 */}
          {stage === 'space' && (
            <div className="mt-4 flex items-center gap-2 flex-wrap">
              <button
                onClick={() => setStage('map')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-border-base bg-white/60 text-text-muted hover:border-text-muted hover:text-text-main text-[10px] font-black transition-all"
              >
                <ArrowLeft size={12} /> 世界地图
              </button>
              <span className="text-text-muted/50 text-[10px] font-black">/</span>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border-2 border-primary bg-white shadow-sm shadow-primary/10">
                <span className={`w-2 h-2 rounded-full ${VIBE_META[area.vibe].dot}`} />
                <span className="text-[10px] font-black text-text-main">{area.name}</span>
                <span className="text-[10px] font-black text-text-muted">· 距你 {distToArea}</span>
              </div>
              <span className="text-[10px] font-medium text-text-muted">
                {VIBE_META[area.vibe].label} · {area.residents.length} 人在场
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ── 主体 ─────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto">
        {stage === 'map' ? (
          <div className="max-w-6xl mx-auto w-full p-4 md:p-8">
            <WorldMap areas={MOCK_WORLD_AREAS} currentAreaId={activeAreaId} onEnter={enterArea} />
          </div>
        ) : (
          <div className="max-w-6xl mx-auto w-full p-4 md:p-8 grid lg:grid-cols-[1fr_360px] gap-6 items-start">
            {/* 3D 物理空间 */}
            <div className="bg-white rounded-[1.5rem] border border-border-base overflow-hidden">
              <div className="px-5 py-4 border-b border-border-base flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-text-main tracking-tight flex items-center gap-2">
                    <MapPin size={15} className="text-primary" />
                    实时物理空间 · {VIBE_META[area.vibe].label}
                  </h3>
                  <p className="text-[10px] text-text-muted font-medium mt-0.5">
                    拖拽旋转视角 · 滚轮缩放 · 点击场景中的人可直接互动
                  </p>
                </div>
              </div>
              <WorldScene area={area} residents={residents} onGreet={greet} onBefriend={befriend} />
            </div>

            {/* 右侧:在场居民 + 我的隐私 */}
            <div className="space-y-4">
              <div className="bg-white rounded-[1.5rem] border border-border-base overflow-hidden">
                <div className="px-5 py-4 border-b border-border-base flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users size={16} className="text-primary" />
                    <h3 className="text-sm font-black text-text-main tracking-tight">在场的人</h3>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black border bg-surface text-text-muted">
                    {VIBE_META[area.vibe].hint}
                  </span>
                </div>
                <div className="divide-y divide-border-base/60">
                  {residents.map(r => <ResidentRow key={r.id} resident={r} onGreet={greet} onBefriend={befriend} />)}
                </div>
                <div className="px-5 py-3 bg-surface/60 border-t border-border-base flex items-center gap-2 text-[10px] font-medium text-text-muted">
                  <Navigation size={12} />
                  你已进入「{area.name}」,位置仅同区域可见(可见半径 {residents[0]?.visibilityMeters ?? 800}m)
                </div>
              </div>

              {/* 我的信息 + 隐私说明 */}
              <div className="bg-white rounded-[1.5rem] border border-border-base p-5">
                <div className="flex items-center gap-3">
                  <SeedAvatar seed="我" size={44} ring="primary" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-black text-text-main">我</div>
                    <div className="text-[11px] text-text-muted font-medium">正在 {area.name}</div>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <div className="p-3 rounded-xl bg-surface flex items-center gap-2">
                    <Radio size={14} className="text-primary flex-shrink-0" />
                    <div className="text-[10px] font-black text-text-main leading-tight">实时位置<div className="text-text-muted font-medium">已共享给本区</div></div>
                  </div>
                  <div className="p-3 rounded-xl bg-surface flex items-center gap-2">
                    <Hand size={14} className="text-primary flex-shrink-0" />
                    <div className="text-[10px] font-black text-text-main leading-tight">免打扰<div className="text-text-muted font-medium">挥手=轻打扰</div></div>
                  </div>
                </div>
                <p className="mt-4 text-[10px] text-text-muted/80 font-medium leading-relaxed">
                  原型说明:地图为示意投影(零外链),距离按真实经纬度计算;空间由 three.js 实时渲染,坐标由本地 tick 模拟。M4 接入真实地图与 API。
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 轻提示 */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            className="fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 z-[120] px-5 py-3 bg-text-main text-white text-xs font-black rounded-full shadow-xl shadow-black/20"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 居民行(右侧名单)
// ---------------------------------------------------------------------------

function ResidentRow({ resident: r, onGreet, onBefriend }: { resident: WorldResident; onGreet: (id: string) => void; onBefriend: (id: string) => void }) {
  return (
    <div className="px-5 py-4 flex items-center gap-3 hover:bg-surface/40 transition-colors">
      <SeedAvatar seed={r.avatarSeed} size={40} muted={r.presence === 'away'} ring={r.friendState === 'friends' ? 'friends' : undefined} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-black text-text-main">{r.name}</span>
          {r.isDigitalHuman && (
            <span className="px-1.5 py-0.5 rounded bg-violet-50 text-violet-600 border border-violet-100 text-[9px] font-black">数字人</span>
          )}
          <span className={`w-1.5 h-1.5 rounded-full ${presenceDot[r.presence]}`} />
        </div>
        <p className="text-[11px] text-text-muted font-medium truncate">{r.tagline}</p>
      </div>
      <div className="flex items-center gap-1.5 flex-shrink-0">
        {r.friendState === 'none' && (
          <button
            onClick={() => onBefriend(r.id)}
            className="w-8 h-8 rounded-xl bg-primary/10 text-primary hover:bg-primary hover:text-white transition-all flex items-center justify-center"
            title="加好友"
          >
            <UserPlus size={14} strokeWidth={2.5} />
          </button>
        )}
        {r.friendState === 'pending' && (
          <span className="px-2 py-1 rounded-lg bg-surface text-text-muted text-[10px] font-black flex items-center gap-1">
            <Check size={11} /> 待通过
          </span>
        )}
        {r.friendState === 'friends' && (
          <button
            onClick={() => onGreet(r.id)}
            className="w-8 h-8 rounded-xl bg-accent/10 text-accent hover:bg-accent hover:text-white transition-all flex items-center justify-center"
            title="发消息"
          >
            <MessageCircle size={14} strokeWidth={2.5} />
          </button>
        )}
        <button
          onClick={() => onGreet(r.id)}
          className="w-8 h-8 rounded-xl bg-surface text-text-muted hover:bg-primary/10 hover:text-primary transition-all flex items-center justify-center"
          title="挥手"
        >
          <Hand size={14} strokeWidth={2.5} />
        </button>
      </div>
      {r.presence === 'away' && (
        <span className="sr-only">已离开</span>
      )}
    </div>
  );
}
