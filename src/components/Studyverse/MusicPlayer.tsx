import React, { useState, useRef, useEffect } from "react";
import { motion } from "motion/react";
import { Play, Pause, SkipForward, SkipBack, Volume2, Music, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { usePreferences } from "@/lib/preferences";
import { User } from "firebase/auth";

const TRACKS = [
  { title: "Lofi Study Beats", artist: "Studyverse Radio", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
  { title: "Midnight Rain", artist: "Deep Focus", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
  { title: "Coffee Shop Vibes", artist: "Chillhop", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" },
  { title: "Deep Ambient", artist: "Space Flow", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3" },
];

interface MusicPlayerProps {
  user: User;
}

export default function MusicPlayer({ user }: MusicPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Persistence
  const [volume, setVolume] = usePreferences(user.uid, "music_volume", 50);
  const [currentTrackIndex, setCurrentTrackIndex] = usePreferences(user.uid, "music_track_index", 0);

  const currentTrack = TRACKS[currentTrackIndex] || TRACKS[0];

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
    }
  }, [volume]);

  // Handle track changes
  useEffect(() => {
    if (isPlaying && audioRef.current) {
      audioRef.current.play().catch(e => console.log("Audio play failed on track change:", e));
    }
  }, [currentTrackIndex]);

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(e => console.log("Audio play failed:", e));
      }
      setIsPlaying(!isPlaying);
    }
  };

  const nextTrack = () => {
    setCurrentTrackIndex((currentTrackIndex + 1) % TRACKS.length);
  };

  const prevTrack = () => {
    setCurrentTrackIndex((currentTrackIndex - 1 + TRACKS.length) % TRACKS.length);
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      const current = audioRef.current.currentTime;
      const duration = audioRef.current.duration;
      if (duration) {
        setProgress((current / duration) * 100);
      }
    }
  };

  return (
    <div className="bg-[#0f111a]/95 backdrop-blur-3xl border border-white/5 rounded-[2.5rem] p-6 flex flex-col gap-6 shadow-2xl relative overflow-hidden group min-w-[360px]">
      <div className={`absolute -right-20 -top-20 w-48 h-48 rounded-full blur-[80px] transition-all duration-1000 ${isPlaying ? 'bg-indigo-600/20' : 'bg-transparent'}`} />
      
      <audio 
        ref={audioRef} 
        src={currentTrack.url} 
        onTimeUpdate={handleTimeUpdate}
        onEnded={nextTrack}
      />
      
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className={`w-16 h-16 rounded-[22px] flex items-center justify-center transition-all duration-700 ${isPlaying ? 'bg-indigo-600 shadow-2xl shadow-indigo-600/40 rotate-[10deg]' : 'bg-white/5 border border-white/10'}`}>
            {isPlaying ? <Sparkles className="text-white animate-pulse" size={28} /> : <Music size={28} className="text-white/20" />}
          </div>
          <div className="flex flex-col">
            <span className="text-[15px] font-black text-white tracking-tight leading-none mb-1.5 truncate max-w-[180px]">
              {currentTrack.title}
            </span>
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30 truncate">
              {currentTrack.artist}
            </span>
          </div>
        </div>
        
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={prevTrack} className="h-10 w-10 rounded-full text-white/20 hover:text-white hover:bg-white/5 transition-all">
            <SkipBack size={20} fill="currentColor" />
          </Button>
          <Button 
            size="icon" 
            onClick={togglePlay}
            className={`h-14 w-14 rounded-2xl transition-all active:scale-90 shadow-2xl ${isPlaying ? 'bg-white text-black hover:bg-gray-100' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
          >
            {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={nextTrack} className="h-10 w-10 rounded-full text-white/20 hover:text-white hover:bg-white/5 transition-all">
            <SkipForward size={20} fill="currentColor" />
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex justify-between text-[10px] font-black text-white/20 uppercase tracking-[0.15em]">
          <span>{audioRef.current ? Math.floor(audioRef.current.currentTime / 60) + ":" + (Math.floor(audioRef.current.currentTime % 60)).toString().padStart(2, '0') : "0:00"}</span>
          <span>{audioRef.current && !isNaN(audioRef.current.duration) ? Math.floor(audioRef.current.duration / 60) + ":" + (Math.floor(audioRef.current.duration % 60)).toString().padStart(2, '0') : "0:00"}</span>
        </div>
        <div className="h-2 bg-white/5 rounded-full overflow-hidden border border-white/5 p-[2px]">
          <motion.div 
            className="h-full bg-indigo-500 rounded-full shadow-[0_0_15px_rgba(99,102,241,0.6)]" 
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ type: "spring", bounce: 0, duration: 0.5 }}
          />
        </div>
      </div>

      <div className="flex items-center gap-4 pt-4 border-t border-white/5">
        <Volume2 size={16} className="text-white/20" />
        <Slider 
          value={[volume]} 
          onValueChange={(val) => setVolume(val[0])} 
          max={100} 
          step={1} 
          className="flex-1 opacity-50 hover:opacity-100 transition-opacity"
        />
        <span className="text-[10px] font-black text-white/20 w-8 text-right tabular-nums">{volume}%</span>
      </div>
    </div>
  );
}
