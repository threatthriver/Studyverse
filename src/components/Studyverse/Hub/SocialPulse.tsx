import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Users, Zap, ExternalLink, MessageCircle } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface activity {
  id: string;
  user: {
    name: string;
    avatar?: string;
  };
  type: 'joined' | 'completed' | 'streak';
  target?: string;
  timestamp: string;
}

interface SocialPulseProps {
  activities: activity[];
}

export default function SocialPulse({ activities }: SocialPulseProps) {
  return (
    <div className="hub-card p-8 h-full flex flex-col min-h-[440px] group/social">
      <div className="flex justify-between items-center mb-10">
        <div>
          <h3 className="text-xl font-black tracking-tight text-white mb-1.5 flex items-center gap-2">
             Social Pulse
             <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-[pulse_2s_infinite]" />
          </h3>
          <p className="text-[10px] font-black text-gray-600 uppercase tracking-[0.25em]">Real-time activities</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-indigo-500/5 rounded-xl border border-indigo-500/10">
           <Users size={14} className="text-indigo-400" strokeWidth={3} />
           <span className="text-[11px] font-black text-indigo-300 tabular-nums">248</span>
        </div>
      </div>

      <div className="flex-1 overflow-hidden relative">
        <div className="space-y-7 h-[320px] overflow-y-auto no-scrollbar mask-fade-edges">
          <AnimatePresence mode="popLayout">
            {activities.length > 0 ? activities.map((act, i) => (
              <motion.div
                key={act.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ 
                   delay: i * 0.08,
                   type: "spring",
                   stiffness: 400,
                   damping: 30
                }}
                className="group/act flex gap-4 items-start relative px-1 cursor-pointer"
              >
                <div className="relative flex-shrink-0">
                  <Avatar className="w-11 h-11 border-2 border-white/5 group-hover/act:border-indigo-500/40 transition-all group-hover/act:scale-105">
                    <AvatarImage src={act.user.avatar} />
                    <AvatarFallback className="bg-gradient-to-br from-indigo-900/60 to-slate-900/60 text-indigo-400 font-black text-xs uppercase">
                      {act.user.name[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-lg bg-[#0a0b14] border border-white/10 flex items-center justify-center shadow-xl">
                    {act.type === 'joined' ? <ExternalLink size={10} className="text-blue-400" strokeWidth={3} /> : 
                     act.type === 'completed' ? <Zap size={10} className="text-yellow-400 fill-yellow-400" strokeWidth={3} /> :
                     <MessageCircle size={10} className="text-purple-400" strokeWidth={3} />}
                  </div>
                </div>

                <div className="flex-1 min-w-0 pt-0.5">
                  <p className="text-[14px] leading-snug text-gray-400 group-hover/act:text-gray-200 transition-colors">
                    <span className="font-black text-white group-hover/act:text-indigo-300 transition-colors">{act.user.name}</span>{" "}
                    {act.type === 'joined' ? "entered" : act.type === 'completed' ? "mastered" : "ignited"} {" "}
                    <span className="font-black text-indigo-400/90 tracking-tight">{act.target}</span>
                  </p>
                  <span className="text-[9px] font-black text-gray-600 uppercase tracking-widest mt-2 block opacity-60">
                    {act.timestamp}
                  </span>
                </div>
              </motion.div>
            )) : (
               <div className="h-full flex flex-col items-center justify-center text-gray-700 opacity-40 italic">
                  <p className="text-sm font-black uppercase tracking-[0.2em]">Silent Habitat...</p>
               </div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <button className="mt-10 flex items-center justify-center gap-3 w-full py-5 rounded-[24px] bg-[#1a1c2e] border border-indigo-500/20 hover:border-indigo-500/50 hover:bg-indigo-500/5 transition-all group">
         <div className="w-8 h-8 rounded-xl bg-indigo-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
            <Users size={16} className="text-indigo-400" strokeWidth={3} />
         </div>
         <span className="text-[11px] font-black uppercase tracking-[0.3em] text-indigo-300 group-hover:text-white transition-colors">Invite Squad</span>
      </button>
    </div>
  );
}
