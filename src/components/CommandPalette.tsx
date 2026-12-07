import {
  BarChart3,
  Brain,
  CheckSquare,
  Globe,
  Home,
  Orbit,
  Plus,
  Search,
  User,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { useStore } from '@/context/StoreContext';
import { NavTab, PublicRoom, SubjectTag } from '@/types/study';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  rooms: PublicRoom[];
  onNavigate: (tab: NavTab) => void;
  onOpenRoom: (room: PublicRoom) => void;
  onCreateRoom: () => void;
  onOpenProfile: () => void;
}

interface CommandItem {
  id: string;
  label: string;
  hint: string;
  icon: typeof Home;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  rooms,
  onNavigate,
  onOpenRoom,
  onCreateRoom,
  onOpenProfile,
}: CommandPaletteProps) {
  const { todayKey, addTodo } = useStore();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) {
      setQuery('');
    }
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const base: CommandItem[] = [
      {
        id: 'nav-public',
        label: 'Public Rooms',
        hint: 'Browse live study rooms',
        icon: Globe,
        run: () => onNavigate('public'),
      },
      {
        id: 'nav-home',
        label: 'Home',
        hint: 'Your joined & hosted rooms',
        icon: Home,
        run: () => onNavigate('home'),
      },
      {
        id: 'nav-planner',
        label: 'Planner & Tasks',
        hint: 'Daily tasks & syllabi',
        icon: CheckSquare,
        run: () => onNavigate('planner'),
      },
      {
        id: 'nav-lab',
        label: 'Recall & Mistake Lab',
        hint: 'Flashcards & upsolve log',
        icon: Brain,
        run: () => onNavigate('lab'),
      },
      {
        id: 'nav-stats',
        label: 'Study Stats',
        hint: 'Focus curve, streak & CSV export',
        icon: BarChart3,
        run: () => onNavigate('stats'),
      },
      {
        id: 'act-create',
        label: 'Create Study Room',
        hint: 'Start a new room',
        icon: Plus,
        run: onCreateRoom,
      },
      {
        id: 'act-profile',
        label: 'Profile & Settings',
        hint: 'Upload avatar, export/import data',
        icon: User,
        run: onOpenProfile,
      },
    ];

    const roomItems: CommandItem[] = rooms.slice(0, 8).map((room) => ({
      id: `room-${room.id}`,
      label: room.title,
      hint: `${room.modeLabel} • ${room.participantUids?.length || 0} active`,
      icon: Orbit,
      run: () => onOpenRoom(room),
    }));

    const raw = query.trim();
    const q = raw.toLowerCase();

    const quickAddMatch = raw.match(/^(?:>|add)\s+(.+)$/i);
    if (quickAddMatch) {
      let title = quickAddMatch[1].trim();
      let tag: SubjectTag = 'icpc';
      const tagMatch = title.match(/#(icpc|mit|math|school|health)\b/i);
      if (tagMatch) {
        tag = tagMatch[1].toLowerCase() as SubjectTag;
        title = title.replace(tagMatch[0], '').trim();
      }
      if (title) {
        return [
          {
            id: 'quick-add-todo',
            label: `Add task today: "${title}"`,
            hint: `Tag: ${tag.toUpperCase()} • Press Enter to add`,
            icon: Plus,
            run: () => addTodo(title, tag, todayKey),
          },
        ];
      }
    }

    const all = [...base, ...roomItems];
    if (!q) return all.slice(0, 9);
    return all.filter(
      (item) => item.label.toLowerCase().includes(q) || item.hint.toLowerCase().includes(q)
    );
  }, [query, rooms, onNavigate, onOpenRoom, onCreateRoom, onOpenProfile, addTodo, todayKey]);

  if (!open) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center pt-[14vh] px-4">
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#190F36] border border-[#2D1F5B] shadow-2xl overflow-hidden animate-soft-in">
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#2D1F5B]">
          <Search className="w-4 h-4 text-[#9E95C2] shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'Enter' && items[0]) {
                items[0].run();
                onClose();
              }
            }}
            placeholder="Jump to view, room, or type 'add Task #icpc'..."
            className="flex-1 bg-transparent text-sm text-white placeholder:text-[#7D73A8] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="text-[#9E95C2] hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto p-1.5 space-y-0.5">
          {items.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#9E95C2]">No matching views or rooms.</p>
          ) : (
            items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    item.run();
                    onClose();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[#24174A] text-left transition cursor-pointer">
                  <div className="w-7 h-7 rounded-lg bg-[#0E0722] border border-[#2D1F5B] flex items-center justify-center shrink-0">
                    <Icon className="w-3.5 h-3.5 text-violet-300" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{item.label}</p>
                    <p className="text-[11px] text-[#9E95C2] truncate">{item.hint}</p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
