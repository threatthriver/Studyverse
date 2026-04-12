import React from "react";
import { Volume2, ImageIcon, Video, VideoOff, Mic, MicOff, MonitorUp, MoreHorizontal, Music, Wifi, Smartphone } from "lucide-react";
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
  onSettingsOpen?: () => void;
  onToggleScreenShare?: () => void;
  onDismissMobileWarning?: () => void;
  accentColor?: string;
  currentSceneryUrl?: string;
  sceneryName?: string;
  isMobileData?: boolean;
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
  onToggleScreenShare,
  onSettingsOpen,
  onDismissMobileWarning,
  accentColor = "#4834d4",
  currentSceneryUrl,
  sceneryName = "Background Scenery",
  isMobileData = false,
  ...props
}, ref) => {
  const getYoutubeId = (url: string) => {
    if (!url) return "jfKfPfyJRdk";
    const match = url.match(/(?:v=|\/|embed\/|youtu\.be\/|\/v\/|\/e\/|watch\?v=|\/videos\/|\?v=|&v=)([^#&?]*).*/);
    return (match && match[1].length === 11) ? match[1] : "jfKfPfyJRdk";
  };

  const isYouTube = currentSceneryUrl?.includes('youtube.com') || currentSceneryUrl?.includes('youtu.be');

  return (
    <div className="relative">
      {/* Mobile Data Warning Banner */}
      {isMobileData && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-[400px] max-w-[90vw] bg-gradient-to-r from-amber-500/20 to-orange-500/20 backdrop-blur-xl border border-amber-500/30 rounded-2xl p-3 flex items-center gap-3 animate-in slide-in-from-bottom-2">
          <div className="w-8 h-8 rounded-xl bg-amber-500/20 flex items-center justify-center shrink-0">
            <Wifi size={16} className="text-amber-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-bold text-amber-200">Mobile Data Detected</p>
            <p className="text-[9px] text-white/50 truncate">Use WiFi for smoother experience</p>
          </div>
          <button 
            onClick={onDismissMobileWarning}
            className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/60 hover:text-white transition-colors"
          >
            <span className="text-xs">✕</span>
          </button>
        </div>
      )}

      <div 
        ref={ref}
        {...props}
        className="bg-[#0d0e14]/90 backdrop-blur-2xl rounded-full flex items-center px-3 py-1 shadow-[0_20px_50px_rgba(0,0,0,0.5),0_0_0_1px_rgba(255,255,255,0.05)] border border-white/10 h-[56px] min-w-[280px] sm:min-w-[400px] md:min-w-[600px] transition-all duration-300 hover:border-white/20"
      >
        {/* Music & Customization Section */}
        <div className="flex items-center">
          <button 
            onClick={onAudioOpen}
            className="flex items-center gap-2.5 hover:bg-white/5 pl-1.5 pr-3 py-1 rounded-full transition-colors group"
          >
            <div className="w-[30px] h-[30px] rounded-full overflow-hidden shrink-0 border border-white/10 shadow-lg relative">
              <img 
                src={`https://img.youtube.com/vi/${getYoutubeId(currentSceneryUrl || "")}/mqdefault.jpg`} 
                alt="Music" 
                className="w-full h-full object-cover" 
              />
              {/* Playing indicator */}
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                <Music size={12} className="text-white/80" />
              </div>
            </div>
            <div className="flex flex-col items-start max-w-[180px] ml-1">
              <span className="text-[13px] font-black text-white tracking-tight truncate w-full leading-tight">
                {sceneryName || "No Audio"}
              </span>
              <span className="text-[10px] text-white/30 font-bold uppercase tracking-wider truncate w-full">
                {isYouTube ? "YouTube Stream" : "Global Audio"}
              </span>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-0.5 ml-1">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={onAudioOpen}
            className="w-9 h-9 rounded-full text-white/70 hover:text-white hover:bg-white/5 transition-colors"
          >
            <Volume2 size={16} />
          </Button>
          
          <Button 
            onClick={onSceneryOpen}
            variant="ghost" 
            size="icon" 
            className="w-9 h-9 rounded-full text-white/70 hover:text-white hover:bg-white/5 transition-colors"
          >
            <ImageIcon size={16} />
          </Button>

          <Button 
            onClick={onColorsOpen}
            variant="ghost" 
            size="icon" 
            className="w-9 h-9 rounded-full hover:bg-white/5 transition-all flex items-center justify-center group/color"
          >
            <div 
              className="w-[16px] h-[16px] rounded-full border-2 shadow-sm transition-transform group-hover/color:scale-110" 
              style={{ borderColor: accentColor, backgroundColor: accentColor + '20' }}
            />
          </Button>
        </div>

        <div className="w-[1px] h-6 bg-white/10 mx-2 sm:mx-3 shrink-0" />
        
        {/* Media Controls Section */}
        <div className="flex items-center gap-1">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={onToggleVideo} 
            className={`w-9 h-9 rounded-full transition-all duration-300 ${!isVideoOn ? 'bg-red-500/10 text-[#ff5252] hover:bg-red-500/20' : 'text-white/70 hover:text-white hover:bg-white/5'}`}
          >
            {isVideoOn ? <Video size={17} /> : <VideoOff size={17} />}
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={onToggleMic} 
            className={`w-9 h-9 rounded-full transition-all duration-300 ${!isMicOn ? 'bg-red-500/10 text-[#ff5252] hover:bg-red-500/20' : 'text-white/70 hover:text-white hover:bg-white/5'}`}
          >
            {isMicOn ? <Mic size={17} /> : <MicOff size={17} />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleScreenShare}
            className="w-9 h-9 rounded-full text-white/70 hover:text-white hover:bg-white/5 transition-colors"
          >
            <MonitorUp size={17} />
          </Button>
        </div>

        <div className="w-[1px] h-6 bg-white/10 mx-2 sm:mx-3 shrink-0" />

        {/* More Options Section */}
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={onSettingsOpen} 
          className="w-9 h-9 rounded-full text-white/70 hover:text-white hover:bg-white/5 transition-colors"
        >
          <MoreHorizontal size={17} />
        </Button>
      </div>
    </div>
  );
});
