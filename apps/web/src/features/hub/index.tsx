import { Suspense, lazy, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bot,
  Plus,
  Sparkles,
  Video,
  Zap,
  Camera,
  Search,
  Cpu,
  X,
  Wand2,
  ShieldAlert,
  CheckCircle2,
  Globe,
} from 'lucide-react';

import DigitalHumanPage from '../../pages/DigitalHumanPage';
// 虚拟世界含 three.js（体积大），lazy 分包:不进主 bundle,首次切 Tab 才加载
const WorldPage = lazy(() => import('../../pages/WorldPage'));
import { AVAILABLE_SKILLS } from '@transchat/data';
import { AssistantView } from './AssistantView';
import { AgentView } from './AgentView';

type HubTab = 'assistant' | 'agent' | 'digital-human' | 'world';

/**
 * 智能中心（M3-0 已从 826 行单文件拆分到 src/features/hub/）：
 * - AssistantView —— AI 助手
 * - AgentView     —— 自动化智能体
 * - 数字人复用 src/pages/DigitalHumanPage
 * - WorldPage     —— 虚拟世界（同区域交友,入口在此）
 * 新建弹窗与技能仓库抽屉属于跨 Tab 共享 UI，保留在此壳层。
 */
export default function IntelligenceHub() {
  const [activeMainTab, setActiveMainTab] = useState<HubTab>('assistant');
  const [activeSubTab, setActiveSubTab] = useState('全部');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [showSkillRepo, setShowSkillRepo] = useState(false);

  const toggleSkill = (id: string) => {
    setSelectedSkills(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  return (
    <div className="flex-1 overflow-hidden flex flex-col bg-surface font-sans">
      {/* Header */}
      <div className="bg-white p-4 border-b border-border-base flex-shrink-0 z-20">
        <div className="max-w-6xl mx-auto w-full flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div>
              <h1 className="text-xl font-black text-text-main tracking-tighter flex items-center gap-2">
                <div className="relative">
                  <motion.div
                    animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.8, 0.5] }}
                    transition={{ repeat: Infinity, duration: 4 }}
                    className="absolute inset-0 blur-lg bg-primary/20 -z-10"
                  />
                  <Sparkles className="text-primary" size={24} />
                </div>
                智能中心
              </h1>
              <p className="text-[10px] text-text-muted font-black uppercase tracking-[0.2em] mt-0.5">Intelligence Hub</p>
            </div>

            {/* Desktop Switcher */}
            <div className="hidden md:flex bg-surface p-1 rounded-xl">
              <button
                onClick={() => setActiveMainTab('assistant')}
                className={`px-4 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-2 ${activeMainTab === 'assistant' ? 'bg-white shadow-sm text-primary' : 'text-text-muted hover:text-text-main'}`}
              >
                <Bot size={14} />
                AI 助手
              </button>
              <button
                onClick={() => setActiveMainTab('agent')}
                className={`px-4 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-2 ${activeMainTab === 'agent' ? 'bg-white shadow-sm text-primary' : 'text-text-muted hover:text-text-main'}`}
              >
                <Zap size={14} />
                智能体
              </button>
              <button
                onClick={() => setActiveMainTab('digital-human')}
                className={`px-4 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-2 ${activeMainTab === 'digital-human' ? 'bg-white shadow-sm text-primary' : 'text-text-muted hover:text-text-main'}`}
              >
                <Video size={14} />
                数字人
              </button>
              <button
                onClick={() => setActiveMainTab('world')}
                className={`px-4 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-2 ${activeMainTab === 'world' ? 'bg-white shadow-sm text-primary' : 'text-text-muted hover:text-text-main'}`}
              >
                <Globe size={14} />
                虚拟世界
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Mobile Switcher Toggle */}
            <div className="flex md:hidden bg-surface p-1 rounded-xl border border-border-base">
              <button
                onClick={() => setActiveMainTab('assistant')}
                className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${activeMainTab === 'assistant' ? 'bg-white shadow-sm text-primary' : 'text-text-muted'}`}
              >
                <Bot size={20} />
              </button>
              <button
                onClick={() => setActiveMainTab('agent')}
                className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${activeMainTab === 'agent' ? 'bg-white shadow-sm text-primary' : 'text-text-muted'}`}
              >
                <Zap size={20} />
              </button>
              <button
                onClick={() => setActiveMainTab('digital-human')}
                className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${activeMainTab === 'digital-human' ? 'bg-white shadow-sm text-primary' : 'text-text-muted'}`}
              >
                <Video size={20} />
              </button>
              <button
                onClick={() => setActiveMainTab('world')}
                className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${activeMainTab === 'world' ? 'bg-white shadow-sm text-primary' : 'text-text-muted'}`}
              >
                <Globe size={20} />
              </button>
            </div>

            <button
              onClick={() => setShowCreateModal(true)}
              className="w-10 h-10 md:w-auto md:px-5 md:py-2 ai-gradient-bg text-white font-black rounded-xl flex items-center justify-center gap-2 hover:opacity-90 transition-all text-xs uppercase tracking-tight shadow-lg shadow-primary/20"
            >
              <Plus size={14} strokeWidth={3} />
              <span className="hidden md:block">
                新建{activeMainTab === 'assistant' ? '助手' : activeMainTab === 'agent' ? '智能体' : activeMainTab === 'world' ? '' : '数字人'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {activeMainTab === 'assistant' ? (
        <AssistantView activeSubTab={activeSubTab} setActiveSubTab={setActiveSubTab} />
      ) : activeMainTab === 'agent' ? (
        <AgentView selectedAgentId={selectedAgentId} setSelectedAgentId={setSelectedAgentId} />
      ) : activeMainTab === 'world' ? (
        <Suspense
          fallback={
            <div className="flex-1 flex items-center justify-center bg-surface">
              <div className="flex flex-col items-center gap-3">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
                  className="w-8 h-8 rounded-full border-[3px] border-surface border-t-primary"
                />
                <div className="text-[11px] font-black text-text-muted tracking-widest">正在构建 3D 空间…</div>
              </div>
            </div>
          }
        >
          <WorldPage />
        </Suspense>
      ) : (
        <DigitalHumanPage />
      )}

      {/* Shared Create Modal Mock */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCreateModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-lg rounded-[2rem] shadow-2xl overflow-hidden z-10"
            >
              <div className="p-8">
                <h2 className="text-2xl font-black text-text-main mb-6 tracking-tight flex items-center gap-2">
                  <div className="p-2 bg-primary/10 rounded-xl text-primary">
                    {activeMainTab === 'assistant' ? <Bot size={24} /> : activeMainTab === 'agent' ? <Zap size={24} /> : <Video size={24} />}
                  </div>
                  新建{activeMainTab === 'assistant' ? ' AI 助手' : activeMainTab === 'agent' ? ' 自动化智能体' : ' 灵动数字人'}
                </h2>
                <div className="space-y-6">
                  {activeMainTab === 'digital-human' ? (
                    <div className="space-y-6">
                      <div className="flex gap-6 items-center">
                        <div className="w-32 h-32 bg-surface rounded-3xl border-2 border-dashed border-border-base flex flex-col items-center justify-center text-text-muted cursor-pointer hover:bg-white hover:border-primary transition-all group overflow-hidden relative">
                          <div className="z-10 flex flex-col items-center">
                            <Camera size={32} className="group-hover:text-primary transition-colors mb-2" />
                            <span className="text-[10px] font-black uppercase tracking-widest text-center">上传形象<br />或视频</span>
                          </div>
                          <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        <div className="flex-1 space-y-4 text-left">
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-text-muted uppercase tracking-widest">数字人名称 / Digital Name</label>
                            <input className="w-full bg-surface border border-border-base rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium text-sm" placeholder="为您的数字人命名..." />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-text-muted uppercase tracking-widest">声音克隆 / Voice ID</label>
                            <select className="w-full bg-surface border border-border-base rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-bold text-xs appearance-none">
                              <option>默认温柔女声 (Amy-V1)</option>
                              <option>稳重专业男声 (James-P2)</option>
                              <option>活泼动感少女 (Ria-X3)</option>
                              <option>自定义克隆声音...</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2 text-left">
                        <label className="text-[10px] font-black text-text-muted uppercase tracking-widest">人格背景 / Persona Background</label>
                        <textarea
                          className="w-full bg-surface border border-border-base rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium text-xs h-24 resize-none"
                          placeholder="描述数字人的性格、身份背景及语言风格..."
                        />
                      </div>

                      <div className="space-y-2 text-left">
                        <label className="text-[10px] font-black text-text-muted uppercase tracking-widest">交互场景 / Interaction Mode</label>
                        <div className="grid grid-cols-3 gap-2">
                          {['实时直播', '业务导购', '虚拟陪伴'].map(mode => (
                            <button key={mode} className="py-2.5 border-2 border-border-base rounded-xl text-[10px] font-black text-text-muted hover:border-primary hover:text-primary hover:bg-primary/5 transition-all uppercase">
                              {mode}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 flex items-start gap-3">
                        <Wand2 className="text-emerald-500 mt-0.5" size={18} />
                        <div className="flex-1">
                          <p className="text-[11px] font-black text-emerald-800 uppercase tracking-tight">AI 自动生成驱动</p>
                          <p className="text-[10px] text-emerald-700/70 font-medium leading-relaxed mt-1">
                            数字人将使用业界领先的云端实时渲染技术。您可以上传 30 秒真人视频，系统将自动学习面部肌肉律动与身体姿态。
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex gap-6 items-center">
                        <div className="w-20 h-20 bg-surface rounded-2xl border-2 border-dashed border-border-base flex items-center justify-center text-text-muted cursor-pointer hover:bg-white hover:border-primary transition-all group">
                          <Camera size={24} className="group-hover:text-primary transition-colors" />
                        </div>
                        <div className="flex-1 space-y-2 text-left">
                          <label className="text-[10px] font-black text-text-muted uppercase tracking-widest">设定名称 / Identity</label>
                          <input className="w-full bg-surface border border-border-base rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium text-sm" placeholder="例如：法律专家、数据分析助手..." />
                        </div>
                      </div>

                      <div className="space-y-2 text-left">
                        <label className="text-[10px] font-black text-text-muted uppercase tracking-widest">底层架构 / Model</label>
                        <div className="grid grid-cols-2 gap-3">
                          <button className="p-3 border-2 border-primary bg-primary/5 rounded-xl text-xs font-black flex items-center gap-2 text-primary">
                            <Cpu size={14} />
                            Gemini 1.5 Pro
                          </button>
                          <button className="p-3 border-2 border-border-base rounded-xl text-xs font-black flex items-center gap-2 text-text-muted hover:border-primary hover:text-text-main transition-colors">
                            <Cpu size={14} />
                            GPT-4o
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2 text-left">
                        <label className="text-[10px] font-black text-text-muted uppercase tracking-widest">核心逻辑 / Prompting</label>
                        <textarea
                          className="w-full bg-surface border border-border-base rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium text-xs h-32 resize-none"
                          placeholder="在这里 define 其人格、能力边界及交互规则..."
                        />
                      </div>
                    </>
                  )}

                  {activeMainTab === 'assistant' && (
                    <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100 flex items-start gap-3">
                      <ShieldAlert className="text-amber-500 mt-0.5" size={18} />
                      <div className="flex-1">
                        <p className="text-[11px] font-black text-amber-800 uppercase tracking-tight">私有化部署模式</p>
                        <p className="text-[10px] text-amber-700/70 font-medium leading-relaxed mt-1">
                          新建助手默认仅您个人可见。您可以后续选择将其贡献到“推荐助手”社区，经过审核后供传书所有用户订阅使用。
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Skills Section for Agents */}
                  {activeMainTab === 'agent' && (
                    <div className="space-y-3 text-left">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-black text-text-muted uppercase tracking-widest">赋能组件 / Skills</label>
                        <button
                          onClick={() => setShowSkillRepo(true)}
                          className="text-[10px] font-black text-primary flex items-center gap-1 hover:underline"
                        >
                          <Plus size={12} />
                          技能仓库
                        </button>
                      </div>

                      {selectedSkills.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {selectedSkills.map(id => {
                            const skill = AVAILABLE_SKILLS.find(s => s.id === id);
                            if (!skill) return null;
                            const Icon = skill.icon;
                            return (
                              <div key={id} className="flex items-center gap-2 px-3 py-1.5 bg-primary/5 text-primary border border-primary/20 rounded-lg text-xs font-black">
                                <Icon size={12} />
                                {skill.name}
                                <button onClick={() => toggleSkill(id)} className="ml-1 hover:text-red-500">
                                  <X size={12} />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <button
                          onClick={() => setShowSkillRepo(true)}
                          className="w-full py-4 border-2 border-dashed border-border-base rounded-2xl flex flex-col items-center justify-center gap-2 text-text-muted hover:border-primary hover:text-primary transition-all group"
                        >
                          <Wand2 size={24} className="opacity-20 group-hover:opacity-100 group-hover:scale-110 transition-all text-primary" />
                          <span className="text-[10px] font-black uppercase tracking-widest">暂无技能，点击从仓库加载</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="bg-surface p-6 flex gap-3">
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-3 text-xs font-black text-text-muted uppercase tracking-widest"
                >
                  取消
                </button>
                <button className="flex-1 py-3 ai-gradient-bg text-white font-black rounded-xl text-xs shadow-lg shadow-primary/20 active:scale-95 transition-all uppercase tracking-widest">
                  完成部署
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Skill Repository Slider */}
      <AnimatePresence>
        {showSkillRepo && (
          <div className="fixed inset-0 z-[110] flex items-end md:items-center justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSkillRepo(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-xs"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative w-full md:w-[450px] h-[80vh] md:h-full bg-white shadow-2xl flex flex-col"
            >
              <div className="p-6 border-b border-border-base flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-black text-text-main tracking-tighter">技能仓库</h3>
                  <p className="text-[10px] font-black text-text-muted uppercase tracking-widest mt-0.5">Skill Repository</p>
                </div>
                <button
                  onClick={() => setShowSkillRepo(false)}
                  className="p-2 hover:bg-surface rounded-xl transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-4 bg-surface border-b border-border-base">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={16} />
                  <input className="w-full bg-white border border-border-base rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium outline-none focus:ring-2 focus:ring-primary/20" placeholder="搜索技能组件..." />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {AVAILABLE_SKILLS.map(skill => {
                  const Icon = skill.icon;
                  const isSelected = selectedSkills.includes(skill.id);
                  return (
                    <div
                      key={skill.id}
                      onClick={() => toggleSkill(skill.id)}
                      className={`
                        p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center gap-4
                        ${isSelected ? 'bg-primary/5 border-primary' : 'bg-white border-border-base hover:border-text-muted'}
                      `}
                    >
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${isSelected ? 'bg-primary text-white' : 'bg-surface text-text-muted'}`}>
                        <Icon size={24} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-0.5">
                          <h4 className="text-sm font-black text-text-main tracking-tight">{skill.name}</h4>
                          <span className="text-[8px] font-black text-text-muted uppercase tracking-widest">{skill.category}</span>
                        </div>
                        <p className="text-[11px] text-text-muted font-medium line-clamp-1">{skill.description}</p>
                      </div>
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${isSelected ? 'bg-primary border-primary text-white' : 'border-border-base'}`}>
                        {isSelected && <CheckCircle2 size={12} strokeWidth={3} />}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="p-6 bg-surface border-t border-border-base">
                <button
                  onClick={() => setShowSkillRepo(false)}
                  className="w-full py-4 bg-text-main text-white font-black rounded-2xl text-xs uppercase tracking-[0.2em] shadow-xl shadow-black/10 active:scale-95 transition-all"
                >
                  确认加载 ({selectedSkills.length})
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
