import React from "react";
import { Plus, Timer, Zap, LayoutGrid } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";

interface HomeHeaderProps {
  focusTimeThisMonth: number;
  studyStreak: number;
  onCreateRoom: () => void;
}

export const HomeHeader = ({ focusTimeThisMonth, studyStreak, onCreateRoom }: HomeHeaderProps) => {
  return (
    <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12 border-b border-white/5 pb-10">
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 flex items-center justify-center border border-indigo-500/30">
            <LayoutGrid className="text-indigo-400" size={24} />
          </div>
          <div>
            <h1 className="text-4xl font-black tracking-tight text-white leading-none">Command Center</h1>
            <p className="text-[11px] font-black text-gray-500 uppercase tracking-[0.3em] mt-2">Operational Dashboard</p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        {/* Performance Metrics */}
        <div className="grid grid-cols-2 gap-3 mr-4">
          <div className="glass-morphism rounded-2xl px-5 py-3 min-w-[140px] group transition-all hover:bg-white/[0.05]">
            <div className="flex items-center gap-2 mb-1.5">
              <Timer size={14} className="text-indigo-400" />
              <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Focus Orbit</span>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-black text-white">{focusTimeThisMonth.toFixed(1)}</span>
              <span className="text-[10px] font-black text-gray-500 uppercase">Hours</span>
            </div>
          </div>

          <div className="glass-morphism rounded-2xl px-5 py-3 min-w-[140px] group transition-all hover:bg-white/[0.05]">
            <div className="flex items-center gap-2 mb-1.5">
              <Zap size={14} className="text-yellow-400 fill-yellow-400/20" />
              <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Ignition</span>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-black text-white">{studyStreak}</span>
              <span className="text-[10px] font-black text-gray-500 uppercase">Streak</span>
            </div>
          </div>
        </div>

        {/* Global Action */}
        <Button 
          onClick={onCreateRoom}
          className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-[24px] px-8 h-[64px] font-black text-[15px] transition-all active:scale-95 shadow-[0_20px_40px_-10px_rgba(79,70,229,0.5)] border-b-4 border-indigo-800"
        >
          <div className="flex flex-col items-start mr-4">
            <span className="text-[10px] opacity-60 uppercase tracking-wider font-bold">New Mission</span>
            <span>CREATE ROOM</span>
          </div>
          <Plus size={22} strokeWidth={3} />
        </Button>
      </div>
    </div>
  );
};
