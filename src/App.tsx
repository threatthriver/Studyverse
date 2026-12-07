import { Orbit } from 'lucide-react';

import { AppShell } from '@/components/AppShell';
import { WelcomePage } from '@/components/WelcomePage';
import { StoreProvider, useStore } from '@/context/StoreContext';

function RootContent() {
  const { authReady, hasEntered, state } = useStore();

  if (!authReady) {
    return (
      <div className="min-h-screen w-full bg-[#0E0722] text-white flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-blue-500 via-violet-500 to-fuchsia-500 flex items-center justify-center animate-pulse shadow-lg shadow-violet-500/30">
          <Orbit className="w-6 h-6 text-white" />
        </div>
        <p className="text-sm text-[#9E95C2] font-medium">Connecting to StudyVerse...</p>
      </div>
    );
  }

  return state.uid && hasEntered ? <AppShell /> : <WelcomePage />;
}

export function App() {
  return (
    <StoreProvider>
      <RootContent />
    </StoreProvider>
  );
}

export default App;
