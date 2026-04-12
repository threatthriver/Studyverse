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
import { Lock, Globe, EyeOff, Shield, Loader2, Sparkles, LayoutGrid, Zap } from "lucide-react";
import { db } from "@/lib/firebase";
import { ScrollArea } from "@/components/ui/scroll-area";
import { HomeHeader } from "./components/HomeHeader";
import { FriendsPulse } from "./components/FriendsPulse";
import { RoomCard } from "./components/RoomCard";
import { HomeRightSidebar } from "./components/HomeRightSidebar";
import { cn } from "@/lib/utils";
import { Camera, Trophy, Star, Flame } from "lucide-react";

import { QuickDock } from "./components/QuickDock";
import MasteryBar from "./MasteryBar";
import ActivityHeatmap from "./ActivityHeatmap";
import SocialPulse from "./SocialPulse";
import { calculateMastery } from "@/lib/mastery";

interface HubViewProps {
  user: User;
  onJoinRoom: (roomId: string) => void;
  onTabChange: (tabId: string) => void;
}

interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  focusTimeThisMonth: number;
  studyStreak: number;
  totalRoomsJoined: number;
  totalTasksCompleted: number;
  totalFocusTime: number;
  longestSession: number;
  role: string;
  onboarded: boolean;
  studyGoals: string[];
  bio: string;
  createdAt: string;
  dailyFocusMinutes?: number;
  lastStudyDate?: { toDate: () => Date };
  lastStudyDay?: string;
  favorites?: string[];
  stats?: {
    tasksCompleted?: number;
  };
  totalSessions?: number;
}

interface RoomData {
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
  createdAt: { toDate: () => Date };
  maxParticipants?: number;
  isCustom?: boolean;
  favoritedBy?: string[];
}

