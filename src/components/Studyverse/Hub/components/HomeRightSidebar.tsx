import React from "react";
import { Plus, Users, Camera, ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

interface HomeRightSidebarProps {
  user: any;
  suggestedFriends: any[];
  myFriends: any[];
  nextAchievement?: {
    id: string;
    title: string;
    description: string;
    current: number;
    target: number;
    icon: any;
  };
  onAddFriend: (uid: string) => void;
  onSeeAllAchievements?: () => void;
  onSeeAllSuggestions?: () => void;
}

export const HomeRightSidebar = ({ 
  user, 
  suggestedFriends, 
  myFriends, 
  nextAchievement, 
  onAddFriend,
  onSeeAllAchievements,
  onSeeAllSuggestions 
}: HomeRightSidebarProps) => {
  const Icon = nextAchievement?.icon || Camera;
  const progress = nextAchievement ? (nextAchievement.current / nextAchievement.target) * 100 : 0;

  return (
    <aside className="w-[320px] flex flex-col gap-10 p-6 bg-[#05060f]/50 backdrop-blur-3xl border-l border-white/5 overflow-y-auto custom-scrollbar h-full">
      {/* Next Achievement Widget */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-white/40">Next Achievement</h3>
          <button 
            onClick={onSeeAllAchievements}
            className="text-[10px] font-bold text-indigo-500 hover:text-white transition-colors"
          >
            See all
          </button>
        </div>
        
        <div className="bg-[#1c1c2e] border border-white/5 rounded-[24px] p-5 relative overflow-hidden group">
          <div className="flex gap-4 items-center relative z-10">
            <div className="w-14 h-14 rounded-2xl bg-indigo-600/20 border border-indigo-500/20 flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform">
              <Icon size={24} />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-[14px] font-black text-white truncate">{nextAchievement?.title || "Focusing..."}</h4>
              <p className="text-[11px] text-white/50 font-medium">{nextAchievement?.description || "Your journey continues"}</p>
            </div>
          </div>
          
          <div className="mt-5 space-y-2">
            <div className="flex justify-between text-[10px] font-bold text-white/30 uppercase tracking-widest">
              <span>Progress</span>
              <span>{nextAchievement?.current || 0}/{nextAchievement?.target || 1}</span>
            </div>
            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(progress, 100)}%` }}
                className="h-full bg-indigo-600 rounded-full"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Suggested Friends */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-white/40">Suggested Friends</h3>
          <button 
            onClick={onSeeAllSuggestions}
            className="text-[10px] font-bold text-indigo-500 hover:text-white transition-colors"
          >
            See all
          </button>
        </div>
        
        <div className="space-y-3">
          {suggestedFriends.map((friend, i) => (
            <div key={friend.uid || i} className="flex items-center justify-between group">
              <div className="flex items-center gap-3">
                <Avatar className="w-9 h-9 border border-white/10">
                  <AvatarImage src={friend.photoURL} />
                  <AvatarFallback className="bg-indigo-900 text-[10px] font-bold">{friend.name[0]}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <h4 className="text-[13px] font-bold text-white truncate">{friend.name}</h4>
                  <p className="text-[10px] text-white/30 truncate flex items-center gap-1">
                    <Users size={10} /> Active learner
                  </p>
                </div>
              </div>
              <Button 
                size="sm" 
                onClick={() => onAddFriend(friend.uid)}
                className="h-8 px-3 rounded-lg bg-indigo-600/10 hover:bg-indigo-600 text-indigo-400 hover:text-white border border-indigo-500/20 text-[11px] font-bold transition-all"
              >
                <Plus size={14} className="mr-1" />
                Add
              </Button>
            </div>
          ))}
          {suggestedFriends.length === 0 && (
            <p className="text-center text-white/20 text-[10px] py-4">Finding new peers...</p>
          )}
        </div>
      </section>

      {/* My Friends */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-white/40">My Friends</h3>
        </div>
        
        <div className="space-y-4">
          {myFriends.map((friend, i) => (
            <div key={friend.uid || i} className="flex items-center gap-3 group cursor-pointer">
              <div className="relative">
                <Avatar className="w-9 h-9 border border-white/10">
                  <AvatarImage src={friend.photoURL} />
                  <AvatarFallback className="bg-indigo-900 text-[10px] font-bold">{friend.name[0]}</AvatarFallback>
                </Avatar>
                <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#05060f] ${friend.active ? 'bg-green-500' : 'bg-gray-500'}`} />
              </div>
              <div className="min-w-0">
                <h4 className="text-[13px] font-bold text-white truncate">{friend.name}</h4>
                <p className="text-[10px] text-white/40 truncate">{friend.status || 'Chilling'}</p>
              </div>
            </div>
          ))}
          {myFriends.length === 0 && (
            <p className="text-center text-white/20 text-[10px] py-4">No friends yet. Add some!</p>
          )}
        </div>
      </section>
    </aside>
  );
};
