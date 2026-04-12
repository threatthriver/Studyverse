import React from "react";
import { Users, Crown, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { Badge } from "@/components/ui/badge";

interface RoomCardProps {
  id: string;
  title: string;
  category: string;
  currentParticipants: number;
  maxParticipants: number;
  imageUrl?: string;
  ownerId?: string;
  ownerPhoto?: string;
  isCustom?: boolean;
  onJoin: (id: string) => void;
}

export const RoomCard = ({ 
  id, 
  title, 
  category, 
  currentParticipants, 
  maxParticipants, 
  imageUrl,
  ownerPhoto,
  isCustom = true,
  onJoin 
}: RoomCardProps) => {
  return (
    <motion.div
      whileHover={{ y: -8, scale: 1.02 }}
      onClick={() => onJoin(id)}
      className="group relative aspect-[16/11] rounded-[40px] overflow-hidden cursor-pointer bg-[#0f0f15] border border-white/5 transition-all duration-500 premium-shadow glow-card"
    >
      {/* Background Image with Zoom Effect */}
      <div className="absolute inset-0 overflow-hidden">
        <motion.img 
          initial={false}
          animate={{ scale: 1 }}
          whileHover={{ scale: 1.1 }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          src={imageUrl || `https://picsum.photos/seed/${id}/800/600`} 
          alt={title} 
          className="absolute inset-0 w-full h-full object-cover opacity-40 group-hover:opacity-60 transition-all duration-700"
        />
      </div>
      
      {/* Dynamic Overlay Gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#05060f] via-transparent to-black/20 group-hover:from-indigo-950/40 transition-colors duration-500" />

      {/* Glossy Reflection Overlay */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-tr from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full" />

      {/* Content */}
      <div className="absolute inset-0 p-8 flex flex-col justify-between z-10">
        {/* Top Section */}
        <div className="flex justify-between items-start translate-y-2 group-hover:translate-y-0 transition-transform duration-500">
          <div className="flex -space-x-3">
             {ownerPhoto && (
               <div className="w-12 h-12 rounded-2xl border-2 border-white/20 overflow-hidden bg-indigo-600 shadow-2xl relative z-10 rotate-[-4deg] group-hover:rotate-0 transition-transform">
                 <img src={ownerPhoto} alt="Owner" className="w-full h-full object-cover" />
               </div>
             )}
             <div className="w-12 h-12 rounded-2xl border-2 border-white/10 bg-white/5 backdrop-blur-md flex items-center justify-center shadow-xl relative z-0 translate-y-2 group-hover:translate-y-1 transition-transform">
                <Users size={18} className="text-white/40" />
             </div>
          </div>

          <div className="flex gap-2">
            {isCustom && (
              <div className="glass-morphism p-2.5 rounded-[18px] text-yellow-400 shadow-xl group-hover:bg-yellow-400 group-hover:text-black transition-all duration-500">
                <Crown size={18} fill="currentColor" />
              </div>
            )}
            <div className="glass-morphism px-3 py-1.5 rounded-[18px] flex items-center gap-2">
               <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
               <span className="text-[10px] font-black text-white uppercase tracking-widest">{currentParticipants} Active</span>
            </div>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="space-y-4">
          <div className="space-y-1">
            <span className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-500">
               {category}
            </span>
            <h3 className="text-3xl font-black text-white leading-tight drop-shadow-2xl truncate group-hover:text-indigo-100 transition-colors">
              {title}
            </h3>
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex -space-x-2">
                 {[1,2,3].map(i => (
                    <div key={i} className="w-6 h-6 rounded-full border border-white/10 bg-white/5 backdrop-blur-sm" />
                 ))}
              </div>
              <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">+{maxParticipants - 3} Slots</span>
            </div>
            
            <motion.div 
               whileHover={{ scale: 1.1 }}
               className="w-12 h-12 rounded-2xl bg-white text-black flex items-center justify-center opacity-0 group-hover:opacity-100 translate-x-4 group-hover:translate-x-0 transition-all duration-500 shadow-[0_0_20px_rgba(255,255,255,0.3)]"
            >
               <Sparkles size={20} fill="black" />
            </motion.div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
