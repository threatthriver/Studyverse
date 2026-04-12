import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Loader2, Timer, X, Flame, Eye, EyeOff, ChevronDown, Bot, Sparkles, Trophy, Music, Palette, Image as SceneryIcon, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { User } from "firebase/auth";
import { doc, onSnapshot, collection, query, addDoc, updateDoc, serverTimestamp, orderBy, increment, getDoc, setDoc, where, deleteDoc, arrayUnion, arrayRemove } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "@/lib/firebase";
import Chat from "./Chat";
import { Peer } from "peerjs";

// Sub-components
import { VideoTile } from "./Room/VideoComponents";
import { Sidebar } from "./Room/Sidebar";
import { TopBar } from "./Room/TopBar";
import { BottomBar } from "./Room/BottomBar";
import { TimerWidget } from "./Room/TimerWidget";
import { TasksWidget } from "./Room/TasksWidget";
import { CosmoChat } from "./Room/CosmoChat";
import { ColorCustomizer, ScenerySelector } from "./Room/CustomizationPopovers";
import { ExitPopover, AudioSelector } from "./Room/RoomOverlays";
import { JoinRoomOverlay } from "./Room/JoinRoomOverlay";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface RoomViewProps {
  user: User;
  roomId: string;
  onBack: () => void;
  onJoinRoom?: (roomId: string) => void;
}

interface RoomData {
  id: string;
  title: string;
  description?: string;
  type?: 'public' | 'private' | 'locked';
  ownerId: string;
  ownerName: string;
  ownerPhoto: string;
  participants?: string[];
  accentColor?: string;
  currentScenery?: string;
  currentSceneryName?: string;
  category?: string;
  imageUrl?: string;
  groupTimerTarget?: { toDate: () => Date }; // Firestore Timestamp
  groupTimerIsRunning?: boolean;
  groupTimerPausedSeconds?: number;
  // Global persistent timer fields
  globalTimerStartedAt?: { toDate: () => Date } | number; // Firestore Timestamp or number
  globalTimerDuration?: number; // Duration in seconds (e.g., 50*60 for 50 minutes)
}

interface Task {
  id: string;
  userId: string;
  text: string;
  completed: boolean;
  reminderAt?: { toDate: () => Date } | Date; // Firestore Timestamp or Date
}

interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'reminder' | 'info';
}

interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  peerId?: string;
  isMicOn?: boolean;
  isVideoOn?: boolean;
  joinedAt?: {
    toMillis: () => number;
  };
}

