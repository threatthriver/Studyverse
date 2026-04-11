import React from "react";
import { CheckCircle2, Circle, Target, Rocket, Award } from "lucide-react";

interface Quest {
  id: string;
  label: string;
  current: number;
  target: number;
  icon: any;
}

interface DailyQuestsProps {
  quests: Quest[];
}

export default function DailyQuests({ quests }: DailyQuestsProps) {
  const completedCount = quests.filter(q => q.current >= q.target).length;
  const progressPercent = (completedCount / quests.length) * 100;

  return (
    <div className="hub-card p-8 h-full flex flex-col min-h-[400px]">
      <div className="flex justify-between items-start mb-8">
        <div>
          <h3 className="text-xl font-black tracking-tight text-white mb-1">Daily Quests</h3>
          <p className="text-[12px] font-medium text-gray-500">Complete tasks to earn XP & badges</p>
        </div>
        <div className="px-3 py-1 bg-indigo-500/10 rounded-full border border-indigo-500/10">
          <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest tabular-nums">{completedCount}/{quests.length} Done</span>
        </div>
      </div>

      <div className="space-y-6 flex-1">
        {quests.map((quest) => (
          <div key={quest.id} className="group/item">
            <div className="flex items-center gap-4 mb-3">
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center border border-white/5 transition-all duration-300 ${quest.current >= quest.target ? 'bg-indigo-500/10 border-indigo-500/20 shadow-[0_0_15px_rgba(99,102,241,0.1)]' : 'bg-white/[0.03]'}`}>
                <quest.icon size={20} className={quest.current >= quest.target ? 'text-indigo-400' : 'text-gray-500'} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center mb-1.5">
                  <p className={`text-[13px] font-black truncate tracking-tight ${quest.current >= quest.target ? 'text-white' : 'text-gray-400'}`}>
                    {quest.label}
                  </p>
                  <span className="text-[10px] font-black tabular-nums text-gray-500">{quest.current}/{quest.target}</span>
                </div>
                <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden border border-white/[0.02]">
                  <div 
                    className={`h-full transition-all duration-1000 ease-out rounded-full ${quest.current >= quest.target ? 'bg-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.4)]' : 'bg-gray-700/50'}`}
                    style={{ width: `${Math.min((quest.current / quest.target) * 100, 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-10 pt-8 border-t border-white/5">
         <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-widest text-gray-500 mb-4 px-1">
            <span>Progress to Milestone</span>
            <span className="text-indigo-400">{Math.round(progressPercent)}%</span>
         </div>
         <div className="w-full h-3 bg-white/5 rounded-full overflow-hidden p-0.5 border border-white/[0.03]">
            <div 
              className="h-full bg-indigo-600 rounded-full transition-all duration-1000 shadow-[0_0_20px_rgba(79,70,229,0.4)]"
              style={{ width: `${progressPercent}%` }}
            />
         </div>
      </div>
    </div>
  );
}