export default function HubView({ user, onJoinRoom, onTabChange }: HubViewProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [rooms, setRooms] = useState<RoomData[]>([]);
  const [friends, setFriends] = useState<UserProfile[]>([]);
  const [suggestedFriends, setSuggestedFriends] = useState<UserProfile[]>([]);
  const [activeTab, setActiveTab] = useState<'history' | 'favorites' | 'hosted'>(() => (localStorage.getItem("studyverse_hub_tab") as any) || 'history');
  const [activeDockTab, setActiveDockTab] = useState('dashboard');
  const [studySessions, setStudySessions] = useState<any[]>([]);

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
        setProfile(docSnap.data() as UserProfile);
      }
    });

    // 2. Fetch Study Sessions for Heatmap
    const sessionsRef = collection(db, "users", user.uid, "study_sessions");
    const qSessions = query(sessionsRef, orderBy("date", "desc"), limit(60));
    const unsubscribeSessions = onSnapshot(qSessions, (snapshot) => {
      setStudySessions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    // 3. Dynamic Room Listening (Optimized for activeTab)
    let unsubscribeRooms = () => {};

    if (activeTab === 'favorites') {
      const q = query(collection(db, "rooms"), where("favoritedBy", "array-contains", user.uid), limit(50));
      unsubscribeRooms = onSnapshot(q, (snapshot) => {
        setRooms(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as RoomData)));
        setIsLoadingRooms(false);
      });
    } else if (activeTab === 'hosted') {
      const q = query(collection(db, "rooms"), where("ownerId", "==", user.uid), limit(50));
      unsubscribeRooms = onSnapshot(q, (snapshot) => {
        setRooms(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as RoomData)));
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
          const roomsMap = new Map();
          const batches = [];
          for (let i = 0; i < recentRoomIds.length; i += 10) {
            const batchIds = recentRoomIds.slice(i, i + 10);
            const batchPromises = batchIds.map(id => getDoc(doc(db, "rooms", id)));
            batches.push(Promise.all(batchPromises));
          }

          const batchSnapshots = await Promise.all(batches);
          batchSnapshots.forEach(docs => {
            docs.forEach(d => {
              if (d.exists()) {
                roomsMap.set(d.id, { id: d.id, ...d.data() });
              }
            });
          });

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

    // 4. Optimized Friendship Synchronization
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

      // Batch fetch friend profiles (parallel individual fetches for reliability)
      try {
        const friendPromises = friendIds.map(id => getDoc(doc(db, "users", id)));
        const friendDocs = await Promise.all(friendPromises);
        const friendsData: any[] = [];
        friendDocs.forEach(d => {
          if (d.exists()) {
            friendsData.push({ uid: d.id, ...d.data() });
          }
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
      unsubscribeSessions();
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

  const masteryStats = useMemo(() => {
    return calculateMastery(
      profile?.totalFocusTime || 0,
      profile?.stats?.tasksCompleted || 0
    );
  }, [profile]);

  const heatmapFormattedData = useMemo(() => {
    return studySessions.map(s => {
      let dateStr = "";
      if (s.date?.toDate) {
        const d = s.date.toDate();
        dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      } else {
        dateStr = s.id; // assume ID is name-based date
      }
      return { date: dateStr, minutes: s.minutes || 0 };
    });
  }, [studySessions]);

  const socialActivities = useMemo(() => {
    // Generate some mock/real activities based on friends and rooms
    const base = [
      { id: '1', user: { name: 'Alex' }, type: 'joined' as const, target: 'Lofi Study', timestamp: '2m ago' },
      { id: '2', user: { name: 'Sarah' }, type: 'completed' as const, target: 'Design Task', timestamp: '15m ago' },
      { id: '3', user: { name: 'Mike' }, type: 'streak' as const, target: '7 Days', timestamp: '1h ago' },
    ];
    
    // Add real friend activities if available
    const real = friends.slice(0, 3).map((f, i) => ({
      id: `friend-${f.uid}`,
      user: { name: f.displayName || 'Friend', avatar: f.photoURL },
      type: (['joined', 'completed', 'streak'][i % 3]) as any,
      target: i % 2 === 0 ? 'Deep Focus' : 'Study Room',
      timestamp: 'just now'
    }));

    return [...real, ...base].slice(0, 5);
  }, [friends]);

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
    <div className="flex h-full bg-[#03040a] text-white overflow-hidden relative font-sans">
      {/* Dynamic Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-5%] w-[40%] h-[40%] bg-indigo-600/10 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-5%] right-[-5%] w-[30%] h-[30%] bg-purple-600/10 blur-[100px] rounded-full animate-float-slow" />
      </div>

      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <ScrollArea className="flex-1 scroll-smooth">
          <main className="max-w-[1400px] mx-auto px-8 py-12 space-y-16">
            <HomeHeader 
              focusTimeThisMonth={profile?.focusTimeThisMonth || 0}
              studyStreak={profile?.studyStreak || 0}
              onCreateRoom={() => setIsCreateOpen(true)}
            />

            {/* Dashboard Layout: Grid and Activity */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
              {/* Left Column: Mastery & Discovery */}
              <div className="xl:col-span-8 space-y-12">
                {/* Mastery Section */}
                <motion.section 
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.1, duration: 0.6, ease: "easeOut" }}
                  className="premium-shadow rounded-[32px] overflow-hidden"
                >
                  <MasteryBar stats={masteryStats} />
                </motion.section>

                {/* Rooms Filter Tabs */}
                <div className="space-y-8 pt-4">
                  <div className="flex items-center justify-between border-b border-white/5 pb-1">
                    <div className="flex gap-10">
                      {['history', 'favorites', 'hosted'].map((tab) => (
                        <button
                          key={tab}
                          onClick={() => setActiveTab(tab as any)}
                          className={cn(
                            "text-[14px] font-black uppercase tracking-[0.2em] pb-5 transition-all relative group",
                            activeTab === tab ? "text-indigo-400" : "text-white/30 hover:text-white/60"
                          )}
                        >
                          {tab === 'history' ? 'Tactical Feed' : tab}
                          {activeTab === tab ? (
                            <motion.div 
                              layoutId="activeHomeTab"
                              className="absolute bottom-[-1px] left-0 right-0 h-1 bg-indigo-500 shadow-[0_0_20px_rgba(99,102,241,0.8)] z-10" 
                            />
                          ) : (
                            <div className="absolute bottom-[-1px] left-0 right-0 h-1 bg-white/0 group-hover:bg-white/5 transition-colors" />
                          )}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-4 mb-3">
                      <div className="relative group">
                        <Input 
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search coordinates..."
                          className="w-64 h-10 bg-white/[0.03] border-white/5 rounded-xl px-4 text-xs font-medium focus:w-80 transition-all placeholder:text-white/10"
                        />
                      </div>
                      <Button variant="ghost" size="icon" className="w-10 h-10 rounded-xl text-white/30 hover:text-white hover:bg-white/5">
                        <LayoutGrid size={18} />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pb-12">
                    {isLoadingRooms ? (
                      <div className="col-span-full py-32 flex flex-col items-center justify-center">
                        <div className="relative">
                           <Loader2 className="h-10 w-10 animate-spin text-indigo-500 mb-6" />
                           <div className="absolute inset-0 blur-xl bg-indigo-500/20 animate-pulse" />
                        </div>
                        <p className="text-[11px] font-black text-white/20 uppercase tracking-[0.4em]">Establishing Uplink...</p>
                      </div>
                    ) : (
                      <AnimatePresence mode="popLayout">
                        {filteredRooms.map((room, idx) => (
                          <motion.div
                            key={room.id}
                            layout
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ 
                              duration: 0.5, 
                              delay: idx * 0.05,
                              type: "spring",
                              stiffness: 100 
                            }}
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
                      <div className="col-span-full py-32 flex flex-col items-center justify-center text-center">
                        <div className="w-20 h-20 rounded-3xl bg-white/[0.02] border border-white/5 flex items-center justify-center mb-6 text-white/10">
                           <Globe size={32} />
                        </div>
                        <p className="text-xl font-bold text-white/40">Area Uncharted</p>
                        <p className="text-sm text-white/20 mt-2 max-w-xs">No active rooms found in this sector. Try deploying your own study space.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Insights & Social */}
              <div className="xl:col-span-4 space-y-8">
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 }}
                  className="space-y-8"
                >
                  <div className="glass-morphism rounded-[40px] overflow-hidden group hover:border-indigo-500/30 transition-all duration-700">
                    <ActivityHeatmap data={heatmapFormattedData} />
                  </div>
                  
                  <div className="glass-morphism rounded-[40px] overflow-hidden group hover:border-emerald-500/30 transition-all duration-700">
                    <SocialPulse activities={socialActivities} />
                  </div>
                </motion.div>
              </div>
            </div>

            <section className="pt-8 decoration-white/5 border-t border-white/5">
              <FriendsPulse friendActivities={friendActivities} onJoinRoom={onJoinRoom} />
            </section>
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

      <QuickDock 
        activeTab={activeDockTab}
        onTabChange={(tab) => {
          setActiveDockTab(tab);
          if (tab === 'profile') onTabChange('profile');
        }}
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
