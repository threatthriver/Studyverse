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
      whileHover={{ y: -5 }}
      onClick={() => onJoin(id)}
      className="group relative aspect-[4/3] rounded-[32px] overflow-hidden cursor-pointer bg-[#1c1c2e] border border-white/5 transition-all shadow-xl"
    >
      {/* Background Image */}
      <img 
        src={imageUrl || `https://picsum.photos/seed/${id}/800/600`} 
        alt={title} 
        className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:opacity-80 transition-opacity duration-500"
      />
      
      {/* Overlay Gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

      {/* Content */}
      <div className="absolute inset-0 p-6 flex flex-col justify-between">
        {/* Top Section */}
        <div className="flex justify-between items-start">
          {ownerPhoto && (
            <div className="w-10 h-10 rounded-full border-2 border-white/20 overflow-hidden bg-indigo-600 shadow-xl">
              <img src={ownerPhoto} alt="Owner" className="w-full h-full object-cover" />
            </div>
          )}
          {isCustom && (
            <div className="bg-black/40 backdrop-blur-md p-2 rounded-xl border border-white/10">
              <Crown size={16} className="text-yellow-400" />
            </div>
          )}
        </div>

        {/* Bottom Section */}
        <div className="space-y-3">
          <h3 className="text-2xl font-black text-white leading-tight drop-shadow-lg truncate">
            {title}
          </h3>
          
          <div className="flex flex-wrap gap-2 items-center">
            <div className="flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 text-xs font-bold text-white/90">
              <div className="w-1.5 h-1.5 rounded-full bg-orange-400" />
              Custom
            </div>
            
            <div className="flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 text-xs font-bold text-white/90">
              <Users size={12} className="text-indigo-400" />
              {currentParticipants}/{maxParticipants}
            </div>

            <div className="flex items-center gap-1.5 bg-indigo-600/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-indigo-400/20 text-xs font-bold text-indigo-100">
              <Sparkles size={12} />
              {category}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
