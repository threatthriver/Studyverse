import React, { useEffect, useRef } from "react";
import { MicOff, VideoOff, MoreHorizontal } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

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

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="relative w-14 h-14 rounded-full overflow-visible">
      <div className="w-full h-full rounded-full overflow-hidden bg-[#ffc300] flex items-center justify-center shadow-lg relative">
        {isVideoOn && stream ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted={isLocal}
            className="w-full h-full object-cover scale-x-[-1] absolute inset-0 z-0"
          />
        ) : (
          <>
            {profile.photoURL && profile.photoURL !== "" ? (
               <img src={profile.photoURL} alt={profile.displayName} className="absolute inset-0 w-full h-full object-cover z-0" referrerPolicy="no-referrer" />
            ) : (
              <span className="text-white font-bold text-[22px] tracking-wide select-none z-10 drop-shadow-md relative">
                {profile.displayName ? profile.displayName.substring(0, 1).toUpperCase() + (profile.displayName.length > 1 ? profile.displayName.substring(1, 2).toUpperCase() : '') : 'U'}
              </span>
            )}
          </>
        )}
      </div>
      {isOwner && (
        <div className="absolute top-0 right-0 z-30">
          <span className="text-[14px]">👑</span>
        </div>
      )}
      {!isMicOn && (
        <div className="absolute -bottom-1 -left-1 bg-[#ff4949] p-1 rounded-full z-20 shadow-sm border-[2px] border-[#060812]">
          <MicOff size={11} className="text-white" strokeWidth={2.5} />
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
      {isVideoOn && stream ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal}
          className="w-full h-full object-cover scale-x-[-1]"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-4">
          <Avatar className="w-24 h-24 border-4 border-indigo-500/20">
            <AvatarImage src={profile.photoURL} />
            <AvatarFallback className="bg-indigo-600 text-white font-bold text-3xl">
              {profile.displayName ? profile.displayName.substring(0, 2).toUpperCase() : 'U'}
            </AvatarFallback>
          </Avatar>
          <span className="text-white/60 font-medium">{profile.displayName}</span>
        </div>
      )}
      <div className="absolute bottom-4 left-4 flex items-center gap-2 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
        <span className="text-xs font-bold text-white">{profile.displayName} {isLocal && "(You)"}</span>
        {!isMicOn && <MicOff size={14} className="text-red-500" />}
      </div>
    </div>
  );
};
