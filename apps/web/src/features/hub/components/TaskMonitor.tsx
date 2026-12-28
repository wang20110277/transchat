import { motion } from 'motion/react';
import {
  ArrowLeft,
  Bot,
  CheckCircle2,
  Circle,
  Clock,
  Cpu,
  Database,
  FileCode,
  FileText,
  Layers,
  MoreVertical,
  Play,
  Search,
  Settings2,
  ShieldAlert,
  Terminal,
  Zap,
} from 'lucide-react';

/**
 * 任务步骤行（done / active / pending 三态）
 * M3-1 的 AgentStep 推进将直接复用此组件。
 */
export function TaskDetailStep({ status, label, time }: { status: 'done' | 'active' | 'pending', label: string, time?: string }) {
  return (
    <div className="flex items-start gap-4">
      <div className={`
        relative z-10 w-7 h-7 rounded-2xl flex items-center justify-center border-2
        ${status === 'done' ? 'bg-green-500 border-green-300 text-white' : status === 'active' ? 'bg-primary border-primary/30 text-white shadow-lg shadow-primary/20' : 'bg-surface border-border-base text-text-muted'}
      `}>
        {status === 'done' ? <CheckCircle2 size={16} /> : status === 'active' ? <Clock size={16} /> : <Circle size={16} />}
      </div>
      <div className="flex-1 pt-0.5">
        <p className={`text-sm font-black tracking-tight ${status === 'active' ? 'text-text-main' : 'text-text-muted opacity-80'}`}>{label}</p>
        {status === 'active' && <span className="text-[8px] font-black text-primary uppercase tracking-[0.2em]">核对中...</span>}
      </div>
      {time && <span className="text-[10px] font-black text-text-muted opacity-40 pt-1">@{time}</span>}
    </div>
  );
}

/** 智能体关联资产卡片 */
export function MonitorAsset({ icon: Icon, name, size, status, active }: { icon: any, name: string, size: string, status: string, active?: boolean }) {
  return (
    <div className={`p-4 rounded-2xl border transition-all flex items-center gap-4 ${active ? 'bg-surface border-primary' : 'bg-white border-border-base hover:bg-surface'}`}>
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${active ? 'bg-primary text-white' : 'bg-surface text-text-muted'}`}>
        <Icon size={18} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-[11px] font-black text-text-main truncate tracking-tight">{name}</div>
        <div className="text-[9px] font-bold text-text-muted uppercase tracking-tighter">{size} • {status}</div>
      </div>
      <MoreVertical size={14} className="text-text-muted" />
    </div>
  );
}

/** 算力消耗进度条 */
export function MonitorMetric({ label, value, color }: { label: string, value: number, color: string }) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-text-muted">
        <span>{label}</span>
        <span className="text-text-main">{value}%</span>
      </div>
      <div className="h-1.5 bg-surface border border-border-base rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          className={`h-full ${color}`}
        />
      </div>
    </div>
  );
}
