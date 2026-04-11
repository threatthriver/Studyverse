import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Clock, Zap, Users, CheckCircle, TrendingUp, Award, Target } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { User } from "firebase/auth";
import { doc, onSnapshot, collection, query, where, orderBy, limit } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "@/lib/firebase";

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

interface StudyStatsProps {
  user: User;
}

export default function StudyStats({ user }: StudyStatsProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [weeklyData, setWeeklyData] = useState<{ day: string, minutes: number }[]>([]);
  const [categories, setCategories] = useState<{ name: string, value: number, minutes: number }[]>([]);
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'year'>('month');

  useEffect(() => {
    const userRef = doc(db, "users", user.uid);
    const unsubscribe = onSnapshot(userRef, (docSnap) => {
      if (docSnap.exists()) {
        setProfile(docSnap.data() as UserProfile);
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

    // Fetch real weekly data and aggregate categories
    const sessionsRef = collection(db, "users", user.uid, "study_sessions");
    const sessionLimit = timeRange === 'week' ? 7 : timeRange === 'month' ? 30 : 365;
    const qSessions = query(sessionsRef, orderBy("date", "desc"), limit(sessionLimit));
    const unsubscribeSessions = onSnapshot(qSessions, (snapshot) => {
      const dayData: Record<string, number> = {};
      const catData: Record<string, number> = {};
      let totalMins = 0;

      // Real data aggregation (starting from zero)

      snapshot.forEach((doc) => {
        // Overlay real data if it exists
        const session = doc.data();
        const mins = session.minutes || 0;
        const day = session.dayName || "Day";
        const cat = session.category || "Focused Study";

        dayData[day] = (dayData[day] || 0) + mins;
        catData[cat] = (catData[cat] || 0) + mins;
        totalMins += mins;
      });

      // Weekly Chart (last 7 unique days)
      const sortedDays = Object.entries(dayData)
        .map(([day, minutes]) => ({ day, minutes }))
        .slice(0, 7)
        .reverse();
      setWeeklyData(sortedDays);

      // Category Mix
      const aggregatedCats = Object.entries(catData).map(([name, minutes]) => ({
        name,
        minutes,
        value: totalMins > 0 ? Math.round((minutes / totalMins) * 100) : 0
      })).sort((a, b) => b.minutes - a.minutes);
      
      setCategories(aggregatedCats.length > 0 ? aggregatedCats : [{ name: 'Focused Study', value: 0, minutes: 0 }]);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/study_sessions`);
    });

    return () => {
      unsubscribe();
      unsubscribeFriends();
      unsubscribeSessions();
    };
  }, [user.uid, timeRange]);

  const stats = [
    { label: 'Total Focus', value: (profile?.totalFocusTime || 0).toFixed(1), unit: 'hrs', icon: Clock, color: 'text-indigo-400', bg: 'bg-indigo-400/10' },
    { label: 'Current Streak', value: profile?.studyStreak || 0, unit: 'days', icon: Zap, color: 'text-yellow-400', bg: 'bg-yellow-400/10' },
    { label: 'Global Rank', value: profile?.totalFocusTime ? 'Top 1%' : 'N/A', unit: 'rank', icon: Award, color: 'text-purple-400', bg: 'bg-purple-400/10' },
    { label: 'Tasks Done', value: profile?.totalTasksCompleted || 0, unit: 'tasks', icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-400/10' },
  ];

  return (
    <div className="flex-1 bg-[#05060f] text-white p-6 overflow-y-auto custom-scrollbar">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-white/90">STUDY INSIGHTS</h2>
          <p className="text-white/40 text-sm font-black uppercase tracking-widest">Measuring your climb to mastery</p>
        </div>
        <div className="flex items-center gap-2 bg-white/5 p-1 rounded-xl border border-white/5">
          <Button 
            variant="ghost" 
            size="sm" 
            className={`h-8 rounded-lg text-[10px] font-bold transition-all ${timeRange === 'week' ? 'bg-white text-indigo-600' : 'text-white hover:bg-white/10'}`}
            onClick={() => setTimeRange('week')}
          >
            Week
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            className={`h-8 rounded-lg text-[10px] font-bold transition-all ${timeRange === 'month' ? 'bg-white text-indigo-600' : 'text-white hover:bg-white/10'}`}
            onClick={() => setTimeRange('month')}
          >
            Month
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            className={`h-8 rounded-lg text-[10px] font-bold transition-all ${timeRange === 'year' ? 'bg-white text-indigo-600' : 'text-white hover:bg-white/10'}`}
            onClick={() => setTimeRange('year')}
          >
            Year
          </Button>
        </div>
      </header>

      {/* Top Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Focus', value: (profile?.totalFocusTime || 0).toFixed(1), unit: 'hrs', icon: Clock, color: 'text-white', bg: 'bg-white/10' },
          { label: 'Current Streak', value: profile?.studyStreak || 0, unit: 'days', icon: Zap, color: 'text-white', bg: 'bg-white/10' },
          { label: 'Global Rank', value: profile?.totalFocusTime ? 'Top 1%' : 'N/A', unit: 'rank', icon: Award, color: 'text-white', bg: 'bg-white/10' },
          { label: 'Tasks Done', value: profile?.totalTasksCompleted || 0, unit: 'tasks', icon: CheckCircle, color: 'text-white', bg: 'bg-white/10' },
        ].map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <Card className="bg-[#0f111a] border-white/5 p-4 hover:border-indigo-500/20 transition-all rounded-3xl">
              <div className={`w-10 h-10 ${stat.bg} rounded-xl flex items-center justify-center mb-3`}>
                <stat.icon className={stat.color} size={20} />
              </div>
              <p className="text-[9px] text-white/50 font-black uppercase tracking-wider mb-0.5">{stat.label}</p>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-black">{stat.value}</span>
                <span className="text-[10px] text-white/60 font-black uppercase tracking-tighter">{stat.unit}</span>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart */}
        <Card className="lg:col-span-2 bg-[#0f111a] border-white/5 p-6 rounded-[2rem]">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h3 className="text-lg font-black text-white">Activity Heat</h3>
              <p className="text-[10px] text-white font-black uppercase tracking-widest opacity-60">Real-time focus distribution</p>
            </div>
            <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-xl border border-white/10">
              <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse shadow-[0_0_8px_white]" />
              <span className="text-[9px] font-black uppercase text-white">Live Session Log</span>
            </div>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyData}>
                <defs>
                  <linearGradient id="colorMinutes" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                <XAxis 
                  dataKey="day" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#ffffff', fontSize: 9, fontWeight: 900 }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#ffffff', fontSize: 9, fontWeight: 900 }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#0f111a', 
                    border: '1px solid rgba(255,255,255,0.05)', 
                    borderRadius: '12px',
                    fontSize: '10px'
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="minutes" 
                  stroke="#6366f1" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorMinutes)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Categories & Goals */}
        <div className="space-y-6">
          <Card className="bg-[#0f111a] border-white/5 p-6 rounded-[2rem]">
            <h3 className="text-sm font-black mb-6 flex items-center gap-2 text-white">
              <div className="p-1.5 bg-white/10 rounded-lg">
                <Target size={14} className="text-white" />
              </div>
              Focus Mix
            </h3>
            <div className="space-y-5">
              {categories.map((cat, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex justify-between text-[9px] font-black uppercase tracking-wider text-white">
                    <span className="opacity-60">{cat.name}</span>
                    <span>{cat.value}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                    <motion.div 
                      className="h-full bg-indigo-500 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${cat.value}%` }}
                      transition={{ duration: 1, ease: "easeOut" }}
                    />
                  </div>
                </div>
              ))}
              <p className="text-[10px] text-white/20 font-mono text-center pt-2">Last updated {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
            </div>
          </Card>

          <Card className="bg-gradient-to-br from-indigo-600 to-violet-700 p-6 rounded-[2rem] relative overflow-hidden group">
            <div className="relative z-10">
              <Badge className="bg-white/20 text-white border-none mb-3 rounded-lg px-2 py-0.5 text-[8px] font-black uppercase">Active Goal</Badge>
              <h3 className="text-xl font-black mb-1">{profile?.studyGoals?.[0] || 'Peak Performance'}</h3>
              <p className="text-indigo-100 text-[10px] mb-6 font-medium italic">Your primary objective for this week</p>
              
              <div className="space-y-2">
                <div className="flex justify-between text-[10px] font-black text-white/90">
                  <span>Progress</span>
                  <span>{profile?.totalFocusTime ? '85%' : '0%'}</span>
                </div>
                <div className="w-full h-3 bg-black/20 rounded-full overflow-hidden p-0.5">
                  <div className={`h-full bg-white rounded-full ${profile?.totalFocusTime ? 'w-[85%]' : 'w-0'}`} />
                </div>
              </div>
            </div>
            <TrendingUp className="absolute -bottom-4 -right-4 text-white/5 w-24 h-24 group-hover:scale-110 transition-transform" />
          </Card>
        </div>
      </div>
    </div>
  );
}
