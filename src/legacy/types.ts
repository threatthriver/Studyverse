export interface UserStats {
  focusTimeWeek: number;
  streak: number;
  totalRoomsJoined: number;
  tasksCompleted: number;
}

export interface UserProfile {
  uid: string;
  displayName: string | null;
  photoURL: string | null;
  email: string | null;
  stats?: UserStats;
  role?: 'admin' | 'user';
}

export interface Room {
  id: string;
  name: string;
  description: string;
  creatorId: string;
  isPublic: boolean;
  participants: string[];
  mode: 'Custom' | 'Classical' | 'Focused';
  maxParticipants: number;
  currentTimer: number;
  isTimerRunning: boolean;
  backgroundUrl: string;
  roomColor?: string;
  createdAt: any;
}

export interface Message {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: any;
}

export interface Task {
  id: string;
  roomId: string;
  userId: string;
  text: string;
  completed: boolean;
  createdAt: any;
}

export interface StudySession {
  id: string;
  userId: string;
  duration: number;
  date: string; // YYYY-MM-DD
}