export default function RoomView({ user, roomId, onBack, onJoinRoom }: RoomViewProps) {
  const [room, setRoom] = useState<RoomData | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [friends, setFriends] = useState<UserProfile[]>([]);
  const [participants, setParticipants] = useState<UserProfile[]>([]);
  const [newTask, setNewTask] = useState("");
  const [newTaskReminder, setNewTaskReminder] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [timerRunning, setTimerRunning] = useState(true);
  const [timeLeft, setTimeLeft] = useState(100 * 60);
  const [isMicOn, setIsMicOn] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [timerMode, setTimerMode] = useState<'group' | 'personal'>('group');
  const [focusMinutes, setFocusMinutes] = useState(50);
  const [breakMinutes, setBreakMinutes] = useState(10);
  const [personalTimeLeft, setPersonalTimeLeft] = useState(50 * 60);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const [showStreakAlert, setShowStreakAlert] = useState(false);
  const [collapsedWidgets, setCollapsedWidgets] = useState({
    timer: false,
    tasks: false,
    chat: false
  });
  const [viewMode, setViewMode] = useState<'background' | 'tiles'>('background');
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  const [presence, setPresence] = useState<Record<string, UserProfile>>({});
  const [settingsName, setSettingsName] = useState("");
  const [settingsDesc, setSettingsDesc] = useState("");
  const [settingsType, setSettingsType] = useState<'public' | 'private' | 'locked'>('public');
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  const [roomVolume, setRoomVolume] = useState(50);
  const [accentColor, setAccentColor] = useState("#4834d4");
  const [hasJoinedRoom, setHasJoinedRoom] = useState(false);
  const [currentScenery, setCurrentScenery] = useState("https://www.youtube.com/watch?v=CHFif_y2TyM");
  const [currentSceneryName, setCurrentSceneryName] = useState("Royal Library | Rain & Thunder");
  const [isMobileData, setIsMobileData] = useState(false);
  const [showMobileDataWarning, setShowMobileDataWarning] = useState(true);
  const [popovers, setPopovers] = useState({
    scenery: false,
    colors: false,
    audio: false,
    cosmo: false,
    exit: false,
    settings: false
  });

  // Gamification: EXP Popups
  const [expPopups, setExpPopups] = useState<{ id: number; x: number; y: number; val: number }[]>([]);
  
  const peerRef = useRef<Peer | null>(null);
  const focusTimeRef = useRef(0);
  const dailyFocusRef = useRef(0);
  const streakUpdatedTodayRef = useRef(false);
  const hasJoinedRef = useRef(false);
  const presenceRef_current = useRef<Record<string, UserProfile>>({}); // Ref for robust signaling
  
  // Global timer state - synced with Firestore
  const [globalTimerStartedAt, setGlobalTimerStartedAt] = useState<number | null>(null);
  const [globalTimerDuration, setGlobalTimerDuration] = useState<number>(50 * 60); // Default 50 minutes


  const getYouTubeID = (url: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  const isYouTube = currentScenery.includes("youtube.com") || currentScenery.includes("youtu.be");

  const leaveRoom = useCallback(async () => {
    if (!hasJoinedRef.current) return;
    const roomRef = doc(db, "rooms", roomId);
    hasJoinedRef.current = false; // Prevent double execution
    await updateDoc(roomRef, {
      participants: arrayRemove(user.uid),
      currentParticipants: increment(-1),
      lastActivity: serverTimestamp()
    }).catch(err => console.error("Error leaving room:", err));
  }, [roomId, user.uid]);

  const completionMilestone = useMemo(() => {
    if (tasks.length === 0) return null;
    const completedCount = tasks.filter(t => t.completed).length;
    const percent = Math.round((completedCount / tasks.length) * 100);
    if (percent === 0) return null;
    
    // Find a user who has tasks (prefer others over current user for social feel)
    const userIdsWithTasks = [...new Set(tasks.map(t => t.userId))];
    const targetUserId = userIdsWithTasks.find(id => id !== user.uid) || user.uid;
    const targetUser = presence[targetUserId];
    const targetUserName = targetUser?.displayName?.split(' ')[0] || "Someone";
    
    return { name: targetUserName, percent };
  }, [tasks, presence, user.uid]);

  const triggerAchievement = (title: string, message: string) => {
    const id = `achievement-${Date.now()}`;
    setNotifications(prev => [...prev, {
      id,
      title: `Achievement: ${title}`,
      message,
      type: 'info'
    }]);
  };

  useEffect(() => {
    if (tasks.filter(t => t.completed).length === 10) {
      triggerAchievement("Gold Taskmaster", "You completed 10 tasks");
    }
  }, [tasks]);

  useEffect(() => {
    let currentStream: MediaStream | null = null;
    let peer: Peer | null = null;

    async function initMediaAndPeer() {
      try {
        // Create initial placeholder tracks for early stream binding
        const canvas = document.createElement('canvas');
        canvas.width = 640;
        canvas.height = 480;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#111827';
          ctx.fillRect(0, 0, 640, 480);
        }
        const canvasStream = canvas.captureStream();
        const emptyVideoTrack = canvasStream.getVideoTracks()[0];
        emptyVideoTrack.enabled = false;

        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        const audioCtx = new AudioContext();
        const dest = audioCtx.createMediaStreamDestination();
        const emptyAudioTrack = dest.stream.getAudioTracks()[0] || (await navigator.mediaDevices.getUserMedia({ audio: true }).then(s => s.getAudioTracks()[0]).catch(() => null));
        
        if (emptyAudioTrack) emptyAudioTrack.enabled = false;

        const mediaStream = new MediaStream([emptyVideoTrack]);
        if (emptyAudioTrack) mediaStream.addTrack(emptyAudioTrack);
        
        currentStream = mediaStream;
        setStream(mediaStream);

        // PeerJS Setup
        peer = new Peer({
          config: {
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:stun1.l.google.com:19302' },
            ]
          }
        });
        peerRef.current = peer;

        peer.on('open', (id) => {
          const presenceRef = doc(db, "rooms", roomId, "presence", user.uid);
          setDoc(presenceRef, {
            uid: user.uid,
            displayName: user.displayName || "Anonymous",
            photoURL: user.photoURL || "",
            peerId: id,
            isMicOn: false, // Init as off
            isVideoOn: false, // Init as off
            lastSeen: serverTimestamp(),
            joinedAt: serverTimestamp()
          }).catch(err => handleFirestoreError(err, OperationType.UPDATE, `rooms/${roomId}/presence/${user.uid}`));
        });

        peer.on('call', (call) => {
          console.log("Receiving call from peer:", call.peer);
          call.answer(mediaStream);
          call.on('stream', (remoteStream) => {
            console.log("Received remote stream for:", call.peer);
            setRemoteStreams(prev => ({ ...prev, [call.peer]: remoteStream }));
          });
          
          call.on('error', (err) => console.error("Call error:", err));
          call.on('close', () => {
            setRemoteStreams(prev => {
              const next = { ...prev };
              delete next[call.peer];
              return next;
            });
          });
        });

      } catch (err) {
        console.error("Error accessing media devices during init:", err);
      }
    }
    
    initMediaAndPeer();

    return () => {
      if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
      }
      if (peer) {
        peer.destroy();
      }
      deleteDoc(doc(db, "rooms", roomId, "presence", user.uid)).catch(console.error);
    };
  }, [roomId, user.uid, user.displayName, user.photoURL]);

  useEffect(() => {
    if (!peerRef.current || !stream) return;

    const presenceCollectionRef = collection(db, "rooms", roomId, "presence");
    const unsubscribe = onSnapshot(presenceCollectionRef, (snapshot) => {
      const newPresence: Record<string, UserProfile> = {};
      const currentPeerIds = new Set<string>();
      const now = Date.now();
      const STALE_TIMEOUT_MS = 60000; // 60 seconds timeout for stale presence

      snapshot.forEach((doc) => {
        const data = doc.data() as UserProfile;
        
        // Filter out stale presence entries (older than 60 seconds without update)
        const lastActivity = data.joinedAt?.toMillis() || 0;
        const isStale = now - lastActivity > STALE_TIMEOUT_MS;
        
        if (isStale) {
          console.log("Filtering stale presence for:", doc.id, "lastActivity:", lastActivity);
          return; // Skip stale entries
        }
        
        newPresence[doc.id] = data;
        if (data.peerId) currentPeerIds.add(data.peerId);

        // Robust Signaling: Only the "newer" participant initiates the call.
        // We use the Ref to avoid stale closure issues with 'presence' state
        const myJoinTime = (presenceRef_current.current[user.uid] as any)?.joinedAt?.toMillis() || Date.now();
        const theirJoinTime = (data as any).joinedAt?.toMillis() || 0;

        if (doc.id !== user.uid && data.peerId && !remoteStreams[data.peerId]) {
          // If I joined AFTER them, I initiate the call.
          if (myJoinTime > theirJoinTime) {
            console.log("Initiating call to peer:", data.peerId);
            const call = peerRef.current!.call(data.peerId, stream);
            
            call.on('stream', (remoteStream) => {
              console.log("Call accepted, stream received for:", data.peerId);
              setRemoteStreams(prev => ({ ...prev, [data.peerId!]: remoteStream }));
            });
            
            call.on('error', (err) => console.error("Call error with", data.peerId, err));
          }
        }
      });

      // Cleanup stale streams
      setRemoteStreams(prev => {
        const next = { ...prev };
        let changed = false;
        Object.keys(next).forEach(peerId => {
          if (!currentPeerIds.has(peerId)) {
            console.log("Cleaning up stale stream for peer:", peerId);
            delete next[peerId];
            changed = true;
          }
        });
        return changed ? next : prev;
      });

      presenceRef_current.current = newPresence;
      setPresence(newPresence);
    });

    return () => unsubscribe();
  }, [stream, roomId, user.uid]); 

  useEffect(() => {
    if (peerRef.current?.id) {

      const presenceRef = doc(db, "rooms", roomId, "presence", user.uid);
      updateDoc(presenceRef, { isMicOn, isVideoOn }).catch(console.error);
    }
  }, [isMicOn, isVideoOn, roomId, user.uid]);

  const handleToggleVideo = async () => {
    if (!isVideoOn) {
      try {
        const newStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: isMicOn });
        const videoTrack = newStream.getVideoTracks()[0];
        
        if (stream) {
          const oldTracks = stream.getVideoTracks();
          oldTracks.forEach(t => {
            t.stop();
            stream.removeTrack(t);
          });
          stream.addTrack(videoTrack);

          if (peerRef.current) {
            // Updated to use broader connections access
            const conns = (peerRef.current as any).connections;
            Object.values(conns).forEach((peerConns: any) => {
              peerConns.forEach((conn: any) => {
                if (conn.peerConnection) {
                  const sender = (conn.peerConnection as RTCPeerConnection).getSenders().find(s => s.track?.kind === 'video');
                  if (sender) sender.replaceTrack(videoTrack).catch(console.error);
                }
              });
            });
          }
        }
        setIsVideoOn(true);
      } catch (err) {
        console.error("Failed to access camera", err);
      }
    } else {
      if (stream) {
        const oldTracks = stream.getVideoTracks();
        oldTracks.forEach(t => {
          t.stop();
          stream.removeTrack(t);
        });
        
        const canvas = document.createElement('canvas');
        canvas.width = 1; // Minimal
        canvas.height = 1;
        const emptyTrack = canvas.captureStream().getVideoTracks()[0];
        emptyTrack.enabled = false;
        stream.addTrack(emptyTrack);

        if (peerRef.current) {
          const conns = (peerRef.current as any).connections;
          Object.values(conns).forEach((peerConns: any) => {
            peerConns.forEach((conn: any) => {
              if (conn.peerConnection) {
                const sender = (conn.peerConnection as RTCPeerConnection).getSenders().find(s => s.track?.kind === 'video');
                if (sender) sender.replaceTrack(emptyTrack).catch(console.error);
              }
            });
          });
        }
      }
      setIsVideoOn(false);
    }
  };

  const handleToggleMic = async () => {
    if (!isMicOn) {
      try {
        const newStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const audioTrack = newStream.getAudioTracks()[0];
        if (stream) {
          const oldTracks = stream.getAudioTracks();
          oldTracks.forEach(t => {
            t.stop();
            stream.removeTrack(t);
          });
          stream.addTrack(audioTrack);

          if (peerRef.current) {
            const conns = (peerRef.current as any).connections;
            Object.values(conns).forEach((peerConns: any) => {
              peerConns.forEach((conn: any) => {
                if (conn.peerConnection) {
                  const sender = (conn.peerConnection as RTCPeerConnection).getSenders().find(s => s.track?.kind === 'audio');
                  if (sender) sender.replaceTrack(audioTrack).catch(console.error);
                }
              });
            });
          }
        }
        setIsMicOn(true);
      } catch (err) {
        console.error("Failed to access microphone", err);
      }
    } else {
      if (stream) {
        const oldTracks = stream.getAudioTracks();
        oldTracks.forEach(t => {
          t.stop();
          stream.removeTrack(t);
        });
        
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        const audioCtx = new AudioContext();
        const emptyTrack = audioCtx.createMediaStreamDestination().stream.getAudioTracks()[0];
        emptyTrack.enabled = false;
        stream.addTrack(emptyTrack);

        if (peerRef.current) {
          const conns = (peerRef.current as any).connections;
          Object.values(conns).forEach((peerConns: any) => {
            peerConns.forEach((conn: any) => {
              if (conn.peerConnection) {
                const sender = (conn.peerConnection as RTCPeerConnection).getSenders().find(s => s.track?.kind === 'audio');
                if (sender) sender.replaceTrack(emptyTrack).catch(console.error);
              }
            });
          });
        }
      }
      setIsMicOn(false);
    }
  };

  const handleToggleScreenShare = async () => {
    if (!isScreenSharing) {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const screenTrack = screenStream.getVideoTracks()[0];

        screenTrack.onended = () => {
          setIsScreenSharing(false);
          if (stream) {
            stream.getVideoTracks().forEach(t => {
              stream.removeTrack(t);
            });
          }
        };

        if (stream) {
          stream.addTrack(screenTrack);

          if (peerRef.current) {
            const conns = (peerRef.current as any).connections;
            Object.values(conns).forEach((peerConns: any) => {
              peerConns.forEach((conn: any) => {
                if (conn.peerConnection) {
                  const sender = (conn.peerConnection as RTCPeerConnection).getSenders().find(s => s.track?.kind === 'video');
                  if (sender) sender.replaceTrack(screenTrack).catch(console.error);
                }
              });
            });
          }
        }
        setIsScreenSharing(true);
      } catch (err) {
        console.error("Failed to share screen", err);
      }
    } else {
      if (stream) {
        const oldTracks = stream.getVideoTracks();
        oldTracks.forEach(t => {
          t.stop();
          stream.removeTrack(t);
        });
      }
      setIsScreenSharing(false);
    }
  };

  const checkStreak = React.useCallback(async () => {
    const userRef = doc(db, "users", user.uid);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      const data = userSnap.data();
      const lastFocusDate = data.lastFocusDate?.toDate();
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Daily reset for minutes
      if (lastFocusDate) {
        const lastFocusMidnight = new Date(lastFocusDate);
        lastFocusMidnight.setHours(0, 0, 0, 0);
        
        if (lastFocusMidnight.getTime() < today.getTime()) {
          // New day, reset daily minutes
          dailyFocusRef.current = 0;
          await updateDoc(userRef, { 
            dailyFocusMinutes: 0,
            lastFocusDate: serverTimestamp() 
          });
        } else {
          dailyFocusRef.current = data.dailyFocusMinutes || 0;
        }
      } else {
        dailyFocusRef.current = 0;
      }

      // Streak check
      const lastStudyDate = data.lastStudyDate?.toDate();
      if (lastStudyDate) {
        const lastStudyMidnight = new Date(lastStudyDate);
        lastStudyMidnight.setHours(0, 0, 0, 0);
        const diffDays = Math.floor((today.getTime() - lastStudyMidnight.getTime()) / (1000 * 60 * 60 * 24));
        
        if (diffDays > 1) {
          // Lost streak
          await updateDoc(userRef, { studyStreak: 0 });
        }
      }
    }
  }, [user.uid]);

  useEffect(() => {
    const roomRef = doc(db, "rooms", roomId);
    const unsubscribeRoom = onSnapshot(roomRef, async (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as RoomData;
        setRoom({ id: docSnap.id, ...data });
        
        setSettingsName(data.title || "");
        setSettingsDesc(data.description || "");
        setSettingsType(data.type || 'public');

        if (data.participants?.includes(user.uid) && !hasJoinedRoom) {
          console.log("Auto-Entering room as user is already in participants metadata...");
          hasJoinedRef.current = true;
          setHasJoinedRoom(true);
        }

        if (data.participants && data.participants.length > 0) {
          // Optimized: Fetching participant profiles should be done once or cached
          // For now, we rely on 'presence' which already has display data,
          // but we keep 'participants' state for other UI components.
          const currentUids = new Set(participants.map(p => p.uid));
          const newUids = data.participants.filter(uid => !currentUids.has(uid));
          
          if (newUids.length > 0 || participants.length !== data.participants.length) {
            const profiles: UserProfile[] = [];
            for (const uid of data.participants) {
              const uSnap = await getDoc(doc(db, "users", uid));
              if (uSnap.exists()) {
                profiles.push(uSnap.data() as UserProfile);
              }
            }
            setParticipants(profiles);
          }
        } else {
          setParticipants([]);
        }

        // Sync global customization
        if (data.accentColor) setAccentColor(data.accentColor);
        if (data.currentScenery) setCurrentScenery(data.currentScenery);
        if (data.currentSceneryName) setCurrentSceneryName(data.currentSceneryName);

        // Sync Global Persistent Timer
        if (data.globalTimerStartedAt) {
          const startedAt = typeof data.globalTimerStartedAt === 'number' 
            ? data.globalTimerStartedAt
            : data.globalTimerStartedAt.toDate().getTime();
          const duration = data.globalTimerDuration || (50 * 60);
          setGlobalTimerStartedAt(startedAt);
          setGlobalTimerDuration(duration);
          
          // Calculate current time left based on when timer started
          const now = Date.now();
          const elapsed = Math.floor((now - startedAt) / 1000);
          const remaining = Math.max(0, duration - (elapsed % duration));
          setTimeLeft(remaining);
          setTimerRunning(true);
        } else if (data.groupTimerIsRunning) {
          // Fallback to old timer logic if global timer not set
          if (data.groupTimerTarget) {
            const target = data.groupTimerTarget.toDate().getTime();
            const now = Date.now();
            const remaining = Math.max(0, Math.floor((target - now) / 1000));
            setTimerMode(prev => {
              if (prev === 'group') {
                setTimeLeft(remaining);
                setTimerRunning(true);
              }
              return prev;
            });
          }
        } else if (data.groupTimerPausedSeconds !== undefined) {
          setTimerMode(prev => {
            if (prev === 'group') {
              setTimeLeft(data.groupTimerPausedSeconds || 0);
              setTimerRunning(false);
            }
            return prev;
          });
        }
      }
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `rooms/${roomId}`);
    });

    const qFriends = query(collection(db, "friendships"), where("users", "array-contains", user.uid));
    const unsubscribeFriends = onSnapshot(qFriends, async (snapshot) => {
      const friendProfiles: UserProfile[] = [];
      for (const fDoc of snapshot.docs) {
        const fData = fDoc.data();
        const friendId = fData.users.find((id: string) => id !== user.uid);
        if (friendId) {
          const uSnap = await getDoc(doc(db, "users", friendId));
          if (uSnap.exists()) {
            friendProfiles.push(uSnap.data() as UserProfile);
          }
        }
      }
      setFriends(friendProfiles);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "friendships");
    });

    const tasksRef = collection(db, "rooms", roomId, "tasks");
    const q = query(tasksRef, orderBy("createdAt", "asc"));
    const unsubscribeTasks = onSnapshot(q, (snapshot) => {
      const tasksData: Task[] = [];
      snapshot.forEach((doc) => {
        tasksData.push({ id: doc.id, ...doc.data() } as Task);
      });
      setTasks(tasksData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `rooms/${roomId}/tasks`);
    });

    window.addEventListener('beforeunload', leaveRoom);


    return () => {
      unsubscribeRoom();
      unsubscribeFriends();
      unsubscribeTasks();
      leaveRoom();
      window.removeEventListener('beforeunload', leaveRoom);
    };
  }, [roomId, user.uid, leaveRoom]);

  // Global Persistent Timer - runs continuously, calculates from Firestore timestamp
  useEffect(() => {
    if (!globalTimerStartedAt || !globalTimerDuration) return;

    // Update timer every second based on global start time
    const interval = setInterval(() => {
      const now = Date.now();
      const elapsed = Math.floor((now - globalTimerStartedAt) / 1000);
      const remaining = Math.max(0, globalTimerDuration - (elapsed % globalTimerDuration));
      setTimeLeft(remaining);
    }, 1000);

    return () => clearInterval(interval);
  }, [globalTimerStartedAt, globalTimerDuration]);

  // Update browser tab title with live timer
  useEffect(() => {
    if (!room || !hasJoinedRoom) return;

    const formatTimerTitle = () => {
      const minutes = Math.floor(timeLeft / 60);
      const seconds = timeLeft % 60;
      const timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;
      return `${timeStr} - ${room.title} | Studyverse`;
    };

    // Set initial title
    document.title = formatTimerTitle();

    // Update title every second
    const titleInterval = setInterval(() => {
      document.title = formatTimerTitle();
    }, 1000);

    // Cleanup: restore original title when leaving
    return () => {
      clearInterval(titleInterval);
      document.title = 'Studyverse';
    };
  }, [timeLeft, room, hasJoinedRoom]);

  // Network type detection for mobile data warning
  useEffect(() => {
    const checkConnection = () => {
      const connection = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
      if (connection) {
        const isMobile = connection.type === 'cellular' || connection.type === 'mobile';
        setIsMobileData(isMobile);
      } else {
        const isMobileDevice = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        if (isMobileDevice) {
          setIsMobileData(true);
        }
      }
    };

    checkConnection();
    
    const connection = (navigator as any).connection;
    if (connection) {
      connection.addEventListener('change', checkConnection);
      return () => connection.removeEventListener('change', checkConnection);
    }
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    const currentTimerValue = timerMode === 'group' ? timeLeft : personalTimeLeft;

    if (timerRunning && currentTimerValue > 0 && hasJoinedRoom) {
      interval = setInterval(async () => {
        if (timerMode === 'group') {
          setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
        } else {
          setPersonalTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
        }

        focusTimeRef.current += 1;

        if (focusTimeRef.current >= 60) {
          const userRef = doc(db, "users", user.uid);
          dailyFocusRef.current += 1;
          
          const updateData: any = {
            focusTimeThisMonth: increment(1 / 60),
            totalFocusTime: increment(1 / 60),
            dailyFocusMinutes: dailyFocusRef.current,
            lastFocusDate: serverTimestamp()
          };

          // Increment streak ONLY IF:
          // 1. Reached 10 minutes today
          // 2. Haven't already incremented streak today (strictly checking lastStudyDay)
          // 3. Haven't tried to increment in this active session yet (Prevent race conditions)
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            const userData = userSnap.data();
            const today = new Date();
            const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`; // Use Local Date
            const lastStudyDay = userData.lastStudyDay; // Store as string "YYYY-MM-DD"
            
            // Check if we already studied TODAY
            const studiedToday = lastStudyDay === todayStr || streakUpdatedTodayRef.current;

            if (dailyFocusRef.current >= 10 && !studiedToday) {
              streakUpdatedTodayRef.current = true; // Block further increments immediately
              const lastDate = lastStudyDay ? new Date(lastStudyDay) : null;
              const yesterday = new Date(today);
              yesterday.setDate(yesterday.getDate() - 1);
              const yesterdayStr = yesterday.toISOString().split('T')[0];

              // If last study was yesterday, increment streak. 
              // If it was before yesterday, reset to 1.
              // If it's first time, set to 1.
              if (!lastStudyDay || lastStudyDay === yesterdayStr) {
                updateData.studyStreak = increment(1);
              } else {
                updateData.studyStreak = 1; // Reset streak if they missed a day
              }

              updateData.lastStudyDay = todayStr;
              updateData.lastStudyDate = serverTimestamp();
              setShowStreakAlert(true);
              setTimeout(() => setShowStreakAlert(false), 5000);
            }
          }

          await updateDoc(userRef, updateData).catch(err => console.error("Error updating focus time:", err));

          const today = new Date();
          const dateId = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
          const sessionRef = doc(db, "users", user.uid, "study_sessions", dateId);
          setDoc(sessionRef, {
            date: serverTimestamp(),
            minutes: increment(1),
            category: room?.category || "Focused Study",
            dayName: today.toLocaleDateString('en-US', { weekday: 'short' })
          }, { merge: true }).catch(err => console.error("Error recording session:", err));

          focusTimeRef.current = 0;
        }
      }, 1000);
    } else if (currentTimerValue === 0) {
      setTimerRunning(false);
    }
    return () => clearInterval(interval);
  }, [timerRunning, timeLeft, personalTimeLeft, timerMode, user.uid, hasJoinedRoom]);

  const handleExit = async () => {
    await leaveRoom();
    onBack();
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const updateRoomSettings = async (updates: Partial<RoomData>) => {
    try {
      await updateDoc(doc(db, "rooms", roomId), updates);
    } catch (error) {
       handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomId}`);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    try {
      const taskData: any = {
        userId: user.uid,
        roomId: roomId,
        text: newTask,
        completed: false,
        createdAt: serverTimestamp()
      };
      if (newTaskReminder) taskData.reminderAt = new Date(newTaskReminder);
      await addDoc(collection(db, "rooms", roomId, "tasks"), taskData);
      setNewTask("");
      setNewTaskReminder("");
    } catch (error) {
      console.error("Failed to add task:", error);
      handleFirestoreError(error, OperationType.CREATE, `rooms/${roomId}/tasks`);
    }
  };

  const toggleTask = async (taskId: string, currentStatus: boolean) => {
    try {
      const taskRef = doc(db, "rooms", roomId, "tasks", taskId);
      const newStatus = !currentStatus;
      await updateDoc(taskRef, {
        completed: newStatus
      });

      if (newStatus) {
        // Trigger EXP popup
        const id = Date.now();
        setExpPopups(prev => [...prev, { id, x: Math.random() * 40 + 30, y: Math.random() * 40 + 30, val: 50 }]);
        setTimeout(() => {
          setExpPopups(prev => prev.filter(p => p.id !== id));
        }, 2000);
      }

      // Update user stats
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        "stats.tasksCompleted": increment(newStatus ? 1 : -1)
      });
    } catch (error) {
       console.error("Failed to toggle task:", error);
       handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomId}/tasks/${taskId}`);
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(`https://studyverse.live/room/${roomId}`);
  };

  const handleSaveSettings = async () => {
    if (!room) return;
    setIsSavingSettings(true);
    try {
      await updateDoc(doc(db, "rooms", roomId), {
        title: settingsName,
        description: settingsDesc,
        type: settingsType
      });
      setIsSettingsOpen(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomId}`);
    } finally {
      setIsSavingSettings(false);
    }
  };

  const toggleWidget = (widget: 'timer' | 'tasks' | 'chat') => {
    setCollapsedWidgets(prev => ({ ...prev, [widget]: !prev[widget] }));
  };

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      tasks.forEach(task => {
        if (task.reminderAt && !task.completed) {
          const reminderDate = typeof task.reminderAt === 'object' && 'toDate' in task.reminderAt
            ? task.reminderAt.toDate()
            : new Date(task.reminderAt as Date);
          if (reminderDate <= now && now.getTime() - reminderDate.getTime() < 60000) {
            const notificationId = `reminder-${task.id}-${reminderDate.getTime()}`;
            setNotifications(prev => {
              if (prev.some(n => n.id === notificationId)) return prev;
              return [...prev, {
                id: notificationId,
                title: "Task Reminder",
                message: `Time to: ${task.text}`,
                type: 'reminder'
              }];
            });
          }
        }
      });
    }, 10000);
    return () => clearInterval(interval);
  }, [tasks]);

  useEffect(() => {
    if (notifications.length > 0) {
      const timer = setTimeout(() => {
        setNotifications(prev => prev.slice(1));
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [notifications]);

  const setTaskReminder = async (taskId: string, dateStr: string) => {
    if (!dateStr) return;
    try {
      await updateDoc(doc(db, "rooms", roomId, "tasks", taskId), {
        reminderAt: new Date(dateStr)
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomId}/tasks/${taskId}`);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0a0b14]">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-indigo-500 mx-auto mb-4" />
          <p className="text-white/60 font-medium">Loading your study universe...</p>
        </div>
      </div>
    );
  }

  if (!hasJoinedRoom && room) {
    const participantsExcludingMe = participants.filter(p => p.uid !== user.uid);
    
    return (
      <JoinRoomOverlay 
        roomTitle={room.title}
        participantCount={participantsExcludingMe.length}
        ownerPhoto={room.ownerPhoto}
        stream={stream}
        onToggleVideo={handleToggleVideo}
        onToggleMic={handleToggleMic}
        isVideoOn={isVideoOn}
        isMicOn={isMicOn}
        onJoin={async () => {
          try {
            const roomRef = doc(db, "rooms", roomId);
            const roomSnap = await getDoc(roomRef);
            if (roomSnap.exists()) {
              const data = roomSnap.data() as RoomData;
              const currentParticipants = data.participants || [];
              
              if (!currentParticipants.includes(user.uid)) {
                console.log("Updating room participants...");
                
                // Initialize global persistent timer if it doesn't exist
                const updates: any = {
                  participants: arrayUnion(user.uid),
                  currentParticipants: increment(1),
                  lastActivity: serverTimestamp()
                };

                // Set global timer if not already set
                if (!data.globalTimerStartedAt) {
                  const now = Date.now();
                  updates.globalTimerStartedAt = now;
                  updates.globalTimerDuration = focusMinutes * 60; // Use current focus minutes
                  console.log("Initializing global persistent timer...");
                }

                await updateDoc(roomRef, updates).catch(err => {
                  console.warn("Soft error updating participants:", err);
                });

                console.log("Updating user stats...");
                const userRef = doc(db, "users", user.uid);
                await updateDoc(userRef, {
                  "stats.totalRoomsJoined": increment(1)
                }).catch(err => {
                  console.warn("Soft error updating user stats:", err);
                });
              }

              console.log("Recording room history...");
              await setDoc(doc(db, "users", user.uid, "roomHistory", roomId), {
                roomId,
                lastJoined: serverTimestamp(),
                title: room?.title || "Unknown Room",
                imageUrl: room?.imageUrl || ""
              }, { merge: true });
            }
            
            console.log("Checking streak...");
            await checkStreak();
            hasJoinedRef.current = true;
            setHasJoinedRoom(true);
          } catch (err: any) {
            console.error("Critical error during room join:", err);
            handleFirestoreError(err, OperationType.UPDATE, `rooms/${roomId}`);
          }
        }}
        onBack={onBack}
      />
    );
  }

  if (!room) {
    return (
      <div className="flex-1 bg-black flex flex-col items-center justify-center text-white h-screen">
        <h2>Room not found</h2>
        <Button onClick={onBack} className="mt-4 bg-indigo-600">Go Back</Button>
      </div>
    );
  }

  return (
    <div className="w-full h-[100dvh] bg-black text-white relative overflow-hidden font-sans">
      {/* Notifications Overlay */}
      <div className="absolute top-24 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
        <AnimatePresence>
          {notifications.map((notif) => (
            <motion.div
              key={notif.id}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 50 }}
              className={cn(
                "pointer-events-auto border p-4 rounded-2xl shadow-2xl min-w-[280px] flex items-start gap-4 backdrop-blur-xl transition-all",
                notif.title.includes("Achievement") 
                  ? "bg-amber-500/15 border-amber-500/30 shadow-amber-500/10" 
                  : "bg-[#1a1a2e]/90 border-indigo-500/30 shadow-indigo-500/10"
              )}
            >
              <div className={cn(
                "p-2.5 rounded-xl flex items-center justify-center",
                notif.title.includes("Achievement") ? "bg-amber-500/20" : "bg-indigo-500/20"
              )}>
                {notif.title.includes("Achievement") 
                  ? <Trophy className="text-amber-500" size={20} /> 
                  : <Timer className="text-indigo-400" size={20} />
                }
              </div>
              <div className="flex-1">
                <h4 className={cn(
                  "text-[14px] font-bold tracking-tight",
                  notif.title.includes("Achievement") ? "text-amber-500" : "text-white"
                )}>{notif.title}</h4>
                <p className="text-[12px] text-white/50 mt-1 font-medium">{notif.message}</p>
              </div>
              <button 
                onClick={() => setNotifications(prev => prev.filter(n => n.id !== notif.id))} 
                className="text-white/20 hover:text-white transition-colors p-1"
              >
                <X size={16} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {isYouTube ? (
        <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden">
          <iframe
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120vw] h-[120vh] max-w-none border-none pointer-events-none select-none"
            src={`https://www.youtube-nocookie.com/embed/${getYouTubeID(currentScenery)}?autoplay=1&mute=${hasJoinedRoom ? 0 : 1}&loop=1&playlist=${getYouTubeID(currentScenery)}&controls=0&showinfo=0&rel=0&iv_load_policy=3&modestbranding=1&disablekb=1&enablejsapi=1&vq=hd1080&origin=${window.location.origin}`}
            allow="autoplay; encrypted-media"
            title="Background Video"
          />
          <div className="absolute inset-0 bg-black/10 backdrop-blur-[1px]" />
        </div>
      ) : (
        <img
          src={currentScenery}
          alt="Room Background"
          className="absolute inset-0 w-full h-full object-cover transition-opacity duration-1000"
          referrerPolicy="no-referrer"
        />
      )}

      {/* Main Content Area / Video Grid */}
      <AnimatePresence>
        {viewMode === 'tiles' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-0 flex items-center justify-center p-8 lg:p-24 lg:pl-[120px] lg:pr-[360px]"
          >
            <div className={cn(
              "grid gap-4 w-full h-full max-h-[80vh] items-center justify-center content-center",
              Object.keys(presence).length <= 1 ? "grid-cols-1 max-w-2xl" : 
              Object.keys(presence).length <= 2 ? "grid-cols-1 md:grid-cols-2 max-w-4xl" : 
              Object.keys(presence).length <= 4 ? "grid-cols-2 max-w-4xl" : 
              "grid-cols-2 md:grid-cols-3 xl:grid-cols-4 max-w-7xl"
            )}>
              {Object.values(presence).map((p) => (
                <div key={p.uid} className="w-full h-full min-h-[180px]">
                  <VideoTile 
                   stream={p.uid === user.uid ? stream : (p.peerId ? remoteStreams[p.peerId] : null)}
                   isLocal={p.uid === user.uid}
                   isVideoOn={p.isVideoOn ?? false}
                   isMicOn={p.isMicOn ?? false}
                   profile={p}
                  />
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Overlays / Popovers */}
      <AnimatePresence>
        {popovers.cosmo && (
          <CosmoChat onClose={() => setPopovers(p => ({ ...p, cosmo: false }))} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {popovers.scenery && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 sm:p-12">
            <motion.div 
               initial={{ opacity: 0, scale: 0.95, y: 20 }}
               animate={{ opacity: 1, scale: 1, y: 0 }}
               exit={{ opacity: 0, scale: 0.95, y: 20 }}
               className="relative z-10"
            >
               <ScenerySelector 
                currentScenery={currentScenery} 
                onSceneryChange={async (s, name) => { 
                  setCurrentScenery(s); 
                  setCurrentSceneryName(name);
                  setPopovers(p => ({ ...p, scenery: false })); 
                  
                  // Update Firestore globally
                  await updateDoc(doc(db, "rooms", roomId), {
                    currentScenery: s,
                    currentSceneryName: name
                  });
                }} 
                onClose={() => setPopovers(p => ({ ...p, scenery: false }))} 
              />
            </motion.div>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-md" 
              onClick={async () => {
                setPopovers(p => ({ ...p, scenery: false }));
                await updateRoomSettings({ currentScenery, currentSceneryName });
              }}
            />
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {popovers.colors && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
               initial={{ opacity: 0, scale: 0.95, y: 20 }}
               animate={{ opacity: 1, scale: 1, y: 0 }}
               exit={{ opacity: 0, scale: 0.95, y: 20 }}
               className="relative z-10"
            >
               <ColorCustomizer 
                accentColor={accentColor} 
                onAccentColorChange={(color) => setAccentColor(color)} 
                onReset={async () => { 
                  const defaultColor = "#4834d4";
                  setAccentColor(defaultColor); 
                  setPopovers(p => ({ ...p, colors: false })); 
                  await updateDoc(doc(db, "rooms", roomId), { accentColor: defaultColor });
                }} 
                onClose={async () => {
                  setPopovers(p => ({ ...p, colors: false }));
                  await updateDoc(doc(db, "rooms", roomId), { accentColor });
                }} 
              />
            </motion.div>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-md" 
              onClick={async () => {
                setPopovers(p => ({ ...p, colors: false }));
                await updateRoomSettings({ accentColor });
              }}
            />
          </div>
        )}
      </AnimatePresence>

      <Sidebar 
        presence={presence}
        userUid={user.uid}
        ownerId={room.ownerId}
        stream={stream}
        remoteStreams={remoteStreams}
        viewMode={viewMode}
        onToggleViewMode={() => setViewMode(viewMode === 'background' ? 'tiles' : 'background')}
        onCosmoToggle={() => setPopovers(p => ({ ...p, cosmo: !p.cosmo }))}
        isCosmoOpen={popovers.cosmo}
        accentColor={accentColor}
      />

      <div className="absolute top-6 left-1/2 -translate-x-1/2 z-50">
        <Popover open={popovers.exit} onOpenChange={(v) => setPopovers(p => ({ ...p, exit: v }))}>
          <PopoverTrigger 
            nativeButton={false}
            render={
              <TopBar 
                room={room}
                userUid={user.uid}
                friends={friends}
                onBack={handleExit}
                onBackToggle={() => setPopovers(p => ({ ...p, exit: !p.exit }))}
                isSettingsOpen={isSettingsOpen}
                onSettingsOpenChange={setIsSettingsOpen}
                settingsName={settingsName}
                onSettingsNameChange={setSettingsName}
                settingsDesc={settingsDesc}
                onSettingsDescChange={setSettingsDesc}
                settingsType={settingsType}
                onSettingsTypeChange={setSettingsType}
                isSavingSettings={isSavingSettings}
                onSaveSettings={handleSaveSettings}
                onShare={handleShare}
                showMobileSidebar={showMobileSidebar}
                onToggleMobileSidebar={() => setShowMobileSidebar(!showMobileSidebar)}
                roomId={roomId}
                accentColor={accentColor}
              />
            } 
          />
          <PopoverContent className="bg-transparent border-none p-0 shadow-none -mt-4" side="bottom" align="center" sideOffset={20}>
            <ExitPopover 
              onBack={handleExit} 
              onClose={() => setPopovers(p => ({ ...p, exit: false }))}
              onJoinRoom={(id) => {
                setPopovers(p => ({ ...p, exit: false }));
                onJoinRoom?.(id);
              }}
              currentRoomId={roomId}
            />
          </PopoverContent>
        </Popover>
      </div>

      {/* Right Sidebar */}
      <div className={`absolute right-0 lg:right-4 top-20 lg:top-4 bottom-24 lg:bottom-4 w-full lg:w-[320px] flex flex-col gap-2 z-10 p-2 lg:p-2 bg-[#090a10] rounded-[32px] border border-white/5 shadow-2xl transition-transform duration-300 overflow-y-auto custom-scrollbar ${showMobileSidebar ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}`}>
        <TimerWidget 
          timeLeft={timerMode === 'group' ? timeLeft : personalTimeLeft}
          timerRunning={timerRunning}
          collapsed={collapsedWidgets.timer}
          onToggleCollapse={() => toggleWidget('timer')}
          onToggleTimer={async () => {
            if (timerMode === 'group') {
              const roomRef = doc(db, "rooms", roomId);
              if (timerRunning) {
                // Pause it
                await updateDoc(roomRef, {
                  groupTimerIsRunning: false,
                  groupTimerPausedSeconds: timeLeft
                });
              } else {
                // Start it
                const target = new Date(Date.now() + (timeLeft * 1000));
                await updateDoc(roomRef, {
                  groupTimerIsRunning: true,
                  groupTimerTarget: target
                });
              }
            } else {
              setTimerRunning(!timerRunning);
            }
          }}
          onResetTimer={async (mins) => {
            if (timerMode === 'group') {
              const roomRef = doc(db, "rooms", roomId);
              // Update global persistent timer
              const now = Date.now();
              await updateDoc(roomRef, {
                globalTimerStartedAt: now,
                globalTimerDuration: mins * 60,
                // Keep old fields for backward compatibility
                groupTimerIsRunning: false,
                groupTimerPausedSeconds: mins * 60,
                groupTimerTarget: null
              });
              // Update local state immediately
              setGlobalTimerStartedAt(now);
              setGlobalTimerDuration(mins * 60);
              setTimeLeft(mins * 60);
              setTimerRunning(true);
            } else {
              setPersonalTimeLeft(mins * 60);
              setTimerRunning(false);
            }
          }}
          formatTime={formatTime}
          timerMode={timerMode}
          onSetTimerMode={(mode) => {
            setTimerMode(mode);
            if (mode === 'group' && room) {
              if (room.groupTimerIsRunning && room.groupTimerTarget) {
                const target = room.groupTimerTarget.toDate().getTime();
                const now = Date.now();
                setTimeLeft(Math.max(0, Math.floor((target - now) / 1000)));
                setTimerRunning(true);
              } else if (room.groupTimerPausedSeconds !== undefined) {
                setTimeLeft(room.groupTimerPausedSeconds);
                setTimerRunning(false);
              }
            }
          }}
          focusMinutes={focusMinutes}
          breakMinutes={breakMinutes}
          onSetDurations={(f, b) => {
            setFocusMinutes(f);
            setBreakMinutes(b);
            if (timerMode === 'group') setTimeLeft(f * 60);
            else setPersonalTimeLeft(f * 60);
          }}
          accentColor={accentColor}
        />

        <TasksWidget 
          tasks={tasks}
          newTask={newTask}
          newTaskReminder={newTaskReminder}
          userUid={user.uid}
          collapsed={collapsedWidgets.tasks}
          onToggleCollapse={() => toggleWidget('tasks')}
          onToggleTask={toggleTask}
          onAddTask={handleAddTask}
          onNewTaskChange={setNewTask}
          onNewTaskReminderChange={setNewTaskReminder}
          onSetTaskReminder={setTaskReminder}
          accentColor={accentColor}
        />

        <div className={`bg-[#1c2130] rounded-[24px] flex flex-col overflow-hidden transition-all duration-500 border border-white/5 shadow-2xl ${collapsedWidgets.chat ? 'h-[44px]' : 'flex-1 min-h-[250px]'}`}>
          <button 
            onClick={() => toggleWidget('chat')}
            className="bg-gradient-to-r from-[#4834d4] to-[#686de0] px-4 py-2.5 flex justify-between items-center w-full transition-all active:scale-[0.99]"
            style={{ backgroundImage: `linear-gradient(to right, ${accentColor}, ${accentColor}cc)` }}
          >
            <span className="text-[14px] font-bold tracking-tight flex items-center gap-2 text-white">
              Chat 
              <ChevronDown size={13} className={`transition-transform duration-300 ${collapsedWidgets.chat ? '-rotate-90' : ''}`} />
            </span>
            <Eye size={16} className="text-white/50 hover:text-white transition-colors" />
          </button>
          
          {!collapsedWidgets.chat && (
            <div className="flex-1 flex flex-col overflow-hidden relative">
              {completionMilestone && (
                <div 
                  className="bg-[#4834d4]/20 border-l-[3px] border-[#4834d4] px-4 py-2.5 flex items-center gap-2.5 mx-3 mt-3 rounded-r-lg"
                  style={{ backgroundColor: `${accentColor}33`, borderLeftColor: accentColor }}
                >
                  <span className="text-[14px] shrink-0">🔥</span>
                  <p className="text-[12px] font-medium text-white/90 leading-tight">
                    <span className="font-bold">{completionMilestone.name}</span> is {completionMilestone.percent}% through their tasks. Keep it up!
                  </p>
                </div>
              )}
              
              <div className="flex-1 overflow-hidden">
                <Chat user={user} roomId={roomId} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Control Bar */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50">
        <Popover 
          open={popovers.audio} 
          onOpenChange={(v) => {
            if (!v) setPopovers(p => ({ ...p, audio: false }));
          }}
        >
          <PopoverTrigger 
            nativeButton={false}
            render={
              <BottomBar
                isVideoOn={isVideoOn}
                isMicOn={isMicOn}
                onToggleVideo={handleToggleVideo}
                onToggleMic={handleToggleMic}
                onToggleScreenShare={handleToggleScreenShare}
                volume={roomVolume}
                onVolumeChange={setRoomVolume}
                onSceneryOpen={() => setPopovers(p => ({ ...p, scenery: true, colors: false, audio: false }))}
                onColorsOpen={() => setPopovers(p => ({ ...p, colors: true, scenery: false, audio: false }))}
                onAudioOpen={() => setPopovers(p => ({ ...p, audio: !popovers.audio }))}
                onSettingsOpen={() => setIsSettingsOpen(true)}
                accentColor={accentColor}
                currentSceneryUrl={currentScenery}
                sceneryName={currentSceneryName}
                isMobileData={isMobileData && showMobileDataWarning}
                onDismissMobileWarning={() => setShowMobileDataWarning(false)}
              />
            } 
          />
          <PopoverContent className="bg-transparent border-none p-0 shadow-none -mt-4 outline-none" side="top" align="center" sideOffset={10}>
              {popovers.audio && (
               <AudioSelector 
                initialUrl={currentScenery}
                onSave={async (url) => {
                  setCurrentScenery(url);
                  setCurrentSceneryName("Custom Stream"); // Or fetch title
                  await updateDoc(doc(db, "rooms", roomId), {
                    currentScenery: url,
                    currentSceneryName: "Custom Stream"
                  });
                }}
                onClose={() => setPopovers(p => ({ ...p, audio: false }))} 
                user={user}
               />
              )}
          </PopoverContent>
        </Popover>
      </div>

      {/* Removed pre-set audio tag */}
      <AnimatePresence>
        {expPopups.map((popup) => (
          <motion.div
            key={popup.id}
            initial={{ opacity: 0, y: 0, scale: 0.5 }}
            animate={{ opacity: 1, y: -100, scale: 1.2 }}
            exit={{ opacity: 0 }}
            className="fixed pointer-events-none z-[9999] flex items-center gap-1.5"
            style={{ left: `${popup.x}%`, top: `${popup.y}%` }}
          >
            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 px-3 py-1 rounded-full shadow-[0_0_20px_rgba(99,102,241,0.5)] border border-white/20 flex items-center gap-1.5">
               <Sparkles size={14} className="text-yellow-300 fill-yellow-300/20" />
               <span className="text-sm font-black text-white tabular-nums">+{popup.val} EXP</span>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
