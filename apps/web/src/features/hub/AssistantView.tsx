import { motion } from 'motion/react';
import { CheckCircle2, Cpu, Database, Globe2, Settings2, ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { createElement } from 'react';

import { MOCK_BOTS } from '@transchat/data';
import type { AIBot } from '@transchat/types';

/** AI 助手列表（全部 / 我的助手 / 推荐助手） */
export function AssistantView({ activeSubTab, setActiveSubTab }: { activeSubTab: string, setActiveSubTab: (t: string) => void }) {
  const filteredBots = MOCK_BOTS.filter(bot => {
    if (activeSubTab === '全部') {
      return bot.category === '我的助手' || bot.isSubscribed;
    }
    return bot.category === activeSubTab;
  });

  return (
    <div className="flex-1 overflow-hidden flex flex-col">
      <div className="bg-white px-4 border-b border-border-base flex-shrink-0 overflow-x-auto no-scrollbar">
        <div className="max-w-6xl mx-auto flex gap-8">
          {['全部', '我的助手', '推荐助手'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveSubTab(tab)}
              className={`py-4 text-[10px] font-black transition-all relative uppercase tracking-[0.2em] whitespace-nowrap ${activeSubTab === tab ? 'text-primary' : 'text-text-muted hover:text-text-main'}`}
            >
              {tab}
              {activeSubTab === tab && <motion.div layoutId="sub-tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 md:p-8">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredBots.map(bot => (
              <BotCard key={bot.id} bot={bot} />
            ))}
          </div>

          <KnowledgeBaseBanner />
        </div>
      </div>
    </div>
  );
}

function BotCard({ bot }: { bot: AIBot }): ReactNode {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      className="bg-white rounded-[2rem] p-6 border border-border-base shadow-sm group hover:border-primary transition-all flex flex-col gap-5 hover:shadow-xl hover:shadow-primary/5"
    >
      <div className="flex items-center justify-between">
        <div className="relative">
          <div className="w-14 h-14 rounded-2xl border-2 border-surface p-0.5 overflow-hidden group-hover:border-primary transition-colors bg-surface shadow-sm">
            <img src={bot.avatar} className="w-full h-full object-cover rounded-xl" />
          </div>
          <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${bot.status === 'online' ? 'bg-green-500' : 'bg-gray-300'}`} />
        </div>
        <div className="flex gap-2">
          <button className="w-9 h-9 flex items-center justify-center text-text-muted hover:text-primary rounded-xl hover:bg-primary/5 border border-transparent hover:border-primary/20 transition-all"><Settings2 size={16} /></button>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="font-black text-text-main text-base group-hover:text-primary transition-colors tracking-tight">{bot.name}</h3>
        <p className="text-[11px] text-text-muted line-clamp-2 font-medium leading-relaxed">{bot.description}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="flex items-center gap-1.5 px-3 py-1 bg-surface text-primary border border-border-base rounded-full text-[9px] font-black uppercase tracking-widest group-hover:bg-primary/10 transition-colors">
          <Cpu size={12} />
          {bot.model}
        </div>
        {bot.isPrivate && (
          <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-600 border border-amber-200 rounded-full text-[9px] font-black uppercase tracking-widest">
            <ShieldAlert size={12} />
            私有化
          </div>
        )}
        {bot.knowledgeBases > 0 && (
          <div className="flex items-center gap-1.5 px-3 py-1 bg-surface text-text-muted border border-border-base rounded-full text-[9px] font-black uppercase tracking-widest">
            <Database size={12} />
            {bot.knowledgeBases}KB
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <button className="flex-1 py-3 bg-surface text-primary font-black rounded-2xl text-[10px] hover:bg-primary hover:text-white transition-all uppercase tracking-[0.2em] border border-border-base group-hover:border-primary">
          即刻对话
        </button>
        {bot.isPrivate && (
          <button
            className={`
              px-4 py-3 rounded-2xl text-[10px] font-black uppercase tracking-[0.1em] transition-all border
              ${bot.isContributed
                ? 'bg-green-50 text-green-600 border-green-200 cursor-default'
                : 'bg-white text-text-muted border-border-base hover:border-primary hover:text-primary active:scale-95'}
            `}
            title={bot.isContributed ? "已贡献到社区" : "贡献到推荐助手社区"}
          >
            {bot.isContributed ? <CheckCircle2 size={16} /> : <Globe2 size={16} />}
          </button>
        )}
      </div>
    </motion.div>
  );
}

function KnowledgeBaseBanner() {
  return (
    <div className="mt-12 bg-linear-to-br from-text-main to-gray-800 rounded-[2.5rem] p-10 text-white flex flex-col md:flex-row items-center gap-10 relative overflow-hidden shadow-2xl">
      <div className="absolute -top-20 -right-20 w-80 h-80 bg-primary/20 rounded-full blur-[100px]" />
      <div className="absolute -bottom-20 -left-20 w-60 h-60 bg-emerald-500/10 rounded-full blur-[80px]" />

      <div className="z-10 flex-1 space-y-6 text-left">
        <div className="space-y-2">
          <span className="text-[10px] font-black text-primary uppercase tracking-[0.4em]">Integrated RAG Protocol</span>
          <h2 className="text-3xl font-black tracking-tighter leading-tight">通过知识库<br />解锁无限认知</h2>
        </div>
        <p className="text-white/60 text-sm leading-relaxed max-w-md font-medium">
          接入您的私有文档库，让 AI 深入理解您的专业领域。支持 PDF, TXT, Word 及网页深度抓取，构建您的专属大脑。
        </p>
        <div className="flex gap-4">
          <button className="px-8 py-3 bg-primary text-white font-black rounded-2xl text-[10px] transition-all hover:scale-105 shadow-xl shadow-primary/20 uppercase tracking-[0.2em]">
            连接外部资产
          </button>
          <button className="px-8 py-3 bg-white/10 text-white font-black rounded-2xl text-[10px] transition-all hover:bg-white/20 border border-white/10 uppercase tracking-[0.2em]">
            查看技术文档
          </button>
        </div>
      </div>
      <div className="z-10 w-40 h-40 md:w-56 md:h-56 bg-white/5 backdrop-blur-3xl rounded-[3rem] flex items-center justify-center border border-white/10 rotate-[15deg] shadow-2xl group hover:rotate-0 transition-transform duration-700">
        <Database size={80} className="text-primary group-hover:scale-110 transition-transform duration-700" strokeWidth={1} />
      </div>
    </div>
  );
}
