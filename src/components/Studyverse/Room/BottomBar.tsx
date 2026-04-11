import React from "react";
import { Volume2, ImageIcon, Video, VideoOff, Mic, MicOff, MonitorUp, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BottomBarProps {
  isVideoOn: boolean;
  isMicOn: boolean;
  onToggleVideo: () => void;
  onToggleMic: () => void;
  volume: number;
  onVolumeChange: (val: number) => void;
  onSceneryOpen: () => void;
  onColorsOpen: () => void;
  onAudioOpen: () => void;
  accentColor?: string;
  currentSceneryUrl?: string;
  sceneryName?: string;
}

const getYoutubeId = (url: string) => {
  if (!url) return "jfKfPfyJRdk"; // Default stable ID (Lofi Girl)
  const match = url.match(/(?:v=|\/|embed\/|youtu\.be\/|\/v\/|\/e\/|watch\?v=|\/videos\/|\?v=|&v=)([^#&?]*).*/);
  return (match && match[1].length === 11) ? match[1] : "jfKfPfyJRdk";
};

export const BottomBar = React.forwardRef<HTMLDivElement, BottomBarProps>(({
  isVideoOn,
  isMicOn,
  onToggleVideo,
  onToggleMic,
  volume,
  onVolumeChange,
  onSceneryOpen,
  onColorsOpen,
  onAudioOpen,
  accentColor = "#4834d4",
  currentSceneryUrl,
  sceneryName = "Background Scenery",
  ...props
}, ref) => {
  return (
    <div 
      ref={ref}
      {...props}
      className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-[#0b0f19] rounded-full flex items-center px-2 py-1.5 z-20 shadow-2xl border border-white/10 h-[48px] min-w-[500px]"
    >
      {/* Music & Customization Section */}
      <div className="flex items-center">
        <button 
          onClick={onAudioOpen}
          className="flex items-center gap-2.5 hover:bg-white/5 pl-1.5 pr-3 py-1 rounded-full transition-colors group"
        >
          <div className="w-[30px] h-[30px] rounded-full overflow-hidden shrink-0 border border-white/10 shadow-lg">
            <img 
              src={`https://img.youtube.com/vi/${getYoutubeId(currentSceneryUrl || "")}/mqdefault.jpg`} 
              alt="Music" 
              className="w-full h-full object-cover" 
            />
          </div>
          <span className="text-[12px] font-bold text-white tracking-tight max-w-[140px] truncate">
            {sceneryName}
          </span>
        </button>

        <div className="flex items-center gap-0.5 ml-1">
          <Button 
            variant="ghost" 
            size="icon" 
            className="w-9 h-9 rounded-full text-white/70 hover:text-white hover:bg-white/5"
          >
            <Volume2 size={16} />
          </Button>
          
          <Button 
            onClick={onSceneryOpen}
            variant="ghost" 
            size="icon" 
            className="w-9 h-9 rounded-full text-white/70 hover:text-white hover:bg-white/5"
          >
            <ImageIcon size={16} />
          </Button>

          <Button 
            onClick={onColorsOpen}
            variant="ghost" 
            size="icon" 
            className="w-9 h-9 rounded-full hover:bg-white/5 transition-all flex items-center justify-center"
          >
            <div 
              className="w-[16px] h-[16px] rounded-full border-2 shadow-sm" 
              style={{ borderColor: accentColor, backgroundColor: accentColor + '20' }}
            />
          </Button>
        </div>
      </div>
      
      <div className="w-[1px] h-6 bg-white/10 mx-3" />
      
      {/* Media Controls Section */}
      <div className="flex items-center gap-1">
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={onToggleVideo} 
          className={`w-9 h-9 rounded-full transition-colors ${!isVideoOn ? 'text-[#ff5252] hover:bg-red-500/10' : 'text-white/70 hover:text-white hover:bg-white/5'}`}
        >
          {isVideoOn ? <Video size={17} /> : <VideoOff size={17} />}
        </Button>
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={onToggleMic} 
          className={`w-9 h-9 rounded-full transition-colors ${!isMicOn ? 'text-[#ff5252] hover:bg-red-500/10' : 'text-white/70 hover:text-white hover:bg-white/5'}`}
        >
          {isMicOn ? <Mic size={17} /> : <MicOff size={17} />}
        </Button>
        <Button 
          variant="ghost" 
          size="icon" 
          className="w-9 h-9 rounded-full text-white/70 hover:text-white hover:bg-white/5"
        >
          <MonitorUp size={17} />
        </Button>
      </div>

      <div className="w-[1px] h-6 bg-white/10 mx-3" />

      {/* More Options Section */}
      <Button variant="ghost" size="icon" className="w-9 h-9 rounded-full text-white/70 hover:text-white hover:bg-white/5">
        <MoreHorizontal size={17} />
      </Button>
    </div>
  );
});
