import React from "react";
import { X, Check, RotateCcw, Palette, Box } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "../../../../lib/utils";

interface ColorCustomizerProps {
  accentColor: string;
  onAccentColorChange: (color: string) => void;
  onReset: () => void;
  onClose: () => void;
}

const PRESET_COLORS = [
  "#4834d4", "#686de0", "#eb4d4b", "#f0932b", "#badc58", "#30336b", "#7ed6df", "#e056fd", "#22a6b3", "#be2edd"
];

export const ColorCustomizer = ({ accentColor, onAccentColorChange, onReset, onClose }: ColorCustomizerProps) => {
  return (
    <div className="w-[340px] bg-[#151622]/95 backdrop-blur-2xl rounded-[32px] shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-hidden font-sans border border-white/5 relative">
      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/10 rounded-full blur-[60px] -z-10" />
      
      <div className="p-7">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-[18px] font-black text-white tracking-tight leading-none mb-1.5">Mood & Theme</h3>
            <p className="text-[11px] text-white/40 font-bold uppercase tracking-widest">Personalize your space</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-xl transition-colors text-white/20 hover:text-white">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-7">
          <div>
            <label className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-3 block">Preset Palettes</label>
            <div className="grid grid-cols-5 gap-3">
              {PRESET_COLORS.map(color => (
                <button
                  key={color}
                  onClick={() => onAccentColorChange(color)}
                  className="w-11 h-11 rounded-[14px] relative flex items-center justify-center transition-all hover:scale-110 active:scale-95 group"
                  style={{ backgroundColor: color }}
                >
                  <div className="absolute inset-0 rounded-[14px] opacity-0 group-hover:opacity-100 transition-opacity ring-2 ring-white/50" />
                  {accentColor === color && (
                    <div className="w-5 h-5 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/30">
                      <Check className="text-white" size={12} strokeWidth={4} />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-2.5 block">Custom Hex Code</label>
            <div className="flex gap-2 p-1 bg-white/5 rounded-2xl border border-white/5">
              <div className="w-12 h-12 rounded-xl shrink-0 border border-white/10 shadow-lg" style={{ backgroundColor: accentColor }} />
              <input 
                type="text" 
                value={accentColor}
                onChange={(e) => onAccentColorChange(e.target.value)}
                className="flex-1 bg-transparent text-white rounded-xl px-3 py-2 text-[14px] font-black outline-none placeholder:text-white/10 uppercase"
                placeholder="#000000"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-8">
          <button 
            onClick={onReset}
            className="flex-1 bg-white/5 hover:bg-white/10 text-white/60 rounded-[20px] h-[52px] font-bold text-[14px] transition-all border border-white/5 flex items-center justify-center gap-2"
          >
            <RotateCcw size={16} /> Reset
          </button>
          <button 
            onClick={onClose}
            className="flex-1 text-white rounded-[20px] h-[52px] font-black text-[14px] transition-all hover:brightness-110 active:scale-[0.98] shadow-xl"
            style={{ 
              backgroundColor: accentColor,
              boxShadow: `0 10px 25px -5px ${accentColor}40`
            }}
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
};

interface ScenerySelectorProps {
  currentScenery: string;
  onSceneryChange: (scenery: string, name: string) => void;
  onClose: () => void;
}

const CATEGORIES = [
  { name: "Popular", emoji: "🔥" },
  { name: "Lofi", emoji: "🦄" },
  { name: "Classical", emoji: "🎻" },
  { name: "House", emoji: "🎧" },
  { name: "Indie", emoji: "🎨" },
  { name: "Pop", emoji: "🎤" },
  { name: "K-Pop", emoji: "🇰🇷" },
  { name: "Synthwave", emoji: "⚡" },
  { name: "ASMR", emoji: "😴" },
  { name: "Jazz", emoji: "🎷" },
];

const SCENERIES = [
  { id: 'royal-library', name: "Royal Library | Rain & Thunder", url: "https://www.youtube.com/watch?v=CHFif_y2TyM", category: "Popular" },
  { id: 'burning-fireplace', name: "Cozy Burning Fireplace 4K", url: "https://www.youtube.com/watch?v=2wYtJwDkKIk", category: "Popular" },
  { id: 'midnight-vale', name: "Midnight Vale | Fantasy Ambience", url: "https://www.youtube.com/watch?_QqabGYTSpQ", category: "Popular" },
  { id: 'castle-clouds', name: "Castle in the Clouds | Medieval", url: "https://www.youtube.com/watch?v=YNPlpvHqZhk", category: "Popular" },
  { id: 'lofi-study', name: "Lofi Study Beats (Stable)", url: "https://www.youtube.com/watch?v=5qap5aO4i9A", category: "Popular" },
  { id: 'stranger-things', name: "Hawkins Synth Ambient", url: "https://www.youtube.com/watch?v=Fp8Z68v_aYk", category: "Popular" },
  { id: 'rain-night', name: "Rainy Night | Deep Focus", url: "https://www.youtube.com/watch?v=NDS6VlsD2qA", category: "Popular" },
];

const getYoutubeId = (url: string) => {
  const match = url.match(/(?:v=|\/|embed\/|youtu\.be\/|\/v\/|\/e\/|watch\?v=|\/videos\/|\?v=|&v=)([^#&?]*).*/);
  return (match && match[1].length === 11) ? match[1] : null;
};

export const ScenerySelector = ({ currentScenery, onSceneryChange, onClose }: ScenerySelectorProps) => {
  const [activeCategory, setActiveCategory] = React.useState("Popular");

  return (
    <div className="w-[920px] h-[580px] bg-[#0d0e14]/98 backdrop-blur-3xl rounded-[40px] shadow-[0_0_100px_rgba(0,0,0,0.8)] overflow-hidden flex font-sans border border-white/10 premium-scenery-selector">
      {/* Sidebar */}
      <div className="w-[220px] bg-[#0a0b10] p-8 flex flex-col gap-1.5 border-r border-white/5 overflow-y-auto custom-scrollbar">
        <div className="flex items-center gap-3 mb-8 px-2">
          <Palette className="text-indigo-500" size={24} />
          <h3 className="text-[18px] font-black text-white tracking-tight">Galleries</h3>
        </div>
        
        <div className="space-y-1">
          {CATEGORIES.map(cat => (
            <button
              key={cat.name}
              onClick={() => setActiveCategory(cat.name)}
              className={cn(
                "w-full px-4 py-3 rounded-[16px] text-[13px] font-black text-left transition-all flex items-center gap-3 relative group",
                activeCategory === cat.name 
                  ? "bg-indigo-600 text-white shadow-xl shadow-indigo-600/20" 
                  : "text-white/30 hover:text-white hover:bg-white/5"
              )}
            >
              <span className="text-[18px] grayscale group-hover:grayscale-0 transition-all">{cat.emoji}</span>
              {cat.name}
              {activeCategory === cat.name && (
                <motion.div layoutId="cat-indicator" className="absolute left-0 w-1 h-6 bg-white rounded-full ml-1" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-10 overflow-y-auto custom-scrollbar relative">
        <div className="flex justify-between items-center mb-10">
          <div>
            <h3 className="text-[28px] font-black text-white tracking-tight leading-none mb-2">Immersive Views</h3>
            <p className="text-[12px] text-white/30 font-bold uppercase tracking-[0.3em]">Cinematic study environments</p>
          </div>
          <button 
            onClick={onClose} 
            className="w-11 h-11 rounded-2xl bg-white/5 flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-all"
          >
            <X size={20} />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
          {SCENERIES.map(scenery => (
            <button
              key={scenery.id}
              onClick={() => onSceneryChange(scenery.url, scenery.name)}
              className="group flex flex-col items-start gap-4 outline-none text-left"
            >
              <div className={cn(
                "w-full aspect-[16/10] rounded-[28px] overflow-hidden border-[3px] transition-all relative shadow-2xl",
                currentScenery === scenery.url ? "border-indigo-500 scale-[1.02]" : "border-white/5 group-hover:border-white/20"
              )}>
                <img 
                  src={`https://img.youtube.com/vi/${getYoutubeId(scenery.url)}/mqdefault.jpg`} 
                  alt={scenery.name} 
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" 
                />
                
                {/* Overlay details on hover */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex flex-col justify-end p-5">
                   <div className="flex items-center gap-2">
                     <Box size={14} className="text-indigo-400" />
                     <span className="text-[10px] font-black text-white uppercase tracking-widest">{scenery.category}</span>
                   </div>
                </div>

                {currentScenery === scenery.url && (
                  <div className="absolute top-4 right-4 bg-indigo-600 p-2 rounded-xl shadow-lg border border-white/20">
                    <Check className="text-white" size={14} strokeWidth={3} />
                  </div>
                )}
              </div>
              
              <div className="px-1">
                <span className={cn(
                  "text-[14px] font-black leading-tight transition-colors line-clamp-2",
                  currentScenery === scenery.url ? "text-indigo-400" : "text-white/60 group-hover:text-white"
                )}>{scenery.name}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
