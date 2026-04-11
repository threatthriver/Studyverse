import React from 'react';
import { auth } from '../firebase';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { motion } from 'motion/react';

export const LandingPage: React.FC = () => {
  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a051a] text-white overflow-hidden relative">
      {/* Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-900/20 blur-[120px] rounded-full" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-900/20 blur-[120px] rounded-full" />

      <header className="container mx-auto px-8 py-8 flex justify-between items-center relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-blue-600 rounded-xl flex items-center justify-center">
            <span className="text-white font-bold text-xl">S</span>
          </div>
          <span className="text-xl font-bold tracking-tight">studyverse</span>
        </div>
        <button
          onClick={handleLogin}
          className="bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-2 rounded-lg font-medium hover:opacity-90 transition shadow-lg shadow-purple-500/20"
        >
          Explore Studyverse
        </button>
      </header>

      <main className="container mx-auto px-8 pt-20 pb-32 flex flex-col lg:flex-row items-center relative z-10">
        <div className="lg:w-1/2 text-left">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-6xl lg:text-8xl font-black mb-8 leading-[1.1]"
          >
            Your space to<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">
              study and chill
            </span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-xl text-gray-400 mb-12 max-w-lg leading-relaxed"
          >
            Can't focus? Create your own study rooms that help you study & chill in peace. With friends, classmates, and study buddies.
          </motion.p>
          <motion.button
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            onClick={handleLogin}
            className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 px-12 py-4 rounded-xl text-xl font-bold hover:opacity-90 transition shadow-2xl shadow-purple-500/40"
          >
            Explore Studyverse
          </motion.button>
        </div>

        <div className="lg:w-1/2 mt-20 lg:mt-0 relative">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="relative z-10"
          >
            <img
              src="https://picsum.photos/seed/studyverse-hero/800/800"
              alt="Studyverse Hero"
              className="w-full max-w-lg mx-auto rounded-3xl shadow-2xl shadow-purple-500/20 border border-white/5"
              referrerPolicy="no-referrer"
            />
            {/* Floating elements to mimic the illustration */}
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-purple-500/30 blur-3xl rounded-full animate-pulse" />
            <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-blue-500/30 blur-3xl rounded-full animate-pulse" />
          </motion.div>
        </div>
      </main>

      {/* Footer / Floating Chat Icon */}
      <div className="fixed bottom-8 right-8 z-50">
        <button className="w-14 h-14 bg-purple-600 rounded-full flex items-center justify-center shadow-lg shadow-purple-500/40 hover:scale-110 transition">
          <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" />
          </svg>
        </button>
      </div>
    </div>
  );
};
