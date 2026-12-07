export type SubjectTag = 'icpc' | 'mit' | 'math' | 'school' | 'health';
export type RoomCoverKey = 'mountain' | 'lofi' | 'library' | 'garden' | 'cave';
export type RoomAccess = 'public' | 'private' | 'locked';
export type RoomPermission = 'hosts' | 'everyone';
export type NavTab = 'home' | 'public' | 'planner' | 'lab' | 'stats';

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface TodoItem {
  id: string;
  title: string;
  tag: SubjectTag;
  timeBlock?: string;
  dateKey: string;
  completed: boolean;
  isCurrent?: boolean;
  subtasks: Subtask[];
  createdAt: string;
}

export interface SyllabusTopic {
  id: string;
  title: string;
  done: boolean;
}

export interface GoalPlan {
  id: string;
  title: string;
  tag: SubjectTag;
  targetDate?: string;
  topics: SyllabusTopic[];
  createdAt: string;
}

export interface StudySession {
  id: string;
  tag: SubjectTag;
  minutes: number;
  note?: string;
  roomTitle?: string;
  dateKey: string;
  loggedAt: string;
}

export interface Habit {
  id: string;
  title: string;
  tag: SubjectTag;
  completedDates: string[];
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  initials: string;
  avatarColor: string;
  photoUrl?: string;
  bio: string;
  updatedAt: string;
}

export interface RoomPresenceEntry {
  initials: string;
  name: string;
  /** Firestore Timestamp; null while a local write is still pending. */
  lastSeen: { toMillis: () => number } | null;
  /** Media session id for WebRTC (changes on every room entry / reload). */
  session?: string;
  cam?: boolean;
  mic?: boolean;
  screen?: boolean;
}

export interface PresenceMediaState {
  session: string;
  cam: boolean;
  mic: boolean;
  screen: boolean;
}

export interface PublicRoom {
  id: string;
  title: string;
  description: string;
  music: string;
  playlistName: string;
  cycle: string;
  workMinutes: number;
  breakMinutes: number;
  modeLabel: string;
  tag: SubjectTag;
  coverKey: RoomCoverKey;
  access: RoomAccess;
  micPermission: RoomPermission;
  chatPermission: RoomPermission;
  hostUid: string;
  hostName: string;
  participantUids: string[];
  participants: string[];
  /** Live heartbeat per member; see src/lib/presence.ts. */
  presence?: Record<string, RoomPresenceEntry>;
  highlighted?: boolean;
  customBgUrl?: string;
  youtubeVideoId?: string;
  youtubeTitle?: string;
  timerRunning?: boolean;
  timerPhase?: 'focus' | 'break';
  timerRemainingSec?: number;
  timerUpdatedAt?: string;
  createdAt: string;
}

export interface StudyFriend {
  uid: string;
  name: string;
  initials: string;
  subtitle: string;
  avatarColor: string;
  photoUrl?: string;
  added: boolean;
}

export interface PlaylistOption {
  id: string;
  category: string;
  title: string;
  subtitle: string;
  coverKey: RoomCoverKey;
  freqHz: number;
  youtubeVideoId?: string;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  tag: SubjectTag;
  intervalDays: number;
  nextReviewKey: string; // YYYY-MM-DD
  reviews: number;
  createdAt: string;
}

export interface MistakeEntry {
  id: string;
  problem: string;
  tag: SubjectTag;
  cause: string;
  takeaway: string;
  resolved: boolean;
  createdAt: string;
}

export interface AppState {
  uid: string | null;
  email: string | null;
  displayName: string;
  initials: string;
  avatarColor: string;
  photoUrl: string | null;
  bio: string;
  todos: TodoItem[];
  goals: GoalPlan[];
  sessions: StudySession[];
  habits: Habit[];
  dailyNotes: Record<string, string>;
  rooms: PublicRoom[];
  directoryProfiles: UserProfile[];
  friends: StudyFriend[];
  joinedRoomIds: string[];
  favoriteRoomIds: string[];
  flashcards: Flashcard[];
  mistakes: MistakeEntry[];
}
