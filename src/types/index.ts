// User types
export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  focusTimeThisMonth: number;
  studyStreak: number;
  totalRoomsJoined: number;
  totalTasksCompleted: number;
  totalFocusTime: number;
  longestSession: number;
  role: "user" | "admin";
  onboarded: boolean;
  studyGoals: string[];
  bio: string;
  createdAt: string;
  stats?: {
    tasksCompleted: number;
    totalSessions: number;
  };
  favorites?: string[];
}

// Room types
export interface Room {
  id: string;
  title: string;
  description?: string;
  ownerId: string;
  creatorId: string;
  ownerName: string;
  ownerPhoto: string;
  type: "public" | "private" | "locked";
  category: string;
  capacity: number;
  currentParticipants: number;
  participants: string[];
  favoritedBy?: string[];
  imageUrl?: string;
  accentColor?: string;
  currentScenery?: string;
  currentSceneryName?: string;
  isCustom?: boolean;
  groupTimerTarget?: any; // Firestore Timestamp
  groupTimerIsRunning?: boolean;
  groupTimerPausedSeconds?: number;
  lastActivity?: any; // Firestore Timestamp
  createdAt?: any; // Firestore Timestamp
}

// Study Session types
export interface StudySession {
  id: string;
  date: any; // Firestore Timestamp
  minutes: number;
  roomTitle?: string;
  roomId?: string;
}

// Friendship types
export interface Friendship {
  id: string;
  users: string[];
  status: "pending" | "accepted" | "blocked";
  createdAt: any; // Firestore Timestamp
}

// Activity types
export interface Activity {
  id: string;
  user: {
    name: string;
    avatar?: string | null;
  };
  type: "joined" | "completed" | "streak" | "created";
  target: string;
  timestamp: string;
}

// Task types
export interface Task {
  id: string;
  userId: string;
  text: string;
  completed: boolean;
  reminderAt?: any; // Firestore Timestamp
  createdAt?: any; // Firestore Timestamp
}

// Notification types
export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: "reminder" | "info" | "success" | "warning";
  read?: boolean;
  createdAt?: any; // Firestore Timestamp
}

// Chat Message types
export interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  userPhoto?: string;
  message: string;
  createdAt: any; // Firestore Timestamp
}

// Timer types
export interface TimerState {
  isRunning: boolean;
  timeLeft: number;
  mode: "group" | "personal";
  focusMinutes: number;
  breakMinutes: number;
  isBreak: boolean;
}

// Achievement types
export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  target: number;
  current: number;
  completed: boolean;
  unlockedAt?: string;
}

// Heatmap data types
export interface HeatmapData {
  date: string;
  minutes: number;
}

// Participant types for video calls
export interface Participant {
  uid: string;
  displayName: string;
  photoURL: string;
  peerId?: string;
  isMicOn: boolean;
  isVideoOn: boolean;
  stream?: MediaStream;
}

// Room creation form types
export interface RoomFormData {
  title: string;
  description: string;
  category: string;
  type: "public" | "private" | "locked";
  password?: string;
  capacity: number;
}

// Sidebar tab types
export interface SidebarTab {
  id: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

// Performance stats types
export interface StudyStats {
  totalFocusTime: number;
  totalSessions: number;
  averageSessionLength: number;
  longestSession: number;
  currentStreak: number;
  longestStreak: number;
  totalTasksCompleted: number;
  totalRoomsJoined: number;
  weeklyActivity: {
    day: string;
    minutes: number;
  }[];
}
