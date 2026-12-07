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
  Image as ImageIcon,
  Mic,
  MicOff,
  MonitorUp,
  MoreHorizontal,
  Music2,
  Pause,
  Play,
  Plus,
  Settings,
  Smile,
  Square,
  Star,
  Trash2,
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
import { PLAYLISTS, ROOM_COVERS } from '@/data/presets';
import { getOnlineMembers, PRESENCE_HEARTBEAT_MS, useNow } from '@/lib/presence';
import { db } from '@/lib/firebase';
import { newMeshSession, RemoteMedia, RoomMesh } from '@/lib/rtcMesh';
import { StreamAudio, StreamVideo } from '@/components/StreamMedia';
import { compressAvatarFile } from '@/lib/avatar';
import {
  computeContinuousTimerState,
  createBackgroundTicker,
  notifyTimerComplete,
  playTimerChime,
  requestTimerNotificationPermission,
} from '@/lib/backgroundTimer';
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
    addTodo,
    toggleTodo,
    deleteTodo,
    setCurrentTodo,
    addSubtask,
    toggleSubtask,
    logStudySession,
    updateRoom,
    joinRoom,
    leaveRoomPresence,
    heartbeatRoomPresence,
    subscribeRoomMessages,
    sendRoomMessage,
  } = useStore();

  const room = state.rooms.find((r) => r.id === initialRoom.id) ?? initialRoom;
  const isHost = room.hostUid === state.uid;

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
  const [sessionTag] = useState<SubjectTag>(room.tag);
  const [rainLayerVol, setRainLayerVol] = useState(0);
  const [brownLayerVol, setBrownLayerVol] = useState(0);
  const activeTask = state.todos.find((t) => !t.completed && t.isCurrent) ?? null;
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [camStream, setCamStream] = useState<MediaStream | null>(null);
  const [cameraGridOpen, setCameraGridOpen] = useState(false);
  const [micStream, setMicStream] = useState<MediaStream | null>(null);
  const [customBgInput, setCustomBgInput] = useState(room.customBgUrl || '');
  const [localBgUrl, setLocalBgUrl] = useState<string | null>(null);
  const [youtubeUrlInput, setYoutubeUrlInput] = useState('');
  const [youtubeTitleInput, setYoutubeTitleInput] = useState('');
  const [localYoutubeId, setLocalYoutubeId] = useState<string | null>(null);
  const [localPlaylistName, setLocalPlaylistName] = useState<string | null>(null);
  const [youtubeAsBg, setYoutubeAsBg] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [reactionsOpen, setReactionsOpen] = useState(false);
  const [floatingEmoji, setFloatingEmoji] = useState<{ id: number; emoji: string } | null>(null);
  const [, setRoomStaySeconds] = useState(0);
  const [, setStreakNotice] = useState<string | null>(null);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [pollCreatorOpen, setPollCreatorOpen] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const camVideoRef = useRef<HTMLVideoElement | null>(null);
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

  // Stop audio, camera, mic and screen share when leaving the room.
  // Read the latest streams from refs: with the streams as effect deps, React
  // ran this cleanup on every toggle and killed the *other* live devices
  // (turning the camera on used to silently stop the microphone).
  const liveStreamsRef = useRef({ screenStream, camStream, micStream });
  liveStreamsRef.current = { screenStream, camStream, micStream };
  useEffect(() => {
    return () => {
      soundscape.stopAll();
      const live = liveStreamsRef.current;
      live.screenStream?.getTracks().forEach((t) => t.stop());
      live.camStream?.getTracks().forEach((t) => t.stop());
      live.micStream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    if (camVideoRef.current && camStream && !camOff && enteredLobby) {
      camVideoRef.current.srcObject = camStream;
    }
  }, [camStream, camOff, enteredLobby]);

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


  useEffect(() => {
    return () => {
      leaveRoomPresence(room.id).catch(() => {});
    };
  }, [room.id, leaveRoomPresence]);

  // Presence heartbeat: keeps this user "online" only while the room is open.
  // If the tab closes or the device sleeps, the beats stop and other clients
  // drop this user after PRESENCE_STALE_AFTER_MS, even if no leave write ran.
  const heartbeatRef = useRef(heartbeatRoomPresence);
  heartbeatRef.current = heartbeatRoomPresence;
  const leaveRef = useRef(leaveRoomPresence);
  leaveRef.current = leaveRoomPresence;
  const joinRef = useRef(joinRoom);
  joinRef.current = joinRoom;
  // One media session per room visit; WebRTC peers key their connection on it.
  const [meshSession] = useState(newMeshSession);
  const mediaStateRef = useRef({ session: meshSession, cam: false, mic: false, screen: false });
  mediaStateRef.current = {
    session: meshSession,
    cam: !camOff && !!camStream,
    mic: !muted && !!micStream,
    screen: !!screenStream,
  };
  const beatNowRef = useRef<() => void>(() => {});
  useEffect(() => {
    if (!enteredLobby) return;
    const beat = () => {
      heartbeatRef.current(room.id, mediaStateRef.current).catch(() => {});
    };
    beatNowRef.current = beat;
    // Rules only accept a heartbeat from a member, so join first.
    const joinThenBeat = () => {
      joinRef.current(room.id).catch(() => {}).finally(beat);
    };
    joinThenBeat();
    const id = window.setInterval(beat, PRESENCE_HEARTBEAT_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') beat();
    };
    const onOnline = () => beat();
    // Best effort: lets others see the leave instantly when it gets through.
    const onPageHide = () => {
      leaveRef.current(room.id).catch(() => {});
    };
    // Page restored from the back/forward cache after pagehide left the room.
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) joinThenBeat();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onOnline);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, [enteredLobby, room.id]);

  const nowMs = useNow();
  const onlineOthers = getOnlineMembers(room, nowMs)
    .filter((m) => m.uid !== state.uid)
    .sort((a, b) => (a.uid === room.hostUid ? -1 : b.uid === room.hostUid ? 1 : 0));

  const isParticipant = !!state.uid && room.participantUids.includes(state.uid);

  // Publish camera/mic/screen state right away (not on the next 30s beat).
  const camLive = !camOff && !!camStream;
  const micLive = !muted && !!micStream;
  const screenLive = !!screenStream;
  useEffect(() => {
    if (enteredLobby && isParticipant) beatNowRef.current();
  }, [enteredLobby, isParticipant, camLive, micLive, screenLive]);

  // WebRTC mesh: actually sends camera, mic and screen share to the others.
  const meshRef = useRef<RoomMesh | null>(null);
  const [remoteMedia, setRemoteMedia] = useState<Record<string, RemoteMedia>>({});
  useEffect(() => {
    if (!enteredLobby || !state.uid) return;
    const mesh = new RoomMesh(db, room.id, state.uid, meshSession, (uid, media) => {
      setRemoteMedia((prev) => {
        const next = { ...prev };
        if (media) next[uid] = media;
        else delete next[uid];
        return next;
      });
    });
    meshRef.current = mesh;
    const live = liveStreamsRef.current;
    mesh.setLocalTrack('mic', live.micStream?.getAudioTracks()[0] ?? null);
    mesh.setLocalTrack('cam', live.camStream?.getVideoTracks()[0] ?? null);
    mesh.setLocalTrack('screen', live.screenStream?.getVideoTracks()[0] ?? null);
    return () => {
      mesh.dispose();
      meshRef.current = null;
      setRemoteMedia({});
    };
  }, [enteredLobby, room.id, state.uid, meshSession]);
  useEffect(() => {
    meshRef.current?.setLocalTrack('mic', micLive ? micStream?.getAudioTracks()[0] ?? null : null);
  }, [micLive, micStream]);
  useEffect(() => {
    meshRef.current?.setLocalTrack('cam', camLive ? camStream?.getVideoTracks()[0] ?? null : null);
  }, [camLive, camStream]);
  useEffect(() => {
    meshRef.current?.setLocalTrack('screen', screenStream?.getVideoTracks()[0] ?? null);
  }, [screenStream]);
  const peerKey = onlineOthers
    .filter((m) => m.session)
    .map((m) => `${m.uid}:${m.session}`)
    .sort()
    .join('|');
  useEffect(() => {
    if (!meshRef.current || !isParticipant) return;
    const peers = peerKey
      ? peerKey.split('|').map((k) => {
          const [uid, session] = k.split(':');
          return { uid, session };
        })
      : [];
    meshRef.current.syncPeers(peers);
  }, [peerKey, enteredLobby, isParticipant]);

  const remoteCams = onlineOthers.filter((m) => m.cam && remoteMedia[m.uid]?.cam);
  const remoteScreens = onlineOthers.filter((m) => m.screen && remoteMedia[m.uid]?.screen);
  const anyRemoteVideoFlag = onlineOthers.some((m) => m.cam || m.screen);
  const micBlocked = room.micPermission === 'hosts' && !isHost;
  useEffect(() => {
    if (micBlocked && micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      setMicStream(null);
      setMuted(true);
    }
  }, [micBlocked, micStream]);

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
    if (muted && room.micPermission === 'hosts' && !isHost) {
      setMediaNotice('Only the host can use their mic in this room.');
      setTimeout(() => setMediaNotice(null), 3500);
      return;
    }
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


  const { pollVotesByPollId, visibleMessages } = useMemo(() => {
    const votes: Record<string, Record<string, number>> = {};
    const visible: RoomChatMessage[] = [];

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
      visible.push(m);
    }
    return { pollVotesByPollId: votes, visibleMessages: visible };
  }, [messages]);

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

      {enteredLobby &&
        onlineOthers.map((m) =>
          m.mic && remoteMedia[m.uid]?.mic ? (
            <StreamAudio key={`audio-${m.uid}`} stream={remoteMedia[m.uid].mic!} />
          ) : null
        )}
      {mediaNotice && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-black/85 text-sm font-medium text-white shadow-xl">
          {mediaNotice}
        </div>
      )}
      {floatingEmoji && (
        <div
          key={floatingEmoji.id}
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 text-5xl animate-bounce pointer-events-none drop-shadow-2xl">
          {floatingEmoji.emoji}
        </div>
      )}
      {enteredLobby && (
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
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      state.initials
                    )}
                  </div>
                  {isHost && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#0B061D] flex items-center justify-center">
                      <Crown className="w-2.5 h-2.5 text-amber-400" />
                    </span>
                  )}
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
                {onlineOthers.length > 0 && (
                  <div className="w-full flex flex-col items-center gap-2.5 pt-1 pb-2.5 px-1.5 border-b border-white/10 max-h-[260px] overflow-y-auto overflow-x-visible">
                    {onlineOthers.map((member) => {
                      const uid = member.uid;
                      const isParticipantHost = uid === room.hostUid;
                      const profile = state.directoryProfiles.find((pr) => pr.uid === uid);
                      const friend = state.friends.find((f) => f.uid === uid);
                      const avatarUrl = profile?.photoUrl || friend?.photoUrl;
                      const name =
                        profile?.displayName ||
                        member.name ||
                        (isParticipantHost ? room.hostName : 'Scholar');
                      const initials =
                        profile?.initials || member.initials || name.slice(0, 2).toUpperCase();
                      const avatarColor = profile?.avatarColor || '#6534FF';
                      return (
                        <button
                          key={uid}
                          type="button"
                          title={`${name}${isParticipantHost ? ' (Host)' : ''} — Studying in room`}
                          className="relative group cursor-pointer shrink-0">
                          <div
                            className="w-[64px] h-[64px] rounded-full flex items-center justify-center text-xl font-extrabold text-white overflow-hidden ring-2 ring-emerald-400/50 group-hover:ring-violet-400 transition"
                            style={{ backgroundColor: avatarColor }}>
                            {member.cam && remoteMedia[uid]?.cam ? (
                              <StreamVideo
                                stream={remoteMedia[uid].cam!}
                                mirror
                                className="w-full h-full object-cover"
                              />
                            ) : avatarUrl ? (
                              <img
                                src={avatarUrl}
                                alt={name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              initials
                            )}
                          </div>
                          <span
                            className={`absolute bottom-3 -left-0.5 w-4 h-4 rounded-full flex items-center justify-center ${
                              member.mic ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}>
                            {member.mic ? (
                              <Mic className="w-2.5 h-2.5 text-white" />
                            ) : (
                              <MicOff className="w-2.5 h-2.5 text-white" />
                            )}
                          </span>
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

            </div>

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

                  {!camLive && !screenLive && !anyRemoteVideoFlag && remoteCams.length === 0 && remoteScreens.length === 0 ? (
                    <div className="flex items-center justify-center gap-3 py-10 px-4 text-gray-300">
                      <EyeOff className="w-6 h-6 text-gray-400 shrink-0" />
                      <p className="text-sm font-medium">No one has turned on their camera yet</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3">
                      {remoteScreens.map((m) => (
                        <div
                          key={`screen-${m.uid}`}
                          className="relative sm:col-span-2 aspect-video rounded-lg overflow-hidden bg-black border border-white/15">
                          <StreamVideo
                            stream={remoteMedia[m.uid].screen!}
                            className="w-full h-full object-contain"
                          />
                          <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-black/70 text-[11px] font-bold text-white">
                            {m.name}&apos;s screen
                          </div>
                        </div>
                      ))}
                      {camLive && camStream && (
                        <div className="relative aspect-video rounded-lg overflow-hidden bg-black border border-violet-400/50">
                          <StreamVideo stream={camStream} mirror className="w-full h-full object-cover" />
                          <div className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/70 text-[11px] font-bold text-white">
                            {muted ? (
                              <MicOff className="w-3 h-3 text-rose-400" />
                            ) : (
                              <Mic className="w-3 h-3 text-emerald-400" />
                            )}
                            <span>{state.displayName} (You)</span>
                          </div>
                        </div>
                      )}
                      {onlineOthers
                        .filter((m) => m.cam)
                        .map((m) => {
                        const profile = state.directoryProfiles.find((pr) => pr.uid === m.uid);
                        const friend = state.friends.find((f) => f.uid === m.uid);
                        const avatarUrl = profile?.photoUrl || friend?.photoUrl;
                        const avatarBg = profile?.avatarColor || '#6534FF';
                        return (
                        <div
                          key={`cam-${m.uid}`}
                          className="relative aspect-video rounded-lg overflow-hidden bg-[#12162D] border border-white/10 flex flex-col items-center justify-center gap-1.5">
                          {m.cam && remoteMedia[m.uid]?.cam ? (
                            <StreamVideo
                              stream={remoteMedia[m.uid].cam!}
                              mirror
                              className="absolute inset-0 w-full h-full object-cover"
                            />
                          ) : (
                            <>
                              {avatarUrl ? (
                                <img
                                  src={avatarUrl}
                                  alt={m.name}
                                  referrerPolicy="no-referrer"
                                  className="w-11 h-11 rounded-full object-cover"
                                />
                              ) : (
                                <div
                                  className="w-11 h-11 rounded-full text-white flex items-center justify-center text-sm font-extrabold"
                                  style={{ backgroundColor: avatarBg }}>
                                  {m.initials}
                                </div>
                              )}
                              <span className="text-[11px] font-medium text-gray-400">
                                {m.cam ? 'Connecting…' : 'Camera off'}
                              </span>
                            </>
                          )}
                          <div className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/70 text-[11px] font-bold text-white">
                            {m.mic ? (
                              <Mic className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <MicOff className="w-3 h-3 text-rose-400" />
                            )}
                            <span>{m.name}</span>
                          </div>
                        </div>
                        );
                      })}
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

              <span className="w-[22px] h-[22px] rounded-full bg-[#5B21F5] ring-2 ring-white/80" />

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
                title={micBlocked ? 'Only the host can use their mic' : muted ? 'Unmute mic' : 'Mute mic'}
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
            <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-52 rounded-2xl bg-white text-gray-900 p-1.5 shadow-2xl animate-soft-in">
              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  setLeaveConfirmOpen(true);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-gray-100 text-sm font-medium text-gray-800 cursor-pointer">
                <ArrowLeft className="w-4 h-4" />
                Leave room
              </button>
            </div>
          )}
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
