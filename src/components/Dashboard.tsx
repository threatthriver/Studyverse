import React, { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, orderBy, addDoc, serverTimestamp, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { Room, UserProfile } from '../types';
import { useFirebase } from './FirebaseProvider';
import { Plus, Users, Clock, Globe as GlobeIcon, Lock } from 'lucide-react';
import { motion } from 'motion/react';
import { handleFirestoreError, OperationType } from '../utils';

const ROOM_COLOR_OPTIONS = ['#7C3AED', '#0EA5E9', '#10B981', '#F59E0B', '#F43F5E', '#14B8A6'];

const getRoomColor = (seed: string) => {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return ROOM_COLOR_OPTIONS[hash % ROOM_COLOR_OPTIONS.length];
};

interface DashboardProps {
  view: 'home' | 'public';
  onJoinRoom: (roomId: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ view, onJoinRoom }) => {
  const { user, profile } = useFirebase();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [participantCache, setParticipantCache] = useState<Record<string, UserProfile>>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [isPublic, setIsPublic] = useState(true);

  useEffect(() => {
    if (!user) return;

    const path = 'rooms';
    let q;
    if (view === 'public') {
      q = query(collection(db, path), where('isPublic', '==', true), orderBy('createdAt', 'desc'));
    } else {
      q = query(collection(db, path), where('participants', 'array-contains', user.uid), orderBy('createdAt', 'desc'));
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const roomsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Room));
      setRooms(roomsData);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    });

    return () => unsubscribe();
  }, [view, user]);

  useEffect(() => {
    const unsubscribes: Array<() => void> = [];
    const seenIds = new Set<string>();

    rooms.forEach((room) => {
      const participantIds = (room.participants?.length ? room.participants : room.creatorId ? [room.creatorId] : []).slice(0, 4);

      participantIds.forEach((participantId) => {
        if (seenIds.has(participantId)) return;
        seenIds.add(participantId);

        const unsubscribe = onSnapshot(doc(db, 'users', participantId), (snap) => {
          if (snap.exists()) {
            setParticipantCache((prev) => ({
              ...prev,
              [participantId]: snap.data() as UserProfile,
            }));
          }
        });

        unsubscribes.push(unsubscribe);
      });
    });

    return () => {
      unsubscribes.forEach((unsubscribe) => unsubscribe());
    };
  }, [rooms]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newRoomName.trim()) return;

    const path = 'rooms';
    try {
      const roomData = {
        name: newRoomName,
        creatorId: user.uid,
        isPublic,
        participants: [user.uid],
        mode: 'Custom',
        maxParticipants: 10,
        currentTimer: 25 * 60,
        isTimerRunning: false,
        backgroundUrl: `https://picsum.photos/seed/${Math.random()}/1920/1080`,
        roomColor: getRoomColor(newRoomName),
        createdAt: serverTimestamp(),
      };
      const docRef = await addDoc(collection(db, path), roomData);
      setShowCreateModal(false);
      setNewRoomName('');
      onJoinRoom(docRef.id);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  return (
    <div className="flex-1 p-8 bg-[#0a051a] min-h-screen text-white">
      <header className="flex justify-between items-center mb-12">
        <div>
          <h1 className="text-3xl font-bold mb-2">
            {view === 'public' ? 'Public Rooms' : 'Your Rooms'}
          </h1>
          <p className="text-gray-400">
            {view === 'public' ? 'Explore study spaces created by the community' : 'Access your recent and hosted study rooms'}
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-purple-600 hover:bg-purple-700 px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition shadow-lg shadow-purple-500/20"
        >
          <Plus size={20} />
          Create study room
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {rooms.map((room) => {
          const roomColor = room.roomColor || getRoomColor(room.id);
          const participantIds = (room.participants?.length ? room.participants : room.creatorId ? [room.creatorId] : []).slice(0, 4);
          const visibleParticipants = participantIds
            .map((participantId) => participantCache[participantId])
            .filter((profile): profile is UserProfile => Boolean(profile));
          const visibleAvatarCount = Math.min(visibleParticipants.length, 4);
          const participantCount = room.participants?.length || room.currentParticipants || visibleAvatarCount;
          const overflowCount = Math.max(participantCount - visibleAvatarCount, 0);

          return (
          <motion.div
            key={room.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ y: -5 }}
            onClick={() => onJoinRoom(room.id)}
            className="bg-[#1a1433] rounded-2xl overflow-hidden border border-purple-500/10 cursor-pointer group hover:border-purple-500/30 transition-all"
            style={{
              boxShadow: `0 0 0 1px ${roomColor}33, 0 18px 50px ${roomColor}1A`,
            }}
          >
            <div className="h-48 relative">
              <img
                src={room.backgroundUrl}
                alt={room.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1a1433] to-transparent" />
              <div className="absolute top-4 left-4 flex gap-2">
                <div className="bg-black/50 backdrop-blur-md p-1.5 rounded-lg">
                  {room.isPublic ? <GlobeIcon size={16} /> : <Lock size={16} />}
                </div>
                <div
                  className="px-3 py-1.5 rounded-lg border border-white/10 text-white text-xs font-semibold"
                  style={{ backgroundColor: roomColor }}
                >
                  Room color
                </div>
              </div>
              <div className="absolute bottom-4 left-4 flex items-center -space-x-2">
                {visibleParticipants.slice(0, 4).map((participant, index) => (
                  <div
                    key={`${room.id}-participant-${participant.uid}`}
                    className="w-8 h-8 rounded-full border-2 border-[#1a1433] overflow-hidden bg-white/10"
                    style={{ backgroundColor: `${roomColor}${index === 0 ? '66' : '44'}` }}
                  >
                    {participant.photoURL ? (
                      <img
                        src={participant.photoURL}
                        alt={participant.displayName || 'Participant'}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-white">
                        {participant.displayName ? participant.displayName.slice(0, 2).toUpperCase() : 'U'}
                      </div>
                    )}
                  </div>
                ))}
                {overflowCount > 0 && (
                  <div className="w-8 h-8 rounded-full border-2 border-[#1a1433] bg-purple-600 flex items-center justify-center text-[10px] font-bold">
                    +{overflowCount}
                  </div>
                )}
              </div>
            </div>
            <div className="p-6">
              <h3 className="text-xl font-bold mb-4 line-clamp-1">{room.name}</h3>
              <div className="flex flex-wrap gap-2">
                <span className="bg-purple-900/30 text-purple-400 px-3 py-1 rounded-full text-xs font-medium border border-purple-500/20">
                  {room.mode}
                </span>
                <span className="bg-blue-900/30 text-blue-400 px-3 py-1 rounded-full text-xs font-medium border border-blue-500/20 flex items-center gap-1">
                  <Users size={12} />
                  {(room.participants?.length || room.currentParticipants || 0)}/{room.maxParticipants}
                </span>
                <span className="bg-pink-900/30 text-pink-400 px-3 py-1 rounded-full text-xs font-medium border border-pink-500/20 flex items-center gap-1">
                  <Clock size={12} />
                  Focused Study
                </span>
              </div>
            </div>
          </motion.div>
          );
        })}
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#1a1433] w-full max-w-md p-8 rounded-3xl border border-purple-500/30 shadow-2xl"
          >
            <h2 className="text-2xl font-bold mb-6">Create a Study Room</h2>
            <form onSubmit={handleCreateRoom}>
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-400 mb-2">Room Name</label>
                <input
                  type="text"
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  className="w-full bg-[#0a051a] border border-purple-500/20 rounded-xl px-4 py-3 focus:outline-none focus:border-purple-500 transition"
                  placeholder="e.g. Late Night Coding"
                  required
                />
              </div>
              <div className="mb-8 flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Public Room</h4>
                  <p className="text-xs text-gray-400">Anyone can find and join this room</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPublic(!isPublic)}
                  className={`w-12 h-6 rounded-full transition-colors relative ${isPublic ? 'bg-purple-600' : 'bg-gray-700'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${isPublic ? 'left-7' : 'left-1'}`} />
                </button>
              </div>
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-6 py-3 rounded-xl font-bold text-gray-400 hover:bg-white/5 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-purple-600 hover:bg-purple-700 px-6 py-3 rounded-xl font-bold transition"
                >
                  Create Room
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};
