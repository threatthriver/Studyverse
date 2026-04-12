import React, { useEffect, useRef, useState } from "react";
import { MicOff, VideoOff, Video, MoreHorizontal } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  peerId?: string;
  isMicOn?: boolean;
  isVideoOn?: boolean;
}

export const ParticipantVideo = ({ stream, isLocal, isVideoOn, isMicOn, profile, isOwner }: { 
  key?: string | number,
  stream: MediaStream | null, 
  isLocal: boolean, 
  isVideoOn: boolean, 
  isMicOn: boolean, 
  profile: UserProfile,
  isOwner?: boolean
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showVideoPreview, setShowVideoPreview] = useState(false);

  useEffect(() => {
    if (videoRef.current && stream && isVideoOn) {
      videoRef.current.srcObject = stream;
    }
  }, [stream, isVideoOn]);

  useEffect(() => {
    if (isLocal && isVideoOn) {
      setShowVideoPreview(true);
    } else {
      setShowVideoPreview(false);
    }
  }, [isLocal, isVideoOn]);

  const getInitials = (name: string) => {
    if (!name) return 'U';
    return name.substring(0, 1).toUpperCase() + (name.length > 1 ? name.substring(1, 2).toUpperCase() : '');
  };

  return (
    <div className="relative w-16 h-16 rounded-full overflow-visible">
      {/* Camera active ring indicator */}
      {isVideoOn && (
        <div className="absolute inset-0 rounded-full animate-pulse">
          <div className="absolute inset-0 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 blur-md opacity-50" />
          <div className="absolute inset-0 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500" />
        </div>
      )}
      
      <div className={cn(
        "w-full h-full rounded-full overflow-hidden flex items-center justify-center shadow-lg relative",
        isVideoOn ? "ring-2 ring-emerald-400/50" : "bg-[#ffc300]"
      )}>
        {isVideoOn && stream ? (
          <div className="relative w-full h-full">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted={isLocal}
              className="w-full h-full object-cover scale-x-[-1] absolute inset-0 z-0"
            />
            {/* Video indicator for local user */}
            {isLocal && (
              <div className="absolute bottom-1 right-1 bg-emerald-500 rounded-full p-1 z-20">
                <Video size={8} className="text-white" />
              </div>
            )}
          </div>
        ) : (
          <>
            {profile.photoURL && profile.photoURL !== "" ? (
              <img 
                src={profile.photoURL} 
                alt={profile.displayName} 
                className="absolute inset-0 w-full h-full object-cover z-0" 
                referrerPolicy="no-referrer" 
              />
            ) : (
              <span className="text-white font-bold text-[24px] tracking-wide select-none z-10 drop-shadow-md relative">
                {getInitials(profile.displayName)}
              </span>
            )}
          </>
        )}
      </div>
      
      {isOwner && (
        <div className="absolute -top-1 -right-1 z-30">
          <span className="text-[14px] filter drop-shadow-lg">👑</span>
        </div>
      )}
      
      {!isMicOn && (
        <div className="absolute -bottom-1 -left-1 bg-[#ff4949] p-1.5 rounded-full z-20 shadow-sm border-[2px] border-[#060812]">
          <MicOff size={12} className="text-white" strokeWidth={3} />
        </div>
      )}
      
      {/* Video indicator for remote users */}
      {isVideoOn && !isLocal && (
        <div className="absolute -bottom-1 -right-1 bg-emerald-500 p-1.5 rounded-full z-20 shadow-sm border-[2px] border-[#060812]">
          <Video size={10} className="text-white" strokeWidth={3} />
        </div>
      )}
      
      <div className="absolute -bottom-1 -right-1 bg-[#201c40] rounded-full p-1 shadow-lg z-20 border-[2px] border-[#060812]">
        <MoreHorizontal size={10} className="text-gray-300" />
      </div>
    </div>
  );
};

export const VideoTile = ({ stream, isLocal, isVideoOn, isMicOn, profile }: { 
  key?: string | number;
  stream: MediaStream | null;
  isLocal: boolean;
  isVideoOn: boolean;
  isMicOn: boolean;
  profile: UserProfile;
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="relative aspect-video bg-gray-900/80 rounded-2xl overflow-hidden border border-white/10 shadow-2xl group">
      {/* Active camera glow effect */}
      {isVideoOn && stream && (
        <div className="absolute inset-0 ring-1 ring-emerald-400/30 rounded-2xl" />
      )}
      
      {isVideoOn && stream ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal}
          className="w-full h-full object-cover scale-x-[-1]"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-4 bg-gradient-to-br from-[#1a1b2e] to-[#0f1019]">
          <div className="relative">
            <Avatar className="w-24 h-24 border-4 border-indigo-500/20">
              <AvatarImage src={profile.photoURL} />
              <AvatarFallback className="bg-indigo-600 text-white font-bold text-3xl">
                {profile.displayName ? profile.displayName.substring(0, 2).toUpperCase() : 'U'}
              </AvatarFallback>
            </Avatar>
            {/* Camera off indicator */}
            <div className="absolute -bottom-1 -right-1 bg-[#ff4949] p-2 rounded-full border-2 border-[#1a1b2e]">
              <VideoOff size={12} className="text-white" />
            </div>
          </div>
          <span className="text-white/60 font-medium">{profile.displayName}</span>
        </div>
      )}
      
      <div className="absolute bottom-4 left-4 flex items-center gap-2 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
        <span className="text-xs font-bold text-white">{profile.displayName} {isLocal && "(You)"}</span>
        
        {/* Mic status with colored indicator */}
        <div className={cn(
          "flex items-center gap-1.5 px-2 py-0.5 rounded-full",
          isMicOn ? "bg-emerald-500/20" : "bg-red-500/20"
        )}>
          {isMicOn ? (
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          ) : (
            <MicOff size={12} className="text-red-400" />
          )}
        </div>
      </div>
      
      {/* Video indicator badge */}
      {isVideoOn && stream && (
        <div className="absolute top-4 right-4 flex items-center gap-1.5 bg-emerald-500/20 backdrop-blur-md px-2 py-1 rounded-full border border-emerald-500/30">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[10px] font-bold text-emerald-400 uppercase">Live</span>
        </div>
      )}
    </div>
  );
};
