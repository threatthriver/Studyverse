import React, { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, orderBy, doc, updateDoc, writeBatch, getDocs, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useFirebase } from './FirebaseProvider';
import { StudySession } from '../types';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Clock, Flame, DoorOpen, CheckCircle2, Trash2, AlertCircle } from 'lucide-react';
import { handleFirestoreError, OperationType } from '../utils';
import { Button } from '@/components/ui/button';

export const Stats: React.FC = () => {
  const { user, profile } = useFirebase();
  const [sessions, setSessions] = useState<StudySession[]>([]);

  useEffect(() => {
    if (!user) return;
    // Use the subcollection path instead of root
    const path = `users/${user.uid}/study_sessions`;
    const q = query(collection(db, path), orderBy('date', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setSessions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    });
    return () => unsubscribe();
  }, [user]);

  const handleResetStats = async () => {
    if (!user || !window.confirm("Are you sure you want to reset all your stats? This will clear your focus time, tasks completed, and study history. This cannot be undone.")) return;
    
    try {
      const batch = writeBatch(db);
      
      // Reset user profile stats
      const userRef = doc(db, 'users', user.uid);
      batch.update(userRef, {
        "stats.focusTimeWeek": 0,
        "stats.streak": 0,
        "stats.totalRoomsJoined": 0,
        "stats.tasksCompleted": 0,
        focusTimeThisMonth: 0,
        totalFocusTime: 0,
        dailyFocusMinutes: 0,
        studyStreak: 0,
        lastStudyDate: null,
        lastFocusDate: null
      });

      // Delete study sessions
      const sessionsRef = collection(db, `users/${user.uid}/study_sessions`);
      const sessionSnaps = await getDocs(sessionsRef);
      sessionSnaps.forEach((doc) => {
        batch.delete(doc.ref);
      });

      await batch.commit();
      alert("Stats have been reset successfully!");
    } catch (error) {
      console.error("Error resetting stats:", error);
      alert("Failed to reset stats. Please try again.");
    }
  };

  // Prepare real data for Recharts
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const chartData = days.map(day => {
    const session = sessions.find(s => (s as any).dayName === day);
    return {
      name: day.toUpperCase(),
      hours: session ? (session as any).minutes / 60 : 0
    };
  });

  const totalMinutes = sessions.reduce((acc, curr) => acc + ((curr as any).minutes || 0), 0);
  const totalHours = (totalMinutes / 60).toFixed(1);

  const statCards = [
    { label: 'Avg / Day', value: '0', sub: 'hours', icon: Clock, color: 'text-orange-400' },
    { label: 'Longest session', value: '0.1', sub: 'hours', icon: Clock, color: 'text-red-400' },
    { label: 'Rooms joined', value: profile?.stats?.totalRoomsJoined || '0', sub: 'rooms', icon: DoorOpen, color: 'text-yellow-400' },
    { label: 'Tasks completed', value: profile?.stats?.tasksCompleted || '0', sub: 'tasks', icon: CheckCircle2, color: 'text-green-400' },
  ];

  return (
    <div className="flex-1 p-8 bg-[#0a051a] min-h-screen text-white overflow-y-auto">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
        <div>
          <h1 className="text-3xl font-bold">Study Stats</h1>
          <p className="text-gray-400 text-sm mt-1">Real-time performance tracking</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex bg-[#1a1433] p-1 rounded-xl">
            {['Week', 'Month', 'Year'].map((t) => (
              <button
                key={t}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${
                  t === 'Week' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <button 
            onClick={handleResetStats}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 text-sm font-bold transition border border-red-500/20"
          >
            <Trash2 size={16} />
            Reset Stats
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Focus Time Graph */}
        <div className="lg:col-span-2 bg-[#1a1433] p-8 rounded-3xl border border-purple-500/10">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h3 className="text-xl font-bold flex items-center gap-2">
                Focus Time <span className="text-gray-500 text-xs font-normal">ⓘ</span>
              </h3>
              <p className="text-sm text-gray-400">So far this week, you have studied: <span className="text-green-400 font-bold">{totalHours} hours</span></p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#6b7280', fontSize: 12 }} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#6b7280', fontSize: 12 }}
                  ticks={[0, 0.5, 1]}
                  unit=" h"
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1a1433', border: '1px solid #8b5cf633', borderRadius: '12px' }}
                  itemStyle={{ color: '#8b5cf6' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="hours" 
                  stroke="#8b5cf6" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorHours)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Study Streak */}
        <div className="bg-[#1a1433] p-8 rounded-3xl border border-purple-500/10">
          <h3 className="text-xl font-bold mb-2 flex items-center gap-2">
            Study Streak <span className="text-gray-500 text-xs font-normal">ⓘ</span>
          </h3>
          <p className="text-sm text-gray-400 mb-8">You are currently on a <span className="text-green-400 font-bold">{profile?.studyStreak || 0} day streak</span></p>
          
          <div className="grid grid-cols-7 gap-2 text-center">
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
              <div key={i} className="text-[10px] font-bold text-gray-500 mb-2">{d}</div>
            ))}
            {Array.from({ length: 31 }).map((_, i) => {
              const day = i + 1;
              const today = new Date().getDate();
              const isToday = day === today;
              
              // Mocking studied days for visual, but using real streak for text
              const hasStudied = day <= today && day > today - (profile?.studyStreak || 0);
              
              return (
                <div
                  key={i}
                  className={`aspect-square flex items-center justify-center rounded-full text-xs transition ${
                    isToday ? 'bg-white text-black font-bold ring-4 ring-purple-500/20' : 
                    hasStudied ? 'bg-purple-600/40 text-white' : 'text-gray-600 hover:bg-white/5'
                  }`}
                >
                  {day}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, i) => (
          <div key={i} className="bg-[#1a1433] p-6 rounded-3xl border border-purple-500/10 flex items-center gap-4">
            <div className={`w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center ${card.color}`}>
              <card.icon size={24} />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1">{card.label}</p>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-black">{card.value}</span>
                <span className="text-xs text-gray-500">{card.sub}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
