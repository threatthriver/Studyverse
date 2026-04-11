import React from "react";
import { motion } from "motion/react";
import { Shield, Sparkles, TrendingUp } from "lucide-react";
import { MasteryStats } from "../../../lib/mastery";

interface MasteryBarProps {
  stats: MasteryStats;
}

export default function MasteryBar({ stats }: MasteryBarProps) {
  return (
    <div className="hub-card p-6 bg-gradient-to-r from-[#0a0b14] to-[#121421] border border-white/5 relative overflow-hidden group">
      {/* Background patterns */}
      <div className="absolute inset-0 opacity-[0.02] pointer-events-none">
        <svg width="100%" height="100%">
          <pattern id="circuit" x="0" y="0" width="100" height="100" patternUnits="userSpaceOnUse">
             <path d="M 0 50 L 50 50 L 50 0 M 50 100 L 50 50 L 100 50" fill="none" stroke="currentColor" strokeWidth="1" />
          </pattern>
          <rect width="100%" height="100%" fill="url(#circuit)" />
        </svg>
      </div>

      <div className="flex flex-col md:flex-row items-center gap-8 relative z-10 px-2">
        {/* Tier Shield */}
        <div className="relative">
          <div 
             className="w-20 h-20 rounded-[24px] flex items-center justify-center border-4 border-white/5 shadow-2xl transition-all duration-500 group-hover:scale-105 group-hover:border-indigo-500/20"
             style={{ backgroundColor: stats.level >= 10 ? '#fbbf2415' : '#6366f115' }}
          >
            <Shield 
               size={42} 
               style={{ color: stats.level >= 10 ? '#fbbf24' : '#6366f1' }}
               className="drop-shadow-[0_0_12px_currentColor]"
               strokeWidth={2.5}
            />
            <div className="absolute -bottom-3 px-3 py-1 bg-[#05060f] border border-white/10 rounded-xl shadow-xl flex items-center gap-1">
               <span className="text-[10px] font-black tracking-widest text-indigo-400 uppercase">LVL</span>
               <span className="text-xs font-black text-white tabular-nums">{stats.level}</span>
            </div>
          </div>
        </div>

        {/* Level Stats */}
        <div className="flex-1 w-full space-y-5">
          <div className="flex justify-between items-end">
             <div>
                <h3 className="text-[10px] font-black uppercase tracking-[0.25em] text-gray-500 mb-1.5 flex items-center gap-2">
                   Current Rank
                   <span className="inline-block w-8 h-[1px] bg-white/5" />
                </h3>
                <div className="flex items-center gap-4">
                   <h2 className="text-3xl font-black text-white tracking-tight">{stats.tier} Scholar</h2>
                   <div className="flex items-center gap-2 px-3 py-1 bg-emerald-500/5 border border-emerald-500/10 rounded-xl">
                      <TrendingUp size={13} className="text-emerald-500" strokeWidth={3} />
                      <span className="text-[11px] font-black text-emerald-500 uppercase tracking-tighter">+14% Focus</span>
                   </div>
                </div>
             </div>
             <div className="text-right flex flex-col items-end">
                <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1.5">{Math.floor(stats.nextLevelXp - stats.currentLevelXp)} XP TO NEXT LEVEL</span>
                <span className="text-xs font-bold text-gray-300 tabular-nums">{Math.floor(stats.currentLevelXp)} / {Math.floor(stats.nextLevelXp)}</span>
             </div>
          </div>

          <div className="relative h-4 bg-white/[0.03] rounded-2xl p-1 border border-white/[0.05]">
             <motion.div 
               initial={{ width: 0 }}
               animate={{ width: `${stats.progress}%` }}
               transition={{ duration: 1.5, ease: "circOut" }}
               className="h-full rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-indigo-400 shadow-[0_0_20px_rgba(99,102,241,0.4)] relative"
             />
          </div>

          <div className="flex justify-between text-[11px] font-black text-gray-600 uppercase tracking-widest">
             <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-500/40" />
                Level {stats.level}
             </div>
             <div className="flex items-center gap-2">
                Level {stats.level + 1}
                <div className="w-1.5 h-1.5 rounded-full bg-white/5" />
             </div>
          </div>
        </div>

        {/* XP Summary Side */}
        <div className="hidden lg:flex flex-col items-center justify-center pl-10 ml-4 border-l border-white/5 min-w-[140px]">
           <div className="w-10 h-10 rounded-full bg-indigo-500/5 flex items-center justify-center mb-3">
              <Sparkles size={18} className="text-indigo-500" />
           </div>
           <span className="text-2xl font-black text-white tabular-nums tracking-tighter">{stats.xp}</span>
           <span className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mt-1 text-center">Lifetime XP</span>
        </div>
      </div>
    </div>
  );
}
