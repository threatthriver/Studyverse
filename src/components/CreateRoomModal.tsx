import { X } from 'lucide-react';
import { useState } from 'react';

import { ROOM_COVERS, TAG_META } from '@/data/presets';
import { useStore } from '@/context/StoreContext';
import { PublicRoom, RoomAccess, RoomCoverKey, SubjectTag } from '@/types/study';

const CYCLES = [
  { label: '25/5', work: 25, rest: 5 },
  { label: '50/10', work: 50, rest: 10 },
  { label: '60/10', work: 60, rest: 10 },
  { label: '90/15', work: 90, rest: 15 },
];

const MUSIC_OPTIONS = ['Lo-Fi', 'Classical', 'Rain', 'Ambient', 'Silent'];
const COVER_KEYS: RoomCoverKey[] = ['mountain', 'lofi', 'library', 'garden', 'cave'];
const TAGS: SubjectTag[] = ['icpc', 'mit', 'math', 'school', 'health'];

interface CreateRoomModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (room: PublicRoom) => void;
}

export function CreateRoomModal({ open, onClose, onCreated }: CreateRoomModalProps) {
  const { createRoom } = useStore();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [music, setMusic] = useState('Lo-Fi');
  const [cycleIdx, setCycleIdx] = useState(1);
  const [modeLabel, setModeLabel] = useState('Focused Study');
  const [tag, setTag] = useState<SubjectTag>('icpc');
  const [coverKey, setCoverKey] = useState<RoomCoverKey>('mountain');
  const [access, setAccess] = useState<RoomAccess>('public');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const cycle = CYCLES[cycleIdx];
    const room = await createRoom({
      title,
      description,
      music,
      workMinutes: cycle.work,
      breakMinutes: cycle.rest,
      modeLabel,
      tag,
      coverKey,
      access,
    });
    setTitle('');
    setDescription('');
    onClose();
    if (room) {
      onCreated(room);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Create study room</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-[#9E95C2] hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-[#9E95C2] mb-1">Room name</label>
            <input
              required
              autoFocus
              placeholder="e.g., Dipti Virtual Library or ICPC Grind"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl bg-[#0E0722] border border-[#2D1F5B] px-3.5 py-2.5 text-sm text-white placeholder:text-[#6B6193] focus:outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#9E95C2] mb-1">
              Room description
            </label>
            <input
              placeholder="What are we focusing on in this room?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl bg-[#0E0722] border border-[#2D1F5B] px-3.5 py-2.5 text-sm text-white placeholder:text-[#6B6193] focus:outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#9E95C2] mb-1.5">Subject</label>
            <div className="flex flex-wrap gap-2">
              {TAGS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTag(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                    tag === t
                      ? 'bg-violet-600 border-violet-500 text-white'
                      : 'bg-[#221647] border-[#2D1F5B] text-[#9E95C2]'
                  }`}>
                  {TAG_META[t].label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#9E95C2] mb-1.5">
                Timer cycle
              </label>
              <div className="flex flex-wrap gap-1.5">
                {CYCLES.map((c, idx) => (
                  <button
                    key={c.label}
                    type="button"
                    onClick={() => setCycleIdx(idx)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      cycleIdx === idx
                        ? 'bg-violet-600 border-violet-500 text-white'
                        : 'bg-[#221647] border-[#2D1F5B] text-[#9E95C2]'
                    }`}>
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#9E95C2] mb-1.5">
                Access
              </label>
              <div className="flex gap-1.5">
                {(['public', 'private'] as RoomAccess[]).map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setAccess(a)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border capitalize cursor-pointer ${
                      access === a
                        ? 'bg-violet-600 border-violet-500 text-white'
                        : 'bg-[#221647] border-[#2D1F5B] text-[#9E95C2]'
                    }`}>
                    {a}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#9E95C2] mb-1.5">Ambience</label>
            <div className="flex flex-wrap gap-1.5">
              {MUSIC_OPTIONS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMusic(m)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    music === m
                      ? 'bg-violet-600 border-violet-500 text-white'
                      : 'bg-[#221647] border-[#2D1F5B] text-[#9E95C2]'
                  }`}>
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#9E95C2] mb-1.5">
              Background
            </label>
            <div className="grid grid-cols-5 gap-2">
              {COVER_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCoverKey(key)}
                  className={`h-12 rounded-lg overflow-hidden border-2 transition cursor-pointer ${
                    coverKey === key ? 'border-violet-400 scale-105' : 'border-transparent opacity-75'
                  }`}>
                  <img
                    src={ROOM_COVERS[key].src}
                    alt={ROOM_COVERS[key].label}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#9E95C2] mb-1">Mode label</label>
            <input
              value={modeLabel}
              onChange={(e) => setModeLabel(e.target.value)}
              className="w-full rounded-xl bg-[#0E0722] border border-[#2D1F5B] px-3.5 py-2 text-sm text-white focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-3 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#2E6BFF] to-[#8A2BE2] hover:brightness-110 transition cursor-pointer">
          Create study room
        </button>
      </form>
    </div>
  );
}
