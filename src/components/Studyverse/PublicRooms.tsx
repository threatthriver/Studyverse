import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Search, Plus, Users, Clock, Music, Zap, Loader2, Globe, UserPlus, Check, Sparkles, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { User } from "firebase/auth";
import { 
  collection, 
  onSnapshot, 
  query, 
  where, 
  addDoc, 
  serverTimestamp, 
  doc, 
  getDocs, 
  limit, 
  updateDoc,
  setDoc,
  getDoc,
  arrayUnion,
  increment
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "@/lib/firebase";
import { cn } from "@/lib/utils";
import { Lock, Shield, EyeOff, Globe as GlobeIcon } from "lucide-react";

interface Room {
  id: string;
  title: string;
  description: string;
  ownerId: string;
  ownerName: string;
  ownerPhoto: string;
  roomColor?: string;
  participants?: string[];
  type: string;
  category: string;
  capacity: number;
  currentParticipants: number;
  imageUrl: string;
  createdAt: any;
}

const ROOM_COLOR_OPTIONS = [
  { label: "Violet", value: "#7C3AED" },
  { label: "Sky", value: "#0EA5E9" },
  { label: "Emerald", value: "#10B981" },
  { label: "Amber", value: "#F59E0B" },
  { label: "Rose", value: "#F43F5E" },
  { label: "Teal", value: "#14B8A6" },
];

const getRoomColor = (room: Pick<Room, "id" | "roomColor" | "category">) => {
  if (room.roomColor) return room.roomColor;

  const seed = `${room.id}-${room.category}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return ROOM_COLOR_OPTIONS[hash % ROOM_COLOR_OPTIONS.length].value;
};

interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  focusTimeThisMonth: number;
  totalFocusTime: number;
  studyStreak: number;
  totalRoomsJoined: number;
  totalTasksCompleted: number;
  studyGoals?: string[];
}

interface PublicRoomsProps {
  user: User;
  onJoinRoom: (roomId: string) => void;
}

const ACHIEVEMENTS = [
  {
    id: "photo",
    title: "Photogenic",
    description: "Upload profile photo",
    check: (p: UserProfile) => !!p.photoURL,
    icon: Trophy,
  },
  {
    id: "first_room",
    title: "Pathfinder",
    description: "Join your first study room",
    check: (p: UserProfile) => (p.totalRoomsJoined || 0) > 0,
    icon: Globe,
  },
  {
    id: "focus_30",
    title: "Deep Diver",
    description: "Focus for at least 30 minutes",
    check: (p: UserProfile) => (p.totalFocusTime || 0) >= 0.5,
    icon: Zap,
  },
  {
    id: "tasks_5",
    title: "Task Master",
    description: "Complete 5 tasks",
    check: (p: UserProfile) => (p.totalTasksCompleted || 0) >= 5,
    icon: Check,
  },
  {
    id: "streak_3",
    title: "Unstoppable",
    description: "Maintain a 3-day streak",
    check: (p: UserProfile) => (p.studyStreak || 0) >= 3,
    icon: Sparkles,
  },
];

const calculateProgress = (achievementId: string, profile: UserProfile | null): number => {
  if (!profile) return 0;
  switch (achievementId) {
    case "photo": return profile.photoURL ? 100 : 0;
    case "first_room": return (profile.totalRoomsJoined || 0) > 0 ? 100 : 0;
    case "focus_30": return Math.min(100, Math.round(((profile.totalFocusTime || 0) / 0.5) * 100));
    case "tasks_5": return Math.min(100, Math.round(((profile.totalTasksCompleted || 0) / 5) * 100));
    case "streak_3": return Math.min(100, Math.round(((profile.studyStreak || 0) / 3) * 100));
    default: return 0;
  }
};

export default function PublicRooms({ user, onJoinRoom }: PublicRoomsProps) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newRoomTitle, setNewRoomTitle] = useState("");
  const [newRoomDescription, setNewRoomDescription] = useState("");
  const [newRoomCategory, setNewRoomCategory] = useState("Focused Study");
  const [newRoomColor, setNewRoomColor] = useState(ROOM_COLOR_OPTIONS[0].value);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [suggestedUsers, setSuggestedUsers] = useState<UserProfile[]>([]);
  const [sentRequests, setSentRequests] = useState<Set<string>>(new Set());
  const [incomingRequests, setIncomingRequests] = useState<any[]>([]);
  const [friendProfiles, setFriendProfiles] = useState<UserProfile[]>([]);
  const [friendIds, setFriendIds] = useState<string[]>([]);
  const [participantCache, setParticipantCache] = useState<Record<string, UserProfile>>({});
  
  const [newRoomType, setNewRoomType] = useState<'public' | 'private' | 'locked'>('public');
  const [newRoomPassword, setNewRoomPassword] = useState("");
  
  // Join Room Password State
  const [joiningRoom, setJoiningRoom] = useState<Room | null>(null);
  const [joinPasswordInput, setJoinPasswordInput] = useState("");
  const [isJoinPasswordLoading, setIsJoinPasswordLoading] = useState(false);
  const [joinPasswordError, setJoinPasswordError] = useState("");

  useEffect(() => {
    // Listen to User Profile for real-time stats
    const userRef = doc(db, "users", user.uid);
    const unsubscribeUser = onSnapshot(userRef, (docSnap) => {
      if (docSnap.exists()) {
        setUserProfile(docSnap.data() as UserProfile);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
    });

    // Listen to Incoming Friend Requests
    const qRequests = query(collection(db, "friendRequests"), where("toId", "==", user.uid));
    const unsubscribeRequests = onSnapshot(
      qRequests,
      (snapshot) => {
        const requests: any[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          if (data.status !== "pending") return;
          requests.push({ id: doc.id, ...data });
        });
        setIncomingRequests(requests);
      },
      (error) => {
        console.error("Friend requests listener failed:", error);
        setIncomingRequests([]);
      }
    );

    // Listen to Friendships and get IDs
    const qFriendships = query(collection(db, "friendships"), where("users", "array-contains", user.uid));
    const unsubscribeFriendships = onSnapshot(qFriendships, (snapshot) => {
      const ids: string[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data.status !== "accepted") return;
        const otherId = data.users.find((id: string) => id !== user.uid);
        if (otherId) ids.push(otherId);
      });
      setFriendIds(Array.from(new Set(ids)));
    }, (error) => {
      console.error("Friendships listener failed:", error);
      setFriendIds([]);
    });

    // Listen to Discoverable Rooms (Public & Locked)
    const q = query(collection(db, "rooms"), where("type", "in", ["public", "locked"]));
    const unsubscribeRooms = onSnapshot(q, (snapshot) => {
      const roomsData: Room[] = [];
      snapshot.forEach((doc) => {
        roomsData.push({ id: doc.id, ...doc.data() } as Room);
      });
      setRooms(roomsData);
      setLoading(false);
    }, (error) => {
      console.error("Rooms listener failed:", error);
      setRooms([]);
      setLoading(false);
    });

    // Fetch Suggested Friends based on goals and room activity
    let isMounted = true;
    const fetchSuggestions = async () => {
      try {
        const usersRef = collection(db, "users");
        const qUsers = query(usersRef, limit(20));
        const querySnapshot = await getDocs(qUsers);
        
        if (!isMounted) return;

        // Get current user's goals
        const currentUserSnap = await getDocs(query(usersRef, where("uid", "==", user.uid)));
        const currentUserGoals = currentUserSnap.docs[0]?.data()?.studyGoals || [];

        const suggestions: (UserProfile & { score: number })[] = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data() as UserProfile & { studyGoals?: string[] };
          if (data.uid !== user.uid) {
            let score = 0;
            
            // Score based on shared goals
            if (data.studyGoals && currentUserGoals.length > 0) {
              const sharedGoals = data.studyGoals.filter(g => currentUserGoals.includes(g));
              score += sharedGoals.length * 10;
            }

            // Score based on streak
            score += (data.studyStreak || 0);

            suggestions.push({ ...data, score });
          }
        });

        if (!isMounted) return;

        // Sort by score and take top 5
        const sortedSuggestions = suggestions
          .sort((a, b) => b.score - a.score)
          .map(({ score, ...rest }) => rest as UserProfile);

        setSuggestedUsers(sortedSuggestions.slice(0, 5));
      } catch (error) {
        console.error("Error fetching suggestions:", error);
      }
    };
    fetchSuggestions();

    return () => {
      isMounted = false;
      unsubscribeUser();
      unsubscribeRooms();
      unsubscribeRequests();
      unsubscribeFriendships();
    };
  }, [user.uid]);

  // Listen to individual friend profiles
  useEffect(() => {
    if (friendIds.length === 0) {
      setFriendProfiles([]);
      return;
    }

    const unsubs = friendIds.map(friendId => {
      return onSnapshot(doc(db, "users", friendId), (snap) => {
        if (snap.exists()) {
          setFriendProfiles(prev => {
            const others = prev.filter(p => p.uid !== friendId);
            return [...others, snap.data() as UserProfile];
          });
        }
      });
    });

    return () => unsubs.forEach(u => u());
  }, [friendIds]);

  useEffect(() => {
    // Only subscribe to participants we haven't seen yet to avoid mass re-subscriptions
    const newUnsubscribes: Array<() => void> = [];
    
    rooms.forEach((room) => {
      const participantIds = (room.participants?.length ? room.participants : room.ownerId ? [room.ownerId] : []).slice(0, 4);

      participantIds.forEach((participantId) => {
        // Check if we already have a listener for this participant
        if (participantCache[participantId]) return;

        const unsubscribeParticipant = onSnapshot(doc(db, "users", participantId), (snap) => {
          if (snap.exists()) {
            setParticipantCache((prev) => ({
              ...prev,
              [participantId]: snap.data() as UserProfile,
            }));
          }
        });

        newUnsubscribes.push(unsubscribeParticipant);
      });
    });

    return () => {
      newUnsubscribes.forEach((unsubscribe) => unsubscribe());
    };
  }, [rooms, participantCache]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomTitle.trim()) return;

    try {
      const roomData = {
        title: newRoomTitle,
        description: newRoomDescription,
        ownerId: user.uid,
        ownerName: user.displayName || "Anonymous",
        ownerPhoto: user.photoURL || "",
        type: newRoomType,
        category: newRoomCategory,
        capacity: 10,
        imageUrl: `https://picsum.photos/seed/${Math.random()}/400/300`,
        createdAt: serverTimestamp(),
        participants: [user.uid],
        currentParticipants: 1
      };

      const docRef = await addDoc(collection(db, "rooms"), roomData);
      
      if (newRoomType === 'locked' && newRoomPassword) {
        await setDoc(doc(db, "roomSecrets", docRef.id), {
          password: newRoomPassword,
          ownerId: user.uid,
          createdAt: serverTimestamp()
        });
      }

      setIsCreateOpen(false);
      setNewRoomTitle("");
      setNewRoomDescription("");
      setNewRoomPassword("");
      setNewRoomType('public');
      onJoinRoom(docRef.id);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, "rooms");
    }
  };

  const handleJoinAttempt = async (room: Room) => {
    // If user is already a participant or owner, just join
    if (room.ownerId === user.uid || (room.participants?.includes(user.uid))) {
      onJoinRoom(room.id);
      return;
    }

    if (room.type === 'locked') {
      setJoiningRoom(room);
      setJoinPasswordInput("");
      setJoinPasswordError("");
      return;
    }

    // Otherwise standard public join logic
    try {
      const roomRef = doc(db, "rooms", room.id);
      const currentParticipants = (room.participants || []);
      if (currentParticipants.length >= (room.capacity || 10)) {
        alert("Room is full");
        return;
      }

      await updateDoc(roomRef, {
        participants: arrayUnion(user.uid),
        currentParticipants: increment(1)
      });
      onJoinRoom(room.id);
    } catch (error) {
       handleFirestoreError(error, OperationType.UPDATE, `rooms/${room.id}`);
    }
  };

  const verifyPasswordAndJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joiningRoom) return;

    setIsJoinPasswordLoading(true);
    setJoinPasswordError("");

    try {
      // Create Join Ticket
      const joinId = `${joiningRoom.id}_${user.uid}`;
      await setDoc(doc(db, "roomJoins", joinId), {
        password: joinPasswordInput,
        roomId: joiningRoom.id,
        userId: user.uid,
        createdAt: serverTimestamp()
      });

      // Join room (Self-Add via participants update)
      const roomRef = doc(db, "rooms", joiningRoom.id);
      // Re-fetch room to get latest participants accurately
      const roomSnap = await getDoc(roomRef);
      if (!roomSnap.exists()) throw new Error("Room not found");
      const data = roomSnap.data();
      const currentParticipants = (data.participants || []);
      
      await updateDoc(roomRef, {
        participants: arrayUnion(user.uid),
        currentParticipants: increment(1)
      });

      setJoiningRoom(null);
      onJoinRoom(joiningRoom.id);
    } catch (error: any) {
      if (error.code === 'permission-denied') {
        setJoinPasswordError("Incorrect password or access denied.");
      } else {
        setJoinPasswordError("An error occurred. Please try again.");
      }
    } finally {
      setIsJoinPasswordLoading(false);
    }
  };

  const handleAddFriend = async (targetUser: UserProfile) => {
    if (sentRequests.has(targetUser.uid)) return;

    try {
      await addDoc(collection(db, "friendRequests"), {
        fromId: user.uid,
        fromName: user.displayName || "Anonymous",
        fromPhoto: user.photoURL || "",
        toId: targetUser.uid,
        status: "pending",
        createdAt: serverTimestamp()
      });
      setSentRequests(prev => new Set(prev).add(targetUser.uid));
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, "friendRequests");
    }
  };

  const handleAcceptRequest = async (requestId: string, fromId: string) => {
    try {
      await updateDoc(doc(db, "friendRequests", requestId), {
        status: "accepted"
      });
      await addDoc(collection(db, "friendships"), {
        users: [user.uid, fromId],
        createdAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `friendRequests/${requestId}`);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#05060f] text-white selection:bg-indigo-500/30">
      {/* Top Bar */}
      <header className="px-10 py-8 flex justify-between items-center bg-gradient-to-b from-white/[0.02] to-transparent border-b border-white/[0.03]">
        <div>
          <h2 className="text-3xl font-black tracking-tight bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">Explore Rooms</h2>
          <p className="text-[13px] font-medium text-gray-500 mt-1">Discover spaces to focus and grow together</p>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="flex flex-col items-end">
            <span className="text-[10px] uppercase tracking-widest font-black text-indigo-500/60">Your progress</span>
            <div className="flex items-center gap-4 mt-1">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.03] border border-white/[0.05] text-[12px] font-bold">
                <Clock size={13} className="text-indigo-400" />
                <span>{(userProfile?.focusTimeThisMonth || 0).toFixed(1)}h</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/10 text-[12px] font-bold text-orange-400">
                <Zap size={13} className="fill-orange-400" />
                <span>{userProfile?.studyStreak || 0}d streak</span>
              </div>
            </div>
          </div>
          
          <div className="h-10 w-px bg-white/[0.05]" />

          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger 
              render={
                <Button className="h-11 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-[0_0_20px_rgba(79,70,229,0.3)] transition-all hover:scale-105 active:scale-95 gap-2">
                  <Plus size={20} className="stroke-[3]" />
                  Create Room
                </Button>
              } 
            />
            <DialogContent className="bg-[#0f111a] text-white border-white/10 shadow-3xl rounded-[32px] sm:max-w-md p-8">
              <DialogHeader>
                <DialogTitle className="text-2xl font-black tracking-tight">Create Room</DialogTitle>
                <p className="text-sm text-gray-500 font-medium">Set up your perfect study environment</p>
              </DialogHeader>
              <form onSubmit={handleCreateRoom} className="space-y-6 pt-6">
                <div className="space-y-2">
                  <label className="text-[12px] font-black uppercase tracking-widest text-gray-400 px-1">Room Title</label>
                  <Input 
                    value={newRoomTitle}
                    onChange={(e) => setNewRoomTitle(e.target.value)}
                    placeholder="e.g. Midnight Grinding 🌙"
                    className="h-12 bg-white/[0.03] border-white/10 rounded-xl text-white font-medium focus:border-indigo-500/50 transition-all"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[12px] font-black uppercase tracking-widest text-gray-400 px-1">Description / Rules</label>
                  <textarea 
                    value={newRoomDescription}
                    onChange={(e) => setNewRoomDescription(e.target.value)}
                    placeholder="Add rules (e.g. 1- No mic) or goals..."
                    className="w-full h-24 bg-white/[0.03] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500/50 transition-all font-medium resize-none leading-relaxed"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[12px] font-black uppercase tracking-widest text-gray-400 px-1">Category</label>
                    <select 
                      value={newRoomCategory}
                      onChange={(e) => setNewRoomCategory(e.target.value)}
                      className="w-full h-12 bg-white/[0.03] border border-white/10 rounded-xl px-4 text-sm text-white font-medium outline-none focus:border-indigo-500/50"
                    >
                      <option value="Focused Study">Focused Study</option>
                      <option value="Classical">Classical</option>
                      <option value="Custom">Custom</option>
                      <option value="Lofi Hub">Lofi Hub</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[12px] font-black uppercase tracking-widest text-gray-400 px-1">Access Level</label>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { id: 'public', label: 'Public', icon: GlobeIcon },
                      { id: 'locked', label: 'Locked', icon: Lock },
                      { id: 'private', label: 'Private', icon: EyeOff }
                    ].map((type) => (
                      <button
                        key={type.id}
                        type="button"
                        onClick={() => setNewRoomType(type.id as any)}
                        className={cn(
                          "flex flex-col items-center justify-center p-3 rounded-2xl border transition-all gap-2",
                          newRoomType === type.id 
                            ? "bg-indigo-600/10 border-indigo-500 text-indigo-400" 
                            : "bg-white/[0.03] border-white/5 text-white/40 hover:bg-white/[0.08]"
                        )}
                      >
                        <type.icon size={18} />
                        <span className="text-[10px] font-black uppercase tracking-widest">{type.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <AnimatePresence>
                  {newRoomType === 'locked' && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="space-y-2 overflow-hidden"
                    >
                      <label className="text-[12px] font-black uppercase tracking-widest text-gray-400 px-1">Room Password</label>
                      <div className="relative">
                        <Input 
                          type="password"
                          value={newRoomPassword}
                          onChange={(e) => setNewRoomPassword(e.target.value)}
                          placeholder="Create a strong key..."
                          className="h-12 bg-white/[0.03] border-white/10 rounded-xl text-white font-medium focus:border-indigo-500/50 transition-all pl-11"
                          required={newRoomType === 'locked'}
                        />
                        <Shield className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={18} />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <Button type="submit" className="w-full h-12 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-bold text-lg shadow-xl mt-4">
                  Launch Room
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Main Content */}
        <ScrollArea className="flex-1 px-10 py-8">
          {loading ? (
            <div className="h-full flex items-center justify-center">
              <Loader2 className="animate-spin text-indigo-500" size={40} />
            </div>
          ) : rooms.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-500/30">
              <Globe size={80} strokeWidth={1} className="mb-6" />
              <p className="text-xl font-bold">The universe is quiet...</p>
              <p className="text-sm mt-2 font-medium">Start a new room and invite the world.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
              {rooms.map((room) => {
                const accentColor = getRoomColor(room);
                const participantIds = (room.participants?.length ? room.participants : room.ownerId ? [room.ownerId] : []).slice(0, 4);
                const participantProfiles = participantIds
                  .map((participantId) => participantCache[participantId])
                  .filter((profile): profile is UserProfile => Boolean(profile));
                
                // Parse description for rules
                const rules = room.description?.split('\n').filter(l => l.trim().match(/^(rule|\d|[•\-\*])/i)).slice(0, 3) || [];

                return (
                  <motion.div
                    key={room.id}
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    whileHover={{ y: -8 }}
                    className="group"
                    onClick={() => handleJoinAttempt(room)}
                  >
                    <Card
                      className="bg-[#121421] border-none overflow-hidden relative aspect-[1.33/1] rounded-[32px] shadow-2xl transition-all group-hover:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.7)]"
                    >
                      {/* Background Visual */}
                      <div className="absolute inset-0 overflow-hidden">
                        <img
                          src={room.imageUrl || `https://picsum.photos/seed/${room.id}/600/400`}
                          alt={room.title}
                          className="w-full h-full object-cover opacity-60 scale-100 group-hover:scale-110 blur-[2px] group-hover:blur-0 transition-all duration-700"
                        />
                        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/40 to-[#05060f]" />
                      </div>

                      {/* Top Bar Labels */}
                      <div className="absolute top-5 left-5 right-5 flex justify-between items-start z-10">
                        <div 
                          className="w-[34px] h-[34px] rounded-full flex items-center justify-center bg-[#4c49ed] text-white shadow-[0_4px_12px_rgba(76,73,237,0.4)]"
                        >
                          {room.type === 'locked' ? <Lock size={15} /> : room.type === 'private' ? <EyeOff size={15} /> : <GlobeIcon size={15} />}
                        </div>
                        
                        <div className="flex items-center -space-x-2.5">
                          {participantProfiles.map((p, i) => (
                            <Avatar key={p.uid} className="w-[32px] h-[32px] border-2 border-[#121421] rounded-full shadow-lg">
                              <AvatarImage src={p.photoURL} />
                              <AvatarFallback className="text-[10px] font-bold bg-[#1d2238]">{p.displayName?.charAt(0)}</AvatarFallback>
                            </Avatar>
                          ))}
                          <div className="w-[32px] h-[32px] rounded-full bg-black/40 backdrop-blur-md border-2 border-white/5 flex items-center justify-center text-[10px] font-black text-white/80">
                            {room.currentParticipants || participantProfiles.length}
                          </div>
                        </div>
                      </div>

                      {/* Content Overlay */}
                      <div className="absolute inset-0 p-6 flex flex-col justify-end z-10 pointer-events-none">
                        {/* Rules List (If any) */}
                        {rules.length > 0 && (
                          <div className="mb-4 space-y-1 opacity-0 group-hover:opacity-100 transition-all duration-500 translate-y-2 group-hover:translate-y-0">
                            {rules.map((rule, idx) => (
                              <p key={idx} className="text-[11px] font-bold text-white/90 leading-tight">
                                {rule.substring(0, 60)}{rule.length > 60 ? '...' : ''}
                              </p>
                            ))}
                          </div>
                        )}

                        <h3 className="text-[22px] font-black tracking-tight text-white mb-4 group-hover:text-indigo-300 transition-colors drop-shadow-md">
                          {room.title}
                        </h3>

                        <div className="flex flex-wrap items-center gap-2">
                          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.08] backdrop-blur-xl border border-white/5 shadow-sm">
                            <Music size={12} className="text-gray-400" />
                            <span className="text-[11px] font-black uppercase tracking-widest text-white/80">{room.category === 'Custom' ? 'Custom' : '60/10'}</span>
                          </div>
                          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.08] backdrop-blur-xl border border-white/5 shadow-sm">
                            <Clock size={12} className="text-gray-400" />
                            <span className="text-[11px] font-black uppercase tracking-widest text-white/80">50/10</span>
                          </div>
                          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#fbbf24]/10 backdrop-blur-xl border border-[#fbbf24]/20 shadow-sm">
                            <Sparkles size={12} className="text-[#fbbf24]" />
                            <span className="text-[11px] font-black uppercase tracking-widest text-[#fbbf24]/90">Focused Study</span>
                          </div>
                        </div>
                      </div>

                      {/* Selection Glow */}
                      <div className="absolute inset-0 border-[3px] border-transparent group-hover:border-indigo-500/30 rounded-[32px] transition-all" />
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          )}
        </ScrollArea>

        {/* Right Sidebar */}
        <aside className="w-[320px] bg-[#080914] border-l border-white/[0.03] flex flex-col px-7 py-8 gap-10 overflow-y-auto custom-scrollbar">
          {/* Incoming Requests */}
          {incomingRequests.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-5">
                <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-gray-500">Invitations</h4>
                <div className="px-2 py-0.5 rounded-full bg-indigo-600 text-[10px] font-black">{incomingRequests.length}</div>
              </div>
              <div className="space-y-3">
                {incomingRequests.map((req) => (
                  <div key={req.id} className="bg-white/[0.03] p-4 rounded-2xl border border-white/[0.05] transition-all hover:border-white/[0.1]">
                    <div className="flex items-center gap-3 mb-4">
                      <Avatar className="w-9 h-9 border border-white/10">
                        <AvatarImage src={req.fromPhoto} />
                        <AvatarFallback className="font-bold bg-[#1d2238]">{req.fromName[0]}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="text-[13px] font-black text-white truncate">{req.fromName}</p>
                        <p className="text-[10px] font-bold text-gray-500">wants to focus</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        className="flex-1 rounded-xl h-8 text-[11px] font-black bg-indigo-600 hover:bg-indigo-500 shadow-lg"
                        onClick={() => handleAcceptRequest(req.id, req.fromId)}
                      >
                        Accept
                      </Button>
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        className="flex-1 rounded-xl h-8 text-[11px] font-black text-gray-400 hover:bg-white/[0.05] hover:text-white"
                        onClick={() => updateDoc(doc(db, "friendRequests", req.id), { status: "declined" })}
                      >
                        Decline
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Achievement */}
          <section>
            <div className="flex items-center justify-between mb-5">
              <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-gray-500">Next Achievement</h4>
            </div>
            {(() => {
              const nextAchievement = userProfile ? ACHIEVEMENTS.find(a => !a.check(userProfile)) : ACHIEVEMENTS[0];
              
              if (!nextAchievement) {
                return (
                  <div className="bg-gradient-to-br from-emerald-500/10 to-emerald-900/20 p-5 rounded-3xl border border-emerald-500/20 text-center">
                    <Trophy className="mx-auto text-emerald-400 mb-2" size={30} />
                    <p className="text-[13px] font-black text-white">All Caught Up!</p>
                    <p className="text-[10px] font-medium text-emerald-400/80">You're a Studyverse Legend</p>
                  </div>
                );
              }

              const AchievementIcon = nextAchievement.icon;

              return (
                <div className="group bg-gradient-to-br from-[#1d1b4a] to-[#0f0e2b] p-5 rounded-3xl border border-white/[0.05] relative overflow-hidden transition-all hover:scale-[1.02] active:scale-98 shadow-xl">
                  <div className="relative z-10 flex items-center gap-4">
                    <div className="w-14 h-14 bg-indigo-500/20 rounded-2xl flex items-center justify-center border border-white/10 group-hover:scale-110 transition-transform">
                      <AchievementIcon className="text-indigo-400" size={26} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[15px] font-black text-white truncate">{nextAchievement.title}</p>
                      <p className="text-[11px] font-bold text-indigo-400/70 truncate">{nextAchievement.description}</p>
                    </div>
                  </div>
                  <div className="mt-5 space-y-2 relative z-10">
                    <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-white/40">
                      <span>Progress</span>
                      <span>{calculateProgress(nextAchievement.id, userProfile)}%</span>
                    </div>
                    <div className="h-2 w-full bg-black/40 rounded-full overflow-hidden border border-white/[0.05]">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${calculateProgress(nextAchievement.id, userProfile)}%` }}
                        className="h-full bg-gradient-to-r from-indigo-600 to-indigo-400 rounded-full"
                      />
                    </div>
                  </div>
                  <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 blur-3xl rounded-full" />
                </div>
              );
            })()}
          </section>

          {/* Suggested Friends */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-gray-500">Suggested Friends</h4>
              <button className="text-[10px] font-black text-indigo-400 hover:text-indigo-300 transition-colors uppercase tracking-widest">See All</button>
            </div>
            <div className="space-y-6">
              {suggestedUsers.map((sUser) => (
                <div key={sUser.uid} className="flex items-center gap-4 group/user">
                  <div className="relative">
                    <Avatar className="w-[44px] h-[44px] border-2 border-white/5 rounded-2xl group-hover/user:scale-105 transition-transform">
                      <AvatarImage src={sUser.photoURL} />
                      <AvatarFallback className="font-black bg-[#1d2238]">{sUser.displayName?.[0]}</AvatarFallback>
                    </Avatar>
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-[#10b981] border-2 border-[#080914] rounded-full shadow-lg" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-[13px] font-black text-white truncate">{sUser.displayName}</p>
                      <div className="px-1.5 py-0.5 rounded-md bg-indigo-500/10 text-[9px] font-black text-indigo-400 uppercase tracking-tighter shadow-sm">Study</div>
                    </div>
                    <p className="text-[10px] font-bold text-gray-500 mt-0.5 truncate">{sUser.studyStreak} day streak</p>
                  </div>
                  <Button 
                    size="icon" 
                    variant="ghost"
                    onClick={() => handleAddFriend(sUser)}
                    disabled={sentRequests.has(sUser.uid)}
                    className={cn(
                      "w-9 h-9 rounded-xl border border-white/5 transition-all",
                      sentRequests.has(sUser.uid) ? "bg-indigo-500/10 text-indigo-400" : "bg-white/[0.03] hover:bg-white/[0.08] text-gray-400 hover:text-white"
                    )}
                  >
                    {sentRequests.has(sUser.uid) ? <Check size={16} className="stroke-[3]" /> : <UserPlus size={16} />}
                  </Button>
                </div>
              ))}
              {suggestedUsers.length === 0 && (
                <div className="text-center py-10">
                  <p className="text-[11px] font-black text-gray-600 uppercase tracking-[0.2em]">Searching for peers...</p>
                </div>
              )}
            </div>
          </section>

          {/* Friends Sidebar footer style */}
          <section className="mt-auto pt-8 border-t border-white/[0.03]">
             <div className="flex items-center justify-between mb-6">
                <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-gray-500">My Friends</h4>
             </div>
             
             {friendProfiles.length === 0 ? (
               <div className="flex items-center gap-3 group cursor-pointer">
                  <div className="w-10 h-10 rounded-2xl border-2 border-dashed border-white/[0.05] bg-white/[0.02] flex items-center justify-center text-gray-600 group-hover:border-indigo-500/40 group-hover:text-indigo-400 transition-all">
                    <Plus size={16} />
                  </div>
                  <p className="text-[11px] font-black text-gray-600 group-hover:text-indigo-400/80 transition-all uppercase tracking-widest">Connect with peers</p>
               </div>
             ) : (
                <div className="flex flex-wrap gap-3">
                  {friendProfiles.map((friend) => (
                    <motion.div 
                      key={friend.uid} 
                      whileHover={{ scale: 1.1 }}
                      className="relative"
                    >
                      <Avatar className="w-10 h-10 rounded-2xl border-2 border-white/5 bg-[#1d2238] shadow-lg cursor-pointer">
                        <AvatarImage src={friend.photoURL} />
                        <AvatarFallback className="font-black text-[10px]">{friend.displayName?.[0]}</AvatarFallback>
                      </Avatar>
                      <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 border-2 border-[#080914] rounded-full" />
                    </motion.div>
                  ))}
                  <motion.div 
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    className="w-10 h-10 rounded-2xl border-2 border-dashed border-white/10 bg-white/[0.02] flex items-center justify-center text-gray-500 cursor-pointer hover:border-indigo-500/50 hover:text-indigo-400 transition-all shadow-sm"
                  >
                    <Plus size={16} />
                  </motion.div>
                </div>
             )}
          </section>
        </aside>
      </div>

      {/* Join Password Dialog */}
      <Dialog open={!!joiningRoom} onOpenChange={(open) => !open && setJoiningRoom(null)}>
        <DialogContent className="bg-[#0f111a] text-white border-white/10 shadow-3xl rounded-[32px] sm:max-w-md p-8">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black tracking-tight flex items-center gap-3">
              <Lock className="text-indigo-400" />
              Locked Room
            </DialogTitle>
            <p className="text-sm text-gray-500 font-medium">This room requires an access key to enter</p>
          </DialogHeader>
          <form onSubmit={verifyPasswordAndJoin} className="space-y-6 pt-6">
            <div className="space-y-2">
              <label className="text-[12px] font-black uppercase tracking-widest text-gray-400 px-1">Access Key</label>
              <div className="relative">
                <Input 
                  type="password"
                  value={joinPasswordInput}
                  onChange={(e) => {
                    setJoinPasswordInput(e.target.value);
                    setJoinPasswordError("");
                  }}
                  placeholder="Enter room password..."
                  className={cn(
                    "h-14 bg-white/[0.03] border-white/10 rounded-2xl text-white font-bold focus:border-indigo-500/50 transition-all pl-12",
                    joinPasswordError && "border-red-500/50 focus:border-red-500"
                  )}
                  required
                />
                <Shield className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={20} />
              </div>
              {joinPasswordError && (
                <p className="text-[10px] font-black text-red-400 uppercase tracking-widest px-2 animate-pulse">{joinPasswordError}</p>
              )}
            </div>
            <Button 
              type="submit" 
              disabled={isJoinPasswordLoading}
              className="w-full h-14 bg-indigo-600 hover:bg-indigo-500 rounded-2xl font-black text-lg shadow-xl shadow-indigo-600/20"
            >
              {isJoinPasswordLoading ? (
                <Loader2 className="animate-spin" />
              ) : (
                "Verify & Join"
              )}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
