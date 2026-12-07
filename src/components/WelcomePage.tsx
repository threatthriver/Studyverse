import { signInAnonymously, updateProfile } from 'firebase/auth';
import { Orbit, Sparkles } from 'lucide-react';
import { useState } from 'react';

import { AuthModal } from '@/components/AuthModal';
import { useStore } from '@/context/StoreContext';
import { auth } from '@/lib/firebase';

export function WelcomePage() {
  const { state, enterApp } = useStore();
  const [authOpen, setAuthOpen] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);

  const invitedRoomId =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('room')
      : null;

  const handleAction = () => {
    if (state.uid) {
      enterApp();
    } else {
      setAuthOpen(true);
    }
  };

  const handleGuestHopIn = async () => {
    if (state.uid) {
      enterApp();
      return;
    }
    setGuestLoading(true);
    try {
      const cred = await signInAnonymously(auth);
      if (!cred.user.displayName) {
        const num = Math.floor(100 + Math.random() * 900);
        await updateProfile(cred.user, { displayName: `Scholar ${num}` }).catch(() => {});
      }
      enterApp();
    } catch {
      setAuthOpen(true);
    } finally {
      setGuestLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#110629] text-white flex flex-col justify-between">
      {/* Top Navbar */}
      <header className="w-full max-w-6xl mx-auto px-6 md:px-12 pt-7 pb-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 via-violet-500 to-fuchsia-500 flex items-center justify-center shadow-lg shadow-violet-500/25">
            <Orbit className="w-4 h-4 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-white">studyverse</span>
        </div>

        <button
          type="button"
          onClick={handleAction}
          className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-[#2E6BFF] to-[#8A2BE2] hover:opacity-90 transition cursor-pointer shadow-md shadow-indigo-500/20">
          {state.uid ? 'Open Workspace' : 'Log in / Sign up'}
        </button>
      </header>

      {/* Main Hero */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-6 md:px-12 py-10 flex flex-col-reverse md:flex-row items-center justify-between gap-10">
        <div className="w-full md:max-w-lg space-y-5 text-center md:text-left">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08]">
            <span className="block text-white">Your space to</span>
            <span className="block bg-gradient-to-r from-[#3B68FF] via-[#7C3AED] to-[#A855F7] bg-clip-text text-transparent">
              study and chill
            </span>
          </h1>

          <p className="text-sm sm:text-base text-[#A39CC2] leading-relaxed max-w-md mx-auto md:mx-0">
            Can’t focus? Create your own virtual study rooms for ICPC prep, MIT-level coursework,
            and deep focus sessions—synced live with Firebase.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3 justify-center md:justify-start">
            {invitedRoomId ? (
              <button
                type="button"
                disabled={guestLoading}
                onClick={handleGuestHopIn}
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#2563EB] via-[#6D28D9] to-[#9333EA] hover:brightness-110 transition cursor-pointer shadow-xl shadow-violet-700/30 inline-flex items-center justify-center gap-2 disabled:opacity-60">
                <Sparkles className="w-4 h-4" />
                {guestLoading ? 'Joining Room...' : 'Hop In Room as Guest'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleAction}
                className="w-full sm:w-auto px-10 py-3.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#2563EB] via-[#6D28D9] to-[#9333EA] hover:brightness-110 transition cursor-pointer shadow-xl shadow-violet-700/30">
                {state.uid ? 'Enter StudyVerse' : 'Explore Studyverse'}
              </button>
            )}
            {!state.uid && (
              <button
                type="button"
                disabled={guestLoading}
                onClick={handleGuestHopIn}
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl text-sm font-semibold text-violet-200 bg-[#1B103B] border border-violet-500/40 hover:border-violet-400 transition cursor-pointer disabled:opacity-60">
                {invitedRoomId ? 'Sign in instead' : 'Try as Guest'}
              </button>
            )}
          </div>
        </div>

        <div className="w-full max-w-[340px] md:max-w-[460px] flex items-center justify-center">
          <img
            src="/images/welcome-cave.png"
            alt="Student stargazing from a cosmic cave"
            className="w-full h-auto object-contain select-none"
          />
        </div>
      </main>

      <div className="h-6" />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={() => {
          setAuthOpen(false);
          enterApp();
        }}
      />
    </div>
  );
}
