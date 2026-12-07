import { onAuthStateChanged, signOut, updateProfile as updateAuthProfile } from 'firebase/auth';
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { execute } from 'firebase/firestore/pipelines';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import {
  EMPTY_STATE,
  formatDateKey,
  getOffsetDateKey,
  SyllabusTemplate,
} from '@/data/presets';
import { auth, db } from '@/lib/firebase';
import {
  AppState,
  Flashcard,
  GoalPlan,
  Habit,
  MistakeEntry,
  PublicRoom,
  RoomAccess,
  RoomCoverKey,
  RoomPermission,
  StudyFriend,
  StudySession,
  SubjectTag,
  TodoItem,
  UserProfile,
  PresenceMediaState,
} from '@/types/study';

export interface RoomChatMessage {
  id: string;
  authorUid: string;
  authorName: string;
  text: string;
  isSystem: boolean;
  createdAt: string;
}

export function calculateHabitStreak(completedDates: string[]): number {
  if (!completedDates.length) return 0;
  const set = new Set(completedDates);
  const today = formatDateKey();
  const yesterday = getOffsetDateKey(-1);

  let offset = set.has(today) ? 0 : set.has(yesterday) ? -1 : null;
  if (offset === null) return 0;

  let streak = 0;
  while (set.has(getOffsetDateKey(offset))) {
    streak += 1;
    offset -= 1;
  }
  return streak;
}

function deriveInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (name.trim().slice(0, 2) || 'ME').toUpperCase();
}

function pickAvatarColor(uid: string): string {
  const palette = ['#3B82F6', '#8B5CF6', '#EC4899', '#10B981', '#F59E0B', '#06B6D4'];
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = (hash * 31 + uid.charCodeAt(i)) >>> 0;
  }
  return palette[hash % palette.length];
}

