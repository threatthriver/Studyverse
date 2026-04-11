import React, { useState, useEffect, useRef } from "react";
import { Send, X, Bot, Sparkles, Loader2, Image as ImageIcon, StopCircle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "../../../../lib/utils";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface CosmoChatProps {
  onClose: () => void;
}

const INVOKE_URL = "/api/nvidia/chat/completions";
const API_KEY = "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";

export const CosmoChat = ({ onClose }: CosmoChatProps) => {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "Hey! I'm Cosmo, your personal AI tutor. I'm now powered by the latest Gemma-4 thinking model from NVIDIA. How can I help you excel today?" }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading, isStreaming]);

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsStreaming(false);
      setIsLoading(false);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    
    // Add user message
    const newMessages: Message[] = [...messages, { role: "user", content: userMessage }];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      abortControllerRef.current = new AbortController();
      
      const response = await fetch(INVOKE_URL, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${API_KEY}`,
          "Content-Type": "application/json",
          "Accept": "text/event-stream"
        },
        body: JSON.stringify({
          model: "google/gemma-4-31b-it",
          messages: [{ role: "user", content: userMessage }],
          max_tokens: 16384,
          temperature: 1.0,
          top_p: 0.95,
          stream: true,
          chat_template_kwargs: { enable_thinking: true }
        }),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No reader available");

      setIsLoading(false);
      setIsStreaming(true);
      
      // Add empty assistant message to be filled
      setMessages(prev => [...prev, { role: "assistant", content: "" }]);

      const decoder = new TextDecoder();
      let assistantContent = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const dataStr = line.slice(6).trim();
            if (dataStr === "[DONE]") break;

            try {
              const data = JSON.parse(dataStr);
              const content = data.choices[0]?.delta?.content || "";
              if (content) {
                assistantContent += content;
                setMessages(prev => {
                  const last = prev[prev.length - 1];
                  if (last && last.role === "assistant") {
                    return [...prev.slice(0, -1), { ...last, content: assistantContent }];
                  }
                  return prev;
                });
              }
            } catch (e) {
              // Ignore incomplete JSON chunks
            }
          }
        }
      }
    } catch (error: any) {
      if (error.name === 'AbortError') return;
      console.error("AI Error:", error);
      setMessages(prev => [...prev, { role: "assistant", content: "Sorry, I hit a snag while processing your request. Mind trying again? 🚀" }]);
    } finally {
      setIsLoading(false);
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
      className="fixed bottom-24 left-24 w-[400px] h-[580px] bg-[#0b0f19] border border-white/10 rounded-[32px] shadow-2xl flex flex-col overflow-hidden z-[100] font-sans"
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-white/5 bg-gradient-to-r from-[#4834d4]/10 to-transparent flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#4834d4] rounded-2xl flex items-center justify-center shadow-lg shadow-[#4834d4]/20">
            <Bot className="text-white" size={24} />
          </div>
          <div>
            <h3 className="text-white font-bold text-[15px] leading-none">Cosmo AI</h3>
            <p className="text-[#4834d4] text-[11px] font-bold mt-1.5 uppercase tracking-wider flex items-center gap-1">
              <Sparkles size={10} /> Gemma 4 Thinking
            </p>
          </div>
        </div>
        <button onClick={onClose} className="text-white/20 hover:text-white transition-colors p-2">
          <X size={20} />
        </button>
      </div>

      {/* Messages */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar"
      >
        {messages.map((msg, i) => (
          <div key={i} className={cn(
            "flex items-start gap-3",
            msg.role === "user" ? "flex-row-reverse" : ""
          )}>
            <div className={cn(
              "w-8 h-8 rounded-xl shrink-0 flex items-center justify-center text-[14px] font-bold",
              msg.role === "user" ? "bg-white/5 text-white" : "bg-[#4834d4]/10 text-[#4834d4]"
            )}>
              {msg.role === "user" ? "U" : <Bot size={16} />}
            </div>
            <div className={cn(
              "px-4 py-3 rounded-2xl text-[13.5px] leading-relaxed max-w-[85%] shadow-sm whitespace-pre-wrap",
              msg.role === "user" 
                ? "bg-white/5 text-white border border-white/5 rounded-tr-none" 
                : "bg-[#4834d4] text-white rounded-tl-none font-medium"
            )}>
              {msg.content}
              {i === messages.length - 1 && isStreaming && (
                <motion.span
                  animate={{ opacity: [1, 0, 1] }}
                  transition={{ duration: 0.8, repeat: Infinity }}
                  className="inline-block w-1.5 h-4 bg-white/50 ml-1 translate-y-0.5"
                />
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#4834d4]/10 flex items-center justify-center">
              <Bot size={16} className="text-[#4834d4]" />
            </div>
            <div className="bg-[#4834d4]/10 border border-[#4834d4]/20 px-4 py-3 rounded-2xl rounded-tl-none flex items-center gap-2">
              <div className="flex gap-1">
                <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ repeat: Infinity, duration: 1 }} className="w-1.5 h-1.5 bg-[#4834d4] rounded-full" />
                <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1.5 h-1.5 bg-[#4834d4] rounded-full" />
                <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1.5 h-1.5 bg-[#4834d4] rounded-full" />
              </div>
              <span className="text-[11px] font-bold text-[#4834d4]/60 uppercase tracking-widest">Gemma is thinking...</span>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-6 bg-gradient-to-t from-[#0b0f19] to-transparent">
        <form 
          onSubmit={handleSendMessage}
          className="relative flex items-center bg-white/[0.03] border border-white/10 rounded-2xl p-1.5 focus-within:border-[#4834d4]/50 focus-within:bg-white/[0.05] transition-all group"
        >
          <button type="button" className="p-2 text-white/20 hover:text-[#4834d4] transition-colors rounded-xl">
            <ImageIcon size={20} />
          </button>
          <textarea 
            rows={1}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              // Auto-resize
              e.target.style.height = 'auto';
              e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            disabled={isStreaming}
            placeholder={isStreaming ? "Wait for response..." : "Ask Cosmo..."}
            className="flex-1 bg-transparent border-none outline-none text-white text-[13px] px-2 py-2 placeholder:text-white/20 font-medium disabled:opacity-50 resize-none max-h-[120px] custom-scrollbar"
          />
          {isStreaming ? (
            <button 
              type="button"
              onClick={handleStopGeneration}
              className="w-10 h-10 bg-red-500/20 text-red-500 rounded-xl flex items-center justify-center hover:bg-red-500/30 transition-all active:scale-95"
            >
              <StopCircle size={18} />
            </button>
          ) : (
            <button 
              type="submit"
              disabled={!input.trim() || isLoading}
              className="w-10 h-10 bg-[#4834d4] text-white rounded-xl flex items-center justify-center hover:bg-[#3c2cae] disabled:opacity-50 disabled:grayscale transition-all shadow-lg shadow-[#4834d4]/20 active:scale-95"
            >
              {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
            </button>
          )}
        </form>
        <p className="text-center text-white/10 text-[9px] font-bold uppercase tracking-widest mt-4">
          Model: google/gemma-4-31b-it • Powered by NVIDIA
        </p>
      </div>
    </motion.div>
  );
};
