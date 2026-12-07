import {
  AlertTriangle,
  BarChart3,
  Brain,
  Camera,
  CheckSquare,
  Download,
  Globe,
  Home,
  LogOut,
  Search,
  Trash2,
  Upload,
  WifiOff,
  X,
} from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';

import { CommandPalette } from '@/components/CommandPalette';
import { useStore } from '@/context/StoreContext';
import { compressAvatarFile } from '@/lib/avatar';
import { PublicRoomsPage } from '@/pages/PublicRoomsPage';
import { NavTab, PublicRoom } from '@/types/study';

const HomePage = lazy(() => import('@/pages/HomePage').then((m) => ({ default: m.HomePage })));
const LabPage = lazy(() => import('@/pages/LabPage').then((m) => ({ default: m.LabPage })));
const PlannerPage = lazy(() =>
  import('@/pages/PlannerPage').then((m) => ({ default: m.PlannerPage }))
);
const StatsPage = lazy(() => import('@/pages/StatsPage').then((m) => ({ default: m.StatsPage })));
const CreateRoomModal = lazy(() =>
  import('@/components/CreateRoomModal').then((m) => ({ default: m.CreateRoomModal }))
);
const StudyRoomView = lazy(() =>
  import('@/components/StudyRoomView').then((m) => ({ default: m.StudyRoomView }))
);

const NAV_ITEMS: { key: NavTab; label: string; icon: typeof Home }[] = [
  { key: 'home', label: 'Home', icon: Home },
  { key: 'public', label: 'Public', icon: Globe },
  { key: 'planner', label: 'Planner', icon: CheckSquare },
  { key: 'lab', label: 'Recall', icon: Brain },
  { key: 'stats', label: 'Stats', icon: BarChart3 },
];

const ACTIVE_TAB_KEY = 'studyverse_active_tab_v1';
const ACTIVE_ROOM_KEY = 'studyverse_active_room_id_v1';
const VALID_TABS: NavTab[] = ['home', 'public', 'planner', 'lab', 'stats'];

/** Syncs the active room ID to the `?room=` query param in the browser address bar. */
function syncRoomUrl(roomId: string | null, mode: 'push' | 'replace' = 'replace') {
  try {
    const url = new URL(window.location.href);
    const currentRoomId = url.searchParams.get('room');
    if (roomId) {
      if (currentRoomId === roomId) return;
      url.searchParams.set('room', roomId);
    } else {
      if (!currentRoomId) return;
      url.searchParams.delete('room');
    }
    const nextUrl = `${url.pathname}${url.search}${url.hash}`;
    if (mode === 'push') {
      window.history.pushState({}, '', nextUrl);
    } else {
      window.history.replaceState({}, '', nextUrl);
    }
  } catch {
    // ignore history errors
  }
}