interface StoreContextValue {
  state: AppState;
  authReady: boolean;
  hasEntered: boolean;
  firestoreError: string | null;
  enterApp: () => void;
  showWelcome: () => void;
  signOutUser: () => Promise<void>;
  todayKey: string;
  todayMinutes: number;
  monthHours: string;
  activeStreakDays: number;
  activityByDate: Record<string, number>;
  updateProfile: (displayName: string, bio?: string) => Promise<void>;
  updateProfilePhoto: (photoUrl: string | null) => Promise<void>;
  refreshDirectory: () => Promise<void>;
  // Todos & subtasks
  addTodo: (title: string, tag: SubjectTag, dateKey: string, timeBlock?: string) => Promise<void>;
  toggleTodo: (id: string) => Promise<void>;
  deleteTodo: (id: string) => Promise<void>;
  setCurrentTodo: (id: string) => Promise<void>;
  addSubtask: (todoId: string, title: string) => Promise<void>;
  toggleSubtask: (todoId: string, subtaskId: string) => Promise<void>;
  // Goals & syllabi
  addGoal: (title: string, tag: SubjectTag, targetDate: string, topics: string[]) => Promise<void>;
  addGoalFromTemplate: (template: SyllabusTemplate) => Promise<void>;
  deleteGoal: (goalId: string) => Promise<void>;
  toggleTopic: (goalId: string, topicId: string) => Promise<void>;
  addTopic: (goalId: string, title: string) => Promise<void>;
  deleteTopic: (goalId: string, topicId: string) => Promise<void>;
  // Sessions
  logStudySession: (
    minutes: number,
    tag: SubjectTag,
    note?: string,
    roomTitle?: string
  ) => Promise<void>;
  deleteStudySession: (id: string) => Promise<void>;
  // Habits & Notes
  addHabit: (title: string, tag: SubjectTag) => Promise<void>;
  toggleHabitDate: (habitId: string, dateKey?: string) => Promise<void>;
  deleteHabit: (habitId: string) => Promise<void>;
  setDailyNote: (dateKey: string, text: string) => Promise<void>;
  // Rooms & Chat & Friends
  createRoom: (input: {
    title: string;
    description: string;
    music: string;
    workMinutes: number;
    breakMinutes: number;
    modeLabel: string;
    tag: SubjectTag;
    coverKey: RoomCoverKey;
    access: RoomAccess;
  }) => Promise<PublicRoom | null>;
  updateRoom: (
    roomId: string,
    patch: Partial<{
      title: string;
      description: string;
      access: RoomAccess;
      micPermission: RoomPermission;
      chatPermission: RoomPermission;
      workMinutes: number;
      breakMinutes: number;
      cycle: string;
      coverKey: RoomCoverKey;
      customBgUrl: string;
      music: string;
      playlistName: string;
      youtubeVideoId: string;
      youtubeTitle: string;
      timerRunning: boolean;
      timerPhase: 'focus' | 'break';
      timerRemainingSec: number;
      timerUpdatedAt: string;
    }>
  ) => Promise<void>;
  deleteRoom: (roomId: string) => Promise<void>;
  joinRoom: (roomId: string) => Promise<void>;
  leaveRoomPresence: (roomId: string) => Promise<void>;
  heartbeatRoomPresence: (roomId: string, media?: PresenceMediaState) => Promise<void>;
  toggleFavoriteRoom: (roomId: string) => Promise<void>;
  subscribeRoomMessages: (
    roomId: string,
    onMessages: (msgs: RoomChatMessage[]) => void
  ) => () => void;
  sendRoomMessage: (roomId: string, text: string, isSystem?: boolean) => Promise<void>;
  addFriendProfile: (profile: UserProfile) => Promise<void>;
  removeFriend: (friendUid: string) => Promise<void>;
  // Flashcards & Mistake Log
  addFlashcard: (front: string, back: string, tag: SubjectTag) => Promise<void>;
  addFlashcardPack: (tag: SubjectTag, cards: { front: string; back: string }[]) => Promise<void>;
  reviewFlashcard: (id: string, rating: 'again' | 'good' | 'easy') => Promise<void>;
  deleteFlashcard: (id: string) => Promise<void>;
  addMistake: (
    problem: string,
    tag: SubjectTag,
    cause: string,
    takeaway: string
  ) => Promise<void>;
  toggleMistakeResolved: (id: string) => Promise<void>;
  deleteMistake: (id: string) => Promise<void>;
  importStateJson: (rawJson: string) => Promise<boolean>;
  clearAllData: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(EMPTY_STATE);
  const [authReady, setAuthReady] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);

  const todayKey = formatDateKey();

  const refreshDirectory = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const snap = await execute(db.pipeline().collection('profiles').limit(100));
      const profiles: UserProfile[] = snap.results
        .map((r) => {
          const d = r.data() as Partial<UserProfile>;
          return {
            uid: d.uid || r.id || '',
            displayName: d.displayName || 'Scholar',
            initials: d.initials || 'SC',
            avatarColor: d.avatarColor || '#6366F1',
            photoUrl: d.photoUrl || undefined,
            bio: d.bio || '',
            updatedAt: d.updatedAt || '',
          };
        })
        .filter((p) => p.uid && p.uid !== auth.currentUser?.uid);
      setState((prev) => ({ ...prev, directoryProfiles: profiles }));
    } catch {
      try {
        const fallback = await getDocs(query(collection(db, 'profiles'), limit(100)));
        const profiles: UserProfile[] = fallback.docs
          .map((d) => d.data() as UserProfile)
          .filter((p) => p.uid && p.uid !== auth.currentUser?.uid);
        setState((prev) => ({ ...prev, directoryProfiles: profiles }));
      } catch {
        // surfaced via snapshot error handler if Firestore API is disabled
      }
    }
  }, []);

  // Auth listener + real-time Firestore subscriptions
  useEffect(() => {
    let unsubs: (() => void)[] = [];

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      unsubs.forEach((u) => u());
      unsubs = [];

      if (!user) {
        setState(EMPTY_STATE);
        setHasEntered(false);
        setFirestoreError(null);
        setAuthReady(true);
        return;
      }

      const displayName = user.displayName || user.email?.split('@')[0] || 'Scholar';
      const initials = deriveInitials(displayName);
      const avatarColor = pickAvatarColor(user.uid);

      setState((prev) => ({
        ...prev,
        uid: user.uid,
        email: user.email,
        displayName,
        initials,
        avatarColor,
        photoUrl: user.photoURL || null,
      }));
      setHasEntered(true);
      setAuthReady(true);
      setFirestoreError(null);

      // Ensure user profile & user metadata doc exist
      const nowIso = new Date().toISOString();
      setDoc(
        doc(db, 'users', user.uid),
        {
          uid: user.uid,
          updatedAt: nowIso,
        },
        { merge: true }
      ).catch(() => {});

      const onSnapErr = (err: Error) => {
        setFirestoreError(err.message);
      };

      unsubs.push(
        onSnapshot(
          doc(db, 'profiles', user.uid),
          (snap) => {
            if (!snap.exists()) {
              setDoc(
                doc(db, 'profiles', user.uid),
                {
                  uid: user.uid,
                  displayName,
                  initials,
                  avatarColor,
                  bio: '',
                  ...(user.photoURL ? { photoUrl: user.photoURL } : {}),
                  updatedAt: new Date().toISOString(),
                },
                { merge: true }
              ).catch(onSnapErr);
              return;
            }
            const pd = snap.data() as Partial<UserProfile>;
            if (!pd.photoUrl && user.photoURL) {
              setDoc(
                doc(db, 'profiles', user.uid),
                { photoUrl: user.photoURL, updatedAt: new Date().toISOString() },
                { merge: true }
              ).catch(() => {});
            }
            setState((prev) => ({
              ...prev,
              displayName: pd.displayName || prev.displayName,
              initials: pd.initials || prev.initials,
              avatarColor: pd.avatarColor || prev.avatarColor,
              photoUrl: pd.photoUrl ? pd.photoUrl : user.photoURL || null,
              bio: pd.bio ?? prev.bio,
            }));
          },
          onSnapErr
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'profiles'), limit(100)),
          (snap) => {
            const profiles: UserProfile[] = snap.docs
              .map((d) => {
                const data = d.data() as Partial<UserProfile>;
                return {
                  uid: data.uid || d.id,
                  displayName: data.displayName || 'Scholar',
                  initials: data.initials || 'SC',
                  avatarColor: data.avatarColor || '#6366F1',
                  photoUrl: data.photoUrl || undefined,
                  bio: data.bio || '',
                  updatedAt: data.updatedAt || '',
                };
              })
              .filter((p) => p.uid && p.uid !== user.uid);
            setState((prev) => ({ ...prev, directoryProfiles: profiles }));
          },
          onSnapErr
        )
      );

      // Public rooms + user's own rooms (real-time required for live virtual rooms)
      let publicList: PublicRoom[] = [];
      let hostedList: PublicRoom[] = [];
      // Rooms this user is a member of (e.g. someone else's private room
      // joined via invite link). Without this, members of private rooms only
      // ever had the snapshot they opened with: no live presence, timer,
      // settings or video for them.
      let memberList: PublicRoom[] = [];
      const mergeRooms = () => {
        const byId = new Map<string, PublicRoom>();
        for (const r of [...memberList, ...hostedList, ...publicList]) {
          byId.set(r.id, r);
        }
        const merged = Array.from(byId.values()).sort((a, b) =>
          (b.createdAt || '').localeCompare(a.createdAt || '')
        );
        setState((prev) => ({ ...prev, rooms: merged }));
      };

      unsubs.push(
        onSnapshot(
          query(collection(db, 'rooms'), where('participantUids', 'array-contains', user.uid)),
          (snap) => {
            memberList = snap.docs.map((d) => ({ ...(d.data() as PublicRoom), id: d.id }));
            mergeRooms();
          },
          onSnapErr
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'rooms'), where('access', '==', 'public')),
          (snap) => {
            publicList = snap.docs.map((d) => ({ ...(d.data() as PublicRoom), id: d.id }));
            mergeRooms();
          },
          onSnapErr
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'rooms'), where('hostUid', '==', user.uid)),
          (snap) => {
            hostedList = snap.docs.map((d) => ({ ...(d.data() as PublicRoom), id: d.id }));
            mergeRooms();
          },
          onSnapErr
        )
      );

      unsubs.push(
        onSnapshot(
          doc(db, 'users', user.uid),
          (snap) => {
            const d = snap.data() as
              | { joinedRoomIds?: string[]; favoriteRoomIds?: string[] }
              | undefined;
            setState((prev) => ({
              ...prev,
              joinedRoomIds: Array.isArray(d?.joinedRoomIds) ? d.joinedRoomIds : [],
              favoriteRoomIds: Array.isArray(d?.favoriteRoomIds) ? d.favoriteRoomIds : [],
            }));
          },
          onSnapErr
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'users', user.uid, 'todos'), orderBy('createdAt', 'desc')),
          (snap) => {
            const todos = snap.docs.map((d) => ({ ...(d.data() as TodoItem), id: d.id }));
            setState((prev) => ({ ...prev, todos }));
          },
          onSnapErr
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'users', user.uid, 'goals'), orderBy('createdAt', 'desc')),
          (snap) => {
            const goals = snap.docs.map((d) => ({ ...(d.data() as GoalPlan), id: d.id }));
            setState((prev) => ({ ...prev, goals }));
          },
          onSnapErr
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'users', user.uid, 'sessions'), orderBy('loggedAt', 'desc')),
          (snap) => {
            const sessions = snap.docs.map((d) => ({ ...(d.data() as StudySession), id: d.id }));
            setState((prev) => ({ ...prev, sessions }));
          },
          onSnapErr
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'users', user.uid, 'habits'),
          (snap) => {
            const habits = snap.docs.map((d) => ({ ...(d.data() as Habit), id: d.id }));
            setState((prev) => ({ ...prev, habits }));
          },
          onSnapErr
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'users', user.uid, 'flashcards'), orderBy('createdAt', 'desc')),
          (snap) => {
            const flashcards = snap.docs.map((d) => ({ ...(d.data() as Flashcard), id: d.id }));
            setState((prev) => ({ ...prev, flashcards }));
          },
          onSnapErr
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'users', user.uid, 'mistakes'), orderBy('createdAt', 'desc')),
          (snap) => {
            const mistakes = snap.docs.map((d) => ({ ...(d.data() as MistakeEntry), id: d.id }));
            setState((prev) => ({ ...prev, mistakes }));
          },
          onSnapErr
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'users', user.uid, 'notes'),
          (snap) => {
            const dailyNotes: Record<string, string> = {};
            for (const d of snap.docs) {
              const data = d.data() as { text?: string };
              dailyNotes[d.id] = data.text ?? '';
            }
            setState((prev) => ({ ...prev, dailyNotes }));
          },
          onSnapErr
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'users', user.uid, 'friends'),
          (snap) => {
            const friends: StudyFriend[] = snap.docs.map((d) => {
              const fd = d.data() as {
                friendUid: string;
                displayName: string;
                initials: string;
                avatarColor: string;
                photoUrl?: string;
                bio: string;
              };
              return {
                uid: fd.friendUid || d.id,
                name: fd.displayName || 'Scholar',
                initials: fd.initials || 'SC',
                subtitle: fd.bio || 'Study buddy',
                avatarColor: fd.avatarColor || '#6366F1',
                photoUrl: fd.photoUrl || undefined,
                added: true,
              };
            });
            setState((prev) => ({ ...prev, friends }));
          },
          onSnapErr
        )
      );

      refreshDirectory();
    });

    return () => {
      unsubAuth();
      unsubs.forEach((u) => u());
    };
  }, [refreshDirectory]);

  const enterApp = useCallback(() => {
    setHasEntered(true);
  }, []);

  const showWelcome = useCallback(() => {
    setHasEntered(false);
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const updateProfile = useCallback(
    async (displayName: string, bio?: string) => {
      const uid = state.uid;
      if (!uid || !auth.currentUser) return;
      const trimmed = displayName.trim() || 'Scholar';
      const initials = deriveInitials(trimmed);
      await updateAuthProfile(auth.currentUser, { displayName: trimmed });
      await setDoc(
        doc(db, 'profiles', uid),
        {
          uid,
          displayName: trimmed,
          initials,
          avatarColor: state.avatarColor,
          bio: bio !== undefined ? bio.trim() : state.bio || 'Studying on StudyVerse',
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      setState((prev) => ({
        ...prev,
        displayName: trimmed,
        initials,
        bio: bio !== undefined ? bio.trim() : prev.bio,
      }));
    },
    [state.uid, state.avatarColor, state.bio]
  );

  const updateProfilePhoto = useCallback(
    async (photoUrl: string | null) => {
      const uid = state.uid;
      if (!uid) return;
      const value = photoUrl || '';
      await setDoc(
        doc(db, 'profiles', uid),
        {
          uid,
          photoUrl: value,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      await setDoc(
        doc(db, 'users', uid),
        {
          uid,
          photoUrl: value,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      setState((prev) => ({
        ...prev,
        photoUrl: photoUrl || null,
      }));
    },
    [state.uid]
  );

  const addTodo = useCallback(
    async (title: string, tag: SubjectTag, dateKey: string, timeBlock?: string) => {
      const uid = state.uid;
      const trimmed = title.trim();
      if (!uid || !trimmed) return;
      const ref = doc(collection(db, 'users', uid, 'todos'));
      await setDoc(ref, {
        title: trimmed,
        tag,
        ...(timeBlock?.trim() ? { timeBlock: timeBlock.trim() } : {}),
        dateKey,
        completed: false,
        isCurrent: false,
        subtasks: [],
        createdAt: new Date().toISOString(),
      });
    },
    [state.uid]
  );

  const toggleTodo = useCallback(
    async (id: string) => {
      const uid = state.uid;
      const existing = state.todos.find((t) => t.id === id);
      if (!uid || !existing) return;
      await updateDoc(doc(db, 'users', uid, 'todos', id), {
        completed: !existing.completed,
      });
    },
    [state.uid, state.todos]
  );

  const deleteTodo = useCallback(
    async (id: string) => {
      const uid = state.uid;
      if (!uid) return;
      await deleteDoc(doc(db, 'users', uid, 'todos', id));
    },
    [state.uid]
  );

  const setCurrentTodo = useCallback(
    async (id: string) => {
      const uid = state.uid;
      if (!uid) return;
      const batch = writeBatch(db);
      for (const t of state.todos) {
        const nextVal = t.id === id ? !t.isCurrent : false;
        if (Boolean(t.isCurrent) !== nextVal) {
          batch.update(doc(db, 'users', uid, 'todos', t.id), { isCurrent: nextVal });
        }
      }
      await batch.commit();
    },
    [state.uid, state.todos]
  );

  const addSubtask = useCallback(
    async (todoId: string, title: string) => {
      const uid = state.uid;
      const existing = state.todos.find((t) => t.id === todoId);
      if (!uid || !existing || !title.trim()) return;
      const nextSubtasks = [
        ...existing.subtasks,
        { id: `sub-${Date.now()}`, title: title.trim(), done: false },
      ];
      await updateDoc(doc(db, 'users', uid, 'todos', todoId), { subtasks: nextSubtasks });
    },
    [state.uid, state.todos]
  );

  const toggleSubtask = useCallback(
    async (todoId: string, subtaskId: string) => {
      const uid = state.uid;
      const existing = state.todos.find((t) => t.id === todoId);
      if (!uid || !existing) return;
      const nextSubtasks = existing.subtasks.map((s) =>
        s.id === subtaskId ? { ...s, done: !s.done } : s
      );
      await updateDoc(doc(db, 'users', uid, 'todos', todoId), { subtasks: nextSubtasks });
    },
    [state.uid, state.todos]
  );

  const addGoal = useCallback(
    async (title: string, tag: SubjectTag, targetDate: string, topics: string[]) => {
      const uid = state.uid;
      if (!uid || !title.trim()) return;
      const ref = doc(collection(db, 'users', uid, 'goals'));
      await setDoc(ref, {
        title: title.trim(),
        tag,
        ...(targetDate.trim() ? { targetDate: targetDate.trim() } : {}),
        createdAt: new Date().toISOString(),
        topics: topics
          .map((t) => t.trim())
          .filter(Boolean)
          .map((t, i) => ({ id: `${ref.id}-t-${i}`, title: t, done: false })),
      });
    },
    [state.uid]
  );

  const addGoalFromTemplate = useCallback(
    async (template: SyllabusTemplate) => {
      await addGoal(template.title, template.tag, template.targetDate, template.topics);
    },
    [addGoal]
  );

  const deleteGoal = useCallback(
    async (goalId: string) => {
      const uid = state.uid;
      if (!uid) return;
      await deleteDoc(doc(db, 'users', uid, 'goals', goalId));
    },
    [state.uid]
  );

  const toggleTopic = useCallback(
    async (goalId: string, topicId: string) => {
      const uid = state.uid;
      const goal = state.goals.find((g) => g.id === goalId);
      if (!uid || !goal) return;
      const nextTopics = goal.topics.map((t) =>
        t.id === topicId ? { ...t, done: !t.done } : t
      );
      await updateDoc(doc(db, 'users', uid, 'goals', goalId), { topics: nextTopics });
    },
    [state.uid, state.goals]
  );

  const addTopic = useCallback(
    async (goalId: string, title: string) => {
      const uid = state.uid;
      const goal = state.goals.find((g) => g.id === goalId);
      if (!uid || !goal || !title.trim()) return;
      const nextTopics = [
        ...goal.topics,
        { id: `topic-${Date.now()}`, title: title.trim(), done: false },
      ];
      await updateDoc(doc(db, 'users', uid, 'goals', goalId), { topics: nextTopics });
    },
    [state.uid, state.goals]
  );

  const deleteTopic = useCallback(
    async (goalId: string, topicId: string) => {
      const uid = state.uid;
      const goal = state.goals.find((g) => g.id === goalId);
      if (!uid || !goal) return;
      const nextTopics = goal.topics.filter((t) => t.id !== topicId);
      await updateDoc(doc(db, 'users', uid, 'goals', goalId), { topics: nextTopics });
    },
    [state.uid, state.goals]
  );

  const logStudySession = useCallback(
    async (minutes: number, tag: SubjectTag, note?: string, roomTitle?: string) => {
      const uid = state.uid;
      if (!uid) return;
      const ref = doc(collection(db, 'users', uid, 'sessions'));
      await setDoc(ref, {
        tag,
        minutes: Math.max(1, Math.min(1440, Math.round(minutes))),
        ...(note?.trim() ? { note: note.trim() } : {}),
        ...(roomTitle ? { roomTitle } : {}),
        dateKey: formatDateKey(),
        loggedAt: new Date().toISOString(),
      });
    },
    [state.uid]
  );

  const deleteStudySession = useCallback(
    async (id: string) => {
      const uid = state.uid;
      if (!uid) return;
      await deleteDoc(doc(db, 'users', uid, 'sessions', id));
    },
    [state.uid]
  );

  const addHabit = useCallback(
    async (title: string, tag: SubjectTag) => {
      const uid = state.uid;
      if (!uid || !title.trim()) return;
      const ref = doc(collection(db, 'users', uid, 'habits'));
      await setDoc(ref, {
        title: title.trim(),
        tag,
        completedDates: [],
        createdAt: new Date().toISOString(),
      });
    },
    [state.uid]
  );

  const toggleHabitDate = useCallback(
    async (habitId: string, dateKey: string = formatDateKey()) => {
      const uid = state.uid;
      const habit = state.habits.find((h) => h.id === habitId);
      if (!uid || !habit) return;
      const exists = habit.completedDates.includes(dateKey);
      const nextDates = exists
        ? habit.completedDates.filter((d) => d !== dateKey)
        : [...habit.completedDates, dateKey];
      await updateDoc(doc(db, 'users', uid, 'habits', habitId), { completedDates: nextDates });
    },
    [state.uid, state.habits]
  );

  const deleteHabit = useCallback(
    async (habitId: string) => {
      const uid = state.uid;
      if (!uid) return;
      await deleteDoc(doc(db, 'users', uid, 'habits', habitId));
    },
    [state.uid]
  );

  const setDailyNote = useCallback(
    async (dateKey: string, text: string) => {
      const uid = state.uid;
      if (!uid) return;
      setState((prev) => ({
        ...prev,
        dailyNotes: { ...prev.dailyNotes, [dateKey]: text },
      }));
      await setDoc(doc(db, 'users', uid, 'notes', dateKey), {
        text,
        updatedAt: new Date().toISOString(),
      });
    },
    [state.uid]
  );

  const createRoom = useCallback(
    async (input: {
      title: string;
      description: string;
      music: string;
      workMinutes: number;
      breakMinutes: number;
      modeLabel: string;
      tag: SubjectTag;
      coverKey: RoomCoverKey;
      access: RoomAccess;
    }): Promise<PublicRoom | null> => {
      const uid = state.uid;
      if (!uid) return null;
      const ref = doc(collection(db, 'rooms'));
      const payload = {
        title: input.title.trim() || 'Virtual Study Room',
        description: input.description.trim() || 'Focused study & accountability session.',
        music: input.music || 'Lo-Fi',
        playlistName: 'Endless Sunday Lofi Mix',
        cycle: `${input.workMinutes}/${input.breakMinutes}`,
        workMinutes: input.workMinutes,
        breakMinutes: input.breakMinutes,
        modeLabel: input.modeLabel.trim() || 'Focused Study',
        tag: input.tag,
        coverKey: input.coverKey,
        access: input.access,
        micPermission: 'hosts' as RoomPermission,
        chatPermission: 'everyone' as RoomPermission,
        hostUid: uid,
        hostName: state.displayName,
        participantUids: [] as string[],
        participants: [] as string[],
        createdAt: new Date().toISOString(),
      };
      await setDoc(ref, payload);
      await setDoc(
        doc(db, 'users', uid),
        { uid, joinedRoomIds: arrayUnion(ref.id) },
        { merge: true }
      );
      return { id: ref.id, ...payload };
    },
    [state.uid, state.displayName, state.initials]
  );

  const updateRoom = useCallback(
    async (
      roomId: string,
      patch: Partial<{
        title: string;
        description: string;
        access: RoomAccess;
        micPermission: RoomPermission;
        chatPermission: RoomPermission;
        workMinutes: number;
        breakMinutes: number;
        cycle: string;
        coverKey: RoomCoverKey;
        customBgUrl: string;
        music: string;
        playlistName: string;
        youtubeVideoId: string;
        youtubeTitle: string;
        timerRunning: boolean;
        timerPhase: 'focus' | 'break';
        timerRemainingSec: number;
        timerUpdatedAt: string;
      }>
    ) => {
      await updateDoc(doc(db, 'rooms', roomId), patch);
    },
    []
  );

  const deleteRoom = useCallback(async (roomId: string) => {
    await deleteDoc(doc(db, 'rooms', roomId));
  }, []);

  const joinRoom = useCallback(
    async (roomId: string) => {
      const uid = state.uid;
      if (!uid) return;
      const room = state.rooms.find((r) => r.id === roomId);
      const writes: Promise<unknown>[] = [
        setDoc(
          doc(db, 'users', uid),
          { uid, joinedRoomIds: arrayUnion(roomId) },
          { merge: true }
        ),
      ];
      if (!(room?.access === 'locked' && room.hostUid !== uid) && (!room || !room.participantUids.includes(uid))) {
        writes.push(
          updateDoc(doc(db, 'rooms', roomId), {
            participantUids: arrayUnion(uid),
            participants: arrayUnion(state.initials),
          }).catch(() => {})
        );
      }
      await Promise.all(writes);
    },
    [state.uid, state.rooms, state.initials]
  );

  const leaveRoomPresence = useCallback(
    async (roomId: string) => {
      const uid = state.uid;
      if (!uid) return;
      await updateDoc(doc(db, 'rooms', roomId), {
        participantUids: arrayRemove(uid),
        participants: arrayRemove(state.initials),
        [`presence.${uid}`]: deleteField(),
      }).catch(() => {});
    },
    [state.uid, state.initials]
  );

  // Liveness heartbeat. Online status is derived from how recent lastSeen is
  // (src/lib/presence.ts), so a missed leave write can no longer leave a ghost.
  const heartbeatRoomPresence = useCallback(
    async (roomId: string, media?: PresenceMediaState) => {
      const uid = state.uid;
      if (!uid) return;
      await updateDoc(doc(db, 'rooms', roomId), {
        [`presence.${uid}`]: {
          initials: (state.initials || '?').slice(0, 4),
          name: (state.displayName || 'Scholar').slice(0, 60),
          lastSeen: serverTimestamp(),
          ...(media
            ? {
                session: media.session.slice(0, 64),
                cam: media.cam,
                mic: media.mic,
                screen: media.screen,
              }
            : {}),
        },
      }).catch(() => {});
    },
    [state.uid, state.initials, state.displayName]
  );

  const toggleFavoriteRoom = useCallback(
    async (roomId: string) => {
      const uid = state.uid;
      if (!uid) return;
      const isFav = state.favoriteRoomIds.includes(roomId);
      await setDoc(
        doc(db, 'users', uid),
        {
          uid,
          favoriteRoomIds: isFav ? arrayRemove(roomId) : arrayUnion(roomId),
        },
        { merge: true }
      );
    },
    [state.uid, state.favoriteRoomIds]
  );

  const subscribeRoomMessages = useCallback(
    (roomId: string, onMessages: (msgs: RoomChatMessage[]) => void) => {
      const q = query(
        collection(db, 'rooms', roomId, 'messages'),
        orderBy('createdAt', 'asc'),
        limit(100)
      );
      return onSnapshot(q, (snap) => {
        const msgs = snap.docs.map((d) => ({ ...(d.data() as RoomChatMessage), id: d.id }));
        onMessages(msgs);
      });
    },
    []
  );

  const sendRoomMessage = useCallback(
    async (roomId: string, text: string, isSystem = false) => {
      const uid = state.uid;
      const trimmed = text.trim();
      if (!uid || !trimmed) return;
      const ref = doc(collection(db, 'rooms', roomId, 'messages'));
      await setDoc(ref, {
        authorUid: uid,
        authorName: state.displayName,
        text: trimmed.slice(0, 500),
        isSystem,
        createdAt: new Date().toISOString(),
      });
    },
    [state.uid, state.displayName]
  );

  const addFriendProfile = useCallback(
    async (profile: UserProfile) => {
      const uid = state.uid;
      if (!uid || profile.uid === uid) return;
      await setDoc(doc(db, 'users', uid, 'friends', profile.uid), {
        friendUid: profile.uid,
        displayName: profile.displayName,
        initials: profile.initials,
        avatarColor: profile.avatarColor,
        photoUrl: profile.photoUrl || '',
        bio: profile.bio || 'StudyVerse scholar',
        addedAt: new Date().toISOString(),
      });
    },
    [state.uid]
  );

  const removeFriend = useCallback(
    async (friendUid: string) => {
      const uid = state.uid;
      if (!uid) return;
      await deleteDoc(doc(db, 'users', uid, 'friends', friendUid));
    },
    [state.uid]
  );

  const addFlashcard = useCallback(
    async (front: string, back: string, tag: SubjectTag) => {
      const uid = state.uid;
      if (!uid || !front.trim() || !back.trim()) return;
      const ref = doc(collection(db, 'users', uid, 'flashcards'));
      await setDoc(ref, {
        front: front.trim(),
        back: back.trim(),
        tag,
        intervalDays: 0,
        nextReviewKey: formatDateKey(),
        reviews: 0,
        createdAt: new Date().toISOString(),
      });
    },
    [state.uid]
  );

  const addFlashcardPack = useCallback(
    async (tag: SubjectTag, cards: { front: string; back: string }[]) => {
      const uid = state.uid;
      if (!uid) return;
      const batch = writeBatch(db);
      const now = new Date().toISOString();
      const today = formatDateKey();
      cards.forEach((c) => {
        const ref = doc(collection(db, 'users', uid, 'flashcards'));
        batch.set(ref, {
          front: c.front,
          back: c.back,
          tag,
          intervalDays: 0,
          nextReviewKey: today,
          reviews: 0,
          createdAt: now,
        });
      });
      await batch.commit();
    },
    [state.uid]
  );

  const reviewFlashcard = useCallback(
    async (id: string, rating: 'again' | 'good' | 'easy') => {
      const uid = state.uid;
      const card = state.flashcards.find((c) => c.id === id);
      if (!uid || !card) return;
      let nextInterval = 1;
      if (rating === 'again') nextInterval = 0;
      else if (rating === 'good') nextInterval = card.intervalDays === 0 ? 1 : Math.round(card.intervalDays * 2);
      else nextInterval = card.intervalDays === 0 ? 3 : Math.round(card.intervalDays * 3);

      await updateDoc(doc(db, 'users', uid, 'flashcards', id), {
        intervalDays: nextInterval,
        nextReviewKey: getOffsetDateKey(nextInterval),
        reviews: card.reviews + 1,
      });
    },
    [state.uid, state.flashcards]
  );

  const deleteFlashcard = useCallback(
    async (id: string) => {
      const uid = state.uid;
      if (!uid) return;
      await deleteDoc(doc(db, 'users', uid, 'flashcards', id));
    },
    [state.uid]
  );

  const addMistake = useCallback(
    async (problem: string, tag: SubjectTag, cause: string, takeaway: string) => {
      const uid = state.uid;
      if (!uid || !problem.trim()) return;
      const ref = doc(collection(db, 'users', uid, 'mistakes'));
      await setDoc(ref, {
        problem: problem.trim(),
        tag,
        cause: cause.trim() || 'Review needed',
        takeaway: takeaway.trim() || 'Re-solve cleanly',
        resolved: false,
        createdAt: new Date().toISOString(),
      });
    },
    [state.uid]
  );

  const toggleMistakeResolved = useCallback(
    async (id: string) => {
      const uid = state.uid;
      const existing = state.mistakes.find((m) => m.id === id);
      if (!uid || !existing) return;
      await updateDoc(doc(db, 'users', uid, 'mistakes', id), {
        resolved: !existing.resolved,
      });
    },
    [state.uid, state.mistakes]
  );

  const deleteMistake = useCallback(
    async (id: string) => {
      const uid = state.uid;
      if (!uid) return;
      await deleteDoc(doc(db, 'users', uid, 'mistakes', id));
    },
    [state.uid]
  );

  const importStateJson = useCallback(
    async (rawJson: string): Promise<boolean> => {
      const uid = state.uid;
      if (!uid) return false;
      try {
        const parsed = JSON.parse(rawJson) as Partial<AppState>;
        if (!parsed || typeof parsed !== 'object') return false;
        const batch = writeBatch(db);
        (parsed.todos || []).forEach(({ id, ...todoData }) => {
          const ref = doc(db, 'users', uid, 'todos', id);
          batch.set(ref, todoData);
        });
        (parsed.goals || []).forEach(({ id, ...goalData }) => {
          const ref = doc(db, 'users', uid, 'goals', id);
          batch.set(ref, goalData);
        });
        (parsed.habits || []).forEach(({ id, ...habitData }) => {
          const ref = doc(db, 'users', uid, 'habits', id);
          batch.set(ref, habitData);
        });
        await batch.commit();
        return true;
      } catch {
        return false;
      }
    },
    [state.uid]
  );

  const clearAllData = useCallback(async () => {
    const uid = state.uid;
    if (!uid) return;
    const subcols = ['todos', 'goals', 'sessions', 'habits', 'flashcards', 'mistakes', 'notes', 'friends'];
    for (const sub of subcols) {
      const snap = await getDocs(collection(db, 'users', uid, sub));
      if (!snap.empty) {
        const batch = writeBatch(db);
        snap.docs.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
    }
    await setDoc(doc(db, 'users', uid), { joinedRoomIds: [], favoriteRoomIds: [] }, { merge: true });
  }, [state.uid]);

  const todayMinutes = useMemo(() => {
    return state.sessions
      .filter((s) => s.dateKey === todayKey)
      .reduce((sum, s) => sum + s.minutes, 0);
  }, [state.sessions, todayKey]);

  const monthHours = useMemo(() => {
    const monthPrefix = todayKey.slice(0, 7);
    const totalMins = state.sessions
      .filter((s) => s.dateKey.startsWith(monthPrefix))
      .reduce((sum, s) => sum + s.minutes, 0);
    return (totalMins / 60).toFixed(1);
  }, [state.sessions, todayKey]);

  const activityByDate = useMemo(() => {
    const map: Record<string, number> = {};
    const bump = (key: string, amount = 1) => {
      map[key] = (map[key] || 0) + amount;
    };
    for (const todo of state.todos) {
      if (todo.completed) bump(todo.dateKey, 1);
    }
    for (const habit of state.habits) {
      for (const dt of habit.completedDates) bump(dt, 1);
    }
    for (const s of state.sessions) {
      bump(s.dateKey, Math.max(1, Math.round(s.minutes / 30)));
    }
    return map;
  }, [state.todos, state.habits, state.sessions]);

  const activeStreakDays = useMemo(() => {
    const today = formatDateKey();
    const yesterday = getOffsetDateKey(-1);
    let offset =
      (activityByDate[today] || 0) > 0
        ? 0
        : (activityByDate[yesterday] || 0) > 0
          ? -1
          : null;
    if (offset === null) return 0;
    let streak = 0;
    while ((activityByDate[getOffsetDateKey(offset)] || 0) > 0) {
      streak += 1;
      offset -= 1;
    }
    return streak;
  }, [activityByDate]);

  const value: StoreContextValue = {
    state,
    authReady,
    hasEntered,
    firestoreError,
    enterApp,
    showWelcome,
    signOutUser,
    todayKey,
    todayMinutes,
    monthHours,
    activeStreakDays,
    activityByDate,
    updateProfile,
    updateProfilePhoto,
    refreshDirectory,
    addTodo,
    toggleTodo,
    deleteTodo,
    setCurrentTodo,
    addSubtask,
    toggleSubtask,
    addGoal,
    addGoalFromTemplate,
    deleteGoal,
    toggleTopic,
    addTopic,
    deleteTopic,
    logStudySession,
    deleteStudySession,
    addHabit,
    toggleHabitDate,
    deleteHabit,
    setDailyNote,
    createRoom,
    updateRoom,
    deleteRoom,
    joinRoom,
    leaveRoomPresence,
    heartbeatRoomPresence,
    toggleFavoriteRoom,
    subscribeRoomMessages,
    sendRoomMessage,
    addFriendProfile,
    removeFriend,
    addFlashcard,
    addFlashcardPack,
    reviewFlashcard,
    deleteFlashcard,
    addMistake,
    toggleMistakeResolved,
    deleteMistake,
    importStateJson,
    clearAllData,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
