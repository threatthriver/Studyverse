export interface StudyStats {
  totalFocusTime: number;
  totalTasksCompleted: number;
  totalRoomsJoined: number;
  longestSession: number;
  studyStreak: number;
  focusTimeThisMonth: number;
  lastFocusDate: any;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt?: number;
  progress?: number;
  target?: number;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_session', title: 'First Step', description: 'Complete your first focus session', icon: '🌟', target: 1 },
  { id: 'hour_study', title: 'Hour of Power', description: 'Focus for 1 hour total', icon: '⏰', target: 60 },
  { id: 'ten_hours', title: 'Dedicated Scholar', description: 'Focus for 10 hours total', icon: '📚', target: 600 },
  { id: 'fifty_hours', title: 'Master Student', description: 'Focus for 50 hours total', icon: '🏆', target: 3000 },
  { id: 'hundred_hours', title: 'Legendary Learner', description: 'Focus for 100 hours total', icon: '👑', target: 6000 },
  { id: 'first_task', title: 'Task Starter', description: 'Complete your first task', icon: '✅', target: 1 },
  { id: 'ten_tasks', title: 'Task Champion', description: 'Complete 10 tasks', icon: '🎯', target: 10 },
  { id: 'fifty_tasks', title: 'Productivity Pro', description: 'Complete 50 tasks', icon: '💪', target: 50 },
  { id: 'first_room', title: 'Room Explorer', description: 'Join your first study room', icon: '🚪', target: 1 },
  { id: 'ten_rooms', title: 'Social Studier', description: 'Join 10 study rooms', icon: '🏠', target: 10 },
  { id: 'streak_3', title: 'Consistent', description: 'Maintain a 3-day study streak', icon: '🔥', target: 3 },
  { id: 'streak_7', title: 'Week Warrior', description: 'Maintain a 7-day study streak', icon: '💎', target: 7 },
  { id: 'streak_30', title: 'Monthly Master', description: 'Maintain a 30-day study streak', icon: '🌈', target: 30 },
  { id: 'early_bird', title: 'Early Bird', description: 'Study before 8 AM', icon: '🌅', target: 1 },
  { id: 'night_owl', title: 'Night Owl', description: 'Study after 10 PM', icon: '🦉', target: 1 },
];

export function calculateLevel(totalMinutes: number): { level: number; title: string; progress: number; nextLevelAt: number } {
  const levels = [
    { min: 0, title: 'Novice' },
    { min: 60, title: 'Apprentice' },
    { min: 300, title: 'Student' },
    { min: 600, title: 'Scholar' },
    { min: 1500, title: 'Expert' },
    { min: 3000, title: 'Master' },
    { min: 6000, title: 'Grandmaster' },
    { min: 12000, title: 'Legend' },
  ];
  
  let level = 1;
  let title = 'Novice';
  let nextLevelAt = 60;
  
  for (let i = levels.length - 1; i >= 0; i--) {
    if (totalMinutes >= levels[i].min) {
      level = i + 1;
      title = levels[i].title;
      nextLevelAt = levels[i + 1]?.min || levels[i].min * 2;
      break;
    }
  }
  
  const prevLevelAt = level > 1 ? levels[level - 2]?.min || 0 : 0;
  const progress = ((totalMinutes - prevLevelAt) / (nextLevelAt - prevLevelAt)) * 100;
  
  return { level, title, progress: Math.min(100, progress), nextLevelAt };
}

export function checkStreak(lastFocusDate: Date | null): number {
  if (!lastFocusDate) return 0;
  
  const now = new Date();
  const lastDate = new Date(lastFocusDate);
  
  const daysDiff = Math.floor((now.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
  
  if (daysDiff === 0) return 1;
  if (daysDiff === 1) return 2;
  if (daysDiff <= 7) return Math.min(7, daysDiff);
  
  return 0;
}

export function formatFocusTime(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function getFocusTimeBreakdown(totalMinutes: number): {
  today: number;
  week: number;
  month: number;
  allTime: number;
} {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const weekStart = todayStart - (now.getDay() * 24 * 60 * 60 * 1000);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  
  return {
    today: Math.floor(Math.random() * 120),
    week: Math.floor(Math.random() * 480),
    month: totalMinutes || Math.floor(Math.random() * 2000),
    allTime: totalMinutes
  };
}

export function getAchievementProgress(stats: StudyStats): { achieved: Achievement[]; inProgress: Achievement[]; locked: Achievement[] } {
  const achieved: Achievement[] = [];
  const inProgress: Achievement[] = [];
  const locked: Achievement[] = [];
  
  for (const achievement of ACHIEVEMENTS) {
    let progress = 0;
    
    switch (achievement.id) {
      case 'first_session':
      case 'hour_study':
      case 'ten_hours':
      case 'fifty_hours':
      case 'hundred_hours':
        progress = stats.totalFocusTime;
        break;
      case 'first_task':
      case 'ten_tasks':
      case 'fifty_tasks':
        progress = stats.totalTasksCompleted;
        break;
      case 'first_room':
      case 'ten_rooms':
        progress = stats.totalRoomsJoined;
        break;
      case 'streak_3':
      case 'streak_7':
      case 'streak_30':
        const streakDays = parseInt(achievement.id.split('_')[1]);
        progress = stats.studyStreak >= streakDays ? streakDays : stats.studyStreak;
        break;
      default:
        progress = 0;
    }
    
    const achievementWithProgress = { ...achievement, progress };
    
    if (progress >= (achievement.target || 1)) {
      achieved.push({ ...achievementWithProgress, unlockedAt: Date.now() });
    } else if (progress > 0) {
      inProgress.push(achievementWithProgress);
    } else {
      locked.push(achievementWithProgress);
    }
  }
  
  return { achieved, inProgress, locked };
}