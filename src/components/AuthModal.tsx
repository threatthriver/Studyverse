import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { Orbit, X } from 'lucide-react';
import { useState } from 'react';

import { auth } from '@/lib/firebase';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AuthModal({ open, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    setError(null);
    setLoading(true);
    try {
      const cred = await signInAnonymously(auth);
      if (!cred.user.displayName) {
        const num = Math.floor(100 + Math.random() * 900);
        await updateProfile(cred.user, { displayName: `Scholar ${num}` }).catch(() => {});
      }
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Guest sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (displayName.trim()) {
          await updateProfile(cred.user, { displayName: displayName.trim() });
        }
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 via-violet-500 to-fuchsia-500 flex items-center justify-center">
              <Orbit className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {mode === 'signin' ? 'Sign in to StudyVerse' : 'Create your account'}
              </h2>
              <p className="text-[11px] text-[#9E95C2]">
                Synced live with Firebase ({auth.app.options.projectId})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-[#9E95C2] hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogle}
          className="w-full py-2.5 rounded-xl bg-white hover:bg-gray-100 text-gray-900 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60">
          <span className="text-sm font-extrabold text-blue-600">G</span>
          Continue with Google
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={handleGuest}
          className="w-full py-2.5 rounded-xl bg-[#221647] hover:bg-[#2B1D57] border border-violet-500/40 text-violet-200 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60">
          Continue as Guest (Instant Access)
        </button>

        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-[#2D1F5B]" />
          <span className="text-[11px] font-semibold text-[#9E95C2]">or email</span>
          <div className="flex-1 h-px bg-[#2D1F5B]" />
        </div>

        <form onSubmit={handleEmailSubmit} className="space-y-3">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-semibold text-[#9E95C2] mb-1">
                Display name
              </label>
              <input
                required
                placeholder="e.g., Aniket"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-xl bg-[#0E0722] border border-[#2D1F5B] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#9E95C2] mb-1">Email</label>
            <input
              required
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl bg-[#0E0722] border border-[#2D1F5B] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#9E95C2] mb-1">Password</label>
            <input
              required
              type="password"
              minLength={6}
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl bg-[#0E0722] border border-[#2D1F5B] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500"
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#2E6BFF] to-[#8A2BE2] hover:brightness-110 text-sm font-bold text-white transition cursor-pointer disabled:opacity-60">
            {loading
              ? 'Connecting...'
              : mode === 'signin'
                ? 'Sign in'
                : 'Create account'}
          </button>
        </form>

        <p className="text-center text-xs text-[#9E95C2]">
          {mode === 'signin' ? 'New to StudyVerse?' : 'Already have an account?'}{' '}
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMode((m) => (m === 'signin' ? 'signup' : 'signin'));
            }}
            className="text-violet-300 hover:text-white font-bold cursor-pointer">
            {mode === 'signin' ? 'Create account' : 'Sign in'}
          </button>
        </p>
      </div>
    </div>
  );
}
