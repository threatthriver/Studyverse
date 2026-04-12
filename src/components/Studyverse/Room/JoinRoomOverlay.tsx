import React, { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Users, Shield, Headphones, MonitorOff, ChevronRight, X, Video, VideoOff, Mic as MicIcon, MicOff as MicOffIcon, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface JoinRoomOverlayProps {
  roomTitle: string;
  participantCount: number;
  ownerPhoto?: string;
  stream: MediaStream | null;
  onToggleVideo: () => void;
  onToggleMic: () => void;
  isVideoOn: boolean;
  isMicOn: boolean;
  onJoin: () => void;
  onBack: () => void;
}

export const JoinRoomOverlay = ({ 
  roomTitle, 
  participantCount, 
  ownerPhoto,
  stream,
  onToggleVideo,
  onToggleMic,
  isVideoOn,
  isMicOn,
  onJoin, 
  onBack 
}: JoinRoomOverlayProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream && isVideoOn) {
      videoRef.current.srcObject = stream;
    }
  }, [stream, isVideoOn]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#05060f]/95 backdrop-blur-3xl overflow-hidden">
      {/* Dynamic Background Glows */}
      <div className="absolute top-1/4 -left-1/4 w-[500px] h-[500px] bg-indigo-600/20 rounded-full blur-[120px] animate-pulse" />
      <div className="absolute bottom-1/4 -right-1/4 w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-[120px]" />

      <motion.div 
        initial={{ opacity: 0, y: 30, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="w-full max-w-[1000px] grid grid-cols-1 lg:grid-cols-5 gap-8 p-6 lg:p-12 relative z-10"
      >
        {/* Left Section: Large Preview */}
        <div className="lg:col-span-3 space-y-6">
          <div className="relative group">
            <motion.div 
              className="aspect-video bg-[#11121d] rounded-[32px] border border-white/10 overflow-hidden relative shadow-2xl shadow-black/50"
              layoutId="preview-box"
            >
              <AnimatePresence mode="wait">
                {isVideoOn && stream ? (
                  <motion.div className="relative w-full h-full">
                    <motion.video
                      key="active-video"
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="w-full h-full object-cover scale-x-[-1]"
                    />
                    {/* Live Camera Badge */}
                    <div className="absolute top-4 right-4 flex items-center gap-2 bg-emerald-500/20 backdrop-blur-md px-3 py-1.5 rounded-full border border-emerald-500/40">
                      <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">Camera Live</span>
                    </div>
                    {/* Mirror indicator */}
                    <div className="absolute top-4 left-4 flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-2 py-1 rounded-full border border-white/10">
                      <span className="text-[9px] text-white/40 font-medium">Mirrored</span>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="camera-off"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#1a1b2e] to-[#0f1019] relative overflow-hidden"
                  >
                    {/* Abstract Grid Pattern */}
                    <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px]" />
                    
                    {/* Animated rings when camera is off */}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-40 h-40 rounded-full border-2 border-white/5 animate-pulse" />
                      <div className="absolute w-32 h-32 rounded-full border-2 border-white/5 animate-pulse delay-75" />
                    </div>
                    
                    <div className="relative">
                      <div className="w-32 h-32 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-4 backdrop-blur-xl">
                        <MonitorOff size={40} className="text-white/20" />
                      </div>
                      <div className="absolute -top-2 -right-2 bg-red-500/20 p-2 rounded-xl border border-red-500/30">
                        <VideoOff size={16} className="text-red-400" />
                      </div>
                    </div>
                    <p className="text-white/40 font-bold tracking-widest text-[11px] uppercase mt-4">Camera is off</p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* In-Preview Hardware Toggles */}
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-black/60 backdrop-blur-2xl p-2.5 rounded-2xl border border-white/10 opacity-0 group-hover:opacity-100 transition-all duration-300">
                <button 
                  onClick={onToggleVideo}
                  className={cn(
                    "p-3 rounded-xl transition-all active:scale-90",
                    isVideoOn ? "bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 border border-emerald-500/30" : "bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/30"
                  )}
                >
                  {isVideoOn ? <Video size={18} /> : <VideoOff size={18} />}
                </button>
                <button 
                  onClick={onToggleMic}
                  className={cn(
                    "p-3 rounded-xl transition-all active:scale-90",
                    isMicOn ? "bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 border border-emerald-500/30" : "bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/30"
                  )}
                >
                  {isMicOn ? <MicIcon size={18} /> : <MicOffIcon size={18} />}
                </button>
              </div>

              {/* Status Badges */}
              <div className="absolute top-6 left-6 flex items-center gap-3">
                {/* Mic Status */}
                <div className={cn(
                  "flex items-center gap-2 px-3 py-1.5 rounded-full border backdrop-blur-xl",
                  isMicOn 
                    ? "bg-emerald-500/10 border-emerald-500/30" 
                    : "bg-red-500/10 border-red-500/30"
                )}>
                  <div className={cn(
                    "w-1.5 h-1.5 rounded-full",
                    isMicOn ? "bg-emerald-500 animate-pulse" : "bg-red-500"
                  )} />
                  <span className="text-[10px] font-black uppercase tracking-widest">
                    {isMicOn ? "Mic Live" : "Muted"}
                  </span>
                </div>
                
                {/* Camera Status */}
                {isVideoOn && (
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 backdrop-blur-xl">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">Video</span>
                  </div>
                )}
              </div>
            </motion.div>
          </div>

          {/* Setup Tip */}
          <div className="flex items-center gap-3 px-6 py-4 bg-indigo-500/5 rounded-2xl border border-indigo-500/10">
            <Sparkles size={16} className="text-indigo-400" />
            <p className="text-[12px] text-white/60 font-medium">Looking good! Adjust your camera and mic before heading in.</p>
          </div>
        </div>

        {/* Right Section: Join Detail */}
        <div className="lg:col-span-2 flex flex-col justify-center">
          <button 
            onClick={onBack}
            className="self-end mb-8 p-3 rounded-2xl bg-white/5 hover:bg-white/10 text-white/40 hover:text-white transition-all border border-white/5"
          >
            <X size={20} />
          </button>

          <div className="space-y-8">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 mb-4">
                <Users size={12} className="text-indigo-400" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400">
                  {participantCount <= 0 ? "Empty Room" : `${participantCount} studying`}
                </span>
              </div>
              <h1 className="text-5xl font-black text-white tracking-tighter leading-tight mb-2">{roomTitle}</h1>
              <p className="text-white/40 font-medium text-lg italic">The universe is ready for you.</p>
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-4 p-4 rounded-3xl bg-white/[0.02] border border-white/5">
                <div className="p-3 rounded-2xl bg-indigo-500/10 text-indigo-400">
                  <Shield size={20} />
                </div>
                <div>
                  <h4 className="text-[13px] font-bold text-white mb-0.5">Privacy Sync</h4>
                  <p className="text-[11px] text-white/30 leading-relaxed">Your media only shared upon clicking "Enter". Secure end-to-end mesh.</p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-4 rounded-3xl bg-white/[0.02] border border-white/5">
                <div className="p-3 rounded-2xl bg-purple-500/10 text-purple-400">
                  <Headphones size={20} />
                </div>
                <div>
                  <h4 className="text-[13px] font-bold text-white mb-0.5">Focus Mode Ready</h4>
                  <p className="text-[11px] text-white/30 leading-relaxed">Ambient lofi and group timers synchronized instantly.</p>
                </div>
              </div>
            </div>

            <div className="pt-4">
              <Button 
                onClick={onJoin}
                className="w-full h-18 rounded-[28px] bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xl shadow-[0_20px_40px_rgba(79,70,229,0.3)] transition-all active:scale-[0.97] group"
              >
                Enter Room
                <ChevronRight className="ml-2 group-hover:translate-x-1.5 transition-transform duration-300" />
              </Button>
              <p className="text-center mt-6 text-[11px] font-black uppercase tracking-[0.3em] text-white/10 select-none">
                Studyverse Mesh Environment
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
