import { motion } from 'motion/react';
import type { ReactNode } from 'react';

import { MOCK_AGENTS } from '@transchat/data';
import type { Agent } from '@transchat/types';
import {
  ArrowLeft,
  Clock,
  FileCode,
  FileText,
  Layers,
  Play,
  Search,
  Settings2,
  Terminal,
  Workflow,
  Zap,
} from 'lucide-react';

import { MonitorAsset, MonitorMetric, TaskDetailStep } from './components/TaskMonitor';

/** 自动化智能体列表 + 详情（运行监控 / 实时日志 / 资产与算力） */
export function AgentView({ selectedAgentId, setSelectedAgentId }: { selectedAgentId: string | null, setSelectedAgentId: (id: string) => void }) {
  const selectedAgent = MOCK_AGENTS.find(a => a.id === selectedAgentId);

  return (
    <div className="flex-1 flex overflow-hidden flex-col md:flex-row">
      {/* Agent Sidebar */}
      <div className={`
        ${selectedAgentId ? 'hidden md:flex' : 'flex'}
        w-full md:w-80 border-r border-border-base bg-white flex-col h-full flex-shrink-0
      `}>
        <div className="p-4 border-b border-border-base flex items-center justify-between bg-surface/30">
          <h2 className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">存量任务列表</h2>
          <button className="p-1.5 text-text-muted hover:text-text-main"><Search size={16} /></button>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          {MOCK_AGENTS.map(agent => (
            <AgentListItem
              key={agent.id}
              agent={agent}
              selected={selectedAgentId === agent.id}
              onSelect={() => setSelectedAgentId(agent.id)}
            />
          ))}

        </div>
      </div>

      {/* Agent Detail */}
      {selectedAgent ? (
        <div className={`
          ${selectedAgentId ? 'flex' : 'hidden md:flex'}
          flex-1 flex flex-col bg-surface overflow-hidden
        `}>
          <AgentDetailHeader agent={selectedAgent} onBack={() => setSelectedAgentId(null)} />

          <div className="flex-1 overflow-y-auto lg:overflow-hidden flex flex-col lg:flex-row gap-6 p-4 md:p-6">
            <div className="flex flex-col gap-6 lg:flex-1 lg:overflow-y-auto">
              <ActiveWorkflowCard />
              <TerminalLogs />
            </div>

            <div className="w-full lg:w-80 flex flex-col gap-6">
              <div className="bg-white rounded-[2rem] p-6 border border-border-base shadow-sm">
                <h4 className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em] mb-4">关联资产</h4>
                <div className="space-y-2">
                  <MonitorAsset icon={FileText} name="audit_report_q1.xlsx" size="2.4MB" status="已挂载" />
                  <MonitorAsset icon={FileCode} name="engine.kernel.py" size="12KB" status="运行中" active />
                </div>
              </div>

              <div className="bg-white rounded-[2rem] p-6 border border-border-base shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <h4 className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">算力消耗</h4>
                  <span className="text-[8px] font-black text-green-500 uppercase px-2 py-0.5 bg-green-500/10 rounded-full border border-green-500/20">Optimal</span>
                </div>

                <div className="space-y-6">
                  <MonitorMetric label="CPU Usage" value={42} color="bg-primary" />
                  <MonitorMetric label="RAM Capacity" value={68} color="bg-teal-500" />
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-text-muted">
          <Zap size={48} className="mb-4 opacity-5" />
          <p className="text-[10px] font-black uppercase tracking-[0.3em]">请从侧边栏选择活跃智能体</p>
        </div>
      )}
    </div>
  );
}

function AgentListItem({ agent, selected, onSelect }: { agent: Agent, selected: boolean, onSelect: () => void }): ReactNode {
  return (
    <div
      onClick={onSelect}
      className={`
        mx-2 px-4 py-4 mb-1 rounded-2xl cursor-pointer transition-all border-2
        ${selected ? 'bg-surface border-primary shadow-sm' : 'border-transparent hover:bg-surface/50'}
      `}
    >
      <div className="flex items-center gap-4 mb-3">
        <div className="relative">
          <div className="w-12 h-12 rounded-2xl overflow-hidden border border-border-base bg-white p-0.5">
            <img src={agent.avatar} alt={agent.name} className="w-full h-full object-cover rounded-xl" />
          </div>
          <div className={`
            absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white
            ${agent.status === 'running' ? 'bg-primary animate-pulse' : agent.status === 'idle' ? 'bg-green-500' : 'bg-gray-300'}
          `} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-black text-sm text-text-main truncate tracking-tight">{agent.name}</h3>
          <div className="flex items-center gap-1.5 mt-0.5">
            <div className={`w-1.5 h-1.5 rounded-full ${agent.status === 'running' ? 'bg-primary' : 'bg-green-500'}`} />
            <span className="text-[8px] font-black text-text-muted uppercase tracking-widest">{agent.status}</span>
          </div>
        </div>
      </div>
      <p className="text-[11px] text-text-muted line-clamp-2 font-medium leading-[1.4]">{agent.description}</p>
    </div>
  );
}

