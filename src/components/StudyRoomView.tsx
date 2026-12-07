import {
  ArrowLeft,
  BarChart2,
  Check,
  ChevronDown,
  Coffee,
  Copy,
  Crown,
  Eye,
  EyeOff,
  LayoutGrid,
  Heart,
  Image as ImageIcon,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  MonitorUp,
  MoreHorizontal,
  Music2,
  NotebookPen,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Send,
  Settings,
  Share2,
  Smile,
  Sparkles,
  Square,
  Star,
  Trash2,
  Trophy,
  Upload,
  User,
  UserPlus,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { RoomChatMessage, useStore } from '@/context/StoreContext';
import { PLAYLISTS, ROOM_COVERS, TAG_META } from '@/data/presets';
import { compressAvatarFile } from '@/lib/avatar';
import {
  computeContinuousTimerState,
  createBackgroundTicker,
  notifyTimerComplete,
  playTimerChime,
  requestTimerNotificationPermission,
} from '@/lib/backgroundTimer';
import { downloadFocusReceipt } from '@/lib/focusReceipt';
import { soundscape, SoundPreset } from '@/utils/soundscape';
import {
  PlaylistOption,
  PublicRoom,
  RoomAccess,
  RoomCoverKey,
  RoomPermission,
  SubjectTag,
} from '@/types/study';

interface StudyRoomViewProps {
  room: PublicRoom;
  onExit: () => void;
}

const COVER_KEYS = Object.keys(ROOM_COVERS) as RoomCoverKey[];
const PLAYLIST_CATEGORIES = ['All', 'Classical', 'Lo-Fi', 'Meditative Ambient', 'Jazz', 'Synthwave'];
const PLAYLIST_CATEGORY_EMOJI: Record<string, string> = {
  All: '🔥',
  Classical: '🎻',
  'Lo-Fi': '🎧',
  'Meditative Ambient': '🧘',
  Jazz: '🎷',
  Synthwave: '⚡',
};
const WIDGET_OFFSETS_KEY = 'studyverse_room_widget_offsets_v1';

const FOCUS_STATUSES = [
  { id: 'focus', label: 'Deep Focus', emoji: '🎯', badgeClass: 'bg-violet-500/20 text-violet-200 border-violet-400/35' },
  { id: 'grinding', label: 'Grinding', emoji: '💻', badgeClass: 'bg-blue-500/20 text-blue-200 border-blue-400/35' },
  { id: 'reading', label: 'Reading', emoji: '📖', badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/35' },
  { id: 'break', label: 'On Break', emoji: '☕', badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/35' },
  { id: 'chat', label: 'Open to Chat', emoji: '💬', badgeClass: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/35' },
] as const;

type FocusStatusId = (typeof FOCUS_STATUSES)[number]['id'];

interface RoomPollPayload {
  id: string;
  q: string;
  opts: string[];
}
const PERSONAL_TIMER_KEY = 'studyverse_personal_timer_v1';

type WidgetKey = 'timer' | 'tasks' | 'chat';
type WidgetOffsets = Record<WidgetKey, { x: number; y: number }>;

const DEFAULT_WIDGET_OFFSETS: WidgetOffsets = {
  timer: { x: 0, y: 0 },
  tasks: { x: 0, y: 0 },
  chat: { x: 0, y: 0 },
};

function extractYouTubeVideoId(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (url.hostname.includes('youtu.be')) {
      const id = url.pathname.replace(/^\/+/, '').split('/')[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const vParam = url.searchParams.get('v');
    if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;
    const parts = url.pathname.split('/').filter(Boolean);
    const embedIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live');
    if (embedIdx >= 0 && parts[embedIdx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[embedIdx + 1])) {
      return parts[embedIdx + 1];
    }
  } catch {
    return null;
  }
  return null;
}

export function StudyRoomView({ room: initialRoom, onExit }: StudyRoomViewProps) {
  const {
    state,
    todayKey,
    todayMinutes,
    activeStreakDays,
    addTodo,
    toggleTodo,
    deleteTodo,
    setCurrentTodo,
    addSubtask,
    toggleSubtask,
    logStudySession,
    toggleFavoriteRoom,
    updateRoom,
    joinRoom,
    leaveRoomPresence,
    subscribeRoomMessages,
    sendRoomMessage,
    setDailyNote,
  } = useStore();

  const room = state.rooms.find((r) => r.id === initialRoom.id) ?? initialRoom;
  const isHost = room.hostUid === state.uid;
  const isFavorite = state.favoriteRoomIds.includes(room.id);

  // Lobby & Confirmation Modals
  const [enteredLobby, setEnteredLobby] = useState(false);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);

  // Timer State
  const [timerScope, setTimerScope] = useState<'group' | 'personal'>('group');
  const [phase, setPhase] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(room.workMinutes * 60);
  const [running, setRunning] = useState(false);
  const [timerNotice, setTimerNotice] = useState<string | null>(null);
  const [timerSettingsOpen, setTimerSettingsOpen] = useState(false);
  const [draftFocusMins, setDraftFocusMins] = useState(String(room.workMinutes));
  const [draftBreakMins, setDraftBreakMins] = useState(String(room.breakMinutes));

  // Popovers & Modals
  const [inviteOpen, setInviteOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [roomSettingsOpen, setRoomSettingsOpen] = useState(false);
  const [bgPickerOpen, setBgPickerOpen] = useState(false);
  const [playlistModalOpen, setPlaylistModalOpen] = useState(false);
  const [playlistCategory, setPlaylistCategory] = useState('All');

  // Room Settings Form
  const [editTitle, setEditTitle] = useState(room.title);
  const [editDesc, setEditDesc] = useState(room.description);
  const [editAccess, setEditAccess] = useState<RoomAccess>(room.access);
  const [editMicPerm, setEditMicPerm] = useState<RoomPermission>(room.micPermission);
  const [editChatPerm, setEditChatPerm] = useState<RoomPermission>(room.chatPermission);

  // Media & Ambience
  const [muted, setMuted] = useState(true);
  const [camOff, setCamOff] = useState(true);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [soundPreset, setSoundPreset] = useState<SoundPreset>('rain');
  const [soundVolume, setSoundVolume] = useState(0.5);
  const [soundMixerOpen, setSoundMixerOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [sessionTag, setSessionTag] = useState<SubjectTag>(room.tag);
  const [rainLayerVol, setRainLayerVol] = useState(0);
  const [brownLayerVol, setBrownLayerVol] = useState(0);
  const activeTask = state.todos.find((t) => !t.completed && t.isCurrent) ?? null;
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [camStream, setCamStream] = useState<MediaStream | null>(null);
  const [cameraGridOpen, setCameraGridOpen] = useState(false);
  const [micStream, setMicStream] = useState<MediaStream | null>(null);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [customBgInput, setCustomBgInput] = useState(room.customBgUrl || '');
  const [localBgUrl, setLocalBgUrl] = useState<string | null>(null);
  const [youtubeUrlInput, setYoutubeUrlInput] = useState('');
  const [youtubeTitleInput, setYoutubeTitleInput] = useState('');
  const [localYoutubeId, setLocalYoutubeId] = useState<string | null>(null);
  const [localPlaylistName, setLocalPlaylistName] = useState<string | null>(null);
  const [youtubeAsBg, setYoutubeAsBg] = useState(false);
  const [roomStaySeconds, setRoomStaySeconds] = useState(0);
  const [streakNotice, setStreakNotice] = useState<string | null>(null);
  const [zenMode, setZenMode] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [reactionsOpen, setReactionsOpen] = useState(false);
  const [floatingEmoji, setFloatingEmoji] = useState<{ id: number; emoji: string } | null>(null);
  const [scratchpadOpen, setScratchpadOpen] = useState(false);
  const [scratchpadText, setScratchpadText] = useState(() => {
    try {
      return localStorage.getItem(`studyverse_room_scratchpad_${initialRoom.id}`) || '';
    } catch {
      return '';
    }
  });
  const [scratchpadCopied, setScratchpadCopied] = useState(false);
  const [scratchpadSaved, setScratchpadSaved] = useState(false);
  const [pollCreatorOpen, setPollCreatorOpen] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [focusStatus, setFocusStatus] = useState<FocusStatusId>('focus');
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiApiKey, setAiApiKey] = useState(() => {
    try {
      return localStorage.getItem('studyverse_gemini_key') || '';
    } catch {
      return '';
    }
  });
  const [aiKeyOpen, setAiKeyOpen] = useState(false);
  const [aiMessages, setAiMessages] = useState<
    { id: string; role: 'user' | 'assistant'; text: string; suggestedTasks?: string[] }[]
  >([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hey! I'm your StudyVerse AI coach for "${initialRoom.title}". Ask me anything, or use a quick action below to break down tasks, quiz yourself, or plan your next block.`,
    },
  ]);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const camVideoRef = useRef<HTMLVideoElement | null>(null);
  const gridCamVideoRef = useRef<HTMLVideoElement | null>(null);
  const ytIframeRef = useRef<HTMLIFrameElement | null>(null);
  const bgFileInputRef = useRef<HTMLInputElement | null>(null);
  const timerEndAtMsRef = useRef<number | null>(null);
  const timerCompletedRef = useRef<boolean>(false);
  const roomEnteredAtMsRef = useRef<number | null>(null);
  const creditedStreakBlocksRef = useRef<number>(0);

  // Draggable Right-Sidebar Widgets
  const [widgetOffsets, setWidgetOffsets] = useState<WidgetOffsets>(() => {
    try {
      const raw = localStorage.getItem(WIDGET_OFFSETS_KEY);
      if (raw) return { ...DEFAULT_WIDGET_OFFSETS, ...JSON.parse(raw) };
    } catch {
      // ignore invalid storage
    }
    return DEFAULT_WIDGET_OFFSETS;
  });
  const dragStateRef = useRef<{
    key: WidgetKey;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  // Tasks UI
  const [addingTask, setAddingTask] = useState(false);
  const [newTaskText, setNewTaskText] = useState('');
  const [openMenuTodoId, setOpenMenuTodoId] = useState<string | null>(null);
  const [addingSubtaskForId, setAddingSubtaskForId] = useState<string | null>(null);
  const [subtaskInput, setSubtaskInput] = useState('');

  // Chat UI
  const [chatVisible, setChatVisible] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<RoomChatMessage[]>([]);
  const lastMilestoneRef = useRef<number>(0);

  useEffect(() => {
    const unsub = subscribeRoomMessages(room.id, setMessages);
    return () => unsub();
  }, [room.id, subscribeRoomMessages]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (playlistModalOpen) setPlaylistModalOpen(false);
      else if (roomSettingsOpen) setRoomSettingsOpen(false);
      else if (leaveConfirmOpen) setLeaveConfirmOpen(false);
      else if (inviteOpen) setInviteOpen(false);
      else if (bgPickerOpen) setBgPickerOpen(false);
      else if (soundMixerOpen) setSoundMixerOpen(false);
      else if (timerSettingsOpen) setTimerSettingsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    playlistModalOpen,
    roomSettingsOpen,
    leaveConfirmOpen,
    inviteOpen,
    bgPickerOpen,
    soundMixerOpen,
    timerSettingsOpen,
  ]);

  // Sync timer when work/break mins change
  useEffect(() => {
    setDraftFocusMins(String(room.workMinutes));
    setDraftBreakMins(String(room.breakMinutes));
  }, [room.workMinutes, room.breakMinutes]);

  // Native browser background countdown (Web Worker + Date.now() target timestamp)
  useEffect(() => {
    if (!running) {
      timerEndAtMsRef.current = null;
      return;
    }

    timerCompletedRef.current = false;
    timerEndAtMsRef.current = Date.now() + secondsLeft * 1000;

    const tick = () => {
      const endAt = timerEndAtMsRef.current;
      if (!endAt) return;
      const remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setSecondsLeft(remaining);

      if (remaining <= 0 && !timerCompletedRef.current) {
        timerCompletedRef.current = true;
        const completedPhase = phase;
        const nextPhase: 'focus' | 'break' = completedPhase === 'focus' ? 'break' : 'focus';
        const nextSec = (nextPhase === 'focus' ? room.workMinutes : room.breakMinutes) * 60;
        timerEndAtMsRef.current = Date.now() + nextSec * 1000;
        timerCompletedRef.current = false;
        setPhase(nextPhase);
        setSecondsLeft(nextSec);
        if (timerScope === 'group') {
          updateRoom(room.id, {
            timerRunning: true,
            timerPhase: nextPhase,
            timerRemainingSec: nextSec,
            timerUpdatedAt: new Date().toISOString(),
          }).catch(() => {});
        } else {
          try {
            localStorage.setItem(
              PERSONAL_TIMER_KEY,
              JSON.stringify({
                timerRunning: true,
                timerPhase: nextPhase,
                timerRemainingSec: nextSec,
                timerUpdatedAt: new Date().toISOString(),
              })
            );
          } catch {
            // ignore storage errors
          }
        }
        playTimerChime();
        if (completedPhase === 'focus') {
          const effectiveTag = activeTask?.tag ?? sessionTag;
          logStudySession(room.workMinutes, effectiveTag, activeTask?.title, room.title);
          setTimerNotice(
            activeTask
              ? `+${room.workMinutes}m saved to ${activeTask.title} · Break started`
              : `+${room.workMinutes}m saved · Break started`
          );
          notifyTimerComplete(
            'Focus Session Complete!',
            `+${room.workMinutes}m saved. Break timer is running.`
          );
        } else {
          setTimerNotice('Break complete · Focus started');
          notifyTimerComplete('Break Complete!', 'Next focus block is now running.');
        }
      }
    };

    const stopTicker = createBackgroundTicker(tick);
    return () => stopTicker();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, phase, room.workMinutes, room.breakMinutes, room.id, timerScope]);

  // Live countdown in browser tab title while timer runs
  useEffect(() => {
    const defaultTitle = 'Studyverse — Virtual Library & Mastery Space';
    if (!running || !enteredLobby) {
      document.title = defaultTitle;
      return;
    }
    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    document.title = `${formatted} • ${phase === 'focus' ? 'Focus' : 'Break'} — StudyVerse`;
    return () => {
      document.title = defaultTitle;
    };
  }, [running, enteredLobby, secondsLeft, phase]);

  // Cleanup audio, camera, mic, screen share & room presence on unmount
  useEffect(() => {
    return () => {
      soundscape.stopAll();
      screenStream?.getTracks().forEach((t) => t.stop());
      camStream?.getTracks().forEach((t) => t.stop());
      micStream?.getTracks().forEach((t) => t.stop());
    };
  }, [screenStream, camStream, micStream]);

  useEffect(() => {
    if (camVideoRef.current && camStream && !camOff && enteredLobby) {
      camVideoRef.current.srcObject = camStream;
    }
    if (gridCamVideoRef.current && camStream && !camOff && enteredLobby && cameraGridOpen) {
      gridCamVideoRef.current.srcObject = camStream;
    }
  }, [camStream, camOff, enteredLobby, cameraGridOpen]);

  // Straight 10-minute room stay (Web Worker + Date.now() delta so background tabs count!)
  useEffect(() => {
    if (!enteredLobby) {
      roomEnteredAtMsRef.current = null;
      creditedStreakBlocksRef.current = 0;
      setRoomStaySeconds(0);
      return;
    }

    roomEnteredAtMsRef.current = Date.now();
    creditedStreakBlocksRef.current = 0;

    const tickPresence = () => {
      const enteredAt = roomEnteredAtMsRef.current;
      if (!enteredAt) return;
      const elapsedSec = Math.max(0, Math.floor((Date.now() - enteredAt) / 1000));
      setRoomStaySeconds(elapsedSec);

      const completedBlocks = Math.floor(elapsedSec / 600);
      if (completedBlocks > creditedStreakBlocksRef.current) {
        const deltaBlocks = completedBlocks - creditedStreakBlocksRef.current;
        creditedStreakBlocksRef.current = completedBlocks;
        const minsToCredit = deltaBlocks * 10;
        logStudySession(minsToCredit, sessionTag, '10m straight room focus', room.title)
          .then(() => {
            setStreakNotice(`+${minsToCredit}m straight in room synced to Streak & Monthly Hours!`);
            setTimeout(() => setStreakNotice(null), 5000);
          })
          .catch(() => {});
      }
    };

    const stopPresenceTicker = createBackgroundTicker(tickPresence);
    return () => stopPresenceTicker();
  }, [enteredLobby, logStudySession, sessionTag, room.title]);

  // Server-synced Group Timer & Persistent Personal Timer listener
  useEffect(() => {
    if (timerScope === 'group') {
      const synced = computeContinuousTimerState({
        timerRunning: room.timerRunning,
        timerPhase: room.timerPhase,
        timerRemainingSec: room.timerRemainingSec,
        timerUpdatedAt: room.timerUpdatedAt,
        workMinutes: room.workMinutes,
        breakMinutes: room.breakMinutes,
      });
      setPhase(synced.phase);
      setSecondsLeft(synced.remainingSec);
      setRunning(synced.running);
      if (synced.running) {
        timerEndAtMsRef.current = Date.now() + synced.remainingSec * 1000;
      } else {
        timerEndAtMsRef.current = null;
      }
      return;
    }

    try {
      const raw = localStorage.getItem(PERSONAL_TIMER_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      const synced = computeContinuousTimerState({
        timerRunning: saved.timerRunning,
        timerPhase: saved.timerPhase,
        timerRemainingSec: saved.timerRemainingSec,
        timerUpdatedAt: saved.timerUpdatedAt,
        workMinutes: room.workMinutes,
        breakMinutes: room.breakMinutes,
      });
      setPhase(synced.phase);
      setSecondsLeft(synced.remainingSec);
      setRunning(synced.running);
      if (synced.running) {
        timerEndAtMsRef.current = Date.now() + synced.remainingSec * 1000;
      }
    } catch {
      // ignore invalid storage
    }
  }, [
    timerScope,
    room.timerPhase,
    room.timerRunning,
    room.timerRemainingSec,
    room.timerUpdatedAt,
    room.workMinutes,
    room.breakMinutes,
  ]);

  // Draggable right-sidebar pointer listeners
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const drag = dragStateRef.current;
      if (!drag) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      setWidgetOffsets((prev) => ({
        ...prev,
        [drag.key]: { x: drag.origX + dx, y: drag.origY + dy },
      }));
    };
    const onUp = () => {
      if (!dragStateRef.current) return;
      dragStateRef.current = null;
      setWidgetOffsets((latest) => {
        try {
          localStorage.setItem(WIDGET_OFFSETS_KEY, JSON.stringify(latest));
        } catch {
          // ignore
        }
        return latest;
      });
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const startWidgetDrag = (key: WidgetKey, e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    const cur = widgetOffsets[key];
    dragStateRef.current = {
      key,
      startX: e.clientX,
      startY: e.clientY,
      origX: cur.x,
      origY: cur.y,
    };
  };

  const hasMovedWidgets =
    widgetOffsets.timer.x !== 0 ||
    widgetOffsets.timer.y !== 0 ||
    widgetOffsets.tasks.x !== 0 ||
    widgetOffsets.tasks.y !== 0 ||
    widgetOffsets.chat.x !== 0 ||
    widgetOffsets.chat.y !== 0;

  const resetWidgetLayout = () => {
    setWidgetOffsets(DEFAULT_WIDGET_OFFSETS);
    try {
      localStorage.removeItem(WIDGET_OFFSETS_KEY);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    return () => {
      leaveRoomPresence(room.id).catch(() => {});
    };
  }, [room.id, leaveRoomPresence]);

  useEffect(() => {
    if (screenVideoRef.current && screenStream) {
      screenVideoRef.current.srcObject = screenStream;
    }
  }, [screenStream]);

  const todayTodos = useMemo(
    () => state.todos.filter((t) => t.dateKey === todayKey),
    [state.todos, todayKey]
  );
  const doneCount = todayTodos.filter((t) => t.completed).length;

  // Milestone announcement in chat
  useEffect(() => {
    if (!enteredLobby || todayTodos.length === 0) return;
    const pct = Math.round((doneCount / todayTodos.length) * 100);
    if (pct >= 100 && lastMilestoneRef.current < 100) {
      lastMilestoneRef.current = 100;
      sendRoomMessage(
        room.id,
        `🎉 ${state.displayName} completed 100% of their tasks!`,
        true
      ).catch(() => {});
    } else if (pct >= 50 && pct < 100 && lastMilestoneRef.current < 50) {
      lastMilestoneRef.current = 50;
      sendRoomMessage(
        room.id,
        `🔥 ${state.displayName} is ${pct}% through their tasks. Keep it up!`,
        true
      ).catch(() => {});
    }
  }, [enteredLobby, doneCount, todayTodos.length, state.displayName, room.id, sendRoomMessage]);

  const syncGroupTimer = (nextRunning: boolean, nextPhase: 'focus' | 'break', nextSec: number) => {
    const updatedAt = new Date().toISOString();
    if (timerScope !== 'group') {
      try {
        localStorage.setItem(
          PERSONAL_TIMER_KEY,
          JSON.stringify({
            timerRunning: nextRunning,
            timerPhase: nextPhase,
            timerRemainingSec: nextSec,
            timerUpdatedAt: updatedAt,
          })
        );
      } catch {
        // ignore storage errors
      }
      return;
    }
    updateRoom(room.id, {
      timerRunning: nextRunning,
      timerPhase: nextPhase,
      timerRemainingSec: nextSec,
      timerUpdatedAt: updatedAt,
    }).catch(() => {});
  };

  const switchPhase = (next: 'focus' | 'break') => {
    const nextSec = (next === 'focus' ? room.workMinutes : room.breakMinutes) * 60;
    setRunning(false);
    setPhase(next);
    setSecondsLeft(nextSec);
    syncGroupTimer(false, next, nextSec);
  };

  const handleToggleRunning = () => {
    setTimerNotice(null);
    const next = !running;
    if (next) {
      requestTimerNotificationPermission();
    }
    setRunning(next);
    syncGroupTimer(next, phase, secondsLeft);
  };

  const handleStopAndLog = () => {
    const targetSecs = (phase === 'focus' ? room.workMinutes : room.breakMinutes) * 60;
    const elapsed = targetSecs - secondsLeft;
    setRunning(false);
    setSecondsLeft(targetSecs);
    syncGroupTimer(false, phase, targetSecs);
    if (phase === 'focus') {
      if (elapsed >= 60) {
        const mins = Math.round(elapsed / 60);
        const effectiveTag = activeTask?.tag ?? sessionTag;
        logStudySession(mins, effectiveTag, activeTask?.title, room.title);
        setTimerNotice(
          activeTask ? `+${mins}m logged to ${activeTask.title}` : `+${mins}m logged to Study Stats`
        );
      } else {
        setTimerNotice('Timer reset (focus at least 1m to log)');
      }
    }
  };

  const handleSaveTimerSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const w = Math.max(1, Math.min(240, parseInt(draftFocusMins, 10) || 50));
    const b = Math.max(1, Math.min(60, parseInt(draftBreakMins, 10) || 10));
    const nextSec = (phase === 'focus' ? w : b) * 60;
    updateRoom(room.id, {
      workMinutes: w,
      breakMinutes: b,
      cycle: `${w}/${b}`,
      timerRunning: false,
      timerRemainingSec: nextSec,
      timerUpdatedAt: new Date().toISOString(),
    });
    setRunning(false);
    setSecondsLeft(nextSec);
    setTimerSettingsOpen(false);
  };

  const handleSaveRoomSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateRoom(room.id, {
      title: editTitle.trim() || room.title,
      description: editDesc.trim(),
      access: editAccess,
      micPermission: editMicPerm,
      chatPermission: editChatPerm,
    });
    setRoomSettingsOpen(false);
  };

  const activeYoutubeId = localYoutubeId ?? room.youtubeVideoId ?? null;
  const activeBgSrc =
    localBgUrl || room.customBgUrl || ROOM_COVERS[room.coverKey]?.src || ROOM_COVERS.mountain.src;

  const postYoutubeCommand = (func: string, args: unknown[] = []) => {
    ytIframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: 'command', func, args }),
      '*'
    );
  };

  const toggleAmbientSound = (presetOverride?: SoundPreset) => {
    const targetPreset = presetOverride ?? soundPreset;
    if (audioPlaying && !presetOverride) {
      soundscape.stop();
      postYoutubeCommand('pauseVideo');
      setAudioPlaying(false);
      return;
    }
    if (activeYoutubeId && !presetOverride) {
      soundscape.stop();
      postYoutubeCommand('unMute');
      postYoutubeCommand('setVolume', [Math.round(soundVolume * 100)]);
      postYoutubeCommand('playVideo');
      setAudioPlaying(true);
      return;
    }
    soundscape.start(targetPreset, soundVolume);
    setSoundPreset(targetPreset);
    setAudioPlaying(true);
  };

  const handleVolumeChange = (nextVol: number) => {
    setSoundVolume(nextVol);
    soundscape.setVolume(nextVol);
    postYoutubeCommand('setVolume', [Math.round(nextVol * 100)]);
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // ignore fullscreen denial
    }
  };

  const handleSelectPlaylist = (pl: PlaylistOption) => {
    setLocalPlaylistName(pl.title);
    setLocalYoutubeId(pl.youtubeVideoId || null);
    if (isHost) {
      updateRoom(room.id, {
        playlistName: pl.title,
        music: pl.category,
        youtubeVideoId: pl.youtubeVideoId || '',
        youtubeTitle: pl.title,
      }).catch(() => {});
    }
    setPlaylistModalOpen(false);
    setAudioPlaying(true);
    if (!pl.youtubeVideoId) {
      const preset: SoundPreset =
        pl.category === 'Classical' || pl.category === 'Lo-Fi'
          ? 'brown'
          : pl.category === 'Meditative Ambient'
            ? 'rain'
            : 'pad';
      soundscape.start(preset, soundVolume);
      setSoundPreset(preset);
    } else {
      soundscape.stop();
    }
  };

  const handlePlayCustomYoutube = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractYouTubeVideoId(youtubeUrlInput);
    if (!id) {
      setMediaNotice('Enter a valid YouTube URL or 11-character video ID.');
      setTimeout(() => setMediaNotice(null), 3500);
      return;
    }
    const label = youtubeTitleInput.trim() || `YouTube (${id})`;
    setLocalYoutubeId(id);
    setLocalPlaylistName(label);
    if (isHost) {
      updateRoom(room.id, {
        playlistName: label,
        music: 'YouTube',
        youtubeVideoId: id,
        youtubeTitle: label,
      }).catch(() => {});
    }
    soundscape.stop();
    setAudioPlaying(true);
    setPlaylistModalOpen(false);
  };

  const handleToggleMic = async () => {
    if (!muted) {
      micStream?.getTracks().forEach((t) => t.stop());
      setMicStream(null);
      setMuted(true);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicStream(stream);
      setMuted(false);
    } catch {
      setMediaNotice('Microphone permission blocked in browser.');
      setTimeout(() => setMediaNotice(null), 3500);
    }
  };

  const handleToggleCam = async () => {
    if (!camOff) {
      camStream?.getTracks().forEach((t) => t.stop());
      setCamStream(null);
      setCamOff(true);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      setCamStream(stream);
      setCamOff(false);
    } catch {
      setMediaNotice('Camera permission blocked in browser.');
      setTimeout(() => setMediaNotice(null), 3500);
    }
  };

  const handleApplyCustomBg = (url: string) => {
    const clean = url.trim();
    if (!clean) return;
    setLocalBgUrl(clean);
    if (isHost) {
      updateRoom(room.id, { customBgUrl: clean }).catch(() => {});
    }
    setBgPickerOpen(false);
  };

  const handleUploadBgFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressAvatarFile(file);
      handleApplyCustomBg(dataUrl);
    } catch (err) {
      setMediaNotice(err instanceof Error ? err.message : 'Could not load background image.');
      setTimeout(() => setMediaNotice(null), 3500);
    }
  };

  const handleToggleScreenShare = async () => {
    if (screenStream) {
      screenStream.getTracks().forEach((t) => t.stop());
      setScreenStream(null);
      return;
    }
    try {
      if (navigator.mediaDevices?.getDisplayMedia) {
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        stream.getVideoTracks()[0]?.addEventListener('ended', () => setScreenStream(null));
        setScreenStream(stream);
      }
    } catch {
      // User cancelled screen share prompt
    }
  };

  const handleCopyInvite = () => {
    const url = `${window.location.origin}/?room=${room.id}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleAddInlineTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    addTodo(newTaskText, room.tag, todayKey);
    setNewTaskText('');
    setAddingTask(false);
  };

  // Room keyboard shortcuts (Space = Play/Pause, M = Mic, C = Cam, G = Grid, Z = Zen HUD)
  useEffect(() => {
    if (!enteredLobby) return;
    const onShortcut = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        handleToggleRunning();
      } else if (e.key.toLowerCase() === 'm') {
        handleToggleMic();
      } else if (e.key.toLowerCase() === 'c') {
        handleToggleCam();
      } else if (e.key.toLowerCase() === 'g') {
        setCameraGridOpen((v) => !v);
      } else if (e.key.toLowerCase() === 'z') {
        setZenMode((v) => !v);
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  });

  useEffect(() => {
    try {
      localStorage.setItem(`studyverse_room_scratchpad_${room.id}`, scratchpadText);
    } catch {
      // ignore storage errors
    }
  }, [room.id, scratchpadText]);

  const { pollVotesByPollId, visibleMessages, chatCountByUid } = useMemo(() => {
    const votes: Record<string, Record<string, number>> = {};
    const visible: RoomChatMessage[] = [];
    const counts: Record<string, number> = {};

    for (const m of messages) {
      if (m.text.startsWith('::VOTE::')) {
        try {
          const parsed = JSON.parse(m.text.slice(8)) as { pollId: string; idx: number };
          if (parsed.pollId && typeof parsed.idx === 'number') {
            if (!votes[parsed.pollId]) votes[parsed.pollId] = {};
            votes[parsed.pollId][m.authorUid] = parsed.idx;
          }
        } catch {
          // ignore malformed vote
        }
        continue;
      }
      if (!m.isSystem) {
        counts[m.authorUid] = (counts[m.authorUid] ?? 0) + 1;
      }
      visible.push(m);
    }
    return { pollVotesByPollId: votes, visibleMessages: visible, chatCountByUid: counts };
  }, [messages]);

  const activeStatusObj =
    FOCUS_STATUSES.find((s) => s.id === focusStatus) ?? FOCUS_STATUSES[0];

  const handleSelectFocusStatus = async (status: (typeof FOCUS_STATUSES)[number]) => {
    setFocusStatus(status.id);
    setStatusMenuOpen(false);
    await sendRoomMessage(
      room.id,
      `${status.emoji} ${state.displayName} is now ${status.label}`,
      true,
    ).catch(() => {});
  };

  const handleCopyScratchpad = () => {
    if (!scratchpadText.trim()) return;
    navigator.clipboard?.writeText(scratchpadText).catch(() => {});
    setScratchpadCopied(true);
    setTimeout(() => setScratchpadCopied(false), 1800);
  };

  const handleSaveScratchpadToDailyNote = async () => {
    const trimmed = scratchpadText.trim();
    if (!trimmed) return;
    const existing = state.dailyNotes[todayKey] || '';
    const addition = `[${room.title}]\n${trimmed}`;
    const nextNote = existing.trim() ? `${existing.trim()}\n\n${addition}` : addition;
    await setDailyNote(todayKey, nextNote);
    setScratchpadSaved(true);
    setTimeout(() => setScratchpadSaved(false), 2000);
  };

  const handleCreatePoll = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = pollQuestion.trim();
    const opts = pollOptions.map((o) => o.trim()).filter(Boolean);
    if (!q || opts.length < 2) return;
    const payload: RoomPollPayload = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      q: q.slice(0, 140),
      opts: opts.slice(0, 4).map((o) => o.slice(0, 60)),
    };
    const serialized = `::POLL::${JSON.stringify(payload)}`;
    if (serialized.length > 490) return;
    setPollQuestion('');
    setPollOptions(['', '']);
    setPollCreatorOpen(false);
    await sendRoomMessage(room.id, serialized, false).catch(() => {});
  };

  const handleVotePoll = async (pollId: string, idx: number) => {
    const serialized = `::VOTE::${JSON.stringify({ pollId, idx })}`;
    await sendRoomMessage(room.id, serialized, false).catch(() => {});
  };

  const handleSaveAiKey = (nextKey: string) => {
    setAiApiKey(nextKey);
    try {
      if (nextKey.trim()) {
        localStorage.setItem('studyverse_gemini_key', nextKey.trim());
      } else {
        localStorage.removeItem('studyverse_gemini_key');
      }
    } catch {
      // ignore storage errors
    }
  };

  const askStudyAi = async (promptText: string, presetAction?: 'breakdown' | 'quiz' | 'plan') => {
    const trimmed = promptText.trim();
    if (!trimmed || aiLoading) return;

    const userMsgId = `u-${Date.now()}`;
    setAiMessages((prev) => [...prev, { id: userMsgId, role: 'user', text: trimmed }]);
    setAiInput('');
    setAiLoading(true);

    const pendingTodos = todayTodos.filter((t) => !t.completed).map((t) => t.title);
    const contextSummary = [
      `Room: ${room.title} (${TAG_META[room.tag].label})`,
      `Timer: ${phase} phase, ${Math.ceil(secondsLeft / 60)}m left`,
      activeTask ? `Current task: ${activeTask.title}` : null,
      pendingTodos.length > 0 ? `Pending today: ${pendingTodos.slice(0, 4).join(', ')}` : null,
      scratchpadText.trim() ? `Scratchpad: ${scratchpadText.trim().slice(0, 300)}` : null,
    ]
      .filter(Boolean)
      .join(' | ');

    try {
      if (aiApiKey.trim()) {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(aiApiKey.trim())}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `You are StudyVerse AI, a concise, practical study coach inside a live study room. Context: ${contextSummary}.\nUser request: ${trimmed}\nKeep your answer crisp (under 120 words) and actionable.`,
                    },
                  ],
                },
              ],
            }),
          },
        );
        if (res.ok) {
          const data = (await res.json()) as {
            candidates?: { content?: { parts?: { text?: string }[] } }[];
          };
          const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (reply) {
            setAiMessages((prev) => [
              ...prev,
              { id: `a-${Date.now()}`, role: 'assistant', text: reply },
            ]);
            return;
          }
        }
      }

      // Built-in smart study coach fallback (works offline / without API key)
      let replyText = '';
      let suggestedTasks: string[] | undefined;

      if (presetAction === 'breakdown' || trimmed.toLowerCase().includes('break down')) {
        const target = activeTask?.title || room.title;
        suggestedTasks = [
          `Review core concepts for ${target} (10m)`,
          `Solve 2 practice problems / exercises on ${target}`,
          `Summarize key mistakes & takeaways in Scratchpad`,
        ];
        replyText = `Here is a 3-step micro-plan for "${target}". Click below to add these directly to Today's Tasks:`;
      } else if (presetAction === 'quiz' || trimmed.toLowerCase().includes('quiz')) {
        const topic = scratchpadText.trim()
          ? `your scratchpad notes`
          : `${TAG_META[room.tag].label} (${room.title})`;
        replyText = `Active Recall Prompt (${topic}):\n1. Explain the hardest concept you're studying right now in 2 simple sentences (Feynman check).\n2. What is the edge case or failure mode most people miss?\n3. Write your answer in the Scratchpad before checking notes!`;
      } else if (presetAction === 'plan' || trimmed.toLowerCase().includes('plan')) {
        replyText = `Session Snapshot: ${todayMinutes}m focused today · ${doneCount}/${todayTodos.length} tasks done · ${activeStreakDays}d streak.\nNext ${room.workMinutes}m block: Focus on "${activeTask?.title || pendingTodos[0] || room.title}" with notifications muted, then take a ${room.breakMinutes}m break away from screens.`;
      } else {
        replyText = `Study Coach (${TAG_META[room.tag].label}): For "${trimmed.slice(0, 60)}", try a ${room.workMinutes}-min focused sprint:\n• Define the exact output you want before starting.\n• Write any stuck points in your Room Scratchpad.\n• Tip: Add your Gemini API key via the ⚙️ icon above for full custom Q&A!`;
      }

      setAiMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: replyText, suggestedTasks },
      ]);
    } catch {
      setAiMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: 'Could not reach the AI endpoint right now. Check your API key or try a quick action below.',
        },
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSendReaction = async (emoji: string) => {
    setFloatingEmoji({ id: Date.now(), emoji });
    window.setTimeout(() => setFloatingEmoji(null), 1600);
    await sendRoomMessage(room.id, `${emoji} reacted`, true).catch(() => {});
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const txt = chatInput.trim();
    setChatInput('');
    await sendRoomMessage(room.id, txt, false).catch(() => {});
  };

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const roomLink = `${typeof window !== 'undefined' ? window.location.origin : 'https://studyverse.live'}/?room=${room.id}`;
  const filteredPlaylists =
    playlistCategory === 'All'
      ? PLAYLISTS
      : PLAYLISTS.filter((p) => p.category === playlistCategory);

  return (
    <div className="fixed inset-0 z-40 bg-[#0E0722] text-white overflow-hidden select-none">
      {/* Background Cover, YouTube Video BG, or Active Screen Share */}
      {screenStream ? (
        <video
          ref={screenVideoRef}
          autoPlay
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-contain bg-black"
        />
      ) : (
        <img
          src={activeBgSrc}
          alt={room.title}
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
      {activeYoutubeId && audioPlaying && (
        <iframe
          ref={ytIframeRef}
          key={activeYoutubeId}
          title="YouTube Background Music"
          src={`https://www.youtube.com/embed/${activeYoutubeId}?autoplay=1&loop=1&playlist=${activeYoutubeId}&enablejsapi=1&controls=0&modestbranding=1&rel=0`}
          allow="autoplay; encrypted-media"
          className={
            youtubeAsBg && !screenStream
              ? 'absolute inset-0 w-full h-full object-cover pointer-events-none opacity-95'
              : 'fixed -bottom-10 -right-10 w-2 h-2 opacity-0 pointer-events-none'
          }
        />
      )}
      <div className="absolute inset-0 bg-[#0A051A]/35" />

      {/* Pre-Join Lobby Overlay (matching the video!) */}
      {!enteredLobby && (
        <div className="relative z-50 w-full h-full bg-[#0A051A]/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-6 text-center space-y-4 shadow-2xl">
            <h2 className="text-xl font-bold text-white">{room.title}</h2>
            <p className="text-xs text-[#A299C7]">
              {room.description || 'No one else is in the room yet.'}
            </p>
            <div className="py-1 flex items-center justify-center gap-2 text-xs text-[#9E95C2]">
              <VideoOff className="w-4 h-4 text-violet-400" />
              <span>Don’t worry, your camera will be off to start!</span>
            </div>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={onExit}
                className="px-4 py-2.5 rounded-xl bg-[#24174A] hover:bg-[#2E1F5C] text-xs font-semibold text-white cursor-pointer">
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  joinRoom(room.id).catch(() => {});
                  setEnteredLobby(true);
                }}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#2E6BFF] to-[#8A2BE2] hover:brightness-110 text-sm font-bold text-white cursor-pointer">
                Enter room
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Room HUD */}
      {enteredLobby && zenMode && (
        <div className="fixed top-4 right-4 z-30 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZenMode(false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#120A2A]/90 border border-violet-500/40 text-xs font-bold text-white shadow-xl hover:border-violet-400 cursor-pointer">
            <Eye className="w-3.5 h-3.5 text-violet-300" />
            Show HUD (Z)
          </button>
        </div>
      )}
      {floatingEmoji && (
        <div
          key={floatingEmoji.id}
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 text-5xl animate-bounce pointer-events-none drop-shadow-2xl">
          {floatingEmoji.emoji}
        </div>
      )}
      {enteredLobby && !zenMode && (
        <div className="relative z-10 w-full h-full flex flex-col justify-between p-3 sm:p-4 lg:p-3.5 overflow-y-auto lg:overflow-hidden">
          {/* Top Center Pill */}
          <div className="relative z-20 flex flex-wrap items-center justify-center gap-2 lg:pt-1 pointer-events-none">
            <div className="pointer-events-auto inline-flex items-center gap-3 pl-4 pr-2 py-1.5 rounded-full bg-black/90 backdrop-blur-md shadow-2xl">
              <button
                type="button"
                onClick={() => setLeaveConfirmOpen(true)}
                aria-label="Leave room"
                title="Leave room"
                className="p-1 text-white hover:text-violet-200 cursor-pointer">
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="h-5 w-px bg-white/20" />
              <button
                type="button"
                onClick={() => {
                  if (!isHost) return;
                  setEditTitle(room.title);
                  setEditDesc(room.description);
                  setEditAccess(room.access);
                  setEditMicPerm(room.micPermission);
                  setEditChatPerm(room.chatPermission);
                  setRoomSettingsOpen(true);
                }}
                className="inline-flex items-center gap-2 text-sm sm:text-[15px] font-bold text-white hover:text-violet-200 transition cursor-pointer max-w-[220px] sm:max-w-[340px]">
                <Settings className="w-4 h-4 text-white shrink-0" />
                <span className="truncate">{room.title}</span>
              </button>

              <div className="h-5 w-px bg-white/20" />
              <button
                type="button"
                onClick={() => setInviteOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#5B21F5] hover:bg-[#6D3BFF] text-xs sm:text-sm font-semibold text-white transition cursor-pointer">
                <UserPlus className="w-4 h-4" />
                Add
              </button>
            </div>
          </div>

          {statusMenuOpen && (
            <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-56 rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-2 shadow-2xl space-y-1 animate-soft-in">
              <div className="flex items-center justify-between px-2 py-1">
                <span className="text-[11px] font-bold text-[#9E95C2] uppercase tracking-wider">
                  Focus Status
                </span>
                <button
                  type="button"
                  onClick={() => setStatusMenuOpen(false)}
                  className="text-[#9E95C2] hover:text-white cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {FOCUS_STATUSES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleSelectFocusStatus(st)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    focusStatus === st.id
                      ? 'bg-[#6534FF] text-white'
                      : 'text-gray-200 hover:bg-[#24174A]'
                  }`}>
                  <span className="inline-flex items-center gap-2">
                    <span>{st.emoji}</span>
                    <span>{st.label}</span>
                  </span>
                  {focusStatus === st.id && <Check className="w-3.5 h-3.5" />}
                </button>
              ))}
            </div>
          )}

          {leaderboardOpen && (
            <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-sm rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-4 shadow-2xl space-y-3 animate-soft-in">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <h3 className="text-sm font-bold text-white">Room Scholars</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setLeaderboardOpen(false)}
                  className="text-[#9E95C2] hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-[#0E0722] p-2">
                  <p className="text-[10px] text-[#9E95C2] font-semibold">Room Stay</p>
                  <p className="text-xs font-bold text-white font-mono-tabular">
                    {Math.floor(roomStaySeconds / 60)}m {roomStaySeconds % 60}s
                  </p>
                </div>
                <div className="rounded-xl bg-[#0E0722] p-2">
                  <p className="text-[10px] text-[#9E95C2] font-semibold">Today</p>
                  <p className="text-xs font-bold text-violet-300 font-mono-tabular">
                    {todayMinutes}m
                  </p>
                </div>
                <div className="rounded-xl bg-[#0E0722] p-2">
                  <p className="text-[10px] text-[#9E95C2] font-semibold">Streak</p>
                  <p className="text-xs font-bold text-amber-300 font-mono-tabular">
                    🔥 {activeStreakDays}d
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                {room.participantUids.length === 0 ? (
                  <p className="text-xs text-[#9E95C2]">You are the first scholar here.</p>
                ) : (
                  room.participantUids.map((uid, idx) => {
                    const isRoomHost = uid === room.hostUid;
                    const isMe = uid === state.uid;
                    const profile = state.directoryProfiles.find((pr) => pr.uid === uid);
                    const name = isMe
                      ? state.displayName
                      : profile?.displayName || room.participants[idx] || (isRoomHost ? room.hostName : `Scholar ${idx + 1}`);
                    const initials = isMe
                      ? state.initials
                      : profile?.initials || name.slice(0, 2).toUpperCase();
                    const avatarColor = isMe
                      ? state.avatarColor
                      : profile?.avatarColor || '#6534FF';
                    const photoUrl = isMe ? state.photoUrl : profile?.photoUrl;
                    const msgs = chatCountByUid[uid] ?? 0;
                    return (
                      <div
                        key={uid}
                        className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 ${
                          isMe ? 'bg-violet-600/20 border border-violet-500/35' : 'bg-[#0E0722]'
                        }`}>
                        <span className="text-[11px] font-bold text-[#9E95C2] w-4 font-mono-tabular">
                          #{idx + 1}
                        </span>
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-extrabold text-white shrink-0 overflow-hidden"
                          style={{ backgroundColor: avatarColor }}>
                          {photoUrl ? (
                            <img src={photoUrl} alt={name} className="w-full h-full object-cover" />
                          ) : (
                            initials
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1">
                            <span className="text-xs font-semibold text-white truncate">
                              {name}
                            </span>
                            {isRoomHost && <Crown className="w-3 h-3 text-amber-400 shrink-0" />}
                            {isMe && (
                              <span className="text-[10px] text-violet-300 font-bold">(You)</span>
                            )}
                          </div>
                          <p className="text-[10px] text-[#9E95C2]">
                            {isMe ? `${activeStatusObj.emoji} ${activeStatusObj.label}` : 'Studying live'}
                            {msgs > 0 ? ` · ${msgs} msg${msgs > 1 ? 's' : ''}` : ''}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {shortcutsOpen && (
            <div className="fixed top-16 right-4 z-50 w-60 rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-3.5 shadow-2xl space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">Room Shortcuts</span>
                <button
                  type="button"
                  onClick={() => setShortcutsOpen(false)}
                  className="text-[#9E95C2] hover:text-white cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-1 text-[11px] text-[#C4BBE8]">
                <div className="flex justify-between"><span>Start / Pause timer</span><kbd className="px-1.5 py-0.5 rounded bg-[#0E0722] font-mono">Space</kbd></div>
                <div className="flex justify-between"><span>Mute / Unmute mic</span><kbd className="px-1.5 py-0.5 rounded bg-[#0E0722] font-mono">M</kbd></div>
                <div className="flex justify-between"><span>Toggle camera</span><kbd className="px-1.5 py-0.5 rounded bg-[#0E0722] font-mono">C</kbd></div>
                <div className="flex justify-between"><span>Camera grid</span><kbd className="px-1.5 py-0.5 rounded bg-[#0E0722] font-mono">G</kbd></div>
                <div className="flex justify-between"><span>Zen HUD mode</span><kbd className="px-1.5 py-0.5 rounded bg-[#0E0722] font-mono">Z</kbd></div>
              </div>
            </div>
          )}
          {(streakNotice || mediaNotice) && (
            <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-emerald-600/95 text-white text-xs font-bold shadow-xl">
              {streakNotice || mediaNotice}
            </div>
          )}

          {/* Invite Friends Popover */}
          {inviteOpen && (
            <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-sm rounded-2xl bg-white text-gray-900 p-4 shadow-2xl space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-gray-900">Invite your friends!</h3>
                <button
                  type="button"
                  onClick={() => setInviteOpen(false)}
                  className="text-gray-400 hover:text-gray-700 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center justify-center gap-5 py-1">
                {state.friends.length === 0 ? (
                  <p className="text-xs text-gray-500">
                    Share the room link below to study together!
                  </p>
                ) : (
                  state.friends.slice(0, 3).map((f) => (
                    <div key={f.uid} className="flex flex-col items-center gap-1">
                      <div
                        className="w-11 h-11 rounded-full flex items-center justify-center text-sm font-extrabold text-white overflow-hidden"
                        style={{ backgroundColor: f.avatarColor }}>
                        {f.photoUrl ? (
                          <img src={f.photoUrl} alt={f.name} className="w-full h-full object-cover" />
                        ) : (
                          f.initials
                        )}
                      </div>
                      <span className="text-[11px] font-semibold text-gray-600">{f.name}</span>
                    </div>
                  ))
                )}
              </div>
              <p className="text-center text-[11px] font-semibold text-gray-400">or</p>
              <div>
                <p className="text-xs font-bold text-gray-700 mb-1">Share Room Link</p>
                <div className="flex items-center gap-2 bg-gray-100 rounded-xl pl-3 pr-1 py-1">
                  <span className="flex-1 text-xs text-gray-500 truncate font-mono-tabular">
                    {roomLink}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer">
                    <Copy className="w-3 h-3" />
                    {copiedLink ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Middle Row: Left Floating Pill + Right 3-Widget Stack */}
          <div className="flex-1 flex flex-col lg:flex-row justify-between gap-4 py-3 min-h-0 lg:absolute lg:inset-3.5 lg:py-0 lg:pointer-events-none [&>*]:pointer-events-auto">
            {/* Left Floating Rail */}
            <div className="hidden lg:flex w-[104px] shrink-0 flex-col items-center justify-between py-3.5 px-3 rounded-[20px] bg-[#0A0D1A]/95 backdrop-blur-md self-stretch shadow-2xl">
              <div className="flex flex-col items-center gap-3.5 w-full">
                <div className="relative">
                  <div className="w-[76px] h-[76px] rounded-full bg-amber-400 text-white flex items-center justify-center text-3xl font-extrabold overflow-hidden">
                    {!camOff && camStream ? (
                      <video
                        ref={camVideoRef}
                        autoPlay
                        muted
                        playsInline
                        className="w-full h-full object-cover scale-x-[-1]"
                      />
                    ) : state.photoUrl ? (
                      <img
                        src={state.photoUrl}
                        alt={state.displayName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      state.initials
                    )}
                  </div>
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#0B061D] flex items-center justify-center">
                    <Crown className="w-2.5 h-2.5 text-amber-400" />
                  </span>
                  <span
                    className={`absolute -bottom-0.5 -left-0.5 w-4 h-4 rounded-full flex items-center justify-center ${
                      muted ? 'bg-rose-500' : 'bg-emerald-500'
                    }`}>
                    {muted ? (
                      <MicOff className="w-2.5 h-2.5 text-white" />
                    ) : (
                      <Mic className="w-2.5 h-2.5 text-white" />
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMoreMenuOpen((v) => !v)}
                    title="Room options"
                    className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#1C123B] border border-white/20 flex items-center justify-center text-[8px] text-white cursor-pointer">
                    •••
                  </button>
                </div>

                {/* Other live participants in the room */}
                {room.participantUids.some((uid) => uid !== state.uid) && (
                  <div className="w-full flex flex-col items-center gap-2.5 pt-1 pb-2.5 px-1.5 border-b border-white/10 max-h-[260px] overflow-y-auto overflow-x-visible">
                    {room.participantUids.map((uid, idx) => {
                      if (uid === state.uid) return null;
                      const isParticipantHost = uid === room.hostUid;
                      const profile = state.directoryProfiles.find((pr) => pr.uid === uid);
                      const name =
                        profile?.displayName ||
                        room.participants[idx] ||
                        (isParticipantHost ? room.hostName : `Scholar ${idx + 1}`);
                      const initials = profile?.initials || name.slice(0, 2).toUpperCase();
                      const avatarColor = profile?.avatarColor || '#6534FF';
                      return (
                        <button
                          key={uid}
                          type="button"
                          onClick={() => setLeaderboardOpen(true)}
                          title={`${name}${isParticipantHost ? ' (Host)' : ''} — Studying in room`}
                          className="relative group cursor-pointer shrink-0">
                          <div
                            className="w-[64px] h-[64px] rounded-full flex items-center justify-center text-xl font-extrabold text-white overflow-hidden ring-2 ring-emerald-400/50 group-hover:ring-violet-400 transition"
                            style={{ backgroundColor: avatarColor }}>
                            {profile?.photoUrl ? (
                              <img
                                src={profile.photoUrl}
                                alt={name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              initials
                            )}
                          </div>
                          {isParticipantHost && (
                            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#0B061D] flex items-center justify-center">
                              <Crown className="w-2.5 h-2.5 text-amber-400" />
                            </span>
                          )}
                          <span className="block text-[9px] text-[#C4BBE8] font-semibold truncate max-w-[60px] mt-0.5 text-center mx-auto">
                            {name.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setInviteOpen((v) => !v)}
                  title="Invite friends"
                  className="w-[76px] h-[76px] rounded-full bg-[#1F2433] hover:bg-[#2A3044] flex items-center justify-center transition cursor-pointer">
                  <Plus className="w-8 h-8 text-white/85" strokeWidth={1.75} />
                </button>

                <button
                  type="button"
                  onClick={() => setCameraGridOpen((v) => !v)}
                  title={cameraGridOpen ? 'Hide camera grid' : 'Show active cameras in main area'}
                  className={`w-[76px] h-[76px] rounded-full flex items-center justify-center transition cursor-pointer ${
                    cameraGridOpen
                      ? 'bg-[#5B21F5] text-white shadow-lg shadow-violet-600/40'
                      : 'bg-[#1F2433] hover:bg-[#2A3044] text-white/85'
                  }`}>
                  <LayoutGrid className="w-8 h-8 fill-current" strokeWidth={1.5} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setAiOpen((v) => !v)}
                title="StudyVerse AI Coach"
                className={`relative w-[76px] h-[76px] rounded-xl border flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                  aiOpen
                    ? 'bg-[#5B21F5] border-violet-300 text-white shadow-lg shadow-violet-600/40'
                    : 'bg-gradient-to-br from-[#8EC5FF] to-[#A78BFA] border-white/20 hover:brightness-110 text-[#1A1240]'
                }`}>
                <Sparkles className="w-6 h-6" />
                <span className="text-[11px] font-extrabold tracking-wider uppercase">
                  AI
                </span>
              </button>
            </div>

            {/* StudyVerse AI Study Coach Drawer */}
            {aiOpen && (
              <div className="fixed left-4 lg:left-[116px] bottom-20 z-50 w-[92vw] max-w-sm rounded-2xl bg-[#161030]/96 border border-violet-500/40 shadow-2xl backdrop-blur-md flex flex-col overflow-hidden animate-soft-in">
                <div className="flex items-center justify-between px-4 py-3 bg-[#6534FF]">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-white" />
                    <span className="text-xs font-bold text-white">StudyVerse AI Coach</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAiKeyOpen((v) => !v)}
                      title="Configure Gemini API key (optional)"
                      className="text-white/80 hover:text-white cursor-pointer">
                      <Settings className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAiOpen(false)}
                      className="text-white/80 hover:text-white cursor-pointer">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {aiKeyOpen && (
                  <div className="px-3.5 py-2.5 bg-[#0E0722] border-b border-[#2D1F5B] space-y-1.5">
                    <p className="text-[10px] text-[#9E95C2]">
                      Optional: Paste a Gemini API key for live AI answers (stored locally in your browser).
                    </p>
                    <input
                      type="password"
                      value={aiApiKey}
                      onChange={(e) => handleSaveAiKey(e.target.value)}
                      placeholder="AIza... (leave blank for built-in coach)"
                      className="w-full rounded-lg bg-[#190F36] border border-[#2D1F5B] px-2.5 py-1.5 text-[11px] text-white focus:outline-none focus:border-violet-500"
                    />
                  </div>
                )}

                <div className="p-3 space-y-2.5 max-h-64 overflow-y-auto">
                  {aiMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-xl px-3 py-2 text-xs leading-relaxed whitespace-pre-line ${
                        msg.role === 'user'
                          ? 'bg-[#6534FF]/30 border border-violet-400/30 text-white ml-6'
                          : 'bg-[#0E0722] border border-white/10 text-gray-200 mr-4'
                      }`}>
                      <p>{msg.text}</p>
                      {msg.suggestedTasks && msg.suggestedTasks.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {msg.suggestedTasks.map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => addTodo(t, room.tag, todayKey)}
                              className="w-full text-left flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-violet-600/25 hover:bg-violet-600/45 text-[11px] font-semibold text-violet-200 cursor-pointer">
                              <span className="truncate">+ {t}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  {aiLoading && (
                    <p className="text-[11px] text-violet-300 animate-pulse px-1">
                      Thinking...
                    </p>
                  )}
                </div>

                <div className="px-3 pb-2 flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => askStudyAi('Break down my current task', 'breakdown')}
                    className="px-2.5 py-1 rounded-full bg-[#22174A] hover:bg-violet-600/40 text-[10px] font-bold text-violet-200 cursor-pointer">
                    Break down task
                  </button>
                  <button
                    type="button"
                    onClick={() => askStudyAi('Quiz me on my notes', 'quiz')}
                    className="px-2.5 py-1 rounded-full bg-[#22174A] hover:bg-violet-600/40 text-[10px] font-bold text-violet-200 cursor-pointer">
                    Quiz me
                  </button>
                  <button
                    type="button"
                    onClick={() => askStudyAi('Plan my next focus block', 'plan')}
                    className="px-2.5 py-1 rounded-full bg-[#22174A] hover:bg-violet-600/40 text-[10px] font-bold text-violet-200 cursor-pointer">
                    Plan block
                  </button>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    askStudyAi(aiInput);
                  }}
                  className="p-2.5 border-t border-white/10 bg-[#0E0722] flex items-center gap-2">
                  <input
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    placeholder="Ask StudyVerse AI..."
                    className="flex-1 bg-transparent text-xs text-white placeholder:text-[#7E74A8] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={aiLoading || !aiInput.trim()}
                    className="p-1.5 rounded-lg bg-[#6534FF] hover:bg-violet-500 disabled:opacity-40 text-white cursor-pointer">
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            )}

            {/* Center Stage: Floating Resizable Camera Window */}
            <div className="flex-1 flex items-start justify-start min-w-0 px-2 pt-1">
              {cameraGridOpen && (
                <div className="relative w-full max-w-[440px] min-w-[280px] min-h-[240px] resize overflow-auto rounded-xl bg-[#050818]/95 border border-white/15 p-4 shadow-2xl flex flex-col justify-center animate-soft-in">
                  <button
                    type="button"
                    onClick={() => setCameraGridOpen(false)}
                    aria-label="Close camera window"
                    className="absolute top-2.5 right-2.5 text-gray-400 hover:text-white cursor-pointer z-10">
                    <X className="w-4 h-4" />
                  </button>

                  {camOff || !camStream ? (
                    <div className="flex items-center justify-center gap-3 py-10 px-4 text-gray-300">
                      <EyeOff className="w-6 h-6 text-gray-400 shrink-0" />
                      <p className="text-sm font-medium">No one has turned on their camera yet</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3">
                      <div className="relative aspect-video rounded-lg overflow-hidden bg-black border border-violet-400/50">
                        <video
                          ref={gridCamVideoRef}
                          autoPlay
                          muted
                          playsInline
                          className="w-full h-full object-cover scale-x-[-1]"
                        />
                        <div className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/70 text-[11px] font-bold text-white">
                          {muted ? (
                            <MicOff className="w-3 h-3 text-rose-400" />
                          ) : (
                            <Mic className="w-3 h-3 text-emerald-400" />
                          )}
                          <span>{state.displayName} (You)</span>
                        </div>
                      </div>

                      {room.participants
                        .filter((initials) => initials !== state.initials)
                        .map((initials, idx) => (
                          <div
                            key={`${initials}-${idx}`}
                            className="relative aspect-video rounded-lg overflow-hidden bg-[#12162D] border border-white/10 flex flex-col items-center justify-center gap-1.5">
                            <div className="w-11 h-11 rounded-full bg-[#6534FF] text-white flex items-center justify-center text-sm font-extrabold">
                              {initials}
                            </div>
                            <span className="text-[11px] font-medium text-gray-400">
                              Camera off
                            </span>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right 3-Widget Unified Panel (Draggable Cards) */}
            <div className="w-full lg:w-[268px] xl:w-[268px] rounded-[20px] bg-[#0A0D1A]/95 backdrop-blur-md p-3 flex flex-col gap-2.5 lg:h-full min-h-0 shadow-2xl">
              {/* 1. Group / Personal Timer */}
              <div
                style={{
                  transform: `translate3d(${widgetOffsets.timer.x}px, ${widgetOffsets.timer.y}px, 0)`,
                }}
                className="relative z-30 rounded-xl bg-[#1E2133] overflow-hidden overflow-visible">
                <div
                  onPointerDown={(e) => startWidgetDrag('timer', e)}
                  className="flex items-center justify-between px-3 py-2 rounded-t-xl bg-[#5B21F5] touch-none cursor-grab active:cursor-grabbing">
                  <button
                    type="button"
                    onClick={() => setTimerScope((s) => (s === 'group' ? 'personal' : 'group'))}
                    className="text-[15px] font-bold text-white cursor-pointer">
                    {timerScope === 'group' ? 'Group timer' : 'Personal timer'}
                    <ChevronDown className="inline w-4 h-4 ml-0.5 -mt-0.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimerSettingsOpen((v) => !v)}
                    aria-label="Timer settings"
                    className="text-white/90 hover:text-white cursor-pointer">
                    <Settings className="w-4 h-4" />
                  </button>
                </div>

                {/* Group Timer Settings Popover */}
                {timerSettingsOpen && (
                  <form
                    onSubmit={handleSaveTimerSettings}
                    className="absolute right-0 top-10 z-30 w-64 rounded-xl bg-white text-gray-900 p-3.5 shadow-2xl space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-900">Group timer settings</span>
                      <button
                        type="button"
                        onClick={() => setTimerSettingsOpen(false)}
                        className="text-gray-400 hover:text-gray-700 cursor-pointer">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 mb-1">
                          Focus time (m)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={240}
                          value={draftFocusMins}
                          onChange={(e) => setDraftFocusMins(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs font-semibold text-gray-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 mb-1">
                          Break time (m)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={60}
                          value={draftBreakMins}
                          onChange={(e) => setDraftBreakMins(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs font-semibold text-gray-900"
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {[
                        { label: '25/5', w: '25', b: '5' },
                        { label: '50/10', w: '50', b: '10' },
                        { label: '90/20', w: '90', b: '20' },
                      ].map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => {
                            setDraftFocusMins(p.w);
                            setDraftBreakMins(p.b);
                          }}
                          className="flex-1 py-1 rounded-md bg-violet-50 hover:bg-violet-100 text-[10px] font-bold text-violet-700 cursor-pointer">
                          {p.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="submit"
                      className="w-full py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer">
                      Save
                    </button>
                    <div className="flex items-center justify-between gap-1 pt-0.5">
                      <span className="text-[10px] font-semibold text-gray-500">Log tag:</span>
                      <div className="flex items-center gap-1">
                        {(['icpc', 'mit', 'math', 'school'] as SubjectTag[]).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setSessionTag(t)}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                              sessionTag === t
                                ? 'bg-violet-600 text-white'
                                : 'bg-gray-100 text-gray-600 hover:text-gray-900'
                            }`}>
                            {TAG_META[t].label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        downloadFocusReceipt({
                          displayName: state.displayName,
                          todayMinutes,
                          activeStreakDays,
                          tasksCompleted: doneCount,
                          topTagLabel: TAG_META[activeTask?.tag ?? sessionTag].label,
                          roomTitle: room.title,
                        })
                      }
                      className="w-full py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-[11px] font-semibold text-gray-700 inline-flex items-center justify-center gap-1.5 transition cursor-pointer">
                      <Share2 className="w-3 h-3 text-violet-600" />
                      Share Focus Card
                    </button>
                  </form>
                )}

                <div className="px-3 pt-2.5 pb-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                    <span className="text-[38px] leading-none text-white font-digital">
                      {formatTimer(secondsLeft)}
                    </span>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleStopAndLog}
                        title="Stop & save session"
                        className="w-8 h-8 rounded-full bg-black/40 border border-white/25 hover:bg-white/10 flex items-center justify-center cursor-pointer">
                        <Square className="w-3.5 h-3.5 text-white" />
                      </button>
                      <button
                        type="button"
                        onClick={handleToggleRunning}
                        aria-label={running ? 'Pause timer' : 'Start timer'}
                        className="w-8 h-8 rounded-full bg-[#5B21F5] hover:bg-[#6D3BFF] flex items-center justify-center cursor-pointer shadow">
                        {running ? (
                          <Pause className="w-4 h-4 text-white" />
                        ) : (
                          <Play className="w-4 h-4 text-white ml-0.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => switchPhase('focus')}
                      className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                        phase === 'focus'
                          ? 'bg-white/15 text-white'
                          : 'bg-white/5 text-white/35 hover:text-white'
                      }`}>
                      <User className="w-3.5 h-3.5" />
                      Focus time
                    </button>
                    <button
                      type="button"
                      onClick={() => switchPhase('break')}
                      className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                        phase === 'break'
                          ? 'bg-white/15 text-white'
                          : 'bg-white/5 text-white/35 hover:text-white'
                      }`}>
                      <Coffee className="w-3.5 h-3.5" />
                      Break time
                    </button>
                  </div>

                  {timerNotice && (
                    <p className="text-[11px] font-semibold text-emerald-400 text-center">
                      {timerNotice}
                    </p>
                  )}

                </div>
              </div>

              {/* 2. My tasks */}
              <div
                style={{
                  transform: `translate3d(${widgetOffsets.tasks.x}px, ${widgetOffsets.tasks.y}px, 0)`,
                }}
                className="relative z-20 rounded-xl bg-[#1E2133] overflow-hidden flex flex-col">
                <div
                  onPointerDown={(e) => startWidgetDrag('tasks', e)}
                  className="flex items-center justify-between px-3 py-2 rounded-t-xl bg-[#5B21F5] touch-none cursor-grab active:cursor-grabbing">
                  <span className="text-[15px] font-bold text-white inline-flex items-center gap-0.5">My tasks <ChevronDown className="w-4 h-4" /></span>
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/35 text-xs font-semibold text-white">
                    <span className="w-3.5 h-3.5 rounded-full border-2 border-emerald-400" />
                    {doneCount}/{todayTodos.length}
                  </span>
                </div>

                <div className="p-3 space-y-2 min-h-[120px] max-h-48 overflow-y-auto">
                  {todayTodos.length === 0 && !addingTask && (
                    <p className="text-xs text-[#9E95C2]">No tasks for today yet.</p>
                  )}

                  {todayTodos.map((todo) => (
                    <div key={todo.id} className="space-y-1">
                      <div
                        className={`relative flex items-center gap-2 rounded-lg px-1.5 py-1 ${
                          todo.isCurrent ? 'bg-violet-500/15 ring-1 ring-violet-400/30' : ''
                        }`}>
                        <button
                          type="button"
                          onClick={() => toggleTodo(todo.id)}
                          className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 cursor-pointer ${
                            todo.completed
                              ? 'bg-emerald-500 border-emerald-500'
                              : 'border-gray-400 hover:border-violet-400'
                          }`}>
                          {todo.completed && <Check className="w-3 h-3 text-white" />}
                        </button>

                        <span
                          onClick={() => toggleTodo(todo.id)}
                          className={`flex-1 text-xs font-medium truncate cursor-pointer ${
                            todo.completed ? 'line-through text-gray-400' : 'text-gray-100'
                          }`}>
                          {todo.title}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuTodoId((cur) => (cur === todo.id ? null : todo.id))
                          }
                          className="text-gray-400 hover:text-white cursor-pointer p-0.5">
                          <MoreHorizontal className="w-3.5 h-3.5" />
                        </button>

                        {openMenuTodoId === todo.id && (
                          <div className="absolute right-0 top-7 z-30 w-40 rounded-xl bg-[#1E1442] border border-[#352668] p-1 shadow-xl text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setCurrentTodo(todo.id);
                                setOpenMenuTodoId(null);
                              }}
                              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-violet-600/30 text-left text-gray-100 cursor-pointer">
                              <Star className="w-3 h-3 text-amber-400" />
                              {todo.isCurrent ? 'Unset current' : 'Set as current'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setAddingSubtaskForId(todo.id);
                                setOpenMenuTodoId(null);
                              }}
                              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-violet-600/30 text-left text-gray-100 cursor-pointer">
                              <Plus className="w-3 h-3 text-violet-300" />
                              Create a subtask
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                deleteTodo(todo.id);
                                setOpenMenuTodoId(null);
                              }}
                              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-rose-500/20 text-left text-rose-300 cursor-pointer">
                              <Trash2 className="w-3 h-3" />
                              Delete task
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Subtasks */}
                      {todo.subtasks.length > 0 && (
                        <div className="pl-6 space-y-1">
                          {todo.subtasks.map((sub) => (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => toggleSubtask(todo.id, sub.id)}
                              className="w-full flex items-center gap-2 text-left cursor-pointer">
                              <span
                                className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${
                                  sub.done
                                    ? 'bg-emerald-500 border-emerald-500'
                                    : 'border-gray-500'
                                }`}>
                                {sub.done && <Check className="w-2.5 h-2.5 text-white" />}
                              </span>
                              <span
                                className={`text-[11px] truncate ${
                                  sub.done ? 'line-through text-gray-500' : 'text-gray-300'
                                }`}>
                                {sub.title}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {addingSubtaskForId === todo.id && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!subtaskInput.trim()) return;
                            addSubtask(todo.id, subtaskInput);
                            setSubtaskInput('');
                            setAddingSubtaskForId(null);
                          }}
                          className="pl-6 flex gap-1.5">
                          <input
                            autoFocus
                            placeholder="Subtask..."
                            value={subtaskInput}
                            onChange={(e) => setSubtaskInput(e.target.value)}
                            className="flex-1 rounded-md bg-[#0E0722] border border-[#2D1F5B] px-2 py-1 text-[11px] text-white focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="px-2 py-1 rounded-md bg-violet-600 text-[11px] font-bold text-white cursor-pointer">
                            Add
                          </button>
                        </form>
                      )}
                    </div>
                  ))}

                  {addingTask ? (
                    <form onSubmit={handleAddInlineTask} className="flex gap-1.5 pt-1">
                      <input
                        autoFocus
                        placeholder="New task..."
                        value={newTaskText}
                        onChange={(e) => setNewTaskText(e.target.value)}
                        className="flex-1 rounded-lg bg-[#0E0722] border border-[#2D1F5B] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-violet-500"
                      />
                      <button
                        type="submit"
                        className="px-2.5 py-1.5 rounded-lg bg-violet-600 text-xs font-bold text-white cursor-pointer">
                        Add
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAddingTask(true)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-violet-300 hover:text-white pt-1 cursor-pointer">
                      <Plus className="w-3.5 h-3.5" />
                      Add new task
                    </button>
                  )}
                </div>
              </div>

              {/* 3. Chat */}
              <div
                style={{
                  transform: `translate3d(${widgetOffsets.chat.x}px, ${widgetOffsets.chat.y}px, 0)`,
                }}
                className="relative z-10 flex-1 min-h-[160px] rounded-xl bg-[#1E2133] overflow-hidden flex flex-col overflow-hidden">
                <div
                  onPointerDown={(e) => startWidgetDrag('chat', e)}
                  className="flex items-center justify-between px-4 py-2.5 bg-[#6534FF] shrink-0 touch-none cursor-grab active:cursor-grabbing">
                  <span className="text-sm font-bold text-white">Chat <ChevronDown className="inline w-4 h-4 -mt-0.5" /></span>
                  <button
                    type="button"
                    onClick={() => setChatVisible((v) => !v)}
                    aria-label="Toggle chat"
                    className="text-white/90 hover:text-white cursor-pointer">
                    {chatVisible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                </div>

                {chatVisible && (
                  <div className="flex-1 flex flex-col justify-between p-3 gap-2 min-h-0">
                    <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                      {visibleMessages.length === 0 ? (
                        <p className="text-xs text-[#9E95C2]">
                          Welcome to the chat!
                        </p>
                      ) : (
                        visibleMessages.map((m) => {
                          if (m.text.startsWith('::POLL::')) {
                            try {
                              const poll = JSON.parse(m.text.slice(8)) as RoomPollPayload;
                              const voteMap = pollVotesByPollId[poll.id] ?? {};
                              const voteEntries = Object.values(voteMap);
                              const totalVotes = voteEntries.length;
                              const myVote = state.uid ? voteMap[state.uid] : undefined;
                              return (
                                <div
                                  key={m.id}
                                  className="rounded-xl bg-[#22243B] border border-violet-500/30 p-2.5 space-y-2">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[10px] font-bold text-violet-300 uppercase tracking-wider">
                                      📊 {m.authorName}’s Poll
                                    </span>
                                    <span className="text-[10px] text-[#9E95C2] font-mono-tabular">
                                      {totalVotes} vote{totalVotes === 1 ? '' : 's'}
                                    </span>
                                  </div>
                                  <p className="text-xs font-bold text-white leading-snug">
                                    {poll.q}
                                  </p>
                                  <div className="space-y-1">
                                    {poll.opts.map((opt, idx) => {
                                      const count = voteEntries.filter((v) => v === idx).length;
                                      const pct =
                                        totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                                      const chosen = myVote === idx;
                                      return (
                                        <button
                                          key={`${poll.id}-${idx}`}
                                          type="button"
                                          onClick={() => handleVotePoll(poll.id, idx)}
                                          className={`relative w-full text-left rounded-lg px-2.5 py-1.5 text-[11px] overflow-hidden border transition cursor-pointer ${
                                            chosen
                                              ? 'border-violet-400 bg-violet-600/25 text-white font-semibold'
                                              : 'border-white/10 bg-[#16192C] text-gray-200 hover:border-violet-400/50'
                                          }`}>
                                          <div
                                            className="absolute inset-y-0 left-0 bg-violet-500/25 transition-all"
                                            style={{ width: `${pct}%` }}
                                          />
                                          <div className="relative flex items-center justify-between gap-2">
                                            <span className="truncate">{opt}</span>
                                            <span className="font-mono-tabular text-[10px] text-violet-200 shrink-0">
                                              {pct}%
                                            </span>
                                          </div>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            } catch {
                              // fall through to normal rendering
                            }
                          }
                          return (
                            <p key={m.id} className="text-xs leading-relaxed text-gray-200">
                              {!m.isSystem && (
                                <span className="font-bold text-violet-300">{m.authorName}: </span>
                              )}
                              <span className={m.isSystem ? 'text-[#9E95C2]' : ''}>{m.text}</span>
                            </p>
                          );
                        })
                      )}
                    </div>

                    {pollCreatorOpen && (
                      <form
                        onSubmit={handleCreatePoll}
                        className="rounded-xl bg-[#22243B] border border-violet-500/35 p-2.5 space-y-2 shrink-0">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-violet-200">
                            Create Room Poll
                          </span>
                          <button
                            type="button"
                            onClick={() => setPollCreatorOpen(false)}
                            className="text-[#9E95C2] hover:text-white cursor-pointer">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <input
                          placeholder="Ask a question..."
                          value={pollQuestion}
                          onChange={(e) => setPollQuestion(e.target.value)}
                          maxLength={140}
                          className="w-full rounded-lg bg-[#0E0722] border border-[#2D1F5B] px-2.5 py-1 text-xs text-white focus:outline-none focus:border-violet-500"
                        />
                        <div className="space-y-1">
                          {pollOptions.map((opt, idx) => (
                            <input
                              key={idx}
                              placeholder={`Option ${idx + 1}`}
                              value={opt}
                              onChange={(e) =>
                                setPollOptions((prev) =>
                                  prev.map((v, i) => (i === idx ? e.target.value : v)),
                                )
                              }
                              maxLength={60}
                              className="w-full rounded-lg bg-[#0E0722] border border-[#2D1F5B] px-2.5 py-1 text-[11px] text-white focus:outline-none focus:border-violet-500"
                            />
                          ))}
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          {pollOptions.length < 4 ? (
                            <button
                              type="button"
                              onClick={() => setPollOptions((prev) => [...prev, ''])}
                              className="text-[11px] font-semibold text-violet-300 hover:text-white cursor-pointer">
                              + Add option
                            </button>
                          ) : (
                            <span />
                          )}
                          <button
                            type="submit"
                            className="px-3 py-1 rounded-lg bg-[#6534FF] hover:bg-violet-500 text-[11px] font-bold text-white cursor-pointer">
                            Post Poll
                          </button>
                        </div>
                      </form>
                    )}

                    {reactionsOpen && (
                      <div className="flex items-center justify-between gap-1">
                        {['🔥', '🎯', '⚡', '👏', '☕'].map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => {
                              handleSendReaction(emoji);
                              setReactionsOpen(false);
                            }}
                            title={`React ${emoji}`}
                            className="flex-1 py-1 rounded-lg bg-[#22243B] hover:bg-violet-600/40 text-sm transition cursor-pointer">
                            {emoji}
                          </button>
                        ))}
                      </div>
                    )}

                    <form
                      onSubmit={handleSendChat}
                      className="flex items-center gap-2 rounded-xl bg-[#22243B] border border-white/5 px-3 py-2 shrink-0">
                      <input
                        placeholder="Say something..."
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        className="flex-1 bg-transparent text-xs text-white placeholder:text-[#8E93B5] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setPollCreatorOpen((v) => !v);
                          setReactionsOpen(false);
                        }}
                        aria-label="Create poll"
                        title="Create room poll"
                        className={`cursor-pointer ${
                          pollCreatorOpen ? 'text-violet-300' : 'text-[#9E95C2] hover:text-white'
                        }`}>
                        <BarChart2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReactionsOpen((v) => !v);
                          setPollCreatorOpen(false);
                        }}
                        aria-label="Quick reactions"
                        className="text-[#9E95C2] hover:text-white cursor-pointer">
                        <Smile className="w-4 h-4" />
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Floating Media / Controls Pill */}
          <div className="relative z-20 flex justify-center pt-1 pointer-events-none">
            <div className="pointer-events-auto inline-flex items-center gap-3.5 sm:gap-5 pl-2 pr-5 py-2 rounded-full bg-black/90 backdrop-blur-md shadow-xl max-w-full">
              <button
                type="button"
                onClick={() => setPlaylistModalOpen(true)}
                className="inline-flex items-center gap-2 text-sm font-semibold text-white hover:text-violet-300 transition cursor-pointer max-w-[170px] sm:max-w-[220px]">
                <span className="w-8 h-8 rounded-full bg-[#2A2350] ring-1 ring-white/40 flex items-center justify-center shrink-0">
                  <Music2 className="w-3 h-3 text-white" />
                </span>
                <span className="truncate">{localPlaylistName || room.playlistName || room.music}</span>
              </button>

              <div className="h-4 w-px bg-white/15" />

              <button
                type="button"
                onClick={() => setSoundMixerOpen((v) => !v)}
                title="Soundscape & volume"
                className="text-gray-200 hover:text-white cursor-pointer">
                {audioPlaying ? (
                  <Volume2 className="w-5 h-5 text-violet-400" />
                ) : (
                  <VolumeX className="w-5 h-5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setBgPickerOpen((v) => !v)}
                title="Change background"
                className="text-gray-200 hover:text-white cursor-pointer">
                <ImageIcon className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => setZenMode((v) => !v)}
                title="Toggle Zen HUD (Z)"
                className="w-[22px] h-[22px] rounded-full bg-[#5B21F5] ring-2 ring-white/80 hover:scale-110 transition cursor-pointer"
              />

              <div className="h-4 w-px bg-white/15" />

              <button
                type="button"
                onClick={handleToggleCam}
                title={camOff ? 'Turn camera on' : 'Turn camera off'}
                className={`cursor-pointer ${camOff ? 'text-rose-400' : 'text-emerald-400'}`}>
                {camOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
              </button>

              <button
                type="button"
                onClick={handleToggleMic}
                title={muted ? 'Unmute mic' : 'Mute mic'}
                className={`cursor-pointer ${muted ? 'text-rose-400' : 'text-emerald-400'}`}>
                {muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              <button
                type="button"
                onClick={handleToggleScreenShare}
                title="Share screen preview"
                className={`cursor-pointer ${screenStream ? 'text-emerald-400' : 'text-gray-200 hover:text-white'}`}>
                <MonitorUp className="w-5 h-5" />
              </button>

              <div className="h-5 w-px bg-white/20" />

              <button
                type="button"
                onClick={() => setMoreMenuOpen((v) => !v)}
                title="More room options"
                className="text-gray-200 hover:text-white cursor-pointer">
                <MoreHorizontal className="w-5 h-5" />
              </button>
            </div>
          </div>

          {moreMenuOpen && (
            <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 w-60 rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-2.5 shadow-2xl space-y-1 text-xs animate-soft-in">
              <div className="px-2.5 py-1.5 rounded-lg bg-[#0E0722] flex items-center justify-between font-mono-tabular">
                <span className="text-amber-200 font-semibold">🔥 {activeStreakDays}d streak</span>
                <span className="text-violet-300 font-bold">
                  {Math.min(10, Math.floor((roomStaySeconds % 600) / 60))}/10m
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  setScratchpadOpen((v) => !v);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-[#24174A] text-gray-200 cursor-pointer">
                <NotebookPen className="w-3.5 h-3.5 text-violet-300" />
                Room scratchpad
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  handleToggleFullscreen();
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-[#24174A] text-gray-200 cursor-pointer">
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 text-violet-300" /> : <Maximize2 className="w-3.5 h-3.5 text-violet-300" />}
                {isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              </button>
              <button
                type="button"
                onClick={() => toggleFavoriteRoom(room.id)}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-[#24174A] text-gray-200 cursor-pointer">
                <Heart className={`w-3.5 h-3.5 ${isFavorite ? 'fill-rose-500 text-rose-500' : 'text-violet-300'}`} />
                {isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  setStatusMenuOpen(true);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-[#24174A] text-gray-200 cursor-pointer">
                <span>{activeStatusObj.emoji}</span>
                Focus status: {activeStatusObj.label}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  setLeaderboardOpen(true);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-[#24174A] text-gray-200 cursor-pointer">
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                Room leaderboard ({Math.max(1, room.participants.length)})
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  setZenMode(true);
                }}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[#24174A] text-gray-200 cursor-pointer">
                <span className="inline-flex items-center gap-2">
                  <EyeOff className="w-3.5 h-3.5 text-violet-300" />
                  Zen Mode (Hide HUD)
                </span>
                <kbd className="text-[10px] text-[#9E95C2] font-mono">Z</kbd>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  setShortcutsOpen(true);
                }}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[#24174A] text-gray-200 cursor-pointer">
                <span>Keyboard Shortcuts</span>
                <kbd className="text-[10px] text-[#9E95C2] font-mono">?</kbd>
              </button>
              {hasMovedWidgets && (
                <button
                  type="button"
                  onClick={() => {
                    resetWidgetLayout();
                    setMoreMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-[#24174A] text-violet-300 cursor-pointer">
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Sidebar Layout
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Quick Room Scratchpad Drawer */}
      {scratchpadOpen && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-md rounded-2xl bg-[#190F36]/95 border border-[#2D1F5B] p-4 shadow-2xl space-y-3 backdrop-blur-md animate-soft-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <NotebookPen className="w-4 h-4 text-violet-300" />
              <span className="text-xs font-bold text-white">Room Scratchpad</span>
            </div>
            <button
              type="button"
              onClick={() => setScratchpadOpen(false)}
              className="text-[#9E95C2] hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <textarea
            rows={5}
            value={scratchpadText}
            onChange={(e) => setScratchpadText(e.target.value)}
            placeholder="Jot down formulas, problem ideas, or quick notes for this room..."
            className="w-full rounded-xl bg-[#0E0722] border border-[#2D1F5B] p-3 text-xs text-white placeholder:text-[#7E74A8] focus:outline-none focus:border-violet-500 resize-none"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#9E95C2] font-mono-tabular">
              {scratchpadText.length} chars · auto-saved
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyScratchpad}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-semibold text-white cursor-pointer">
                <Copy className="w-3 h-3" />
                {scratchpadCopied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={handleSaveScratchpadToDailyNote}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#6534FF] hover:bg-violet-500 text-[11px] font-bold text-white cursor-pointer">
                <Check className="w-3 h-3" />
                {scratchpadSaved ? 'Saved to Daily Note' : 'Save to Daily Note'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ambient Soundscape Mixer Popover */}
      {soundMixerOpen && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-xs rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-4 shadow-2xl space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              Ambient Soundscape
            </h4>
            <button
              type="button"
              onClick={() => setSoundMixerOpen(false)}
              className="text-[#9E95C2] hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { key: 'rain', label: 'Rain' },
                { key: 'brown', label: 'Library' },
                { key: 'pad', label: 'Focus Pad' },
              ] as const
            ).map((item) => {
              const active = audioPlaying && soundPreset === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleAmbientSound(item.key)}
                  className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    active
                      ? 'bg-violet-600 border-violet-500 text-white'
                      : 'bg-[#0E0722] border-[#2D1F5B] text-[#9E95C2] hover:text-white'
                  }`}>
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <Volume2 className="w-4 h-4 text-[#9E95C2]" />
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={soundVolume}
              onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
              className="flex-1 accent-violet-500 cursor-pointer"
            />
            {audioPlaying && (
              <button
                type="button"
                onClick={() => toggleAmbientSound()}
                className="text-[11px] font-bold text-rose-400 cursor-pointer">
                Stop
              </button>
            )}
          </div>

          <div className="pt-2 border-t border-[#2D1F5B] space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#9E95C2]">
              Ambient Layer Mixer
            </p>
            <div className="flex items-center gap-2.5 text-[11px] text-gray-200">
              <span className="w-20 shrink-0">Rain Layer</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={rainLayerVol}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  setRainLayerVol(v);
                  soundscape.setLayerVolume('rain', v);
                }}
                className="flex-1 accent-blue-500 cursor-pointer"
              />
            </div>
            <div className="flex items-center gap-2.5 text-[11px] text-gray-200">
              <span className="w-20 shrink-0">Brown Noise</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={brownLayerVol}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  setBrownLayerVol(v);
                  soundscape.setLayerVolume('brown', v);
                }}
                className="flex-1 accent-amber-500 cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* Background Picker Popover */}
      {bgPickerOpen && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-md rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-4 shadow-2xl space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              Change background
            </h4>
            <button
              type="button"
              onClick={() => setBgPickerOpen(false)}
              className="text-[#9E95C2] hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {COVER_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setLocalBgUrl(null);
                  setYoutubeAsBg(false);
                  if (isHost) updateRoom(room.id, { coverKey: key, customBgUrl: '' }).catch(() => {});
                  setBgPickerOpen(false);
                }}
                className={`group rounded-xl overflow-hidden border-2 transition cursor-pointer ${
                  !localBgUrl && !room.customBgUrl && room.coverKey === key
                    ? 'border-violet-400'
                    : 'border-transparent opacity-80 hover:opacity-100'
                }`}>
                <img
                  src={ROOM_COVERS[key].src}
                  alt={ROOM_COVERS[key].label}
                  className="w-full h-14 object-cover"
                />
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-[#2D1F5B] space-y-2">
            <div className="flex gap-2">
              <input
                type="url"
                value={customBgInput}
                onChange={(e) => setCustomBgInput(e.target.value)}
                placeholder="Paste custom background image URL..."
                className="flex-1 rounded-lg bg-[#0E0722] border border-[#2D1F5B] px-2.5 py-1.5 text-xs text-white placeholder:text-[#7D73A8] focus:outline-none focus:border-violet-500"
              />
              <button
                type="button"
                onClick={() => handleApplyCustomBg(customBgInput)}
                className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer">
                Apply
              </button>
            </div>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => bgFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#221647] hover:bg-[#2D1F5B] text-xs font-semibold text-violet-200 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload Image
              </button>
              <input
                ref={bgFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleUploadBgFile}
                className="hidden"
              />
              {activeYoutubeId && (
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={youtubeAsBg}
                    onChange={(e) => setYoutubeAsBg(e.target.checked)}
                    className="accent-violet-500"
                  />
                  YouTube as background
                </label>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Leave Room Confirmation Modal (from video) */}
      {leaveConfirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xs rounded-2xl bg-white text-gray-900 p-5 text-center space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <span />
              <h3 className="text-sm font-bold">Leave room?</h3>
              <button
                type="button"
                onClick={() => setLeaveConfirmOpen(false)}
                className="text-gray-400 hover:text-gray-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-gray-500">
              Are you sure you want to leave the room? You can always rejoin from Home.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setLeaveConfirmOpen(false)}
                className="flex-1 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700 cursor-pointer">
                Nevermind
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  leaveRoomPresence(room.id).catch(() => {});
                  onExit();
                }}
                className="flex-1 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer">
                Leave
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Room Settings Modal (pixel-matched!) */}
      {roomSettingsOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveRoomSettings}
            className="w-full max-w-[540px] rounded-2xl bg-white text-gray-900 p-7 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto animate-soft-in">
            <div className="relative flex items-center justify-center">
              <h3 className="text-xl font-bold text-gray-900">Room settings</h3>
              <button
                type="button"
                onClick={() => setRoomSettingsOpen(false)}
                aria-label="Close room settings"
                className="absolute right-0 w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-800 flex items-center justify-center cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5">
              <p className="text-sm font-semibold text-gray-700 pb-2 border-b border-gray-200">
                Basic Info
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Room name</label>
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 focus:outline-none focus:border-[#5B2EFF]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Room description
                </label>
                <textarea
                  rows={3}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  placeholder="Welcome! Join us for focused study sessions..."
                  className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 focus:outline-none focus:border-[#5B2EFF]"
                />
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-sm font-semibold text-gray-700 pb-2 border-b border-gray-200">
                Room Access
              </p>
              <p className="text-sm font-medium text-gray-700">Room type</p>
              <div className="space-y-2.5">
                {(
                  [
                    {
                      key: 'public',
                      emoji: '🌐',
                      title: 'Public',
                      desc: 'Anyone on Studyverse can join.',
                    },
                    {
                      key: 'private',
                      emoji: '👥',
                      title: 'Private',
                      desc: 'Only your friends and people with the room link can join.',
                    },
                    {
                      key: 'locked',
                      emoji: '🔒',
                      title: 'Locked',
                      desc: 'Only current room members can join.',
                    },
                  ] as const
                ).map((opt) => {
                  const active = editAccess === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setEditAccess(opt.key)}
                      className={`w-full text-left rounded-xl px-4 py-3.5 border transition cursor-pointer flex items-center justify-between gap-3 ${
                        active
                          ? 'bg-[#5B2EFF] border-[#5B2EFF] text-white shadow-sm'
                          : 'bg-white border-gray-200 text-gray-800 hover:bg-gray-50'
                      }`}>
                      <div className="space-y-0.5">
                        <p className="text-sm font-bold flex items-center gap-1.5">
                          <span>{opt.emoji}</span>
                          <span>{opt.title}</span>
                        </p>
                        <p className={`text-xs ${active ? 'text-violet-100' : 'text-gray-500'}`}>
                          {opt.desc}
                        </p>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full shrink-0 transition ${
                          active
                            ? 'bg-emerald-400 border-2 border-white shadow-sm'
                            : 'border border-gray-300 bg-white'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3.5 pt-1">
              <p className="text-sm font-semibold text-gray-700 pb-2 border-b border-gray-200">
                Room Communication
              </p>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-800 flex items-center gap-1.5">
                    <span>🎙️</span>
                    <span>Microphones</span>
                  </p>
                  <p className="text-xs text-gray-500">When can room members use their mics?</p>
                </div>
                <select
                  value={editMicPerm}
                  onChange={(e) => setEditMicPerm(e.target.value as RoomPermission)}
                  className="w-44 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-[#5B2EFF] cursor-pointer">
                  <option value="everyone">Always</option>
                  <option value="hosts">Hosts Only</option>
                </select>
              </div>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-800 flex items-center gap-1.5">
                    <span>💬</span>
                    <span>Chat</span>
                  </p>
                  <p className="text-xs text-gray-500">When can room members use the text chat?</p>
                </div>
                <select
                  value={editChatPerm}
                  onChange={(e) => setEditChatPerm(e.target.value as RoomPermission)}
                  className="w-44 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-[#5B2EFF] cursor-pointer">
                  <option value="everyone">Always</option>
                  <option value="hosts">Hosts Only</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#5B2EFF] hover:bg-[#4D22EA] text-sm font-bold text-white cursor-pointer shadow-md">
              Save
            </button>
          </form>
        </div>
      )}

      {/* Select a Playlist Modal */}
      {playlistModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setPlaylistModalOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[960px] h-[min(560px,85vh)] rounded-2xl bg-white text-gray-900 overflow-hidden shadow-2xl flex flex-col sm:flex-row">
            <button
              type="button"
              onClick={() => setPlaylistModalOpen(false)}
              aria-label="Close"
              className="absolute top-5 right-5 z-10 text-gray-700 hover:text-black cursor-pointer">
              <X className="w-6 h-6" />
            </button>

            {/* Categories */}
            <div className="sm:w-60 shrink-0 bg-[#F1F1F3] px-4 py-5 flex sm:flex-col gap-1 overflow-x-auto sm:overflow-y-auto">
              {PLAYLIST_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPlaylistCategory(cat)}
                  className={`inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full text-[15px] text-left whitespace-nowrap transition cursor-pointer ${
                    playlistCategory === cat
                      ? 'bg-[#5B21F5] text-white font-semibold'
                      : 'text-gray-800 hover:bg-black/5'
                  }`}>
                  <span className="w-5 text-center">{PLAYLIST_CATEGORY_EMOJI[cat] ?? '🎵'}</span>
                  {cat === 'All' ? 'Popular' : cat}
                </button>
              ))}
            </div>

            {/* Playlists */}
            <div className="flex-1 min-w-0 flex flex-col">
              <h3 className="px-6 pt-6 pb-4 text-2xl font-semibold text-gray-900">Select a Playlist</h3>

              <div className="flex-1 overflow-y-auto px-6 pb-4 grid grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-5 content-start">
                {filteredPlaylists.map((pl) => {
                  const active = activeYoutubeId != null && activeYoutubeId === pl.youtubeVideoId;
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => handleSelectPlaylist(pl)}
                      className="group text-left cursor-pointer">
                      <div
                        className={`aspect-video rounded-md overflow-hidden bg-gray-100 transition ${
                          active ? 'ring-[3px] ring-[#5B21F5]' : 'group-hover:ring-[3px] group-hover:ring-[#5B21F5]/60'
                        }`}>
                        <img
                          src={
                            pl.youtubeVideoId
                              ? `https://i.ytimg.com/vi/${pl.youtubeVideoId}/hqdefault.jpg`
                              : ROOM_COVERS[pl.coverKey].src
                          }
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = ROOM_COVERS[pl.coverKey].src;
                          }}
                          onLoad={(e) => {
                            // YouTube serves a 120x90 grey placeholder for removed videos.
                            if (e.currentTarget.naturalWidth <= 120) {
                              e.currentTarget.src = ROOM_COVERS[pl.coverKey].src;
                            }
                          }}
                          alt={pl.title}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <p className="mt-2 text-[15px] text-gray-900 truncate">{pl.title}</p>
                    </button>
                  );
                })}
              </div>

              {/* Custom YouTube link */}
              <form
                onSubmit={handlePlayCustomYoutube}
                className="px-6 py-3 border-t border-gray-200 flex items-center gap-2">
                <input
                  value={youtubeUrlInput}
                  onChange={(e) => setYoutubeUrlInput(e.target.value)}
                  placeholder="Or paste a YouTube link…"
                  className="flex-1 min-w-0 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#5B21F5]"
                />
                <input
                  value={youtubeTitleInput}
                  onChange={(e) => setYoutubeTitleInput(e.target.value)}
                  placeholder="Title (optional)"
                  className="hidden sm:block w-40 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#5B21F5]"
                />
                <span className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center shrink-0">
                  <Music2 className="w-4 h-4 text-gray-600" />
                </span>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#3B12C9] hover:bg-[#4B22E0] text-sm font-semibold text-white cursor-pointer shrink-0">
                  Save
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
