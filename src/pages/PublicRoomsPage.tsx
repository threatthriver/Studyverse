import { Flame, Hourglass, Plus, Search, Target } from 'lucide-react';
import { useMemo, useState } from 'react';

import { RightSidebar } from '@/components/RightSidebar';
import { RoomCard } from '@/components/RoomCard';
import { useStore } from '@/context/StoreContext';
import { TAG_META } from '@/data/presets';
import { PublicRoom, SubjectTag } from '@/types/study';

interface PublicRoomsPageProps {
  onOpenRoom: (room: PublicRoom) => void;
  onOpenCreate: () => void;
}

const FILTERS: { key: SubjectTag | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'icpc', label: 'ICPC' },
  { key: 'mit', label: 'MIT' },
  { key: 'math', label: 'Math' },
  { key: 'school', label: 'School' },
];

export function PublicRoomsPage({ onOpenRoom, onOpenCreate }: PublicRoomsPageProps) {
  const { state, todayMinutes, monthHours, activeStreakDays, toggleFavoriteRoom, deleteRoom } =
    useStore();
  const [search, setSearch] = useState('');
  const [tagFilter, setTagFilter] = useState<SubjectTag | 'all'>('all');
  const [sortBy, setSortBy] = useState<'active' | 'newest'>('active');
  const [dailyGoalMins, setDailyGoalMins] = useState<number>(() => {
    try {
      const saved = parseInt(localStorage.getItem('studyverse_daily_goal_mins') || '120', 10);
      return saved > 0 ? saved : 120;
    } catch {
      return 120;
    }
  });

  const cycleDailyGoal = () => {
    const targets = [60, 120, 180, 240];
    const next = targets[(targets.indexOf(dailyGoalMins) + 1) % targets.length];
    setDailyGoalMins(next);
    try {
      localStorage.setItem('studyverse_daily_goal_mins', String(next));
    } catch {
      // ignore
    }
  };
  const goalPct = Math.min(100, Math.round((todayMinutes / dailyGoalMins) * 100));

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
          (b.participantUids?.length || 0) - (a.participantUids?.length || 0) ||
          (b.createdAt || '').localeCompare(a.createdAt || '')
      );
    }
    return list;
  }, [state.rooms, search, tagFilter, sortBy]);

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <header className="px-5 md:px-7 pt-4 pb-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Public Rooms</h1>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={cycleDailyGoal}
            title="Click to adjust daily focus target"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#221647] border border-[#2D1F5B] hover:border-violet-500/50 text-xs font-semibold text-white font-mono-tabular cursor-pointer transition">
            <Target className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              {todayMinutes}/{dailyGoalMins}m
            </span>
            <span className="w-12 h-1.5 rounded-full bg-[#0E0722] overflow-hidden">
              <span
                className="block h-full bg-gradient-to-r from-emerald-400 to-violet-400 transition-all"
                style={{ width: `${goalPct}%` }}
              />
            </span>
          </button>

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
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#2E6BFF] to-[#8A2BE2] hover:brightness-110 text-xs font-bold text-white transition cursor-pointer shadow-md shadow-violet-600/20">
            <Plus className="w-4 h-4" />
            Create study room
          </button>
        </div>
      </header>

      <div className="px-5 md:px-7 pb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTERS.map((f) => {
            const active = tagFilter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setTagFilter(f.key)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                  active
                    ? 'bg-violet-600 border-violet-500 text-white'
                    : 'bg-[#190F36] border-[#2D1F5B] text-[#9E95C2] hover:text-white'
                }`}>
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'active' | 'newest')}
            aria-label="Sort rooms"
            className="rounded-xl bg-[#190F36] border border-[#2D1F5B] px-3 py-1.5 text-xs font-semibold text-white focus:outline-none focus:border-violet-500 cursor-pointer">
            <option value="active">Active first</option>
            <option value="newest">Newest</option>
          </select>
          <div className="relative flex-1 sm:w-60">
            <Search className="w-3.5 h-3.5 text-[#9E95C2] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              placeholder="Search rooms, music, focus..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl bg-[#190F36] border border-[#2D1F5B] pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-[#7D73A8] focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>
      </div>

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
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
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
