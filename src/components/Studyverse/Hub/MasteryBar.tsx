import React from "react";
import { Shield, Sparkles, TrendingUp, Cpu, Database, Binary } from "lucide-react";
import { motion } from "motion/react";
import { MasteryStats } from "@/lib/mastery";

interface MasteryBarProps {
  stats: MasteryStats;
}

export default function MasteryBar({ stats }: MasteryBarProps) {
  // Mock skills to match the premium "Command Center" mockup
  const skills = [
    { name: "React Engineering", value: 85, icon: Cpu, color: "text-blue-400", bar: "bg-blue-500" },
    { name: "Python Scripting", value: 72, icon: Binary, color: "text-purple-400", bar: "bg-purple-500" },
    { name: "Data Persistence", value: 64, icon: Database, color: "text-indigo-400", bar: "bg-indigo-500" },
  ];

  return (
    <div className="hub-card p-10 glass-morphism relative overflow-hidden group border-white/5 h-full">
      {/* Background patterns */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none">
        <svg width="100%" height="100%">
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="1" />
          </pattern>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Left Column: Essential Shield */}
        <div className="space-y-8">
          <div className="flex items-center gap-6">
            <div className="relative">
              <div className="w-28 h-28 rounded-[32px] bg-indigo-600/10 border-2 border-indigo-500/30 flex items-center justify-center shadow-[0_0_40px_rgba(79,70,229,0.2)]">
                <Shield size={48} className="text-indigo-400" />
                <div className="absolute -top-2 -right-2 w-10 h-10 rounded-full bg-white text-black text-sm font-black flex items-center justify-center shadow-xl border-4 border-[#0a0b14]">
                  {stats.level}
                </div>
              </div>
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                className="absolute inset-[-10px] border border-dashed border-indigo-500/20 rounded-[40px]"
              />
            </div>
            
            <div>
              <p className="text-[12px] font-black text-indigo-400 uppercase tracking-[0.3em] mb-1">Current Tier</p>
              <h2 className="text-3xl font-black text-white tracking-tight">{stats.tier} Scholar</h2>
              <div className="flex items-center gap-2 mt-2">
                <Sparkles size={14} className="text-yellow-400" />
                <span className="text-[11px] font-black text-gray-500 uppercase tracking-widest">{Math.floor(stats.currentLevelXp)} / {Math.floor(stats.nextLevelXp)} XP</span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-end">
              <span className="text-[11px] font-black text-white/40 uppercase tracking-[0.2em]">Overall Proficiency</span>
              <span className="text-2xl font-black text-white">{Math.round(stats.progress)}%</span>
            </div>
            <div className="h-4 bg-white/[0.03] rounded-full overflow-hidden border border-white/5 p-1">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${stats.progress}%` }}
                className="h-full bg-gradient-to-r from-indigo-600 via-purple-500 to-indigo-400 rounded-full shadow-[0_0_15px_rgba(99,102,241,0.5)]"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Skill Matrix */}
        <div className="space-y-6 pt-4">
          <p className="text-[10px] font-black text-gray-500 uppercase tracking-[0.4em] mb-4">Neural Analytics</p>
          {skills.map((skill, idx) => (
            <div key={idx} className="space-y-2">
              <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest">
                <div className="flex items-center gap-3">
                  <skill.icon size={14} className={skill.color} />
                  <span className="text-white/60">{skill.name}</span>
                </div>
                <span className="text-white">{skill.value}%</span>
              </div>
              <div className="h-1.5 bg-white/[0.03] rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${skill.value}%` }}
                  transition={{ delay: 0.3 + idx * 0.1 }}
                  className={`${skill.bar} h-full rounded-full`}
                />
              </div>
            </div>
          ))}
          
          <button className="w-full mt-4 py-3 bg-white/[0.03] hover:bg-white/[0.06] border border-white/5 rounded-xl transition-all group">
            <div className="flex items-center justify-center gap-2 text-[10px] font-black text-gray-500 group-hover:text-white uppercase tracking-widest">
              <TrendingUp size={14} />
              View Full Talent Tree
            </div>
          </button>
        </div>
      </div>

      {/* Gloss Effect */}
      <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
    </div>
  );
}
