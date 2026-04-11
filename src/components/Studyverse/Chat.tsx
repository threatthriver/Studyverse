import React, { useState, useEffect, useRef } from "react";
import { Send, Loader2, Smile } from "lucide-react";
import { User } from "firebase/auth";
import { collection, query, orderBy, limit, onSnapshot, addDoc, serverTimestamp } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "@/lib/firebase";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Message {
  id: string;
  userId: string;
  userName: string;
  userPhoto: string;
  text: string;
  createdAt: any;
}

interface ChatProps {
  user: User;
  roomId: string;
}

export default function Chat({ user, roomId }: ChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const messagesRef = collection(db, "rooms", roomId, "messages");
    const q = query(messagesRef, orderBy("createdAt", "asc"), limit(50));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs: Message[] = [];
      snapshot.forEach((doc) => {
        msgs.push({ id: doc.id, ...doc.data() } as Message);
      });
      setMessages(msgs);
      setLoading(false);
      
      // Auto scroll to bottom
      setTimeout(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
      }, 100);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `rooms/${roomId}/messages`);
    });

    return () => unsubscribe();
  }, [roomId]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const text = newMessage;
    setNewMessage("");

    try {
      await addDoc(collection(db, "rooms", roomId, "messages"), {
        userId: user.uid,
        userName: user.displayName || "Anonymous",
        userPhoto: user.photoURL || "",
        text: text,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `rooms/${roomId}/messages`);
    }
  };

  return (
    <div className="flex flex-col h-full bg-transparent overflow-hidden">
      <ScrollArea className="flex-1 px-4 py-2" ref={scrollRef}>
        {loading ? (
          <div className="h-full flex items-center justify-center">
            <Loader2 className="animate-spin text-[#4834d4]" size={20} />
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex flex-col items-start justify-start text-white/30 p-2 pt-4">
            <p className="text-[13px] font-medium italic">No messages yet. Start the conversation!</p>
          </div>
        ) : (
          <div className="space-y-3 pb-4">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex gap-3 ${msg.userId === user.uid ? "flex-row-reverse" : ""}`}>
                <Avatar className="w-7 h-7 shrink-0 border border-white/10 shadow-sm">
                  <AvatarImage src={msg.userPhoto} />
                  <AvatarFallback className="bg-[#4834d4] text-[10px]">{msg.userName[0]}</AvatarFallback>
                </Avatar>
                <div className={`flex flex-col max-w-[80%] ${msg.userId === user.uid ? "items-end" : ""}`}>
                  <div className={`flex items-center gap-2 mb-0.5 ${msg.userId === user.uid ? "flex-row-reverse" : ""}`}>
                    <span className="text-[10px] text-white/40 font-bold tracking-tight">{msg.userName}</span>
                    <span className="text-[9px] text-white/20">
                      {msg.createdAt?.toDate ? msg.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ""}
                    </span>
                  </div>
                  <div className={cn(
                    "px-3 py-2 rounded-2xl text-[13px] leading-relaxed shadow-sm font-medium",
                    msg.userId === user.uid 
                      ? "bg-[#4834d4] text-white rounded-tr-none" 
                      : "bg-white/[0.05] text-[#e2e8f0] border border-white/5 rounded-tl-none"
                  )}>
                    {msg.text}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      <form onSubmit={handleSendMessage} className="p-3 bg-gradient-to-t from-[#1c2130] to-transparent">
        <div className="relative flex items-center gap-2 bg-white/[0.03] border border-white/10 rounded-2xl px-4 py-2.5 focus-within:border-[#4834d4]/50 focus-within:bg-white/[0.05] transition-all group">
          <input 
            type="text" 
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Say something..." 
            className="flex-1 bg-transparent text-[13px] text-[#cfd4e6] placeholder:text-white/20 focus:outline-none w-full font-medium"
          />
          <button 
            type="button" 
            className="text-white/20 hover:text-[#4834d4] transition-colors"
          >
            <Smile size={18} />
          </button>
        </div>
      </form>
    </div>
  );
}
