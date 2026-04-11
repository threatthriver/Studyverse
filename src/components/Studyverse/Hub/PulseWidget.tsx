import React from "react";
import { motion } from "motion/react";
import { Zap, Activity } from "lucide-react";

interface PulseWidgetProps {
  streak: number;
  totalFocusTime: number;
  dailyMinutes: number;
}

export default function PulseWidget({ streak, totalFocusTime, dailyMinutes }: PulseWidgetProps) {
  // Logic to determine "Heat" color based on dailyMinutes
  const heatColor = dailyMinutes > 120 ? "#f43f5e" : dailyMinutes > 60 ? "#f59e0b" : "#6366f1";
  
  return (
    <div className="hub-card p-8 flex flex-col items-center justify-center relative overflow-hidden group h-full min-h-[320px]">
      {/* Background Pulse Aura */}
      <motion.div 
        animate={{ 
          scale: [1, 1.2, 1],
          opacity: [0.1, 0.2, 0.1]
        }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className="absolute w-48 h-48 rounded-full blur-[60px]"
        style={{ backgroundColor: heatColor }}
      />

      <div className="relative z-10 flex flex-col items-center px-4 w-full">
        {/* Central Ring */}
        <div className="w-44 h-44 rounded-full border-4 border-white/5 flex items-center justify-center relative">
          <svg className="absolute inset-0 w-full h-full -rotate-90 p-1" viewBox="0 0 160 160">
            <circle 
              cx="80" cy="80" r="74" 
              fill="transparent" 
              stroke="white" 
              strokeWidth="2" 
              strokeOpacity="0.05"
            />
            <motion.circle 
              cx="80" cy="80" r="74" 
              fill="transparent" 
              stroke={heatColor} 
              strokeWidth="6" 
              strokeDasharray="465"
              initial={{ strokeDashoffset: 465 }}
              animate={{ strokeDashoffset: 465 - (Math.min(dailyMinutes, 120) / 120) * 465 }}
              transition={{ duration: 1.5, ease: "easeOut" }}
              strokeLinecap="round"
              className="drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]"
              style={{ filter: `drop-shadow(0 0 8px ${heatColor}80)` }}
            />
          </svg>
          
          <div className="flex flex-col items-center text-center">
            <span className="text-4xl font-black tabular-nums">{dailyMinutes}</span>
            <span className="text-[10px] uppercase tracking-[0.2em] text-gray-500 font-bold">Mins Today</span>
          </div>
        </div>

        {/* Stats Row */}
        <div className="flex justify-center gap-10 mt-8 w-full">
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-2 text-orange-400 mb-1">
              <Zap size={16} className="fill-orange-400" />
              <span className="text-xl font-black">{streak}</span>
            </div>
            <span className="text-[10px] uppercase tracking-widest text-gray-500 font-black">Day Streak</span>
          </div>
          <div className="w-px h-10 bg-white/5" />
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-2 text-indigo-400 mb-1">
              <Activity size={16} strokeWidth={2.5} />
              <span className="text-xl font-black">{totalFocusTime.toFixed(1)}</span>
            </div>
            <span className="text-[10px] uppercase tracking-widest text-gray-500 font-black">Total Hrs</span>
          </div>
        </div>
      </div>
      
      {/* Corner Icon */}
      <div className="absolute top-8 right-8 p-2.5 rounded-2xl bg-white/[0.03] border border-white/5">
        <Activity size={18} className="text-gray-500/50" />
      </div>
    </div>
  );
}