export function AppShell() {
  const {
    state,
    firestoreError,
    showWelcome,
    signOutUser,
    joinRoom,
    updateProfile,
    updateProfilePhoto,
    importStateJson,
    clearAllData,
  } = useStore();
  const [activeTab, setActiveTab] = useState<NavTab>(() => {
    try {
      const saved = localStorage.getItem(ACTIVE_TAB_KEY) as NavTab | null;
      return saved && VALID_TABS.includes(saved) ? saved : 'public';
    } catch {
      return 'public';
    }
  });
  const [activeRoom, setActiveRoom] = useState<PublicRoom | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [nameInput, setNameInput] = useState(state.displayName);
  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [dismissedError, setDismissedError] = useState(false);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const handledDeepLinkRef = useRef(false);

  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    const onCmdK = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
      }
    };
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    window.addEventListener('keydown', onCmdK);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('keydown', onCmdK);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_TAB_KEY, activeTab);
    } catch {
      // ignore storage errors
    }
  }, [activeTab]);

  useEffect(() => {
    try {
      if (activeRoom) {
        localStorage.setItem(ACTIVE_ROOM_KEY, activeRoom.id);
      }
    } catch {
      // ignore storage errors
    }
  }, [activeRoom]);

  useEffect(() => {
    if (handledDeepLinkRef.current || state.rooms.length === 0) return;
    const roomId = new URLSearchParams(window.location.search).get('room');
    if (roomId) {
      const match = state.rooms.find((r) => r.id === roomId);
      if (!match) return;
      handledDeepLinkRef.current = true;
      joinRoom(match.id).catch(() => {});
      setActiveRoom(match);
      syncRoomUrl(match.id, 'replace');
      return;
    }

    try {
      const savedRoomId = localStorage.getItem(ACTIVE_ROOM_KEY);
      if (savedRoomId) {
        const match = state.rooms.find((r) => r.id === savedRoomId);
        if (match) {
          handledDeepLinkRef.current = true;
          joinRoom(match.id).catch(() => {});
          setActiveRoom(match);
          syncRoomUrl(match.id, 'replace');
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [state.rooms, joinRoom]);

  useEffect(() => {
    const onPopState = () => {
      const roomId = new URLSearchParams(window.location.search).get('room');
      if (!roomId) {
        setActiveRoom(null);
        try {
          localStorage.removeItem(ACTIVE_ROOM_KEY);
        } catch {
          // ignore storage errors
        }
        return;
      }
      const match = state.rooms.find((r) => r.id === roomId);
      if (match) {
        joinRoom(match.id).catch(() => {});
        setActiveRoom(match);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [state.rooms, joinRoom]);

  const liveActiveRoom = activeRoom
    ? state.rooms.find((r) => r.id === activeRoom.id) ?? activeRoom
    : null;

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `studyverse-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupStatus('Exported backup JSON.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const ok = await importStateJson(String(reader.result || ''));
      setBackupStatus(ok ? 'Backup imported successfully!' : 'Invalid backup JSON file.');
    };
    reader.readAsText(file);
  };

  const handleOpenRoom = async (room: PublicRoom) => {
    await joinRoom(room.id);
    setActiveRoom(room);
    syncRoomUrl(room.id, 'push');
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError(null);
    setPhotoUploading(true);
    try {
      const compressed = await compressAvatarFile(file);
      await updateProfilePhoto(compressed);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Could not upload profile picture.');
    } finally {
      setPhotoUploading(false);
    }
  };

  return (
    <div className="min-h-screen h-screen w-full bg-[#1A0B3D] text-white flex flex-col md:flex-row overflow-hidden">
      {/* Left Vertical Icon Rail (Desktop / Tablet) */}
      <aside className="hidden md:flex w-[76px] shrink-0 bg-[#150A33] flex-col items-center gap-5 py-4">
        <button
          type="button"
          onClick={showWelcome}
          title="View Welcome Page"
          className="w-10 h-10 rounded-full flex items-center justify-center hover:scale-105 transition cursor-pointer">
          <svg viewBox="0 0 64 64" className="w-9 h-9" fill="none">
            <defs>
              <linearGradient id="sv-rail-logo" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#3B82F6" />
                <stop offset="50%" stopColor="#7C3AED" />
                <stop offset="100%" stopColor="#EC4899" />
              </linearGradient>
            </defs>
            <circle cx="32" cy="32" r="28" fill="url(#sv-rail-logo)" />
            <path
              d="M40.5 22.5c-2-2.2-5-3.3-8.3-3.3-5.2 0-8.8 2.7-8.8 6.4 0 3.8 3.4 5.4 8.8 6.5 4.9 1 8.1 2.5 8.1 6.1 0 3.8-3.7 6.5-9 6.5-3.8 0-7.3-1.4-9.4-3.7"
              stroke="#FFFFFF"
              strokeWidth="4.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <div className="w-8 h-px bg-white/15 -mt-1" />

        <nav className="flex-1 flex flex-col items-center gap-4 pt-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                title={item.label}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition cursor-pointer ${
                  active
                    ? 'bg-[#5B21F5] text-white shadow-lg shadow-violet-600/35'
                    : 'bg-[#251A4D] text-white/90 hover:bg-[#2F2160]'
                }`}>
                <Icon className="w-5 h-5" />
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setNameInput(state.displayName);
              setProfileOpen(true);
            }}
            title="Profile & Settings"
            className="w-10 h-10 rounded-full bg-amber-400 text-[#110629] border-2 border-emerald-500 flex items-center justify-center text-xs font-extrabold cursor-pointer overflow-hidden">
            {state.photoUrl ? (
              <img
                src={state.photoUrl}
                alt={state.displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              state.initials
            )}
          </button>
        </nav>

          <button
        type="button"
            onClick={() => setCommandOpen(true)}
            title="Quick Jump (⌘K / Ctrl+K)"
            className="w-11 h-11 rounded-full bg-[#1E1442] text-[#A299C7] hover:text-white hover:bg-[#271A54] flex items-center justify-center transition cursor-pointer ">
            <Search className="w-4 h-4" />
          </button>
      </aside>

      {/* Main Page View */}
      <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        {isOffline && (
          <div className="bg-rose-500/15 border-b border-rose-500/30 px-4 py-2 flex items-center gap-2 text-xs text-rose-200">
            <WifiOff className="w-4 h-4 text-rose-400 shrink-0" />
            <span>You are offline. Changes will sync to Firebase once reconnected.</span>
          </div>
        )}
        {firestoreError && !dismissedError && (
          <div className="bg-amber-500/15 border-b border-amber-400/30 px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                {firestoreError}{' '}
                <a
                  href="https://console.developers.google.com/apis/api/firestore.googleapis.com/overview?project=studyverse-bbe92"
                  target="_blank"
                  rel="noreferrer"
                  className="underline font-semibold text-amber-100 hover:text-white">
                  Enable Cloud Firestore API
                </a>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setDismissedError(true)}
              className="text-amber-300 hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        <Suspense
          fallback={
            <div className="flex-1 flex items-center justify-center text-xs text-[#9E95C2]">
              Loading...
            </div>
          }>
          {activeTab === 'public' && (
            <PublicRoomsPage
              onOpenRoom={handleOpenRoom}
              onOpenCreate={() => setCreateOpen(true)}
            />
          )}
          {activeTab === 'home' && (
            <HomePage
              onOpenRoom={handleOpenRoom}
              onOpenCreate={() => setCreateOpen(true)}
              onBrowsePublic={() => setActiveTab('public')}
            />
          )}
          {activeTab === 'planner' && <PlannerPage />}
          {activeTab === 'lab' && <LabPage />}
          {activeTab === 'stats' && <StatsPage />}
        </Suspense>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden flex items-center justify-around bg-[#140B2E] border-t border-[#2D1F5B] py-2 px-2 shrink-0">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveTab(item.key)}
              className="flex flex-col items-center gap-0.5 px-3 py-1 cursor-pointer">
              <div
                className={`w-9 h-7 rounded-full flex items-center justify-center ${
                  active ? 'bg-violet-600 text-white' : 'text-[#A299C7]'
                }`}>
                <Icon className="w-4 h-4" />
              </div>
              <span
                className={`text-[10px] font-semibold ${
                  active ? 'text-white' : 'text-[#A299C7]'
                }`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Modals & Room View */}
      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        rooms={state.rooms}
        onNavigate={setActiveTab}
        onOpenRoom={handleOpenRoom}
        onCreateRoom={() => setCreateOpen(true)}
        onOpenProfile={() => {
          setNameInput(state.displayName);
          setProfileOpen(true);
        }}
      />

      <Suspense fallback={null}>
        <CreateRoomModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          onCreated={handleOpenRoom}
        />

        {liveActiveRoom && (
          <StudyRoomView
            room={liveActiveRoom}
            onExit={() => {
              setActiveRoom(null);
              syncRoomUrl(null, 'replace');
              try {
                localStorage.removeItem(ACTIVE_ROOM_KEY);
              } catch {
                // ignore
              }
            }}
          />
        )}
      </Suspense>

      {/* Profile Modal */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Profile & Workspace</h3>
                {state.email && (
                  <p className="text-[11px] text-[#9E95C2] truncate max-w-[240px]">{state.email}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="text-[#9E95C2] hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-4 pt-1">
              <div className="relative w-16 h-16 rounded-full bg-amber-400 text-[#110629] border-2 border-emerald-500 flex items-center justify-center text-lg font-extrabold overflow-hidden shrink-0">
                {state.photoUrl ? (
                  <img
                    src={state.photoUrl}
                    alt={state.displayName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  state.initials
                )}
              </div>
              <div className="flex-1 space-y-1.5">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={photoUploading}
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer">
                    <Camera className="w-3.5 h-3.5" />
                    {photoUploading ? 'Uploading...' : state.photoUrl ? 'Change Photo' : 'Upload Photo'}
                  </button>
                  {state.photoUrl && (
                    <button
                      type="button"
                      disabled={photoUploading}
                      onClick={async () => {
                        setPhotoError(null);
                        setPhotoUploading(true);
                        try {
                          await updateProfilePhoto(null);
                        } finally {
                          setPhotoUploading(false);
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#221647] hover:bg-rose-950/60 text-xs font-semibold text-rose-300 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[#9E95C2]">
                  PNG, JPG, or WebP • auto-cropped to square
                </p>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
              </div>
            </div>
            {photoError && <p className="text-xs text-rose-400">{photoError}</p>}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateProfile(nameInput);
                setProfileOpen(false);
              }}
              className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#9E95C2] mb-1">
                  Display name
                </label>
                <input
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full rounded-xl bg-[#0E0722] border border-[#2D1F5B] px-3.5 py-2 text-sm text-white focus:outline-none focus:border-violet-500"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer">
                Save Profile
              </button>
            </form>

            <div className="pt-2 border-t border-[#2D1F5B] space-y-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="flex-1 py-2 rounded-xl bg-[#221647] hover:bg-[#2D1F5B] text-xs font-semibold text-gray-200 inline-flex items-center justify-center gap-1.5 cursor-pointer">
                  <Download className="w-3.5 h-3.5" />
                  Export
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 py-2 rounded-xl bg-[#221647] hover:bg-[#2D1F5B] text-xs font-semibold text-gray-200 inline-flex items-center justify-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Import
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </div>
              {backupStatus && (
                <p className="text-[11px] text-emerald-400 text-center font-semibold">
                  {backupStatus}
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    showWelcome();
                  }}
                  className="flex-1 py-2 rounded-xl bg-[#221647] hover:bg-[#2D1F5B] text-xs font-semibold text-violet-300 cursor-pointer">
                  Welcome Page
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Clear all saved tasks, goals, logs, and rooms?')) {
                      clearAllData();
                      setProfileOpen(false);
                    }
                  }}
                  className="flex-1 py-2 rounded-xl bg-[#221647] hover:bg-rose-950/60 text-xs font-semibold text-rose-400 cursor-pointer">
                  Reset Data
                </button>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await signOutUser();
                  setProfileOpen(false);
                }}
                className="w-full py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs font-semibold text-rose-300 inline-flex items-center justify-center gap-1.5 cursor-pointer">
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
