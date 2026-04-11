import React from "react";
import { Plus, CheckCircle2, MoreHorizontal, Timer, X, ChevronDown } from "lucide-react";
import { Dialog, DialogContent, DialogTrigger, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Task {
  id: string;
  userId: string;
  text: string;
  completed: boolean;
  reminderAt?: any;
}

interface TasksWidgetProps {
  tasks: Task[];
  newTask: string;
  newTaskReminder: string;
  userUid: string;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onToggleTask: (id: string, completed: boolean) => void;
  onAddTask: (e: React.FormEvent) => void;
  onNewTaskChange: (val: string) => void;
  onNewTaskReminderChange: (val: string) => void;
  onSetTaskReminder: (id: string, date: string) => void;
  accentColor: string;
}

export const TasksWidget = ({
  tasks,
  newTask,
  newTaskReminder,
  userUid,
  collapsed,
  onToggleCollapse,
  onToggleTask,
  onAddTask,
  onNewTaskChange,
  onNewTaskReminderChange,
  onSetTaskReminder,
  accentColor
}: TasksWidgetProps) => {
  const completedTasks = tasks.filter(t => t.completed).length;
  const progressPercent = tasks.length > 0 ? (completedTasks / tasks.length) * 100 : 0;

  return (
    <div className={`bg-[#1c2130] rounded-[24px] flex flex-col overflow-hidden transition-all duration-500 border border-white/5 shadow-2xl ${collapsed ? 'h-[44px]' : 'flex-[0.9] min-h-[160px]'}`}>
      <button 
        onClick={onToggleCollapse}
        className="px-4 py-2.5 flex justify-between items-center w-full transition-all active:scale-[0.99] shadow-lg"
        style={{ backgroundImage: `linear-gradient(to right, ${accentColor}, ${accentColor}dd)` }}
      >
        <span className="text-[14px] font-bold tracking-tight flex items-center gap-2 text-white">
          My tasks 
          <ChevronDown size={13} className={`transition-transform duration-300 ${collapsed ? '-rotate-90' : ''}`} />
        </span>
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 bg-black/20 px-2 py-0.5 rounded-full border border-white/5">
            <div className="relative w-[10px] h-[10px] flex items-center justify-center">
              <svg className="w-full h-full -rotate-90">
                <circle cx="5" cy="5" r="4.5" fill="none" stroke="currentColor" strokeWidth="1" className="text-white/10" />
                <circle cx="5" cy="5" r="4.5" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray={28.2} strokeDashoffset={28.2 - (28.2 * progressPercent) / 100} className="text-[#10b981] transition-all duration-500" />
              </svg>
            </div>
            <span className="text-[10px] font-black tracking-tighter text-white/80">{completedTasks}/{tasks.length}</span>
          </div>
          <MoreHorizontal size={16} className="text-white/50 hover:text-white transition-colors" />
        </div>
      </button>

      {!collapsed && (
        <div className="p-3.5 flex-1 overflow-y-auto flex flex-col gap-2.5 custom-scrollbar">
          {tasks.length === 0 && (
            <div className="flex-1 flex flex-col items-center justify-center py-6 opacity-20 select-none">
              <CheckCircle2 size={32} strokeWidth={1} />
              <p className="text-[11px] mt-1 font-medium">No tasks yet</p>
            </div>
          )}
          
          <div className="space-y-0.5">
            {tasks.map((task) => (
              <div 
                key={task.id} 
                className="group flex items-start gap-2.5 py-1 px-1.5 -mx-1 rounded-lg hover:bg-white/[0.02] transition-colors"
              >
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleTask(task.id, task.completed);
                  }} 
                  disabled={task.userId !== userUid}
                  className={cn(
                    "mt-0.5 w-[16px] h-[16px] rounded-[5px] flex items-center justify-center transition-all shrink-0 border-[1.5px]",
                    task.completed 
                      ? "bg-[#10b981] border-[#10b981] text-white shadow-[0_0_8px_rgba(16,185,129,0.2)]" 
                      : "border-white/20 text-transparent hover:border-white/40"
                  )}
                >
                  {task.completed && <CheckCircle2 size={10} className="stroke-[4]" />}
                </button>
                
                <div className="flex-1 min-w-0">
                  <p className={cn(
                    "text-[13px] font-medium leading-tight transition-all duration-300 truncate",
                    task.completed ? "text-white/20 line-through font-normal" : "text-[#d1d5db]"
                  )}>
                    {task.text}
                  </p>
                  
                  {task.reminderAt && !task.completed && (
                    <div className="flex items-center gap-1 mt-0.5">
                      <span className="text-[9px] text-indigo-400 font-bold opacity-70">
                        {(() => {
                          const d = task.reminderAt.toDate ? task.reminderAt.toDate() : new Date(task.reminderAt);
                          const isToday = d.toDateString() === new Date().toDateString();
                          return isToday 
                            ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                            : d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
                        })()}
                      </span>
                    </div>
                  )}
                </div>

                {task.userId === userUid && !task.completed && (
                  <Dialog>
                    <DialogTrigger 
                      render={
                        <button className="opacity-0 group-hover:opacity-100 transition-all text-white/30 hover:text-[#4834d4] p-0.5">
                          <Timer size={12} />
                        </button>
                      } 
                    />
                    <DialogContent className="bg-[#1c2130] text-white border-white/5 shadow-2xl rounded-[24px] sm:max-w-[280px] p-6">
                      <div className="flex flex-col items-center text-center">
                        <Timer className="text-[#4834d4] mb-4 opacity-50" size={24} />
                        <h3 className="text-[17px] font-bold mb-1">Set reminder</h3>
                        <p className="text-[12px] text-white/40 mb-5">When should we nudge you?</p>
                        
                        <div className="w-full space-y-3">
                          <input 
                            type="datetime-local" 
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-[13px] font-medium outline-none focus:border-[#4834d4] transition-all text-white"
                            onChange={(e) => onSetTaskReminder(task.id, e.target.value)}
                          />
                          <DialogClose 
                            render={
                              <Button 
                                size="sm" 
                                className="w-full text-white rounded-xl h-[40px] font-bold text-[13px] shadow-lg"
                                style={{ backgroundColor: accentColor }}
                              >
                                Confirm
                              </Button>
                            } 
                          />
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={onAddTask} className="mt-auto pt-2 border-t border-white/5">
            <div className="flex items-center gap-2.5 px-2 hover:opacity-100 opacity-60 transition-opacity focus-within:opacity-100 group/input">
              <Plus 
                size={16} 
                className="text-white/40 transition-colors" 
                style={{ color: newTask ? accentColor : undefined }}
              />
              <input
                type="text"
                value={newTask}
                onChange={(e) => onNewTaskChange(e.target.value)}
                placeholder="Add new task..."
                className="flex-1 bg-transparent text-[13px] text-white placeholder:text-white/20 focus:outline-none py-1.5 font-medium"
              />
            </div>

            {newTaskReminder && (
              <div className="mt-1 flex items-center gap-2 px-8">
                <span className="text-[9px] text-[#4834d4] font-bold uppercase tracking-wider bg-[#4834d4]/10 px-1.5 py-0.5 rounded">
                  {new Date(newTaskReminder).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                <button 
                  type="button" 
                  onClick={() => onNewTaskReminderChange("")}
                  className="hover:text-red-400 p-0.5"
                >
                  <X size={9} />
                </button>
              </div>
            )}
          </form>

          <div className="absolute right-2 bottom-2 opacity-5 pointer-events-none select-none">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="20" cy="20" r="1.5"/><circle cx="14" cy="20" r="1.5"/><circle cx="20" cy="14" r="1.5"/>
            </svg>
          </div>
        </div>
      )}
    </div>
  );
};
