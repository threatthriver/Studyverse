import React from "react";
import { motion } from "motion/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface FriendActivity {
  id: string;
  user: {
    name: string;
    photoURL?: string;
  };
  roomName: string;
  roomImage?: string;
}

interface FriendsPulseProps {
  friendActivities: FriendActivity[];
  onJoinRoom: (roomId: string) => void;
}

export const FriendsPulse = ({ friendActivities, onJoinRoom }: FriendsPulseProps) => {
  return (
    <div className="mb-10">
      <div className="flex items-center gap-2 mb-6">
        <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]" />
        <h2 className="text-[14px] font-bold text-white/90">{friendActivities.length} Friends Studying</h2>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
        {friendActivities.map((activity) => (
          <motion.div
            key={activity.id}
            whileHover={{ y: -5 }}
            onClick={() => onJoinRoom(activity.id)}
            className="flex-shrink-0 w-[240px] aspect-[16/10] rounded-3xl overflow-hidden relative group cursor-pointer bg-[#1c1c2e] border border-white/5"
          >
            <img 
              src={activity.roomImage || `https://picsum.photos/seed/${activity.id}/400/250`} 
              alt={activity.roomName}
              className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:opacity-80 transition-opacity"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
            
            <div className="absolute inset-0 p-4 flex flex-col justify-end">
              <div className="flex items-center gap-2.5">
                <Avatar className="w-8 h-8 border-2 border-white/20">
                  <AvatarImage src={activity.user.photoURL} />
                  <AvatarFallback className="bg-indigo-600 text-[10px] font-bold">
                    {activity.user.name[0]}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="text-[12px] font-bold text-white truncate leading-none mb-1">
                    {activity.user.name} is here
                  </p>
                  <p className="text-[10px] text-white/40 truncate leading-none">
                    {activity.roomName}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
        
        {friendActivities.length === 0 && (
          <div className="w-full py-10 flex flex-col items-center justify-center bg-white/5 rounded-[32px] border border-dashed border-white/10">
            <p className="text-[12px] font-bold text-white/20 uppercase tracking-widest">No friends studying right now</p>
          </div>
        )}
      </div>
    </div>
  );
};
