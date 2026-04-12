import React, { useEffect, useState, useRef } from 'react';
import { doc, onSnapshot, updateDoc, collection, addDoc, serverTimestamp, query, orderBy, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Room, Message, Task } from '../types';
import { useFirebase } from './FirebaseProvider';
import { ArrowLeft, Play, Pause, RotateCcw, Send, CheckCircle2, Circle, Plus, X, Users, Settings, Video, Mic, Monitor, MoreHorizontal, Eye } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { handleFirestoreError, OperationType } from '../utils';

interface StudyRoomProps {
  roomId: string;
  onLeave: () => void;
}

export const StudyRoom: React.FC<StudyRoomProps> = ({ roomId, onLeave }) => {
  const { user } = useFirebase();
  const [room, setRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [newTaskText, setNewTaskText] = useState('');
  const [showInvite, setShowInvite] = useState(true);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const roomPath = `rooms/${roomId}`;
    const unsubscribeRoom = onSnapshot(doc(db, roomPath), (doc) => {
      if (doc.exists()) {
        setRoom({ id: doc.id, ...doc.data() } as Room);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, roomPath);
    });

    const messagesPath = `rooms/${roomId}/messages`;
    const qMessages = query(collection(db, messagesPath), orderBy('createdAt', 'asc'));
    const unsubscribeMessages = onSnapshot(qMessages, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, messagesPath);
    });

    const tasksPath = `rooms/${roomId}/tasks`;
    const qTasks = query(collection(db, tasksPath), orderBy('createdAt', 'desc'));
    const unsubscribeTasks = onSnapshot(qTasks, (snapshot) => {
      setTasks(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, tasksPath);
    });

    return () => {
      unsubscribeRoom();
      unsubscribeMessages();
      unsubscribeTasks();
    };
  }, [roomId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Timer logic
  useEffect(() => {
    let interval: any;
    if (room?.isTimerRunning && room.currentTimer > 0) {
      interval = setInterval(async () => {
        // In a real multi-user app, only the creator or a designated "host" should update the timer
        // For this demo, we'll let the user who is currently viewing update it if they are the creator
        if (user?.uid === room.creatorId) {
          await updateDoc(doc(db, 'rooms', roomId), {
            currentTimer: room.currentTimer - 1
          });
        }
      }, 1000);
    } else if (room?.currentTimer === 0 && room?.isTimerRunning) {
      if (user?.uid === room.creatorId) {
        updateDoc(doc(db, 'rooms', roomId), { isTimerRunning: false });
      }
    }
    return () => clearInterval(interval);
  }, [room?.isTimerRunning, room?.currentTimer, roomId, room?.creatorId, user?.uid]);

  const toggleTimer = async () => {
    if (!room) return;
    await updateDoc(doc(db, 'rooms', roomId), {
      isTimerRunning: !room.isTimerRunning
    });
  };

  const resetTimer = async () => {
    await updateDoc(doc(db, 'rooms', roomId), {
      currentTimer: 25 * 60,
      isTimerRunning: false
    });
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user) return;
    const path = `rooms/${roomId}/messages`;
    try {
      await addDoc(collection(db, path), {
        roomId,
        senderId: user.uid,
        senderName: user.displayName || 'Anonymous',
        text: newMessage,
        createdAt: serverTimestamp()
      });
      setNewMessage('');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim() || !user) return;
    const path = `rooms/${roomId}/tasks`;
    try {
      await addDoc(collection(db, path), {
        roomId,
        userId: user.uid,
        text: newTaskText,
        completed: false,
        createdAt: serverTimestamp()
      });
      setNewTaskText('');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const toggleTask = async (taskId: string, completed: boolean) => {
    const path = `rooms/${roomId}/tasks/${taskId}`;
    try {
      await updateDoc(doc(db, path), { completed: !completed });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const deleteTask = async (taskId: string) => {
    const path = `rooms/${roomId}/tasks/${taskId}`;
    try {
      await deleteDoc(doc(db, path));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  if (!room) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black flex overflow-hidden font-sans">
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <img src={room.backgroundUrl} alt="Background" className="w-full h-full object-cover opacity-60" referrerPolicy="no-referrer" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/60" />
      </div>

      {/* Left Sidebar - Participants */}
      <div className="w-20 h-full bg-black/40 backdrop-blur-xl border-r border-white/10 z-10 flex flex-col items-center py-6 gap-4">
        <div className="w-12 h-12 rounded-full border-2 border-yellow-500 p-0.5 relative">
          <img src={user?.photoURL || 'https://i.pravatar.cc/150'} alt="Me" className="w-full h-full rounded-full object-cover" referrerPolicy="no-referrer" />
          <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-black flex items-center justify-center">
            <Mic size={10} className="text-white" />
          </div>
        </div>
        <button className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition">
          <Plus size={24} />
        </button>
        <button className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition">
          <Settings size={24} />
        </button>
        <div className="mt-auto">
          <img src="https://picsum.photos/seed/alien/100/100" alt="Bot" className="w-12 h-12 rounded-2xl object-cover" referrerPolicy="no-referrer" />
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 h-full relative z-10 flex flex-col">
        {/* Top Bar */}
        <header className="h-16 px-6 flex items-center justify-between bg-gradient-to-b from-black/60 to-transparent">
          <div className="flex items-center gap-4">
            <button onClick={onLeave} className="p-2 bg-black/40 rounded-lg hover:bg-black/60 transition">
              <ArrowLeft size={20} className="text-white" />
            </button>
            <div className="flex items-center gap-2 bg-black/40 px-4 py-2 rounded-xl backdrop-blur-md border border-white/10">
              <Settings size={16} className="text-gray-400" />
              <span className="text-white font-bold">{room.name}</span>
            </div>
            <button className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-xl text-white font-bold flex items-center gap-2 transition">
              <Plus size={16} />
              Add
            </button>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-black/40 px-3 py-1.5 rounded-lg text-xs text-gray-300">
              <Eye size={14} />
              {room.participants.length} watching
            </div>
          </div>
        </header>

        {/* Center - Invite Modal (if shown) */}
        <AnimatePresence>
          {showInvite && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="bg-white w-full max-w-sm p-8 rounded-3xl shadow-2xl pointer-events-auto relative"
              >
                <button onClick={() => setShowInvite(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
                  <X size={20} />
                </button>
                <h3 className="text-black text-xl font-bold text-center mb-6">Invite your friends!</h3>
                <div className="flex justify-center gap-6 mb-8">
                  <div className="text-center">
                    <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center mb-2">
                      <span className="text-blue-600 font-bold text-xl">SS</span>
                    </div>
                    <span className="text-gray-600 text-sm">SS</span>
                  </div>
                  <div className="text-center">
                    <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mb-2">
                      <img src="https://i.pravatar.cc/150?u=friend" alt="Friend" className="w-full h-full rounded-full" referrerPolicy="no-referrer" />
                    </div>
                    <span className="text-gray-600 text-sm">HuynhTai</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase">Share Room Link</label>
                  <div className="flex gap-2">
                    <input
                      readOnly
                      value={`https://studyverse.live/${roomId}`}
                      className="flex-1 bg-gray-100 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-600 focus:outline-none"
                    />
                    <button className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2">
                      Copy
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Bottom Bar - Controls */}
        <div className="mt-auto h-24 px-8 flex items-center justify-center gap-4 bg-gradient-to-t from-black/80 to-transparent">
          <div className="flex items-center gap-3 bg-black/60 p-2 rounded-2xl backdrop-blur-xl border border-white/10">
            <button className="p-3 text-white hover:bg-white/10 rounded-xl transition"><Mic size={24} /></button>
            <button className="p-3 text-white hover:bg-white/10 rounded-xl transition"><Video size={24} /></button>
            <button className="p-3 text-white hover:bg-white/10 rounded-xl transition"><Monitor size={24} /></button>
            <div className="w-px h-8 bg-white/10 mx-2" />
            <button className="p-3 text-white hover:bg-white/10 rounded-xl transition"><MoreHorizontal size={24} /></button>
          </div>
        </div>
      </div>

      {/* Right Sidebar - Tools */}
      <div className="w-80 h-full bg-black/40 backdrop-blur-xl border-l border-white/10 z-10 flex flex-col p-4 gap-4 overflow-y-auto">
        {/* Timer Widget */}
        <div className="bg-[#1a1433]/80 rounded-2xl p-6 border border-purple-500/20 shadow-xl">
          <div className="flex justify-between items-center mb-4">
            <span className="text-xs font-bold text-purple-400 uppercase tracking-widest">Group timer</span>
            <Settings size={14} className="text-gray-500" />
          </div>
          <div className="text-6xl font-black text-center mb-6 font-mono tracking-tighter text-white">
            {formatTime(room.currentTimer)}
          </div>
          <div className="flex justify-center gap-4">
            <button
              onClick={toggleTimer}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition ${
                room.isTimerRunning ? 'bg-red-500 hover:bg-red-600' : 'bg-purple-600 hover:bg-purple-700'
              }`}
            >
              {room.isTimerRunning ? <Pause size={24} /> : <Play size={24} className="ml-1" />}
            </button>
            <button
              onClick={resetTimer}
              className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition"
            >
              <RotateCcw size={24} />
            </button>
          </div>
          <div className="flex gap-2 mt-6">
            <button className="flex-1 bg-white/5 py-2 rounded-lg text-xs font-bold text-gray-400 hover:bg-white/10 transition">Focus time</button>
            <button className="flex-1 bg-white/5 py-2 rounded-lg text-xs font-bold text-gray-400 hover:bg-white/10 transition">Break time</button>
          </div>
        </div>

        {/* Tasks Widget */}
        <div className="bg-[#1a1433]/80 rounded-2xl p-6 border border-purple-500/20 shadow-xl flex-1 flex flex-col min-h-0">
          <div className="flex justify-between items-center mb-4">
            <span className="text-xs font-bold text-purple-400 uppercase tracking-widest">My tasks</span>
            <div className="flex items-center gap-2">
              <div className="w-12 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-green-500"
                  style={{ width: `${(tasks.filter(t => t.completed).length / (tasks.length || 1)) * 100}%` }}
                />
              </div>
              <span className="text-[10px] text-gray-400 font-bold">
                {tasks.filter(t => t.completed).length}/{tasks.length}
              </span>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto space-y-3 mb-4 custom-scrollbar">
            {tasks.map((task) => (
              <div key={task.id} className="flex items-center gap-3 group">
                <button
                  onClick={() => toggleTask(task.id, task.completed)}
                  className={`transition ${task.completed ? 'text-green-500' : 'text-gray-500 hover:text-purple-400'}`}
                >
                  {task.completed ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                </button>
                <span className={`text-sm flex-1 ${task.completed ? 'text-gray-500 line-through' : 'text-gray-200'}`}>
                  {task.text}
                </span>
                <button
                  onClick={() => deleteTask(task.id)}
                  className="opacity-0 group-hover:opacity-100 text-gray-600 hover:text-red-400 transition"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
          <form onSubmit={addTask} className="relative">
            <input
              type="text"
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              placeholder="Add new task..."
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-purple-500 transition"
            />
            <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 text-purple-400">
              <Plus size={18} />
            </button>
          </form>
        </div>

        {/* Chat Widget */}
        <div className="bg-[#1a1433]/80 rounded-2xl p-6 border border-purple-500/20 shadow-xl h-80 flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <span className="text-xs font-bold text-purple-400 uppercase tracking-widest">Chat</span>
            <Eye size={14} className="text-gray-500" />
          </div>
          <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2 custom-scrollbar">
            <p className="text-[10px] text-gray-500 text-center uppercase tracking-widest">Welcome to the chat!</p>
            {messages.map((msg) => (
              <div key={msg.id} className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-purple-400">{msg.senderName}</span>
                  <span className="text-[8px] text-gray-600">
                    {msg.createdAt?.toDate ? msg.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                  </span>
                </div>
                <p className="text-xs text-gray-300 bg-white/5 p-2 rounded-lg rounded-tl-none">{msg.text}</p>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>
          <form onSubmit={sendMessage} className="relative">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Say something..."
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-purple-500 transition"
            />
            <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 text-purple-400">
              <Send size={18} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
