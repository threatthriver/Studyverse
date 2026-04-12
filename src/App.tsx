/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, lazy, Suspense } from "react";
import { onAuthStateChanged, signInWithPopup, signOut, User } from "firebase/auth";
import { doc, setDoc, getDoc, onSnapshot } from "firebase/firestore";
import { auth, googleProvider, db, handleFirestoreError, OperationType } from "@/lib/firebase";
import LandingPage from "./components/Studyverse/LandingPage";
import Sidebar from "./components/Studyverse/Sidebar";
import Onboarding from "./components/Studyverse/Onboarding";
import { ToastProvider } from "./components/Studyverse/Toast";
import { DashboardSkeleton } from "./components/Studyverse/Skeleton";
import { BarChart2, Globe, History, LayoutGrid, Loader2, LogOut, MessageCircle, User as UserIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Lazy load heavy components for better performance
const PublicRooms = lazy(() => import("./components/Studyverse/PublicRooms"));
const StudyStats = lazy(() => import("./components/Studyverse/StudyStats"));
const ProfileView = lazy(() => import("./components/Studyverse/ProfileView"));
const RoomView = lazy(() => import("./components/Studyverse/RoomView"));
const HubView = lazy(() => import("./components/Studyverse/Hub/HubView"));
const ChangelogView = lazy(() => import("./components/Studyverse/ChangelogView"));

const mobileTabs = [
  { id: "hub", label: "Home", icon: LayoutGrid },
  { id: "public", label: "Rooms", icon: Globe },
  { id: "messages", label: "Chat", icon: MessageCircle },
  { id: "stats", label: "Stats", icon: BarChart2 },
  { id: "profile", label: "Profile", icon: UserIcon },
  { id: "changelog", label: "Updates", icon: History },
];

function AppContent() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(() => localStorage.getItem("studyverse_active_tab") || "public");
  const [currentRoomId, setCurrentRoomId] = useState<string | null>(null);
  const [isOnboarded, setIsOnboarded] = useState<boolean | null>(null);
  
  // Toast is now available inside ToastProvider
  // We'll add toast notifications in a future iteration if needed

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        const userRef = doc(db, "users", currentUser.uid);

        // Use a continuous listener for the profile
        const unsubscribeProfile = onSnapshot(userRef, async (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            setIsOnboarded(data.onboarded || false);
          } else {
            // New user initialization logic
            const newUser = {
              uid: currentUser.uid,
              displayName: currentUser.displayName,
              email: currentUser.email,
              photoURL: currentUser.photoURL,
              focusTimeThisMonth: 0,
              studyStreak: 0,
              totalRoomsJoined: 0,
              totalTasksCompleted: 0,
              totalFocusTime: 0,
              longestSession: 0,
              role: "user",
              onboarded: false,
              studyGoals: [],
              bio: "",
              createdAt: new Date().toISOString()
            };
            try {
              await setDoc(userRef, newUser);
              setIsOnboarded(false);
            } catch (error) {
              console.error("Error creating user profile:", error);
            }
          }
        }, (error) => {
          handleFirestoreError(error, OperationType.GET, `users/${currentUser.uid}`);
        });

        setUser(currentUser);
        setLoading(false);
        return () => unsubscribeProfile();
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    // Handle URL Room Joining
    const path = window.location.pathname;
    if (path.startsWith('/room/')) {
      const roomIdFromUrl = path.split('/room/')[1];
      if (roomIdFromUrl) {
        setCurrentRoomId(roomIdFromUrl);
      }
    }

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    localStorage.setItem("studyverse_active_tab", activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (currentRoomId) {
      window.history.pushState({}, '', `/room/${currentRoomId}`);
    } else {
      window.history.pushState({}, '', '/');
    }
  }, [currentRoomId]);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setCurrentRoomId(null);
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a051a] flex items-center justify-center">
        <Loader2 className="text-indigo-500 animate-spin" size={48} />
      </div>
    );
  }

  if (!user) {
    return <LandingPage onExplore={handleLogin} />;
  }

  if (isOnboarded === false) {
    return <Onboarding user={user} onComplete={() => setIsOnboarded(true)} />;
  }

  if (currentRoomId) {
    return (
      <Suspense fallback={
        <div className="min-h-screen bg-[#050505] flex items-center justify-center">
          <Loader2 className="text-[#ea7a31] animate-spin" size={48} />
        </div>
      }>
        <RoomView user={user} roomId={currentRoomId} onBack={() => setCurrentRoomId(null)} onJoinRoom={(id) => setCurrentRoomId(id)} />
      </Suspense>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#050505] text-white">
      <div className="hidden md:flex">
        <Sidebar 
          user={user}
          activeTab={activeTab} 
          onTabChange={setActiveTab} 
          onLogout={handleLogout} 
        />
      </div>
      
      <main className="flex min-h-screen flex-1 flex-col overflow-hidden pb-24 md:pb-0">
        {activeTab === "public" && (
          <div className="flex-1 overflow-hidden">
            <Suspense fallback={<DashboardSkeleton />}>
              <PublicRooms user={user} onJoinRoom={(id) => setCurrentRoomId(id)} />
            </Suspense>
          </div>
        )}
        {activeTab === "stats" && (
          <Suspense fallback={<DashboardSkeleton />}>
            <StudyStats user={user} />
          </Suspense>
        )}
        {activeTab === "profile" && (
          <Suspense fallback={<DashboardSkeleton />}>
            <ProfileView user={user} onTabChange={setActiveTab} />
          </Suspense>
        )}
        {activeTab === "hub" && (
          <Suspense fallback={<DashboardSkeleton />}>
            <HubView user={user} onTabChange={setActiveTab} onJoinRoom={(id) => setCurrentRoomId(id)} />
          </Suspense>
        )}
        {activeTab === "changelog" && (
          <Suspense fallback={<DashboardSkeleton />}>
            <ChangelogView />
          </Suspense>
        )}
        {activeTab === "messages" && (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            Messages coming soon...
          </div>
        )}
      </main>

      <div className="fixed inset-x-3 bottom-3 z-50 md:hidden">
        <div className="glass-panel rounded-[2rem] px-2 py-2">
          <div className="grid grid-cols-6 gap-1">
            {mobileTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex min-h-16 flex-col items-center justify-center rounded-[1.2rem] px-1 text-[10px] uppercase tracking-[0.22em] transition-all",
                  activeTab === tab.id
                    ? "bg-[#ea7a31] text-white shadow-[0_14px_30px_rgba(234,122,49,0.35)]"
                    : "text-white/52"
                )}
              >
                <tab.icon size={18} />
                <span className="mt-2">{tab.label}</span>
              </button>
            ))}
          </div>
          <button
            onClick={handleLogout}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-[1.2rem] border border-white/10 bg-white/5 py-3 text-xs uppercase tracking-[0.28em] text-white/65"
          >
            <LogOut size={14} />
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}
