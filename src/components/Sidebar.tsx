import React from 'react';
import { LayoutGrid, Globe, MessageSquare, BarChart3, User, LogOut } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { signOut } from 'firebase/auth';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const menuItems = [
    { id: 'hub', icon: LayoutGrid, label: 'Hub' },
    { id: 'public', icon: Globe, label: 'Public Rooms' },
    { id: 'chat', icon: MessageSquare, label: 'Messages' },
    { id: 'stats', icon: BarChart3, label: 'Stats' },
    { id: 'profile', icon: User, label: 'Profile' },
  ];

  return (
    <div className="w-20 h-screen bg-[#0a051a] flex flex-col items-center py-8 border-r border-purple-500/10 fixed left-0 top-0 z-50">
      <div className="mb-12">
        <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-purple-500/20">
          <span className="text-white font-bold text-xl">S</span>
        </div>
      </div>

      <nav className="flex-1 flex flex-col gap-6">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`p-3 rounded-xl transition-all duration-200 group relative ${
              activeTab === item.id
                ? 'bg-purple-600/20 text-purple-400'
                : 'text-gray-500 hover:text-purple-400 hover:bg-purple-600/10'
            }`}
          >
            <item.icon size={24} />
            <span className="absolute left-full ml-4 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
              {item.label}
            </span>
            {activeTab === item.id && (
              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-purple-500 rounded-r-full" />
            )}
          </button>
        ))}
      </nav>

      <button
        onClick={() => signOut(auth)}
        className="p-3 text-gray-500 hover:text-red-400 hover:bg-red-400/10 rounded-xl transition-all duration-200 mt-auto"
      >
        <LogOut size={24} />
      </button>
    </div>
  );
};
