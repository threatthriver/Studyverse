import React from "react";
import { Bot, ArrowRight, Lightbulb } from "lucide-react";

interface CosmoInsightProps {
  insight: string;
}

export default function CosmoInsight({ insight }: CosmoInsightProps) {
  return (
    <div className="hub-card p-8 h-full flex flex-col relative overflow-hidden group min-h-[320px]">
      {/* Decorative Glow - Subtle solid color */}
      <div className="absolute top-0 right-0 w-40 h-40 bg-indigo-500/5 rounded-full -mr-20 -mt-20 group-hover:bg-indigo-500/10 transition-colors" />
      
      <div className="flex items-center gap-4 mb-8 relative z-10">
        <div className="w-14 h-14 bg-indigo-600 rounded-3xl flex items-center justify-center shadow-2xl shadow-indigo-600/20 group-hover:scale-105 transition-transform">
          <Bot className="text-white" size={28} />
        </div>
        <div>
          <h3 className="text-xl font-black tracking-tight text-white mb-0.5">Cosmo's Insight</h3>
          <div className="flex items-center gap-2">
             <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
             <span className="text-[11px] font-black uppercase tracking-[0.15em] text-emerald-500/80">AI Guide Online</span>
          </div>
        </div>
      </div>

      <div className="bg-white/[0.02] border border-white/5 rounded-[32px] p-8 relative z-10 flex-1 flex flex-col justify-center mb-8 group-hover:border-white/10 transition-colors">
        <Lightbulb className="text-indigo-500/40 mb-6" size={36} />
        <p className="text-[16px] leading-[1.6] text-gray-300 font-bold italic">
          "{insight}"
        </p>
      </div>

      <button className="flex items-center justify-between w-full px-8 py-5 rounded-2xl bg-[#1a1c2e] border border-indigo-500/20 hover:border-indigo-500/40 transition-all group/btn mt-auto relative z-10 shadow-lg">
        <span className="text-[12px] font-black uppercase tracking-widest text-indigo-300 transition-colors">Personalize your session</span>
        <ArrowRight size={18} className="text-indigo-500 group-hover/btn:translate-x-1 transition-transform stroke-[3]" />
      </button>
    </div>
  );
}
