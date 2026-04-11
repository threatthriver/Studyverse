import React, { useState } from "react";
import { 
  X, 
  ChevronRight, 
  LayoutDashboard, 
  Search, 
  Music, 
  Box, 
  Youtube, 
  Music2, 
  Sparkles, 
  User as UserIcon, 
  Globe 
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import MusicPlayer from "../MusicPlayer";
import { User } from "firebase/auth";
interface ExitPopoverProps {
  onBack: () => void;
  onClose: () => void;
}

export const ExitPopover = ({ onBack, onClose }: ExitPopoverProps) => {
  const publicRooms = [
    { name: "✨ Focus Study Room ✨", users: 25 },
    { name: "work & study", users: 14 },
    { name: "Study With Nature 🐺", users: 9 },
  ];

  return (
    <div className="w-[400px] bg-[#0d0e14]/90 backdrop-blur-2xl rounded-[40px] shadow-[0_45px_100px_rgba(0,0,0,0.6)] overflow-hidden font-sans border border-white/10 animate-in fade-in zoom-in-95 duration-300">
      <div className="p-10">
        <div className="flex items-center justify-between mb-8">
          <div className="flex flex-col">
            <h3 className="text-[20px] font-black text-white tracking-tight">Leaving so soon?</h3>
            <p className="text-[10px] text-white/30 font-bold uppercase tracking-[0.2em]">Your journey continues elsewhere</p>
          </div>
          <button 
            onClick={onClose} 
            className="w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center text-white/20 hover:text-white hover:bg-white/10 transition-all"
          >
            <X size={20} />
          </button>
        </div>
        
        <button 
          onClick={onBack}
          className="w-full bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl h-[60px] font-black text-[15px] flex items-center justify-center gap-3 transition-all shadow-2xl shadow-indigo-600/20 active:scale-[0.98] mb-8"
        >
          <LayoutDashboard size={22} /> Return to Dashboard
        </button>

        <div className="relative flex items-center gap-4 mb-8">
          <div className="h-px bg-white/5 flex-1" />
          <span className="text-[9px] font-black text-white/20 uppercase tracking-[0.3em] whitespace-nowrap">Suggested Destinations</span>
          <div className="h-px bg-white/5 flex-1" />
        </div>

        <div className="space-y-3 mb-8">
          {publicRooms.map((room, i) => (
            <button 
              key={i} 
              className="w-full group flex items-center gap-4 p-4 rounded-3xl bg-white/5 hover:bg-white/10 transition-all border border-transparent hover:border-white/5"
            >
              <div className="flex -space-x-2 shrink-0">
                {[1, 2, 3].map(j => (
                  <div key={j} className="w-8 h-8 rounded-full border-2 border-[#0d0e14] bg-[#1a1c26] overflow-hidden">
                    <img 
                      src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${room.name}${j}`} 
                      alt="User" 
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
                <div className="w-8 h-8 rounded-full border-2 border-[#0d0e14] bg-indigo-600 flex items-center justify-center text-[9px] font-black text-white">
                  +{room.users}
                </div>
              </div>
              <div className="flex-1 text-left">
                <p className="text-[13px] font-black text-white group-hover:text-indigo-400 transition-colors truncate">{room.name}</p>
                <p className="text-[10px] text-white/20 font-bold">Active Station</p>
              </div>
              <ChevronRight className="text-white/10 group-hover:text-white group-hover:translate-x-1 transition-all" size={18} />
            </button>
          ))}
        </div>

        <button className="w-full group flex items-center justify-between px-6 py-4 rounded-2xl bg-white/5 hover:bg-white/10 transition-all border border-dashed border-white/5 hover:border-white/10">
          <span className="text-[10px] font-black text-white/30 group-hover:text-white transition-colors uppercase tracking-widest">Explore Public Universe</span>
          <Sparkles size={16} className="text-white/10 group-hover:text-amber-400 transition-colors" />
        </button>
      </div>
    </div>
  );
};

interface AudioSelectorProps {
  initialUrl: string;
  onSave: (url: string) => void;
  onClose: () => void;
  user: User;
}

export const AudioSelector = ({ initialUrl, onSave, onClose, user }: AudioSelectorProps) => {
  const [url, setUrl] = React.useState(initialUrl);
  const [activeTab, setActiveTab] = useState<'room' | 'personal'>('room');

  const getYoutubeId = (url: string) => {
    const match = url.match(/(?:v=|\/|embed\/|youtu\.be\/|\/v\/|\/e\/|watch\?v=|\/videos\/|\?v=|&v=)([^#&?]*).*/);
    return (match && match[1].length === 11) ? match[1] : null;
  };

  const videoId = getYoutubeId(url);

  const handleSave = () => {
    onSave(url);
    onClose();
  };

  return (
    <div className="w-[480px] bg-[#0d0e14]/98 backdrop-blur-3xl rounded-[40px] shadow-[0_0_80px_rgba(0,0,0,0.6)] overflow-hidden font-sans border border-white/5 animate-in fade-in zoom-in-95 duration-300">
      <div className="p-8 pb-4 border-b border-white/5 flex items-center justify-between">
        <div className="flex flex-col">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/20 flex items-center justify-center">
              <Sparkles size={18} className="text-indigo-400" />
            </div>
            <h3 className="text-[20px] font-black text-white tracking-tight">Audio Hub</h3>
          </div>
          <p className="text-[10px] text-white/30 font-bold uppercase tracking-[0.2em]">Configure your soundscape</p>
        </div>
        <button onClick={onClose} className="w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center text-white/20 hover:text-white hover:bg-white/10 transition-all">
          <X size={20} />
        </button>
      </div>

      <div className="p-8">
        <div className="flex p-1 bg-white/5 rounded-2xl mb-8">
          <button 
            onClick={() => setActiveTab('room')}
            className={cn(
              "flex-1 h-11 rounded-xl text-[13px] font-black transition-all flex items-center justify-center gap-2",
              activeTab === 'room' ? "bg-white text-black shadow-xl" : "text-white/30 hover:text-white"
            )}
          >
            <Globe size={16} /> Room Radio
          </button>
          <button 
            onClick={() => setActiveTab('personal')}
            className={cn(
              "flex-1 h-11 rounded-xl text-[13px] font-black transition-all flex items-center justify-center gap-2",
              activeTab === 'personal' ? "bg-white text-black shadow-xl" : "text-white/30 hover:text-white"
            )}
          >
            <UserIcon size={16} /> Personal
          </button>
        </div>

        {activeTab === 'room' ? (
          <div className="space-y-6">
            <div className="flex gap-4 p-5 rounded-[28px] bg-white/5 border border-white/5 relative overflow-hidden group">
              <div className="absolute inset-0 bg-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="w-[120px] h-20 rounded-2xl bg-black relative overflow-hidden shrink-0 shadow-2xl border border-white/10">
                <img 
                  src={`https://img.youtube.com/vi/${videoId || 'CHFif_y2TyM'}/mqdefault.jpg`} 
                  alt="Stream" 
                  className="w-full h-full object-cover opacity-70 group-hover:opacity-100 group-hover:scale-110 transition-all duration-700" 
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Youtube size={24} className="text-white/60 group-hover:text-red-500 transition-colors" />
                </div>
              </div>
              <div className="flex-1 flex flex-col justify-center min-w-0">
                <h4 className="text-[14px] font-black text-white leading-tight mb-1 line-clamp-2 uppercase">
                  {videoId ? "Custom Radio Loaded" : "Default Ambience"}
                </h4>
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                  <p className="text-[10px] text-white/30 font-black uppercase tracking-widest">Global Broadcast</p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="relative">
                <label className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em] mb-3 block ml-1">YouTube Broadcast Link</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input 
                      type="text" 
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="Paste scenery/music link..."
                      className="w-full bg-white/5 border border-white/5 rounded-2xl px-4 h-[56px] text-[14px] font-bold text-white outline-none focus:border-indigo-500/50 focus:bg-white/10 transition-all pl-12"
                    />
                    <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" />
                  </div>
                </div>
              </div>
              
              <button 
                onClick={handleSave}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white rounded-[22px] h-[56px] font-black text-[15px] transition-all active:scale-[0.98] shadow-2xl shadow-indigo-600/20"
              >
                Sync with Room
              </button>
              
              <p className="text-[10px] text-white/20 text-center font-bold uppercase tracking-widest leading-relaxed">
                Changes will reflect for all <br/> participants in real-time.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4 animate-in slide-in-from-right-4 duration-500">
             <MusicPlayer user={user} />
             <p className="text-[10px] text-white/20 text-center font-bold uppercase tracking-widest leading-relaxed mt-4">
                Personal music is private <br/> and only heard by you.
             </p>
          </div>
        )}
      </div>
    </div>
  );
};
