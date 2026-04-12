import { doc, setDoc, updateDoc, increment, collection, Firestore } from 'firebase/firestore';

export interface UserNotification {
  id: string;
  type: 'friend_request' | 'room_invite' | 'achievement' | 'mention' | 'system';
  title: string;
  message: string;
  fromUserId?: string;
  fromUserName?: string;
  fromUserPhoto?: string;
  roomId?: string;
  roomName?: string;
  data?: Record<string, unknown>;
  read: boolean;
  createdAt: unknown;
}

export async function createNotification(
  db: Firestore,
  userId: string,
  notification: Omit<UserNotification, 'id' | 'read' | 'createdAt'>
): Promise<void> {
  const notifRef = doc(collection(db, `users/${userId}/notifications`));
  await setDoc(notifRef, {
    ...notification,
    read: false,
    createdAt: new Date()
  });
  
  await updateDoc(doc(db, 'users', userId), {
    unreadNotifications: increment(1)
  });
}

export async function markNotificationRead(
  db: Firestore,
  userId: string,
  notificationId: string
): Promise<void> {
  await updateDoc(doc(db, `users/${userId}/notifications`, notificationId), {
    read: true
  });
  
  await updateDoc(doc(db, 'users', userId), {
    unreadNotifications: increment(-1)
  });
}

export async function sendAchievementNotification(
  db: Firestore,
  userId: string,
  achievementTitle: string,
  achievementMessage: string
): Promise<void> {
  await createNotification(db, userId, {
    type: 'achievement',
    title: `Achievement Unlocked: ${achievementTitle}`,
    message: achievementMessage
  });
}