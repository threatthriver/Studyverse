import { LayoutGrid, Globe, MessageCircle, BarChart2, User as UserIcon, LogOut, Sparkles, History, ChevronLeft, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User } from "firebase/auth";
import { usePreferences } from "@/lib/preferences";

interface SidebarProps {
  user: User;
  activeTab: string;
  onTabChange: (tab: string) => void;
  onLogout: () => void;
}

export default function Sidebar({ user, activeTab, onTabChange, onLogout }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = usePreferences(user.uid, "sidebar_collapsed", true);
  const menuItems = [
    { id: 'hub', icon: LayoutGrid, label: 'Home' },
    { id: 'public', icon: Globe, label: 'Public Rooms' },
    { id: 'messages', icon: MessageCircle, label: 'Messages' },
    { id: 'changelog', icon: History, label: 'Changelog' },
    { id: 'stats', icon: BarChart2, label: 'Study Stats' },
    { id: 'profile', icon: UserIcon, label: 'Profile' },
  ];

  return (
    <motion.aside 
      initial={false}
      animate={{ width: isCollapsed ? 80 : 260 }}
      className="h-full border-r border-white/8 bg-[#0b0908]/95 flex flex-col items-center py-6 gap-8 relative z-50 transition-all duration-500 ease-in-out backdrop-blur-xl"
    >
      {/* Collapse Toggle */}
      <button 
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-[#ea7a31] text-white flex items-center justify-center shadow-lg hover:scale-110 active:scale-90 transition-all z-50 border border-white/10"
      >
        {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>

      {/* Logo */}
      <AnimatePresence>
        {!isCollapsed && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="flex items-center gap-4 px-4 w-full justify-center"
          >
            <img src="/logo.png" alt="Studyverse Logo" className="w-12 h-12 rounded-2xl border border-white/10 shadow-[0_12px_36px_rgba(234,122,49,0.25)] shrink-0" />
            <motion.span 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="font-display text-[2rem] text-[#fff5ea] overflow-hidden whitespace-nowrap"
            >
              Studyverse
            </motion.span>
          </motion.div>
        )}
      </AnimatePresence>

      <TooltipProvider delay={0}>
        <nav className="flex-1 flex flex-col gap-2 w-full px-4">
          {menuItems.map((item) => (
            <div key={item.id} className="w-full">
              <Tooltip>
                <TooltipTrigger
                  render={
                    <button
                      onClick={() => onTabChange(item.id)}
                      className={cn(
                        "transition-all duration-300 group relative flex items-center gap-4",
                        activeTab === item.id 
                          ? "bg-[#ea7a31] text-white shadow-[0_18px_32px_rgba(234,122,49,0.32)]" 
                          : "text-white/42 hover:text-white hover:bg-white/6",
                        isCollapsed 
                          ? "w-12 h-12 rounded-full justify-center" 
                          : "w-full p-4 rounded-2xl px-4"
                      )}
                    >
                      <item.icon size={22} className="shrink-0" strokeWidth={activeTab === item.id ? 2.5 : 2} />
                      
                      <AnimatePresence>
                        {!isCollapsed && (
                          <motion.span
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            className="text-[12px] font-semibold uppercase tracking-[0.26em] overflow-hidden whitespace-nowrap"
                          >
                            {item.label}
                          </motion.span>
                        )}
                      </AnimatePresence>

                      {activeTab === item.id && (
                        <motion.div 
                          layoutId="activeTab"
                          className="absolute -left-4 w-1.5 h-8 bg-[#f5b277] rounded-r-full shadow-[0_0_10px_rgba(245,178,119,0.8)]" 
                        />
                      )}
                    </button>
                  }
                />
                {isCollapsed && (
                  <TooltipContent side="right" className="bg-[#ea7a31] border-none text-white font-bold text-xs">
                    {item.label}
                  </TooltipContent>
                )}
              </Tooltip>
            </div>
          ))}
        </nav>
      </TooltipProvider>

      <div className="flex flex-col items-center gap-6 mt-auto w-full px-4">
        <div className={cn(
          "flex items-center gap-4 w-full p-2 rounded-2xl bg-white/5 border border-white/8",
          isCollapsed ? "justify-center" : "px-3"
        )}>
          <Avatar className="w-10 h-10 border-2 border-white/10 ring-2 ring-[#ea7a31]/20 shrink-0">
            <AvatarImage src={user.photoURL || undefined} />
            <AvatarFallback className="bg-[#2d1a10] text-white font-bold text-xs text-center">
              {user.displayName ? user.displayName[0].toUpperCase() : 'U'}
            </AvatarFallback>
          </Avatar>
          <AnimatePresence>
            {!isCollapsed && (
              <motion.div 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="flex flex-col flex-1 overflow-hidden"
              >
                <span className="text-[11px] font-semibold text-white truncate leading-none mb-1">{user.displayName}</span>
                <span className="text-[9px] font-medium text-white/35 uppercase tracking-[0.24em] truncate">Focus pilot</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <button 
          onClick={onLogout}
          className={cn(
            "w-full p-4 text-white/42 hover:text-[#ffb29b] hover:bg-[#ff7b4d]/10 rounded-2xl transition-all duration-300 flex items-center gap-4",
            isCollapsed ? "justify-center" : "px-4"
          )}
        >
          <LogOut size={22} className="shrink-0" />
          <AnimatePresence>
            {!isCollapsed && (
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="text-[11px] font-semibold uppercase tracking-[0.24em]"
              >
                Logout
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>
    </motion.aside>
  );
}
