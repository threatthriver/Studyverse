import React from "react";
import { ArrowLeft, Settings, Users, Globe, Lock, Loader2, Copy, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger, DialogClose } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
}

interface RoomData {
  id: string;
  title: string;
  description?: string;
  type?: 'public' | 'private' | 'locked';
  ownerId: string;
}

interface TopBarProps {
  room: RoomData;
  userUid: string;
  friends: UserProfile[];
  onBack: () => void;
  onBackToggle?: () => void;
  isSettingsOpen: boolean;
  onSettingsOpenChange: (val: boolean) => void;
  settingsName: string;
  onSettingsNameChange: (val: string) => void;
  settingsDesc: string;
  onSettingsDescChange: (val: string) => void;
  settingsType: 'public' | 'private' | 'locked';
  onSettingsTypeChange: (val: 'public' | 'private' | 'locked') => void;
  isSavingSettings: boolean;
  onSaveSettings: () => void;
  onShare: () => void;
  showMobileSidebar: boolean;
  onToggleMobileSidebar: () => void;
  roomId: string;
  accentColor: string;
}

export const TopBar = React.forwardRef<HTMLDivElement, TopBarProps>(({
  room,
  userUid,
  friends,
  onBack,
  onBackToggle,
  isSettingsOpen,
  onSettingsOpenChange,
  settingsName,
  onSettingsNameChange,
  settingsDesc,
  onSettingsDescChange,
  settingsType,
  onSettingsTypeChange,
  isSavingSettings,
  onSaveSettings,
  onShare,
  showMobileSidebar,
  onToggleMobileSidebar,
  roomId,
  accentColor,
  ...props
}, ref) => {
  return (
    <div 
      ref={ref} 
      {...props}
      className="absolute top-6 left-4 right-4 lg:left-1/2 lg:right-auto lg:-translate-x-1/2 bg-[#0b0f19] rounded-full flex justify-between lg:justify-start items-center p-1.5 px-2 z-20 shadow-2xl border border-white/5 h-[48px]"
    >
      <div className="flex items-center h-full">
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={onBackToggle || onBack} 
          className="rounded-full hover:bg-white/10 w-8 h-8 shrink-0 text-white transition-all active:scale-90"
        >
          <ArrowLeft size={18} />
        </Button>
        <div className="h-[20px] w-px bg-white/10 mx-2 hidden sm:block" />
        
        <Dialog open={isSettingsOpen} onOpenChange={onSettingsOpenChange}>
          <DialogTrigger 
            render={
              <button disabled={room.ownerId !== userUid} className="px-2 flex items-center gap-2 hover:bg-white/5 rounded-full transition-colors h-8 group disabled:opacity-100 disabled:cursor-default">
                <Settings size={16} className={`text-gray-300 hidden sm:block ${room.ownerId === userUid ? 'group-hover:text-white' : ''}`} />
                <span className="text-[14px] font-semibold tracking-wide truncate text-white">{room.title}</span>
              </button>
            } 
          />
          <DialogContent className="bg-white text-[#1c1c2e] rounded-[24px] sm:max-w-md p-0 border-none shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
             <div className="p-7 overflow-y-auto custom-scrollbar">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-[18px] font-bold w-full text-center tracking-tight">Room settings</h3>
              </div>
              
              <div className="space-y-6">
                <div className="space-y-5">
                  <h4 className="text-[13px] font-semibold text-gray-400 mb-2 pb-2 border-b border-gray-100">Basic Info</h4>
                  <div className="space-y-5 px-1">
                    <div>
                      <label className="text-[12px] font-bold text-gray-500 mb-1.5 block">Room name</label>
                      <input 
                        value={settingsName}
                        onChange={(e) => onSettingsNameChange(e.target.value)}
                        className="w-full border-[1.5px] rounded-lg px-4 py-2 text-[14px] font-medium outline-none text-[#1c1c2e]"
                        style={{ borderColor: accentColor }}
                      />
                    </div>
                    <div>
                      <label className="text-[12px] font-bold text-gray-500 mb-1.5 block">Room description</label>
                      <textarea 
                        value={settingsDesc}
                        onChange={(e) => onSettingsDescChange(e.target.value)}
                        className="w-full border border-gray-100 rounded-xl px-4 py-3 text-[13px] min-h-[110px] outline-none text-[#1c1c2e] font-medium resize-none leading-relaxed"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-[13px] font-semibold text-gray-400 mb-2 pb-2 border-b border-gray-100">Room Access</h4>
                  <div className="space-y-3 px-1">
                    <label className="text-[12px] font-bold text-gray-500 mb-1 block">Room type</label>
                    
                    <button 
                      onClick={() => onSettingsTypeChange('public')}
                      className={`w-full flex items-center gap-3 p-3.5 rounded-xl border transition-all ${settingsType === 'public' ? 'border-transparent text-white' : 'bg-white border-gray-100 text-[#1c1c2e]'}`}
                      style={settingsType === 'public' ? { backgroundColor: accentColor } : {}}
                    >
                      <div className={`p-2 rounded-lg text-lg ${settingsType === 'public' ? 'bg-white/10' : 'bg-gray-50'}`}>
                        🌎
                      </div>
                      <div className="flex-1 text-left">
                        <p className="text-[13px] font-bold">Public</p>
                        <p className={`text-[11px] leading-tight font-medium ${settingsType === 'public' ? 'text-white/80' : 'text-gray-400'}`}>Anyone on Studyverse can join.</p>
                      </div>
                      <div className={`w-[20px] h-[20px] rounded-full border-2 flex items-center justify-center transition-colors ${settingsType === 'public' ? 'border-white bg-[#10b981]' : 'border-gray-200 bg-transparent'}`}>
                        {settingsType === 'public' && <div className="w-[8px] h-[8px] bg-white rounded-full" />}
                      </div>
                    </button>

                    <button 
                      onClick={() => onSettingsTypeChange('private')}
                      className={`w-full flex items-center gap-3 p-3.5 rounded-xl border transition-all ${settingsType === 'private' ? 'border-transparent text-white' : 'bg-white border-gray-100 text-[#1c1c2e]'}`}
                      style={settingsType === 'private' ? { backgroundColor: accentColor } : {}}
                    >
                      <div className={`p-2 rounded-lg text-lg ${settingsType === 'private' ? 'bg-white/10' : 'bg-gray-50'}`}>
                        🧑‍🤝‍🧑
                      </div>
                      <div className="flex-1 text-left">
                        <p className="text-[13px] font-bold">Private</p>
                        <p className={`text-[11px] leading-tight font-medium ${settingsType === 'private' ? 'text-white/80' : 'text-gray-400'}`}>Only your friends and people with the room link can join.</p>
                      </div>
                      <div className={`w-[20px] h-[20px] rounded-full border-2 flex items-center justify-center transition-colors ${settingsType === 'private' ? 'border-white bg-[#10b981]' : 'border-gray-200 bg-transparent'}`}>
                        {settingsType === 'private' && <div className="w-[8px] h-[8px] bg-white rounded-full" />}
                      </div>
                    </button>

                    <button 
                      onClick={() => onSettingsTypeChange('locked')}
                      className={`w-full flex items-center gap-3 p-3.5 rounded-xl border transition-all ${settingsType === 'locked' ? 'border-transparent text-white' : 'bg-white border-gray-100 text-[#1c1c2e]'}`}
                      style={settingsType === 'locked' ? { backgroundColor: accentColor } : {}}
                    >
                      <div className={`p-2 rounded-lg text-lg ${settingsType === 'locked' ? 'bg-white/10' : 'bg-gray-50'}`}>
                        🔒
                      </div>
                      <div className="flex-1 text-left">
                        <p className="text-[13px] font-bold">Locked</p>
                        <p className={`text-[11px] leading-tight font-medium ${settingsType === 'locked' ? 'text-white/80' : 'text-gray-400'}`}>Only current room members can join.</p>
                      </div>
                      <div className={`w-[20px] h-[20px] rounded-full border-2 flex items-center justify-center transition-colors ${settingsType === 'locked' ? 'border-white bg-[#10b981]' : 'border-gray-200 bg-transparent'}`}>
                        {settingsType === 'locked' && <div className="w-[8px] h-[8px] bg-white rounded-full" />}
                      </div>
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-[13px] font-semibold text-gray-400 mb-2 pb-2 border-b border-gray-100">Room Communication</h4>
                  <div className="space-y-4 px-1">
                    <div className="flex items-center justify-between">
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className="text-sm">🎙️</span>
                          <span className="text-[13px] font-bold text-[#1c1c2e]">Microphones</span>
                        </div>
                        <p className="text-[11px] text-gray-400">When can room members use their mics?</p>
                      </div>
                      <select className="bg-gray-50 border border-gray-100 rounded-lg px-2 py-1.5 text-[12px] font-semibold outline-none focus:border-indigo-400">
                        <option>Always</option>
                        <option>Only Members</option>
                        <option>Disabled</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className="text-sm">💬</span>
                          <span className="text-[13px] font-bold text-[#1c1c2e]">Chat</span>
                        </div>
                        <p className="text-[11px] text-gray-400">When can room members use the text chat?</p>
                      </div>
                      <select className="bg-gray-50 border border-gray-100 rounded-lg px-2 py-1.5 text-[12px] font-semibold outline-none focus:border-indigo-400">
                        <option>Always</option>
                        <option>Only Members</option>
                        <option>Disabled</option>
                      </select>
                    </div>
                  </div>
                </div>

                <Button 
                  onClick={onSaveSettings}
                  disabled={isSavingSettings}
                  className="w-full text-white rounded-xl h-[46px] font-bold text-[15px] mt-2 border-none shadow-lg"
                  style={{ backgroundColor: accentColor }}
                >
                  {isSavingSettings ? <Loader2 className="animate-spin" size={20} /> : "Save"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center pl-2">
        <Dialog>
          <DialogTrigger 
            render={
               <Button 
                className="ml-0 text-white rounded-full px-5 h-[36px] flex items-center justify-center gap-2 border-none shadow-lg"
                style={{ backgroundColor: accentColor }}
               >
                 <Users size={14} />
                 <span className="font-semibold text-[13px]">Add</span>
               </Button>
            } 
          />
          <DialogContent className="bg-white text-black rounded-[24px] sm:max-w-md p-0 border-none shadow-2xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-8 overflow-y-auto custom-scrollbar">
              <h3 className="text-lg font-bold mb-6 text-[#1c1c2e]">Invite your friends!</h3>
              <div className="flex justify-center gap-8 mb-8 flex-wrap">
                {friends.length > 0 ? friends.map((friend) => (
                  <div key={friend.uid} className="flex flex-col items-center gap-2">
                    <div className="relative">
                      <Avatar className="w-[60px] h-[60px] shadow-sm">
                        <AvatarImage src={friend.photoURL} />
                        <AvatarFallback className="bg-[#0ea5e9] text-white text-xl font-bold">{friend.displayName ? friend.displayName.substring(0, 2).toUpperCase() : 'U'}</AvatarFallback>
                      </Avatar>
                      <div className="absolute bottom-0 right-0 w-[14px] h-[14px] bg-[#10b981] border-[2px] border-white rounded-full z-10" />
                    </div>
                    <span className="text-[12px] font-semibold text-gray-500 truncate max-w-[80px] mt-1">{friend.displayName}</span>
                  </div>
                )) : (
                  <p className="text-sm text-gray-400 italic">No friends to invite yet.</p>
                )}
              </div>
              <div className="relative flex items-center py-4 mb-2">
                <div className="flex-grow border-t border-gray-100"></div>
                <span className="flex-shrink-0 mx-4 text-gray-300 text-xs font-semibold">or</span>
                <div className="flex-grow border-t border-gray-100"></div>
              </div>
              <div className="text-left">
                <label className="text-[12px] font-bold text-gray-400 mb-2 block">Share Room Link</label>
                <div className="flex gap-2">
                  <input
                    readOnly
                    value={`https://studyverse.live/room/${roomId}`}
                    className="flex-1 bg-gray-50 rounded-xl px-4 py-3 text-[13px] font-medium text-gray-400 outline-none border border-gray-100"
                  />
                  <Button 
                    onClick={onShare} 
                    className="text-white rounded-xl px-6 gap-2 h-auto py-3 font-semibold shadow-lg border-none"
                    style={{ backgroundColor: accentColor }}
                  >
                    <Copy size={16} />
                    Copy
                  </Button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Button 
          variant="ghost" 
          size="icon" 
          className="lg:hidden ml-2 rounded-full hover:bg-white/10 w-8 h-8"
          onClick={onToggleMobileSidebar}
        >
          {showMobileSidebar ? <X size={18} /> : <Menu size={18} />}
        </Button>
      </div>
    </div>
  );
});
