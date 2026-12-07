import { Plus } from 'lucide-react';
import { useMemo } from 'react';

import { RightSidebar } from '@/components/RightSidebar';
import { RoomCard } from '@/components/RoomCard';
import { useStore } from '@/context/StoreContext';
import { TAG_META } from '@/data/presets';
import { getOnlineMembers, useNow } from '@/lib/presence';
import { PublicRoom, SubjectTag } from '@/types/study';

interface PublicRoomsPageProps {
  onOpenRoom: (room: PublicRoom) => void;
  onOpenCreate: () => void;
}

export function PublicRoomsPage({ onOpenRoom, onOpenCreate }: PublicRoomsPageProps) {
  const { state, monthHours, activeStreakDays, toggleFavoriteRoom, deleteRoom } =
    useStore();
  const search = '';
  const tagFilter: SubjectTag | 'all' = 'all';
  const sortBy: 'active' | 'newest' = 'active';
  const nowMs = useNow(60_000);
  const publicRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = state.rooms.filter((r) => {
      if (r.access !== 'public') return false;
      if (tagFilter !== 'all' && r.tag !== tagFilter) return false;
      if (q) {
        const hay = `${r.title} ${r.music} ${r.modeLabel} ${TAG_META[r.tag].label}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (sortBy === 'active') {
      return [...list].sort(
        (a, b) =>
          getOnlineMembers(b, nowMs).length - getOnlineMembers(a, nowMs).length ||
          (b.createdAt || '').localeCompare(a.createdAt || '')
      );
    }
    return list;
  }, [state.rooms, search, tagFilter, sortBy, nowMs]);

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <header className="px-5 md:px-7 pt-4 pb-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl sm:text-[22px] font-semibold text-white">Public Rooms</h1>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2A1F52] text-sm font-semibold text-white">
            <span>⏳</span>
            {monthHours} h this month
          </span>

          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2A1F52] text-sm font-semibold text-white">
            <span>🔥</span>
            {activeStreakDays} days
          </span>

          <button
            type="button"
            onClick={onOpenCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#5B21F5] hover:bg-[#6D3BFF] text-sm font-semibold text-white transition cursor-pointer">
            <Plus className="w-4 h-4" />
            Create study room
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-5 md:px-7 pb-8">
        <div className="flex flex-col lg:flex-row items-start gap-6">
          <div className="w-full flex-1">
            {publicRooms.length === 0 ? (
              <div className="rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-10 text-center space-y-3">
                <p className="text-base font-bold text-white">No public rooms live yet</p>
                <p className="text-xs text-[#9E95C2] max-w-sm mx-auto">
                  Create the first real study room on StudyVerse for ICPC drills, MIT problem
                  sets, or focused study.
                </p>
                <button
                  type="button"
                  onClick={onOpenCreate}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-[#2E6BFF] to-[#8A2BE2] text-xs font-bold text-white cursor-pointer">
                  <Plus className="w-4 h-4" />
                  Create study room
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {publicRooms.map((room) => (
                  <RoomCard
                    key={room.id}
                    room={room}
                    isHost={room.hostUid === state.uid}
                    isFavorite={state.favoriteRoomIds.includes(room.id)}
                    onOpen={() => onOpenRoom(room)}
                    onToggleFavorite={() => toggleFavoriteRoom(room.id)}
                    onDelete={room.hostUid === state.uid ? () => deleteRoom(room.id) : undefined}
                  />
                ))}
              </div>
            )}
          </div>

          <RightSidebar showSuggested />
        </div>
      </div>
    </div>
  );
}