function AgentDetailHeader({ agent, onBack }: { agent: Agent, onBack: () => void }) {
  return (
    <div className="h-16 bg-white border-b border-border-base px-6 flex items-center justify-between flex-shrink-0">
      <div className="flex items-center gap-4">
        <button
          onClick={onBack}
          className="md:hidden p-2 -ml-2 text-text-muted hover:text-primary transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="flex flex-col">
          <h2 className="text-sm font-black text-text-main uppercase tracking-tight">{agent.name}</h2>
          <div className="flex gap-2 mt-1">
            {agent.skills.map(s => (
              <span key={s} className="text-[8px] font-black text-primary uppercase tracking-widest bg-primary/5 px-2 py-0.5 rounded-full border border-primary/10">#{s}</span>
            ))}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button className="px-6 py-2 bg-text-main text-white font-black rounded-xl text-[10px] hover:bg-black transition-all flex items-center gap-2 shadow-lg shadow-black/10 uppercase tracking-widest">
          <Play size={12} fill="white" strokeWidth={3} />
          <span className="hidden sm:inline">唤醒</span>
        </button>
        <button className="p-2 border border-border-base text-text-muted rounded-xl hover:text-text-main hover:border-text-main transition-all">
          <Settings2 size={18} />
        </button>
      </div>
    </div>
  );
}

function ActiveWorkflowCard() {
  return (
    <div className="bg-white rounded-[2.5rem] p-6 md:p-8 border border-border-base shadow-sm relative overflow-hidden">
      <div className="absolute top-0 right-0 p-8 opacity-[0.03]">
        <Workflow size={120} className="text-text-main rotate-12" />
      </div>

      <div className="relative z-10 space-y-8">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-surface text-primary rounded-3xl flex items-center justify-center border border-border-base shadow-sm flex-shrink-0">
            <Terminal size={28} strokeWidth={1.5} />
          </div>
          <div>
            <h4 className="text-base md:text-lg font-black text-text-main tracking-tight">Q1 营收审计及深度清洗</h4>
            <p className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em] mt-1">Session Protocol: 0x402</p>
          </div>
        </div>

        <div className="space-y-4">
          <TaskDetailStep status="done" label="检测数据完整性并补全索引" time="12:01" />
          <TaskDetailStep status="done" label="逻辑审计: 过滤非标准记录" time="12:03" />
          <TaskDetailStep status="active" label="跨表联立: 匹配全局成本分布" time="12:05" />
          <TaskDetailStep status="pending" label="自动生成可视化研判报告" />
        </div>

        <div className="pt-6 border-t border-border-base flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 px-4 py-2 bg-surface rounded-full border border-border-base w-full sm:w-auto">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
              className="w-4 h-4 border-2 border-primary/20 border-t-primary rounded-full"
            />
            <span className="text-[10px] font-black text-primary uppercase tracking-[0.2em]">计算中</span>
          </div>
          <button className="text-[10px] font-black text-red-400 hover:text-red-600 transition-colors uppercase tracking-[0.2em]">强制中断</button>
        </div>
      </div>
    </div>
  );
}

function TerminalLogs() {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-2">
        <h3 className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em] flex items-center gap-2">
          <Layers size={14} />
          实时系统日志
        </h3>
      </div>
      <div className="bg-text-main rounded-[1.5rem] p-5 text-[10px] font-mono text-white/40 leading-relaxed shadow-2xl border border-white/5 space-y-1">
        <div className="flex gap-2">
          <span className="text-primary font-black">[READY]</span>
          <span>Env virtualized successfully.</span>
        </div>
        <div className="flex gap-2 text-white/80">
          <span className="animate-pulse">_</span>
          <span>Execution cursor at Line 245...</span>
        </div>
      </div>
    </div>
  );
}
