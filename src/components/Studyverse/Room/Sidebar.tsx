import React from "react";
import { Plus, LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "../../../../lib/utils";
import { ParticipantVideo } from "./VideoComponents";

interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  peerId?: string;
  isMicOn?: boolean;
  isVideoOn?: boolean;
}

interface SidebarProps {
  presence: Record<string, UserProfile>;
  userUid: string;
  ownerId: string;
  stream: MediaStream | null;
  remoteStreams: Record<string, MediaStream>;
  viewMode: 'background' | 'tiles';
  onToggleViewMode: () => void;
  onCosmoToggle: () => void;
  isCosmoOpen: boolean;
  accentColor: string;
}

export const Sidebar = ({
  presence,
  userUid,
  ownerId,
  stream,
  remoteStreams,
  viewMode,
  onToggleViewMode,
  onCosmoToggle,
  isCosmoOpen,
  accentColor
}: SidebarProps) => {
  return (
    <div className="hidden lg:flex absolute left-4 top-4 bottom-4 w-[80px] bg-[#060812] rounded-[32px] flex-col items-center py-5 gap-5 z-10 shadow-2xl border border-white/5 overflow-y-auto custom-scrollbar">
      {/* Participant avatars */}
      {(Object.values(presence) as UserProfile[]).map((p) => (
        <button 
          key={p.uid} 
          className="relative group outline-none"
        >
          <ParticipantVideo 
            stream={p.uid === userUid ? stream : (p.peerId ? remoteStreams[p.peerId] : null)}
            isLocal={p.uid === userUid}
            isVideoOn={p.isVideoOn ?? true}
            isMicOn={p.isMicOn ?? true}
            profile={p}
            isOwner={p.uid === ownerId}
          />
        </button>
      ))}

      <div className="w-full flex justify-center mt-2">
        <Button size="icon" variant="ghost" className="w-14 h-14 rounded-full bg-[#1c223a] hover:bg-[#283050] transition-colors border-none p-0 flex items-center justify-center">
          <Plus size={24} className="text-gray-300" />
        </Button>
      </div>

      <div className="w-full flex justify-center relative group">
        <Button 
          aria-label="Expand Active Cameras"
          size="icon" 
          variant="ghost" 
          onClick={onToggleViewMode}
          className={`w-14 h-14 rounded-full transition-all border-none p-0 flex items-center justify-center ${viewMode === 'tiles' ? 'text-white shadow-lg' : 'bg-[#1c223a] text-gray-300 hover:bg-[#283050]'}`}
          style={viewMode === 'tiles' ? { backgroundColor: accentColor, boxShadow: `${accentColor}33 0px 8px 24px` } : {}}
        >
          <LayoutGrid size={22} />
        </Button>
      </div>
      
      <button 
        onClick={onCosmoToggle}
        className={cn(
          "mt-auto w-14 h-14 rounded-full overflow-hidden flex items-center justify-center shadow-lg border transition-all duration-300 hover:scale-110 active:scale-95",
          isCosmoOpen ? "border-white/20 shadow-xl" : "bg-[#1a1f36] border-white/5 hover:border-white/10"
        )}
        style={isCosmoOpen ? { backgroundColor: accentColor, boxShadow: `${accentColor}33 0px 10px 30px`, borderColor: `${accentColor}55` } : {}}
      >
        <img src="https://api.dicebear.com/7.x/bottts/svg?seed=alien1" alt="Cosmo" className="w-full h-full object-cover scale-[1.3] pt-1" />
      </button>
    </div>
  );
};
