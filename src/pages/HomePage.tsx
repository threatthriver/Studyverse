import { Flame, Globe, Home, Hourglass, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { RightSidebar } from '@/components/RightSidebar';
import { RoomCard } from '@/components/RoomCard';
import { useStore } from '@/context/StoreContext';
import { PublicRoom } from '@/types/study';

type HomeSubTab = 'all' | 'favorites' | 'hosted';

interface HomePageProps {
  onOpenRoom: (room: PublicRoom) => void;
  onOpenCreate: () => void;
  onBrowsePublic: () => void;
}

export function HomePage({ onOpenRoom, onOpenCreate, onBrowsePublic }: HomePageProps) {
  const { state, monthHours, activeStreakDays, toggleFavoriteRoom, deleteRoom } = useStore();
  const [subTab, setSubTab] = useState<HomeSubTab>('all');

  const rooms = useMemo(() => {
    const byId = new Map(state.rooms.map((r) => [r.id, r]));

    if (subTab === 'favorites') {
      return state.favoriteRoomIds
        .map((id) => byId.get(id))
        .filter((r): r is PublicRoom => Boolean(r));
    }
    if (subTab === 'hosted') {
      return state.rooms.filter((r) => r.hostUid === state.uid);
    }

    const seen = new Set<string>();
    const list: PublicRoom[] = [];
    for (const id of state.joinedRoomIds) {
      const r = byId.get(id);
      if (r && !seen.has(r.id)) {
        seen.add(r.id);
        list.push(r);
      }
    }
    for (const r of state.rooms) {
      if (r.hostUid === state.uid && !seen.has(r.id)) {
        seen.add(r.id);
        list.push(r);
      }
    }
    return list;
  }, [state.rooms, state.uid, state.joinedRoomIds, state.favoriteRoomIds, subTab]);

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <header className="px-5 md:px-7 pt-4 pb-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Home</h1>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#221647] border border-[#2D1F5B] text-xs font-semibold text-white font-mono-tabular">
            <Hourglass className="w-3.5 h-3.5 text-amber-400" />
            {monthHours} h this month
          </span>

          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#221647] border border-[#2D1F5B] text-xs font-semibold text-white font-mono-tabular">
            <Flame className="w-3.5 h-3.5 text-orange-400" />
            {activeStreakDays} days
          </span>

          <button
            type="button"
            onClick={onOpenCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#2E6BFF] to-[#8A2BE2] hover:brightness-110 text-xs font-bold text-white transition cursor-pointer">
            <Plus className="w-4 h-4" />
            Create study room
          </button>
        </div>
      </header>

      <div className="px-5 md:px-7 pb-4 flex items-center gap-6">
        {(
          [
            { key: 'all', label: 'All Rooms' },
            { key: 'favorites', label: 'Favorites' },
            { key: 'hosted', label: 'Hosted' },
          ] as const
        ).map((tab) => {
          const active = subTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSubTab(tab.key)}
              className={`pb-1.5 text-sm font-semibold border-b-2 transition cursor-pointer ${
                active
                  ? 'text-white border-violet-500'
                  : 'text-[#9E95C2] border-transparent hover:text-white'
              }`}>
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto px-5 md:px-7 pb-8">
        <div className="flex flex-col lg:flex-row items-start gap-6">
          <div className="w-full flex-1">
            {rooms.length === 0 ? (
              <div className="rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-10 text-center flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#221647] flex items-center justify-center">
                  <Home className="w-5 h-5 text-[#9E95C2]" />
                </div>
                <h2 className="text-base font-bold text-white">
                  {subTab === 'favorites'
                    ? 'No favorite rooms yet'
                    : subTab === 'hosted'
                      ? 'No hosted rooms yet'
                      : 'No rooms joined yet'}
                </h2>
                <p className="text-xs text-[#9E95C2] max-w-sm leading-relaxed">
                  {subTab === 'favorites'
                    ? 'Tap the heart icon on any study room to pin it to your Favorites.'
                    : subTab === 'hosted'
                      ? 'Rooms you create yourself will appear under Hosted.'
                      : 'Rooms you joined earlier from Public Rooms or created yourself appear here.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={onBrowsePublic}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#221647] border border-[#2D1F5B] hover:border-violet-500 text-xs font-bold text-white cursor-pointer">
                    <Globe className="w-3.5 h-3.5 text-violet-400" />
                    Browse Public Rooms
                  </button>
                  <button
                    type="button"
                    onClick={onOpenCreate}
                    className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#2E6BFF] to-[#8A2BE2] text-xs font-bold text-white cursor-pointer">
                    + Create study room
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {rooms.map((room) => (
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

          <RightSidebar showSuggested={false} />
        </div>
      </div>
    </div>
  );
}
