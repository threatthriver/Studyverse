/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { onAuthStateChanged, signInWithPopup, signOut, User } from "firebase/auth";
import { doc, setDoc, getDoc, onSnapshot } from "firebase/firestore";
import { auth, googleProvider, db, handleFirestoreError, OperationType } from "@/lib/firebase";
import LandingPage from "./components/Studyverse/LandingPage";
import Sidebar from "./components/Studyverse/Sidebar";
import PublicRooms from "./components/Studyverse/PublicRooms";
import StudyStats from "./components/Studyverse/StudyStats";
import ProfileView from "./components/Studyverse/ProfileView";
import RoomView from "./components/Studyverse/RoomView";
import Onboarding from "./components/Studyverse/Onboarding";
import HubView from "./components/Studyverse/Hub/HubView";
import ChangelogView from "./components/Studyverse/ChangelogView";
import { Loader2 } from "lucide-react";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(() => localStorage.getItem("studyverse_active_tab") || "public");
  const [currentRoomId, setCurrentRoomId] = useState<string | null>(null);
  const [isOnboarded, setIsOnboarded] = useState<boolean | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        const userRef = doc(db, "users", currentUser.uid);
        
        // Use a continuous listener for the profile
        const unsubscribeProfile = onSnapshot(userRef, (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            setIsOnboarded(data.onboarded || false);
            // We can add more profile state here if needed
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
            setDoc(userRef, newUser).then(() => setIsOnboarded(false));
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
    return <RoomView user={user} roomId={currentRoomId} onBack={() => setCurrentRoomId(null)} />;
  }

  return (
    <div className="flex h-screen bg-[#0a051a] overflow-hidden">
      <Sidebar 
        user={user}
        activeTab={activeTab} 
        onTabChange={setActiveTab} 
        onLogout={handleLogout} 
      />
      
      <main className="flex-1 flex flex-col overflow-hidden">
        {activeTab === "public" && (
          <div className="flex-1 overflow-hidden">
            <PublicRooms user={user} onJoinRoom={(id) => setCurrentRoomId(id)} />
          </div>
        )}
        {activeTab === "stats" && <StudyStats user={user} />}
        {activeTab === "profile" && <ProfileView user={user} onTabChange={setActiveTab} />}
        {activeTab === "hub" && <HubView user={user} onTabChange={setActiveTab} onJoinRoom={(id) => setCurrentRoomId(id)} />}
        {activeTab === "changelog" && <ChangelogView />}
        {activeTab === "messages" && (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            Messages coming soon...
          </div>
        )}
      </main>
    </div>
  );
}
