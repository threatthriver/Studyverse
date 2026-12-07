import { CheckCircle2, Flame, Lock, RefreshCw, Sparkles, Trophy, UserPlus, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { useStore } from '@/context/StoreContext';

interface RightSidebarProps {
  showSuggested?: boolean;
}

export function RightSidebar({ showSuggested = true }: RightSidebarProps) {
  const {
    state,
    activeStreakDays,
    refreshDirectory,
    addFriendProfile,
    removeFriend,
  } = useStore();

  const [achievementsOpen, setAchievementsOpen] = useState(false);

  const friendUids = useMemo(() => new Set(state.friends.map((f) => f.uid)), [state.friends]);
  const suggested = useMemo(
    () => state.directoryProfiles.filter((p) => !friendUids.has(p.uid)),
    [state.directoryProfiles, friendUids]
  );

  const achievements = useMemo(() => {
    const sessions = state.sessions.length;
    const totalMinutes = state.sessions.reduce((sum, s) => sum + s.minutes, 0);
    const completedTasks = state.todos.filter((t) => t.completed).length;
    const hostedRooms = state.rooms.filter((r) => r.hostUid === state.uid).length;
    const joinedRooms = state.joinedRoomIds.length;
    const favoriteRooms = state.favoriteRoomIds.length;
    const completedTopics = state.goals.reduce(
      (sum, g) => sum + g.topics.filter((t) => t.done).length,
      0
    );
    const totalFlashcards = state.flashcards.length;
    const reviewedCards = state.flashcards.reduce((sum, c) => sum + c.reviews, 0);
    const resolvedMistakes = state.mistakes.filter((m) => m.resolved).length;
    const habitCheckins = state.habits.reduce((sum, h) => sum + h.completedDates.length, 0);
    const friendsCount = state.friends.length;

    return [
      {
        id: 'a0',
        title: 'Photogenic',
        sub: 'Upload a profile picture',
        done: state.photoUrl ? 1 : 0,
        target: 1,
      },
      {
        id: 'a1',
        title: 'First Focus Session',
        sub: 'Complete 1 study session or stay 10m in a room',
        done: Math.min(1, sessions),
        target: 1,
      },
      {
        id: 'a2',
        title: 'Deep Focus Builder',
        sub: 'Log 5 study sessions across your tracks',
        done: Math.min(5, sessions),
        target: 5,
      },
      {
        id: 'a2b',
        title: 'Pomodoro Veteran',
        sub: 'Complete 20 focus sessions',
        done: Math.min(20, sessions),
        target: 20,
      },
      {
        id: 'a2c',
        title: 'First Hour Logged',
        sub: 'Accumulate 60 minutes of focused study',
        done: Math.min(60, totalMinutes),
        target: 60,
      },
      {
        id: 'a2d',
        title: '10-Hour Scholar',
        sub: 'Accumulate 10 hours (600m) of deep work',
        done: Math.min(600, totalMinutes),
        target: 600,
      },
      {
        id: 'a2e',
        title: '50-Hour Marathon',
        sub: 'Accumulate 50 hours (3000m) of mastery',
        done: Math.min(3000, totalMinutes),
        target: 3000,
      },
      {
        id: 'a3',
        title: 'Task Executor',
        sub: 'Complete 5 daily tasks in your Planner or Room',
        done: Math.min(5, completedTasks),
        target: 5,
      },
      {
        id: 'a3b',
        title: 'Productivity Machine',
        sub: 'Complete 25 daily tasks',
        done: Math.min(25, completedTasks),
        target: 25,
      },
      {
        id: 'a4a',
        title: 'Day One Spark',
        sub: 'Earn your first 1-day study streak',
        done: Math.min(1, activeStreakDays),
        target: 1,
      },
      {
        id: 'a4',
        title: '3-Day Study Streak',
        sub: 'Stay active 3 days in a row',
        done: Math.min(3, activeStreakDays),
        target: 3,
      },
      {
        id: 'a4b',
        title: '7-Day Unstoppable',
        sub: 'Maintain a 7-day focus streak',
        done: Math.min(7, activeStreakDays),
        target: 7,
      },
      {
        id: 'a4c',
        title: '30-Day Habit Legend',
        sub: 'Keep a 30-day unbroken study streak',
        done: Math.min(30, activeStreakDays),
        target: 30,
      },
      {
        id: 'a5',
        title: 'Room Host',
        sub: 'Create your own study room',
        done: Math.min(1, hostedRooms),
        target: 1,
      },
      {
        id: 'a5b',
        title: 'Community Explorer',
        sub: 'Join 5 different study rooms',
        done: Math.min(5, joinedRooms),
        target: 5,
      },
      {
        id: 'a5c',
        title: 'Curator',
        sub: 'Favorite 3 study rooms',
        done: Math.min(3, favoriteRooms),
        target: 3,
      },
      {
        id: 'a6',
        title: 'Syllabus Finisher',
        sub: 'Check off 5 ICPC / MIT syllabus topics',
        done: Math.min(5, completedTopics),
        target: 5,
      },
      {
        id: 'a6b',
        title: 'Curriculum Conqueror',
        sub: 'Check off 20 syllabus topics',
        done: Math.min(20, completedTopics),
        target: 20,
      },
      {
        id: 'a7',
        title: 'Memory Architect',
        sub: 'Build a deck of 15 active recall flashcards',
        done: Math.min(15, totalFlashcards),
        target: 15,
      },
      {
        id: 'a7b',
        title: 'Spaced Repetition Pro',
        sub: 'Complete 25 flashcard reviews',
        done: Math.min(25, reviewedCards),
        target: 25,
      },
      {
        id: 'a8',
        title: 'Bug Squasher',
        sub: 'Resolve 5 logged mistakes in Recall Lab',
        done: Math.min(5, resolvedMistakes),
        target: 5,
      },
      {
        id: 'a9',
        title: 'Consistency Builder',
        sub: 'Log 10 daily habit check-ins',
        done: Math.min(10, habitCheckins),
        target: 10,
      },
      {
        id: 'a10',
        title: 'Study Buddy',
        sub: 'Connect with 3 friends on StudyVerse',
        done: Math.min(3, friendsCount),
        target: 3,
      },
    ];
  }, [
    state.photoUrl,
    state.sessions,
    state.todos,
    state.rooms,
    state.uid,
    state.joinedRoomIds.length,
    state.favoriteRoomIds.length,
    state.goals,
    state.flashcards,
    state.mistakes,
    state.habits,
    state.friends.length,
    activeStreakDays,
  ]);

  const nextAchievement =
    achievements.find((a) => a.done < a.target) ?? achievements[achievements.length - 1];

  const scholarProgress = useMemo(() => {
    const totalMinutes = state.sessions.reduce((sum, s) => sum + s.minutes, 0);
    const completedTasks = state.todos.filter((t) => t.completed).length;
    const reviewedCards = state.flashcards.reduce((sum, c) => sum + c.reviews, 0);
    const resolvedMistakes = state.mistakes.filter((m) => m.resolved).length;
    const totalXp =
      totalMinutes * 2 +
      completedTasks * 15 +
      reviewedCards * 5 +
      resolvedMistakes * 20 +
      activeStreakDays * 25 +
      state.friends.length * 30 +
      state.joinedRoomIds.length * 20;

    const xpPerLevel = 250;
    const level = Math.floor(totalXp / xpPerLevel) + 1;
    const xpInLevel = totalXp % xpPerLevel;
    const pct = Math.min(100, Math.round((xpInLevel / xpPerLevel) * 100));
    const rankTitle =
      level >= 25
        ? 'StudyVerse Legend'
        : level >= 15
          ? 'Grandmaster'
          : level >= 8
            ? 'Recall Master'
            : level >= 4
              ? 'Deep Work Adept'
              : level >= 2
                ? 'Focused Apprentice'
                : 'Novice Scholar';

    return { totalXp, level, xpInLevel, xpPerLevel, pct, rankTitle };
  }, [
    state.sessions,
    state.todos,
    state.flashcards,
    state.mistakes,
    activeStreakDays,
    state.friends.length,
    state.joinedRoomIds.length,
  ]);

  return (
    <aside className="w-full lg:w-[272px] shrink-0 space-y-6">
      {/* Scholar Rank & XP */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-bold tracking-wider uppercase text-[#9E95C2]">
            Scholar Rank
          </h3>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 font-mono-tabular">
            <Flame className="w-3 h-3 text-amber-400" />
            {activeStreakDays}d streak
          </span>
        </div>

        <div className="rounded-xl bg-gradient-to-br from-[#23154A] to-[#190F36] border border-violet-500/30 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#6534FF]/30 border border-violet-400/40 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-violet-300" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">{scholarProgress.rankTitle}</p>
                <p className="text-[11px] text-[#B8AFE0] font-mono-tabular">
                  Level {scholarProgress.level} · {scholarProgress.totalXp.toLocaleString()} XP
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <div className="h-1.5 rounded-full bg-[#0E0722] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-400 transition-all"
                style={{ width: `${scholarProgress.pct}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] text-[#9E95C2] font-mono-tabular">
              <span>{scholarProgress.xpInLevel} XP</span>
              <span>{scholarProgress.xpPerLevel} XP to Lv.{scholarProgress.level + 1}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Next Achievement */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-bold tracking-wider uppercase text-[#9E95C2]">
            Next Achievement
          </h3>
          <button
            type="button"
            onClick={() => setAchievementsOpen(true)}
            className="text-[11px] font-semibold text-[#9E95C2] hover:text-white cursor-pointer">
            See all
          </button>
        </div>

        <div
          onClick={() => setAchievementsOpen(true)}
          className="rounded-xl bg-[#190F36] border border-[#2D1F5B] hover:border-violet-500/50 p-3 flex items-center gap-3 cursor-pointer transition">
          <div className="w-10 h-10 rounded-lg bg-[#25184B] flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5 text-violet-400" />
          </div>
          <div className="flex-1 min-w-0 space-y-1">
            <p className="text-xs font-bold text-white truncate">{nextAchievement.title}</p>
            <p className="text-[11px] text-[#9E95C2] leading-snug">{nextAchievement.sub}</p>
            <div className="flex items-center gap-2 pt-0.5">
              <div className="flex-1 h-1.5 rounded-full bg-[#271A4E] overflow-hidden">
                <div
                  className="h-full rounded-full bg-violet-500 transition-all"
                  style={{ width: `${(nextAchievement.done / nextAchievement.target) * 100}%` }}
                />
              </div>
              <span className="text-[11px] font-semibold text-[#9E95C2] font-mono-tabular">
                {nextAchievement.done}/{nextAchievement.target}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Real Registered StudyVerse Users */}
      {showSuggested && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-[11px] font-bold tracking-wider uppercase text-[#9E95C2]">
              StudyVerse Members
            </h3>
            <button
              type="button"
              onClick={() => refreshDirectory()}
              title="Refresh directory"
              className="text-[#9E95C2] hover:text-white cursor-pointer">
              <RefreshCw className="w-3 h-3" />
            </button>
          </div>

          {suggested.length === 0 ? (
            <p className="text-xs text-[#9E95C2]">
              No other registered members found yet. Invite friends with a room link!
            </p>
          ) : (
            <div className="space-y-2.5">
              {suggested.map((profile) => (
                <div key={profile.uid} className="flex items-center gap-2.5">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold text-white shrink-0 overflow-hidden"
                    style={{ backgroundColor: profile.avatarColor }}>
                    {profile.photoUrl ? (
                      <img
                        src={profile.photoUrl}
                        alt={profile.displayName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      profile.initials
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-white truncate">
                      {profile.displayName}
                    </p>
                    <p className="text-[11px] text-[#9E95C2] truncate">
                      {profile.bio || 'StudyVerse member'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => addFriendProfile(profile)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-violet-600 hover:bg-violet-500 text-[11px] font-bold text-white transition cursor-pointer shrink-0">
                    <UserPlus className="w-3 h-3" />
                    Add
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* My Friends */}
      <section className="space-y-2.5">
        <h3 className="text-[11px] font-bold tracking-wider uppercase text-[#9E95C2]">
          My Friends
        </h3>

        {state.friends.length === 0 ? (
          <p className="text-xs text-[#9E95C2]">No friends added yet.</p>
        ) : (
          <div className="space-y-2.5">
            {state.friends.map((friend) => (
              <button
                key={friend.uid}
                type="button"
                onClick={() => removeFriend(friend.uid)}
                title="Click to remove friend"
                className="w-full flex items-center gap-2.5 text-left hover:bg-[#190F36] p-1 -mx-1 rounded-lg transition cursor-pointer">
                <div className="relative shrink-0">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold text-white overflow-hidden"
                    style={{ backgroundColor: friend.avatarColor }}>
                    {friend.photoUrl ? (
                      <img
                        src={friend.photoUrl}
                        alt={friend.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      friend.initials
                    )}
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-[#0E0722]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-white truncate">{friend.name}</p>
                  <p className="text-[11px] text-[#9E95C2] truncate">{friend.subtitle}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* All Achievements Modal */}
      {achievementsOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-5 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Achievements</h3>
              <button
                type="button"
                onClick={() => setAchievementsOpen(false)}
                className="text-[#9E95C2] hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {achievements.map((a) => {
                const unlocked = a.done >= a.target;
                return (
                  <div
                    key={a.id}
                    className={`rounded-xl border p-3 flex items-center gap-3 ${
                      unlocked
                        ? 'bg-emerald-500/10 border-emerald-500/40'
                        : 'bg-[#0E0722] border-[#2D1F5B]'
                    }`}>
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        unlocked ? 'bg-emerald-500/20' : 'bg-[#221647]'
                      }`}>
                      {unlocked ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                      ) : (
                        <Lock className="w-4 h-4 text-[#9E95C2]" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-white">{a.title}</p>
                        <span className="text-[11px] font-bold text-[#9E95C2] font-mono-tabular">
                          {a.done}/{a.target}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#9E95C2]">{a.sub}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
