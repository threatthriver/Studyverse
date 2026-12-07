import { AlarmClock, Flame, Globe, Heart, Lock, Music2, Trash2, User } from 'lucide-react';

import { ROOM_COVERS } from '@/data/presets';
import { PublicRoom } from '@/types/study';

interface RoomCardProps {
  room: PublicRoom;
  isHost: boolean;
  isFavorite: boolean;
  onOpen: () => void;
  onToggleFavorite: () => void;
  onDelete?: () => void;
}

export function RoomCard({
  room,
  isHost,
  isFavorite,
  onOpen,
  onToggleFavorite,
  onDelete,
}: RoomCardProps) {
  const avatarColors = ['#F59E0B', '#3B82F6', '#EC4899'];

  return (
    <div
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onOpen();
      }}
      className={`group relative h-56 rounded-2xl overflow-hidden cursor-pointer flex flex-col justify-between p-3.5 transition-all hover:scale-[1.01] ${
        room.highlighted
          ? 'ring-2 ring-rose-400/90 border border-rose-400/50'
          : 'border border-[#2D1F5B] hover:border-violet-500/60'
      }`}>
      <img
        src={room.customBgUrl || ROOM_COVERS[room.coverKey]?.src || ROOM_COVERS.mountain.src}
        alt={room.title}
        className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0E0722]/20 via-[#0E0722]/55 to-[#0E0722]/95" />

      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-violet-600/90 flex items-center justify-center shadow">
            {room.access === 'private' || room.access === 'locked' ? (
              <Lock className="w-4 h-4 text-white" />
            ) : isHost ? (
              <User className="w-4 h-4 text-white" />
            ) : (
              <Globe className="w-4 h-4 text-white" />
            )}
          </div>
          <div className="flex items-center -space-x-2">
            {((room.participantUids?.length ?? 0) > 0 ? room.participants || [] : [])
              .slice(0, 3)
              .map((initials, idx) => (
                <div
                  key={`${room.id}-av-${idx}`}
                  className="w-7 h-7 rounded-full border-2 border-[#190F36] flex items-center justify-center text-[10px] font-extrabold text-white"
                  style={{ backgroundColor: avatarColors[idx % avatarColors.length] }}>
                  {initials}
                </div>
              ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite();
            }}
            aria-label="Toggle favorite"
            className="w-7 h-7 rounded-full bg-[#0E0722]/70 hover:bg-[#0E0722] flex items-center justify-center transition cursor-pointer">
            <Heart
              className={`w-3.5 h-3.5 ${
                isFavorite ? 'fill-rose-500 text-rose-500' : 'text-white'
              }`}
            />
          </button>
          {isHost && onDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              aria-label="Delete room"
              className="w-7 h-7 rounded-full bg-[#0E0722]/70 hover:bg-rose-600/90 flex items-center justify-center transition cursor-pointer">
              <Trash2 className="w-3.5 h-3.5 text-white" />
            </button>
          )}
        </div>
      </div>

      <div className="relative z-10 space-y-2">
        <h3 className="text-base font-bold text-white truncate">{room.title}</h3>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0E0722]/80 text-[11px] font-semibold text-gray-100">
            <Music2 className="w-3 h-3 text-pink-400" />
            {room.music}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0E0722]/80 text-[11px] font-semibold text-gray-100 font-mono-tabular">
            <AlarmClock className="w-3 h-3 text-amber-400" />
            {room.cycle}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0E0722]/80 text-[11px] font-semibold text-gray-100">
          <Flame className="w-3 h-3 text-emerald-400" />
          {room.modeLabel}
        </span>
      </div>
    </div>
  );
}
