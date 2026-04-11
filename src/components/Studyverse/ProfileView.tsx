import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { User } from "firebase/auth";
import { doc, onSnapshot, updateDoc, collection, query, where } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "@/lib/firebase";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Award, 
  Settings2, 
  MapPin, 
  Link as LinkIcon, 
  Calendar, 
  Edit3, 
  Check, 
  X, 
  ShieldCheck,
  Zap,
  Clock,
  CheckCircle,
  Users,
  Target,
  History
} from "lucide-react";

interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  focusTimeThisMonth: number;
  studyStreak: number;
  totalRoomsJoined: number;
  totalTasksCompleted: number;
  totalFocusTime: number;
  bio?: string;
  studyGoals?: string[];
  friendCount?: number;
}

interface ProfileViewProps {
  user: User;
  onTabChange?: (tab: string) => void;
}

const PRESET_GOALS = [
  "Deep Work", "Exam Prep", "Coding", "Reading", 
  "Language Learning", "Creative Writing", "Math & Science", "History"
];

export default function ProfileView({ user, onTabChange }: ProfileViewProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editedDisplayName, setEditedDisplayName] = useState("");
  const [editedBio, setEditedBio] = useState("");
  const [editedGoals, setEditedGoals] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const userRef = doc(db, "users", user.uid);
    const unsubscribe = onSnapshot(userRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as UserProfile;
        setProfile(data);
        setEditedDisplayName(data.displayName || "");
        setEditedBio(data.bio || "");
        setEditedGoals(data.studyGoals || []);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
    });

    // Listen to Friendships for count
    const qFriendships = query(collection(db, "friendships"), where("users", "array-contains", user.uid));
    const unsubscribeFriends = onSnapshot(qFriendships, (snapshot) => {
      setProfile(prev => prev ? { ...prev, friendCount: snapshot.size } : null);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "friendships");
    });

    return () => {
      unsubscribe();
      unsubscribeFriends();
    };
  }, [user.uid]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        displayName: editedDisplayName,
        bio: editedBio,
        studyGoals: editedGoals
      });
      setIsEditing(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    } finally {
      setSaving(false);
    }
  };

  const copyProfileLink = () => {
    const url = window.location.origin + "/profile/" + user.uid;
    navigator.clipboard.writeText(url);
    alert("Profile link copied to clipboard: " + url);
  };

  const toggleGoal = (goal: string) => {
    setEditedGoals(prev => 
      prev.includes(goal) ? prev.filter(g => g !== goal) : [...prev, goal]
    );
  };

  if (!profile) return null;

  return (
    <div className="flex-1 bg-[#0a051a] text-white p-6 overflow-y-auto custom-scrollbar">
      {/* Profile Header Card */}
      <Card className="bg-[#151030]/40 backdrop-blur-xl border-white/5 p-6 rounded-[2rem] relative overflow-hidden mb-8">
        <div className="absolute top-0 right-0 p-6 z-20">
          <AnimatePresence>
            {isEditing && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="flex gap-2"
              >
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-500/50"
                  onClick={handleSave}
                  disabled={saving}
                >
                  <Check size={16} className="mr-2" /> {saving ? 'Saving...' : 'Save Profile'}
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="rounded-2xl bg-white/5 hover:bg-white/10 text-white/50 border border-white/10"
                  onClick={() => {
                    setIsEditing(false);
                    setEditedDisplayName(profile.displayName || "");
                    setEditedBio(profile.bio || "");
                    setEditedGoals(profile.studyGoals || []);
                  }}
                >
                  <X size={16} />
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex flex-col md:flex-row gap-6 items-center md:items-start text-center md:text-left">
          {/* Avatar Section */}
          <div className="relative group shrink-0">
            <motion.div 
              className="w-32 h-32 rounded-[2.5rem] overflow-hidden border-4 border-indigo-500/20 shadow-2xl shadow-indigo-500/10 relative cursor-pointer"
              whileHover={{ scale: 1.05 }}
              onClick={() => !isEditing && setIsEditing(true)}
            >
              <img 
                src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} 
                alt={profile.displayName} 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              
              {!isEditing && (
                <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <div className="bg-white/20 p-3 rounded-2xl border border-white/30 backdrop-blur-md">
                    <Edit3 size={24} className="text-white" />
                  </div>
                </div>
              )}
            </motion.div>
            <div className="absolute -bottom-2 -right-2 bg-indigo-600 p-2 rounded-xl border-4 border-[#0a051a] shadow-xl z-10 pointer-events-none">
              <ShieldCheck size={18} className="text-white" />
            </div>
          </div>

          {/* Info Section */}
          <div className="flex-1 space-y-4 pt-2">
            <div>
              <AnimatePresence mode="wait">
                {isEditing ? (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                  >
                    <Input 
                      value={editedDisplayName}
                      onChange={(e) => setEditedDisplayName(e.target.value)}
                      className="text-2xl font-bold bg-white/5 border-indigo-500/30 text-white h-10"
                      placeholder="Display Name"
                    />
                  </motion.div>
                ) : (
                  <motion.h1 
                    key="name"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-3xl font-black tracking-tight"
                  >
                    {profile.displayName}
                  </motion.h1>
                )}
              </AnimatePresence>
              
              <div className="flex flex-wrap items-center gap-3 mt-2 text-white/60 text-[11px] font-black uppercase tracking-wider">
                <div className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded-lg border border-white/5">
                  <MapPin size={12} />
                  <span>The Studyverse</span>
                </div>
                <div className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded-lg border border-white/5">
                  <Calendar size={12} />
                  <span>Joined {user.metadata.creationTime ? new Date(user.metadata.creationTime).getFullYear() : '2026'}</span>
                </div>
                <div className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded-lg border border-white/5">
                  <span>{profile.totalTasksCompleted || 0} Done</span>
                </div>
              </div>
            </div>

            <div className="max-w-xl">
              <AnimatePresence mode="wait">
                {isEditing ? (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                  >
                    <textarea 
                      value={editedBio}
                      onChange={(e) => setEditedBio(e.target.value)}
                      className="w-full bg-white/5 border border-indigo-500/30 rounded-xl p-4 text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 min-h-[80px] resize-none"
                      placeholder="Bio..."
                    />
                  </motion.div>
                ) : (
                  <p className="text-white/90 font-bold leading-snug text-sm line-clamp-2">
                    {profile.bio || "This scholar is yet to pen their story. Stay tuned for a legendary bio!"}
                  </p>
                )}
              </AnimatePresence>
            </div>

            <div className="flex flex-wrap gap-2">
              {isEditing ? (
                <div className="flex flex-wrap gap-2">
                  {PRESET_GOALS.slice(0, 6).map((goal) => (
                    <button
                      key={goal}
                      onClick={() => toggleGoal(goal)}
                      className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all border ${
                        editedGoals.includes(goal)
                          ? "bg-indigo-600 border-indigo-500 text-white"
                          : "bg-white/5 border-white/10 text-white/40 hover:border-white/20"
                      }`}
                    >
                      {goal}
                    </button>
                  ))}
                </div>
              ) : (
                profile.studyGoals?.map((goal, i) => (
                  <Badge 
                    key={i} 
                    className="bg-white/10 text-white border border-white/10 px-3 py-1 rounded-lg text-[10px] font-bold"
                  >
                    {goal}
                  </Badge>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Floating background decorations */}
        <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-indigo-600/10 rounded-full blur-[60px] pointer-events-none" />
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-purple-600/10 rounded-full blur-[60px] pointer-events-none" />
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Stats Summary Panel */}
        <div className="space-y-6">
          <Card className="bg-[#151030]/60 backdrop-blur-md border-white/5 p-5 rounded-[1.5rem]">
            <h3 className="text-lg font-black mb-4 flex items-center gap-2 text-white">
              <Zap className="text-white" size={18} />
              Activity Pulse
            </h3>
            <div className="space-y-2">
              {[
                { label: 'Streak', value: profile.studyStreak || 0, unit: 'days', icon: Zap },
                { label: 'Focus', value: (profile.totalFocusTime || 0).toFixed(1), unit: 'hrs', icon: Clock },
                { label: 'Network', value: profile.friendCount || 0, unit: 'users', icon: Users },
              ].map((stat, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-white/5 rounded-2xl border border-white/5 group hover:bg-white/10 transition-colors">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-white/10 text-white">
                      <stat.icon size={16} />
                    </div>
                    <span className="text-[11px] text-white font-bold tracking-tight uppercase">{stat.label}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-base font-black block leading-none text-white">{stat.value}</span>
                    <span className="text-[9px] text-white/50 font-black uppercase tracking-tighter">{stat.unit}</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="bg-indigo-600 border-none p-5 rounded-[1.5rem] relative overflow-hidden group">
            <div className="relative z-10">
              <h3 className="text-xl font-black mb-1 text-white">Deep Work</h3>
              <p className="text-white/90 text-[10px] mb-4 font-bold italic">Concentrated study mode</p>
              <Button 
                size="sm" 
                className="h-8 bg-white text-indigo-600 hover:bg-white/90 rounded-lg font-black px-4 text-[10px]"
                onClick={() => onTabChange?.('stats')}
              >
                Global History
              </Button>
            </div>
            <Target className="absolute -bottom-4 -right-4 text-white/10 w-24 h-24 group-hover:scale-110 transition-transform" />
          </Card>
        </div>

        {/* Achievements Showcase */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-xl font-black flex items-center gap-3 text-white">
              <Award className="text-white" size={22} />
              Milestones
            </h3>
            <span className="text-[10px] text-white font-black bg-white/10 px-3 py-1 rounded-full border border-white/10">
              0 / 12 Unlocked
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {( [
              { title: "Early Bird", desc: "Study before 8 AM", icon: "🌅", unlocked: false },
              { title: "Night Owl", desc: "Study after 10 PM", icon: "🦉", unlocked: false },
              { title: "Social Butterfly", desc: "Join 10 rooms", icon: "🦋", unlocked: false },
              { title: "Deep Work Master", desc: "2h focus session", icon: "🧠", unlocked: false },
              { title: "Flame Keeper", desc: "7 day streak", icon: "🔥", unlocked: false },
              { title: "Global Scholar", desc: "Across 3 zones", icon: "🌍", unlocked: false },
            ] as { title: string; desc: string; icon: string; unlocked: boolean; date?: string }[] ).map((ach, i) => (
              <motion.div
                key={i}
                whileHover={{ scale: 1.02 }}
                className={`flex items-center gap-4 p-4 rounded-2xl border transition-all duration-300 ${
                  ach.unlocked 
                    ? 'bg-white/5 border-white/10 shadow-lg' 
                    : 'bg-transparent border-white/5 opacity-30 grayscale'
                }`}
              >
                <div className="text-3xl filter drop-shadow-md">{ach.icon}</div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-[13px] font-black text-white truncate uppercase tracking-tight">{ach.title}</h4>
                  <p className="text-[9px] text-white/50 font-bold line-clamp-1 uppercase">{ach.desc}</p>
                </div>
                {ach.unlocked ? (
                  <div className="text-right">
                    <CheckCircle size={16} className="text-white mb-0.5 ml-auto" />
                    {ach.date && <span className="text-[9px] text-white/40 font-black block uppercase italic">{ach.date}</span>}
                  </div>
                ) : (
                  <div className="w-4 h-4 rounded-full border-2 border-white/10 ml-auto" />
                )}
              </motion.div>
            ))}
          </div>

          {/* Social Links / Footer */}
          <Card className="bg-white/5 border-white/10 p-5 rounded-[1.5rem] flex flex-col md:flex-row items-center justify-between gap-4 hover:bg-white/10 transition-colors">
            <div className="space-y-0.5 text-center md:text-left">
              <h4 className="font-black text-white text-base">Connect your world</h4>
              <p className="text-[10px] text-white/60 font-bold uppercase tracking-widest leading-none">Global Study Sync</p>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="ghost" 
                className="bg-white/5 hover:bg-white/10 rounded-xl p-3 h-auto text-white border border-white/5"
                onClick={() => onTabChange?.('changelog')}
              >
                <History size={16} />
              </Button>
              <Button 
                variant="ghost" 
                className="bg-white/5 hover:bg-white/10 rounded-xl p-3 h-auto text-white border border-white/5"
                onClick={copyProfileLink}
              >
                <LinkIcon size={16} />
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
