import React from "react";
import { motion } from "motion/react";
import { 
  LayoutGrid, 
  Orbit, 
  Box, 
  Users, 
  FolderRoot, 
  UserCircle,
  Sparkles
} from "lucide-react";
import { cn } from "@/lib/utils";

interface QuickDockProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export const QuickDock = ({ activeTab, onTabChange }: QuickDockProps) => {
  const actions = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid, color: 'text-blue-400' },
    { id: 'orbit', label: 'Focus Orbit', icon: Orbit, color: 'text-purple-400' },
    { id: 'modules', label: 'Modules', icon: Box, color: 'text-indigo-400' },
    { id: 'community', label: 'Community', icon: Users, color: 'text-pink-400' },
    { id: 'projects', label: 'Projects', icon: FolderRoot, color: 'text-orange-400' },
    { id: 'profile', label: 'Profile', icon: UserCircle, color: 'text-emerald-400' },
  ];

  return (
    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50">
      <motion.div 
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 20 }}
        className="glass-morphism px-3 py-2.5 rounded-[32px] flex items-center gap-1 shadow-[0_20px_50px_rgba(0,0,0,0.5)] border-white/10 premium-shadow"
      >
        {actions.map((action) => {
          const isActive = activeTab === action.id;
          return (
            <button
              key={action.id}
              onClick={() => onTabChange(action.id)}
              className="relative group px-1"
            >
              <div className={cn(
                "flex flex-col items-center justify-center w-16 h-16 rounded-2xl transition-all duration-500 relative overflow-hidden",
                isActive 
                  ? "bg-indigo-600/20 text-indigo-100 border border-indigo-500/30" 
                  : "text-white/40 hover:text-white hover:bg-white/5"
              )}>
                <action.icon size={22} className={cn("mb-1 transition-transform group-hover:scale-110", isActive && "text-indigo-300")} />
                <span className="text-[9px] font-black uppercase tracking-tighter opacity-70">
                  {action.label.split(' ')[0]}
                </span>

                {isActive && (
                  <motion.div 
                    layoutId="dockHighlight"
                    className="absolute inset-0 bg-indigo-500/10 z-0"
                  />
                )}
                
                {isActive && (
                  <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-[2px] bg-indigo-400 rounded-full shadow-[0_0_10px_#818cf8]" />
                )}
              </div>

              {/* Tooltip-like label on hover */}
              <div className="absolute -top-10 left-1/2 -translate-x-1/2 px-3 py-1 bg-black/80 backdrop-blur-md rounded-lg text-[10px] font-black text-white uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap border border-white/10">
                {action.label}
              </div>
            </button>
          );
        })}

        <div className="w-[1px] h-8 bg-white/10 mx-2" />

        <button className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20 hover:scale-105 active:scale-95 transition-all group">
          <Sparkles size={24} className="group-hover:rotate-12 transition-transform" />
        </button>
      </motion.div>
    </div>
  );
};
