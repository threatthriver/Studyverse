import React from "react";
import { Settings, Square, Play, Pause, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"; 

interface TimerWidgetProps {
  timeLeft: number;
  timerRunning: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onToggleTimer: () => void;
  onResetTimer: (minutes: number) => void;
  formatTime: (seconds: number) => string;
  timerMode: 'group' | 'personal';
  onSetTimerMode: (mode: 'group' | 'personal') => void;
  focusMinutes: number;
  breakMinutes: number;
  onSetDurations: (focus: number, breakT: number) => void;
  accentColor: string;
}

export const TimerWidget = ({ 
  timeLeft, 
  timerRunning, 
  collapsed, 
  onToggleCollapse, 
  onToggleTimer, 
  onResetTimer, 
  formatTime,
  timerMode,
  onSetTimerMode,
  focusMinutes,
  breakMinutes,
  onSetDurations,
  accentColor
}: TimerWidgetProps) => {
  return (
    <div className={`bg-[#1c2130] rounded-[24px] flex flex-col overflow-hidden transition-all duration-300 ${collapsed ? 'h-[44px]' : ''}`}>
      <div 
        className="px-4 py-3 flex justify-between items-center w-full shadow-lg"
        style={{ backgroundColor: accentColor }}
      >
        <Popover>
          <PopoverTrigger 
            render={
              <button className="text-[15px] font-semibold flex items-center gap-1.5 hover:opacity-80 transition-opacity">
                {timerMode === 'group' ? 'Group timer' : 'Personal timer'} 
                <ChevronDown size={14} className={`transition-transform ${collapsed ? '-rotate-90' : ''}`} />
              </button>
            } 
          />
          <PopoverContent className="w-48 bg-[#1c2130] border-white/10 p-1 text-white rounded-xl">
            <button 
              onClick={() => onSetTimerMode('group')}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium hover:bg-white/5 ${timerMode === 'group' ? 'bg-white/10' : ''}`}
            >
              Group timer
            </button>
            <button 
              onClick={() => onSetTimerMode('personal')}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium hover:bg-white/5 ${timerMode === 'personal' ? 'bg-white/10' : ''}`}
            >
              Personal timer
            </button>
          </PopoverContent>
        </Popover>

        <div className="flex items-center gap-3">
          <Popover>
            <PopoverTrigger 
              render={
                <button className="text-white/80 hover:text-white transition-colors">
                  <Settings size={16} />
                </button>
              } 
            />
            <PopoverContent className="w-72 bg-white text-[#1c1c2e] border-none shadow-2xl rounded-[24px] p-6">
              <h3 className="text-[16px] font-bold mb-4">Group timer settings</h3>
              <div className="flex gap-4 mb-6">
                <div className="flex-1">
                  <label className="text-[12px] font-bold text-gray-500 mb-1.5 block">🧘 Focus time</label>
                  <input 
                    type="number"
                    defaultValue={focusMinutes}
                    className="w-full border border-gray-100 rounded-xl px-3 py-2.5 text-[14px] font-bold outline-none focus:border-[#4834d4]"
                    onChange={(e) => {}} // Handle on save
                    id="focus-input"
                  />
                </div>
                <div className="flex-1">
                  <label className="text-[12px] font-bold text-gray-500 mb-1.5 block">😎 Break time</label>
                  <input 
                    type="number"
                    defaultValue={breakMinutes}
                    className="w-full border border-gray-100 rounded-xl px-3 py-2.5 text-[14px] font-bold outline-none focus:border-[#4834d4]"
                    id="break-input"
                  />
                </div>
              </div>
              <Button 
                onClick={() => {
                  const focus = (document.getElementById('focus-input') as HTMLInputElement).value;
                  const breakT = (document.getElementById('break-input') as HTMLInputElement).value;
                  onSetDurations(Number(focus), Number(breakT));
                }}
                className="w-full text-white rounded-xl h-[40px] font-bold shadow-lg"
                style={{ backgroundColor: accentColor }}
              >
                Save
              </Button>
            </PopoverContent>
          </Popover>
          <button onClick={onToggleCollapse} className="text-white/80 hover:text-white transition-colors">
            <ChevronDown size={14} className={`transition-transform ${collapsed ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>
      {!collapsed && (
        <div className="p-4 flex flex-col">
          <div className="relative flex items-center justify-between mb-4">
            <div className="relative font-mono italic text-[3.5rem] leading-none tracking-tight">
              <span className="absolute inset-0 text-white/5 select-none font-bold" aria-hidden="true">88:88</span>
              <span className="relative text-white font-bold">{formatTime(timeLeft)}</span>
            </div>
            <div className="flex items-center gap-2">
              <Button size="icon" onClick={() => onResetTimer(focusMinutes)} className="w-10 h-10 rounded-full border border-white/20 bg-transparent hover:bg-white/10">
                <Square size={14} className="text-white" />
              </Button>
              <Button 
                size="icon" 
                onClick={onToggleTimer} 
                className="w-10 h-10 rounded-full shadow-lg"
                style={{ backgroundColor: accentColor }}
              >
                {timerRunning ? <Pause size={16} className="fill-white" /> : <Play size={16} className="fill-white pl-0.5" />}
              </Button>
            </div>
          </div>
          <div className="h-px bg-white/10 w-full mb-4"></div>
          <div className="flex gap-3 w-full">
            <Button variant="outline" onClick={() => onResetTimer(focusMinutes)} className="flex-1 border border-white/10 bg-white/5 hover:bg-white/10 text-xs rounded-full h-9 text-gray-300 font-medium tracking-wide">
              👨🏻‍💻 Focus time
            </Button>
            <Button variant="outline" onClick={() => onResetTimer(breakMinutes)} className="flex-1 border border-white/10 bg-white/5 hover:bg-white/10 text-xs rounded-full h-9 text-gray-300 font-medium tracking-wide">
              😎 Break time
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
