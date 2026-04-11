import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { User } from "firebase/auth";
import {
  doc, 
  onSnapshot, 
  collection, 
  query, 
  where, 
  limit, 
  getDocs, 
  addDoc, 
  setDoc,
  getDoc,
  updateDoc,
  serverTimestamp,
  orderBy,
  increment,
  arrayUnion
} from "firebase/firestore";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Lock, Globe, EyeOff, Shield, Loader2 } from "lucide-react";
import { db } from "@/lib/firebase";
import { ScrollArea } from "@/components/ui/scroll-area";
import { HomeHeader } from "./components/HomeHeader";
import { FriendsPulse } from "./components/FriendsPulse";
import { RoomCard } from "./components/RoomCard";
import { HomeRightSidebar } from "./components/HomeRightSidebar";
import { cn } from "@/lib/utils";
import { Camera, Trophy, Star, Flame } from "lucide-react";

interface HubViewProps {
  user: User;
  onJoinRoom: (roomId: string) => void;
  onTabChange: (tabId: string) => void;
}

export default function HubView({ user, onJoinRoom, onTabChange }: HubViewProps) {
  const [profile, setProfile] = useState<any>(null);
  const [rooms, setRooms] = useState<any[]>([]);
  const [friends, setFriends] = useState<any[]>([]);
  const [suggestedFriends, setSuggestedFriends] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'history' | 'favorites' | 'hosted'>(() => (localStorage.getItem("studyverse_hub_tab") as any) || 'history');

  useEffect(() => {
    localStorage.setItem("studyverse_hub_tab", activeTab);
  }, [activeTab]);
  const [searchQuery, setSearchQuery] = useState(() => localStorage.getItem("studyverse_hub_search") || "");

  // Create Room State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newRoomTitle, setNewRoomTitle] = useState("");
  const [newRoomDescription, setNewRoomDescription] = useState("");
  const [newRoomCategory, setNewRoomCategory] = useState("Focused Study");
  const [newRoomColor, setNewRoomColor] = useState("#7C3AED");
  const [newRoomType, setNewRoomType] = useState<'public' | 'private' | 'locked'>('public');
  const [newRoomPassword, setNewRoomPassword] = useState("");

  // Join Room Password State
  const [joiningRoom, setJoiningRoom] = useState<any>(null);
  const [joinPasswordInput, setJoinPasswordInput] = useState("");
  const [joinPasswordError, setJoinPasswordError] = useState("");
  const [isJoinPasswordLoading, setIsJoinPasswordLoading] = useState(false);
  const [isLoadingRooms, setIsLoadingRooms] = useState(true);

  useEffect(() => {
    localStorage.setItem("studyverse_hub_search", searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    // 1. Listen to Profile
    const userRef = doc(db, "users", user.uid);
    const unsubscribeProfile = onSnapshot(userRef, (docSnap) => {
      if (docSnap.exists()) {
        setProfile(docSnap.data());
      }
    });

    // 2. Dynamic Room Listening (Optimized for activeTab)
    let unsubscribeRooms = () => {};

    if (activeTab === 'favorites') {
      const q = query(collection(db, "rooms"), where("favoritedBy", "array-contains", user.uid), limit(50));
      unsubscribeRooms = onSnapshot(q, (snapshot) => {
        setRooms(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setIsLoadingRooms(false);
      });
    } else if (activeTab === 'hosted') {
      const q = query(collection(db, "rooms"), where("ownerId", "==", user.uid), limit(50));
      unsubscribeRooms = onSnapshot(q, (snapshot) => {
        setRooms(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setIsLoadingRooms(false);
      });
    } else {
      // History Tab (Default)
      const historyRef = collection(db, "users", user.uid, "roomHistory");
      const historyQ = query(historyRef, orderBy("lastJoined", "desc"), limit(20));
      
      unsubscribeRooms = onSnapshot(historyQ, async (snapshot) => {
        const historyData = snapshot.docs.map(doc => doc.data());
        if (historyData.length === 0) {
          setRooms([]);
          setIsLoadingRooms(false);
          return;
        }

        const recentRoomIds = historyData.map(h => h.roomId).slice(0, 10);
        
        try {
          // Fetch actual room docs for these IDs
          const roomsQ = query(collection(db, "rooms"), where("__name__", "in", recentRoomIds));
          const roomsSnap = await getDocs(roomsQ);
          const roomsMap = new Map();
          roomsSnap.forEach(doc => roomsMap.set(doc.id, { id: doc.id, ...doc.data() }));
          
          const orderedRooms = recentRoomIds
            .map(id => roomsMap.get(id))
            .filter(Boolean);
          
          setRooms(orderedRooms);
        } catch (error) {
          console.error("Error fetching room history details:", error);
        } finally {
          setIsLoadingRooms(false);
        }
      });
    }

    // 3. Optimized Friendship Synchronization
    const friendshipsQ = query(
      collection(db, "friendships"), 
      where("users", "array-contains", user.uid)
    );

    const unsubscribeFriends = onSnapshot(friendshipsQ, async (snapshot) => {
      const friendIds = snapshot.docs
        .filter((doc) => doc.data().status === "accepted")
        .map(doc => {
          const data = doc.data();
          return data.users.find((id: string) => id !== user.uid);
        })
        .filter(Boolean);

      if (friendIds.length === 0) {
        setFriends([]);
        return;
      }

      // Batch fetch friend profiles (up to 30 at a time)
      try {
        const usersRef = collection(db, "users");
        // Firestore 'in' queries are limited to 30 items
        const batches = [];
        for (let i = 0; i < friendIds.length; i += 30) {
          const batchIds = friendIds.slice(i, i + 30);
          const qFriends = query(usersRef, where("__name__", "in", batchIds));
          batches.push(getDocs(qFriends));
        }

        const batchSnapshots = await Promise.all(batches);
        const friendsData: any[] = [];
        batchSnapshots.forEach(snap => {
          snap.forEach(d => friendsData.push({ uid: d.id, ...d.data() }));
        });
        setFriends(friendsData);
      } catch (error) {
        console.error("Error fetching friend profiles:", error);
      }
    });

    const loadSuggestions = async () => {
      try {
        const usersRef = collection(db, "users");
        const qSug = query(usersRef, limit(10));
        const snap = await getDocs(qSug);
        const suggestions: any[] = [];
        snap.forEach((doc) => {
          if (doc.id !== user.uid) {
            suggestions.push({ uid: doc.id, ...doc.data() });
          }
        });
        setSuggestedFriends(suggestions.slice(0, 4));
      } catch (error) {
        console.error("Error loading suggestions:", error);
      }
    };
    loadSuggestions();

    return () => {
      unsubscribeProfile();
      unsubscribeRooms();
      unsubscribeFriends();
    };
  }, [user.uid, activeTab, profile?.favorites]);

  const filteredRooms = useMemo(() => {
    let result = [...rooms];
    if (activeTab === 'hosted') {
      result = result.filter(r => r.ownerId === user.uid);
    } else if (activeTab === 'favorites') {
      result = result.slice(0, 2);
    }
    
    if (searchQuery) {
      result = result.filter(r => r.title.toLowerCase().includes(searchQuery.toLowerCase()));
    }
    
    return result;
  }, [rooms, activeTab, searchQuery, user.uid]);

  const friendActivities = useMemo(() => {
    const friendIds = friends.map(f => f.uid);
    return rooms
      .filter(room => friendIds.includes(room.ownerId))
      .map(room => {
        const friend = friends.find(f => f.uid === room.ownerId);
        return {
          id: room.id,
          user: {
            name: friend?.displayName || friend?.email?.split('@')[0] || "Friend",
            photoURL: friend?.photoURL
          },
          roomName: room.title,
          roomImage: room.imageUrl
        };
      });
  }, [rooms, friends]);

  const nextAchievement = useMemo(() => {
    const milestones = [
      { id: 'first_session', title: 'Deep Focus', description: 'Complete your first session', target: 1, current: profile?.totalSessions || 0, icon: Flame },
      { id: 'photogenic', title: 'Photogenic', description: 'Upload a profile picture', target: 1, current: profile?.photoURL ? 1 : 0, icon: Camera },
      { id: 'constant', title: 'Constant', description: '3 day study streak', target: 3, current: profile?.studyStreak || 0, icon: Star },
      { id: 'scholar', title: 'Scholar', description: 'Focus for 10 hours', target: 10, current: profile?.totalFocusTime || 0, icon: Trophy },
    ];
    
    return milestones.find(m => m.current < m.target) || milestones[milestones.length - 1];
  }, [profile]);

  const handleJoinAttempt = async (room: any) => {
    if (room.ownerId === user.uid || room.participants?.includes(user.uid)) {
      onJoinRoom(room.id);
      return;
    }

    if (room.type === 'locked') {
      setJoiningRoom(room);
      setJoinPasswordInput("");
      setJoinPasswordError("");
      return;
    }

    try {
      const roomRef = doc(db, "rooms", room.id);
      const currentParticipants = room.participants || [];
      await updateDoc(roomRef, {
        participants: [...currentParticipants, user.uid],
        currentParticipants: currentParticipants.length + 1
      });
      onJoinRoom(room.id);
    } catch (error) {
      console.error("Join error:", error);
    }
  };

  const verifyPasswordAndJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joiningRoom) return;

    setIsJoinPasswordLoading(true);
    setJoinPasswordError("");

    try {
      const joinId = `${joiningRoom.id}_${user.uid}`;
      await setDoc(doc(db, "roomJoins", joinId), {
        password: joinPasswordInput,
        roomId: joiningRoom.id,
        userId: user.uid,
        createdAt: serverTimestamp()
      });

      const roomRef = doc(db, "rooms", joiningRoom.id);
      await updateDoc(roomRef, {
        participants: arrayUnion(user.uid),
        currentParticipants: increment(1),
        lastActivity: serverTimestamp()
      });

      setJoiningRoom(null);
      onJoinRoom(joiningRoom.id);
    } catch (error: any) {
      if (error.code === 'permission-denied') {
        setJoinPasswordError("Incorrect key.");
      } else {
        setJoinPasswordError("Failed to join.");
      }
    } finally {
      setIsJoinPasswordLoading(false);
    }
  };

  const handleAddFriend = async (friendUid: string) => {
    try {
      await addDoc(collection(db, "friendships"), {
        uid1: user.uid,
        uid2: friendUid,
        users: [user.uid, friendUid],
        status: "accepted",
        createdAt: serverTimestamp()
      });
    } catch (error) {
      console.error("Error adding friend:", error);
    }
  };

  const handleCreateRoom = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newRoomTitle.trim()) return;

    try {
      const roomData = {
        title: newRoomTitle,
        description: newRoomDescription,
        ownerId: user.uid,
        creatorId: user.uid,
        ownerName: user.displayName || "Anonymous",
        ownerPhoto: user.photoURL || "",
        type: newRoomType,
        category: newRoomCategory,
        capacity: 10,
        participants: [user.uid],
        currentParticipants: 1,
        lastActivity: serverTimestamp(),
        imageUrl: `https://picsum.photos/seed/${Math.random()}/800/600`,
        createdAt: serverTimestamp()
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
      console.error("Error creating room:", error);
    }
  };

  return (
    <div className="flex h-full bg-[#05060f] text-white overflow-hidden relative font-sans">
      <div className="flex-1 flex flex-col min-w-0">
        <ScrollArea className="flex-1">
          <main className="max-w-[1200px] mx-auto px-8 py-10">
            <HomeHeader 
              focusTimeThisMonth={profile?.focusTimeThisMonth || 0}
              studyStreak={profile?.studyStreak || 0}
              onCreateRoom={() => setIsCreateOpen(true)}
            />

            <FriendsPulse friendActivities={friendActivities} onJoinRoom={onJoinRoom} />

            <div className="flex items-center justify-between mb-8 border-b border-white/5 pb-2">
              <div className="flex gap-8">
                {['history', 'favorites', 'hosted'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab as any)}
                    className={cn(
                      "text-[15px] font-bold capitalize pb-4 transition-all relative",
                      activeTab === tab ? "text-white" : "text-white/40 hover:text-white/60"
                    )}
                  >
                    {tab === 'history' ? 'History' : tab}
                    {activeTab === tab && (
                      <motion.div 
                        layoutId="activeHomeTab"
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]" 
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6 pb-20">
              {isLoadingRooms ? (
                <div className="col-span-full py-20 flex flex-col items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-indigo-500 mb-4" />
                  <p className="text-white/40">Loading your space...</p>
                </div>
              ) : (
                <AnimatePresence mode="popLayout">
                {filteredRooms.map((room) => (
                  <motion.div
                    key={room.id}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.2 }}
                  >
                    <RoomCard 
                      id={room.id}
                      title={room.title}
                      category={room.category || "Focused Study"}
                      currentParticipants={room.currentParticipants || 0}
                      maxParticipants={room.maxParticipants || 10}
                      imageUrl={room.imageUrl}
                      ownerPhoto={room.ownerPhoto}
                      isCustom={room.isCustom}
                      onJoin={() => handleJoinAttempt(room)}
                    />
                  </motion.div>
                ))}
                </AnimatePresence>
              )}

              {!isLoadingRooms && filteredRooms.length === 0 && (
                <div className="col-span-full py-20 flex flex-col items-center justify-center text-white/20">
                  <p className="text-lg font-bold">No rooms found</p>
                  <p className="text-sm">Try exploring public rooms or create your own!</p>
                </div>
              )}
            </div>
          </main>
        </ScrollArea>
      </div>

      <HomeRightSidebar 
        user={user}
        suggestedFriends={suggestedFriends.map(s => ({
          uid: s.uid,
          name: s.displayName || s.email?.split('@')[0] || "Unknown",
          photoURL: s.photoURL
        }))}
        myFriends={friends.map(f => ({
          uid: f.uid,
          name: f.displayName || f.email?.split('@')[0] || "Friend",
          photoURL: f.photoURL,
          active: true
        }))}
        nextAchievement={nextAchievement}
        onAddFriend={handleAddFriend}
        onSeeAllAchievements={() => onTabChange?.('profile')}
        onSeeAllSuggestions={() => onTabChange?.('public')}
      />

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="bg-[#151221] text-white border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.5)] rounded-[32px] sm:max-w-md p-8 backdrop-blur-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black tracking-tight">Launch Study Room</DialogTitle>
            <p className="text-sm text-white/40 font-medium">Create a space for deep focus and shared energy</p>
          </DialogHeader>
          <form onSubmit={handleCreateRoom} className="space-y-6 pt-6">
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-[0.2em] text-white/30 px-1">Room Title</label>
              <Input 
                value={newRoomTitle}
                onChange={(e) => setNewRoomTitle(e.target.value)}
                placeholder="e.g. Midnight Grinding 🌙"
                className="h-12 bg-white/[0.03] border-white/5 rounded-2xl text-white font-bold focus:border-indigo-500 transition-all placeholder:text-white/10"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-[0.2em] text-white/30 px-1">Focus Intent</label>
              <textarea 
                value={newRoomDescription}
                onChange={(e) => setNewRoomDescription(e.target.value)}
                placeholder="Add rules (e.g. No mic) or goals..."
                className="w-full h-24 bg-white/[0.03] border border-white/5 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-all font-bold resize-none leading-relaxed placeholder:text-white/10"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-[0.2em] text-white/30 px-1">Vibe</label>
                <select 
                  value={newRoomCategory}
                  onChange={(e) => setNewRoomCategory(e.target.value)}
                  className="w-full h-12 bg-white/[0.03] border border-white/5 rounded-2xl px-4 text-sm text-white font-bold outline-none focus:border-indigo-500 appearance-none cursor-pointer"
                >
                  <option value="Focused Study" className="bg-[#151221]">Focused Study</option>
                  <option value="Ambient" className="bg-[#151221]">Ambient</option>
                  <option value="Lofi" className="bg-[#151221]">Lofi</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-[0.2em] text-white/30 px-1">Capacity</label>
                <div className="h-12 bg-white/[0.03] border border-white/5 rounded-2xl px-4 flex items-center text-sm text-white font-bold">
                  10 Members Max
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-[11px] font-black uppercase tracking-[0.2em] text-white/30 px-1">Access Level</label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'public', label: 'Public', icon: Globe, desc: 'Visible to all' },
                  { id: 'locked', label: 'Locked', icon: Lock, desc: 'Requires pass' },
                  { id: 'private', label: 'Private', icon: EyeOff, desc: 'Invite only' }
                ].map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setNewRoomType(type.id as any)}
                    className={cn(
                      "flex flex-col items-center justify-center p-4 rounded-2xl border transition-all gap-2",
                      newRoomType === type.id 
                        ? "bg-indigo-600/20 border-indigo-500 text-indigo-400" 
                        : "bg-white/[0.02] border-white/5 text-white/40 hover:bg-white/[0.05]"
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
                  <label className="text-[11px] font-black uppercase tracking-[0.2em] text-white/30 px-1">Room Password</label>
                  <div className="relative">
                    <Input 
                      type="password"
                      value={newRoomPassword}
                      onChange={(e) => setNewRoomPassword(e.target.value)}
                      placeholder="Create a strong key..."
                      className="h-12 bg-white/[0.03] border-white/5 rounded-2xl text-white font-bold focus:border-indigo-500 transition-all pl-11"
                      required={newRoomType === 'locked'}
                    />
                    <Shield className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={18} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <Button type="submit" className="w-full h-14 bg-indigo-600 hover:bg-indigo-500 rounded-2xl font-black text-lg shadow-[0_10px_30px_rgba(79,70,229,0.3)] transition-all active:scale-95">
              Generate Link & Open
            </Button>
          </form>
        </DialogContent>
      </Dialog>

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
              <label className="text-[11px] font-black uppercase tracking-[0.2em] text-white/30 px-1">Access Key</label>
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
