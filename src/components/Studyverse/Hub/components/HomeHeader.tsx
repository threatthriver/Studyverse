import React from "react";
import { Plus, Timer, Zap } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";

interface HomeHeaderProps {
  focusTimeThisMonth: number;
  studyStreak: number;
  onCreateRoom: () => void;
}

export const HomeHeader = ({ focusTimeThisMonth, studyStreak, onCreateRoom }: HomeHeaderProps) => {
  return (
    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
      <div>
        <h1 className="text-3xl font-black tracking-tight text-white">Home</h1>
      </div>

      <div className="flex items-center gap-3">
        {/* Stats Badges */}
        <div className="flex items-center gap-2 bg-[#1c1c2e] border border-white/5 rounded-2xl px-4 py-2 text-white/90">
          <Timer size={16} className="text-orange-400" />
          <span className="text-[13px] font-bold">{focusTimeThisMonth.toFixed(1)} h this month</span>
        </div>

        <div className="flex items-center gap-2 bg-[#1c1c2e] border border-white/5 rounded-2xl px-4 py-2 text-white/90">
          <Zap size={16} className="text-yellow-400 fill-yellow-400/20" />
          <span className="text-[13px] font-bold">{studyStreak} days</span>
        </div>

        {/* Create Room Button */}
        <Button 
          onClick={onCreateRoom}
          className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl px-6 h-[44px] font-bold text-[13px] transition-all active:scale-95 shadow-lg shadow-indigo-600/20 ml-2"
        >
          <Plus size={18} className="mr-2" />
          Create study room
        </Button>
      </div>
    </div>
  );
};
