import React from "react";
import { motion } from "motion/react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface HeatmapData {
  date: string;
  minutes: number;
}

interface ActivityHeatmapProps {
  data: HeatmapData[];
}

export default function ActivityHeatmap({ data }: ActivityHeatmapProps) {
  // Generate last 28 days
  const last28Days = Array.from({ length: 28 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (27 - i));
    const localDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return localDate;
  });

  const getIntensity = (mins: number) => {
    if (mins === 0) return "bg-white/[0.02] border-white/[0.02]";
    if (mins < 30) return "bg-indigo-900/30 border-indigo-900/50";
    if (mins < 60) return "bg-indigo-700/50 border-indigo-700/70";
    if (mins < 120) return "bg-indigo-500/70 border-indigo-500/90 shadow-[0_0_10px_rgba(99,102,241,0.2)]";
    return "bg-indigo-400 border-indigo-300 shadow-[0_0_15px_rgba(99,102,241,0.4)]";
  };

  return (
    <div className="hub-card p-8 h-full flex flex-col min-h-[340px] group/heatmap">
      <div className="flex justify-between items-start mb-10">
        <div>
          <h3 className="text-xl font-black tracking-tight text-white mb-1.5 flex items-center gap-2">
             Activity Pulse
             <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
          </h3>
          <p className="text-[10px] font-black text-gray-600 uppercase tracking-[0.25em]">Last 28 Days intensity</p>
        </div>
        <div className="flex gap-2 items-center bg-white/[0.02] p-2 rounded-xl border border-white/5">
           <span className="text-[9px] font-black text-gray-700 uppercase mr-1">Less</span>
           {[0, 20, 50, 80, 130].map(m => (
             <div key={m} className={`w-2.5 h-2.5 rounded-sm ${getIntensity(m)}`} />
           ))}
           <span className="text-[9px] font-black text-gray-700 uppercase ml-1">More</span>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center">
        <div className="grid grid-cols-7 gap-3 sm:gap-4">
          <TooltipProvider delay={0}>
            {last28Days.map((date, i) => {
              const dayData = data.find(d => d.date === date);
              const minutes = dayData ? dayData.minutes : 0;
              
              return (
                <React.Fragment key={date}>
                  <Tooltip>
                    <TooltipTrigger 
                      render={
                        <motion.div 
                          initial={{ scale: 0.5, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ 
                            delay: i * 0.012,
                            type: "spring",
                            stiffness: 300,
                            damping: 20
                          }}
                          className={`w-9 h-9 sm:w-11 sm:h-11 rounded-[10px] transition-all duration-300 hover:scale-110 cursor-alias border ${getIntensity(minutes)}`} 
                        />
                      } 
                    />
                    <TooltipContent className="bg-[#1a1c2e] border border-white/10 text-white p-3 rounded-2xl shadow-2xl backdrop-blur-xl">
                      <div className="flex flex-col gap-1">
                         <span className="text-xl font-black text-indigo-400 tabular-nums">{minutes} <span className="text-[10px] text-gray-500 uppercase">Mins</span></span>
                         <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                            {new Date(date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                         </span>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </React.Fragment>
              );
            })}
          </TooltipProvider>
        </div>
      </div>
      
      <div className="mt-10 flex justify-between items-center text-[10px] font-black uppercase tracking-[0.3em] text-gray-700 px-1 border-t border-white/5 pt-6">
         <span className="flex items-center gap-2">
            <div className="w-1 h-1 rounded-full bg-gray-800" />
            4 Weeks Ago
         </span>
         <span className="flex items-center gap-2">
            Present
            <div className="w-1 h-1 rounded-full bg-indigo-500" />
         </span>
      </div>
    </div>
  );
}
