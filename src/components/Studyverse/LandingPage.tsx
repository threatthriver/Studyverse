import { motion } from "motion/react";
import { ArrowRight, MessageSquare, Zap, Users, Shield, Globe, Sparkles, Star } from "lucide-react";
import { Button } from "@/components/ui/button";

interface LandingPageProps {
  onExplore: () => void;
}

export default function LandingPage({ onExplore }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-[#0a051a] text-white overflow-x-hidden relative">
      {/* Atmospheric Background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Deep Field Stars */}
        <div className="absolute inset-0 opacity-40">
          {Array.from({ length: 80 }).map((_, i) => (
            <motion.div
              key={`deep-${i}`}
              initial={{ opacity: Math.random() * 0.5, x: Math.random() * 100 + '%', y: Math.random() * 100 + '%' }}
              animate={{ opacity: [0.1, 0.4, 0.1] }}
              transition={{ duration: 4 + Math.random() * 6, repeat: Infinity }}
              className="absolute w-[1px] h-[1px] bg-white rounded-full"
            />
          ))}
        </div>

        {/* Mid Field Stars */}
        <div className="absolute inset-0 opacity-60">
          {Array.from({ length: 40 }).map((_, i) => (
            <motion.div
              key={`mid-${i}`}
              initial={{ opacity: Math.random(), scale: 0.5 + Math.random(), x: Math.random() * 100 + '%', y: Math.random() * 100 + '%' }}
              animate={{ opacity: [0.3, 0.8, 0.3], scale: [1, 1.2, 1] }}
              transition={{ duration: 5 + Math.random() * 5, repeat: Infinity }}
              className="absolute w-0.5 h-0.5 bg-indigo-200 rounded-full"
            />
          ))}
        </div>

        {/* Nebula Glows */}
        <motion.div 
          animate={{ 
            scale: [1, 1.2, 1],
            rotate: [0, 90, 0],
            opacity: [0.3, 0.5, 0.3]
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-indigo-600/20 blur-[120px] rounded-full" 
        />
        <motion.div 
          animate={{ 
            scale: [1.2, 1, 1.2],
            rotate: [0, -90, 0],
            opacity: [0.2, 0.4, 0.2]
          }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
          className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-purple-600/20 blur-[120px] rounded-full" 
        />
        <div className="absolute top-[20%] left-[20%] w-[30%] h-[30%] bg-pink-500/10 blur-[100px] rounded-full opacity-50" />

        {/* Shooting Stars */}
        {Array.from({ length: 3 }).map((_, i) => (
          <motion.div
            key={`shooting-${i}`}
            initial={{ x: "-10%", y: "20%", opacity: 0 }}
            animate={{ 
              x: ["0%", "140%"], 
              y: ["20%", "80%"],
              opacity: [0, 1, 0] 
            }}
            transition={{ 
              duration: 1.5, 
              repeat: Infinity, 
              delay: i * 8 + 2,
              ease: "easeOut"
            }}
            className="absolute w-40 h-[1.5px] bg-gradient-to-r from-transparent via-white to-transparent rotate-[25deg] z-0"
          />
        ))}
      </div>

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 h-20 px-8 flex justify-between items-center z-[100] backdrop-blur-xl bg-black/20 border-b border-white/5 transition-all duration-300">
        <div className="max-w-7xl mx-auto w-full flex justify-between items-center">
          <div className="flex items-center gap-3 group cursor-pointer">
            <motion.div 
              whileHover={{ rotate: 10, scale: 1.1 }}
              transition={{ type: "spring", stiffness: 400, damping: 10 }}
            >
              <img src="/logo.png" alt="Studyverse Logo" className="w-10 h-10 rounded-xl shadow-lg shadow-indigo-500/20" />
            </motion.div>
            <span className="text-2xl font-bold tracking-tight bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">studyverse</span>
          </div>
          <nav className="hidden md:flex items-center gap-10 text-[13px] font-bold uppercase tracking-widest text-white/50">
            {['Features'].map((item) => (
              <a 
                key={item} 
                href="#" 
                className="hover:text-white transition-all relative group overflow-hidden py-2"
              >
                {item}
                <span className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-500 transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
              </a>
            ))}
          </nav>
          <Button 
            onClick={onExplore}
            className="bg-white text-black hover:bg-gray-200 hover:scale-105 active:scale-95 transition-all rounded-full px-8 h-10 font-black shadow-[0_0_20px_rgba(255,255,255,0.1)]"
          >
            Get Started
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-8 pt-20 pb-32 flex flex-col items-center text-center relative z-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8 }}
          className="inline-flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/20 px-4 py-2 rounded-full mb-8"
        >
          <Sparkles size={16} className="text-indigo-400" />
          <span className="text-xs font-bold uppercase tracking-widest text-indigo-300">New: Group Pomodoro is live!</span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-5xl"
        >
          <h1 className="text-7xl md:text-[140px] font-black leading-[0.85] mb-12 tracking-tighter font-display">
            STUDY IN <br />
            <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-500 bg-clip-text text-transparent drop-shadow-[0_0_40px_rgba(129,140,248,0.3)]">
              THE VOID
            </span>
          </h1>
          <p className="text-white/60 text-xl md:text-2xl max-w-2xl mx-auto leading-relaxed mb-16 font-medium">
            Immersive virtual study rooms designed for deep focus. 
            Join a global community of students reaching <span className="text-white">your peak productivity.</span>
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="flex flex-col sm:flex-row gap-4"
        >
          <Button 
            onClick={onExplore}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-lg px-12 py-8 rounded-2xl shadow-[0_0_30px_rgba(79,70,229,0.3)] hover:shadow-[0_0_50px_rgba(79,70,229,0.5)] transition-all duration-300 group hover:scale-[1.02] active:scale-[0.98]"
          >
            Explore Public Rooms
            <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform" />
          </Button>
        </motion.div>

        {/* Hero Image / Mockup */}
        <motion.div
          initial={{ opacity: 0, y: 100 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="mt-32 relative w-full max-w-5xl mx-auto group"
        >
          <div className="absolute -inset-10 bg-gradient-to-r from-indigo-500/30 to-purple-600/30 rounded-[60px] blur-[100px] opacity-20 transition-opacity group-hover:opacity-40" />
          
          <motion.div 
            animate={{ y: [0, -15, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            className="relative bg-white/5 backdrop-blur-3xl border border-white/10 rounded-[32px] p-2 shadow-2xl overflow-hidden ring-1 ring-white/10"
          >
            <div className="bg-[#0c0d12] rounded-[28px] overflow-hidden">
              <img 
                src="https://picsum.photos/seed/studyverse-dashboard/1200/800" 
                alt="Dashboard Preview" 
                className="w-full h-auto opacity-80 transition-opacity duration-700 group-hover:opacity-100"
                referrerPolicy="no-referrer"
              />
            </div>
            
            {/* Glossy Overlay */}
            <div className="absolute inset-0 bg-gradient-to-tr from-white/10 to-transparent pointer-events-none" />
          </motion.div>
        </motion.div>
      </main>

      {/* Features Section */}
      <section className="max-w-7xl mx-auto px-8 py-32 relative z-10">
        <div className="text-center mb-20">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">Built for deep work</h2>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            Everything you need to stay focused and reach your academic goals.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              title: "Virtual Study Rooms",
              desc: "Join live sessions with students worldwide. Study together, stay accountable.",
              icon: Users,
              color: "text-blue-400",
              bg: "bg-blue-400/10",
              border: "group-hover:border-blue-500/50"
            },
            {
              title: "Lofi & Ambient Music",
              desc: "Built-in music player with curated lofi beats and nature sounds for focus.",
              icon: Zap,
              color: "text-yellow-400",
              bg: "bg-yellow-400/10",
              border: "group-hover:border-yellow-500/50"
            },
            {
              title: "Productivity Tools",
              desc: "Integrated Pomodoro timers, task lists, and study analytics to track progress.",
              icon: Shield,
              color: "text-green-400",
              bg: "bg-green-400/10",
              border: "group-hover:border-green-500/50"
            }
          ].map((feature, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              whileHover={{ y: -10, scale: 1.02 }}
              className="group bg-[#11121d] border border-white/5 p-10 rounded-[40px] transition-all duration-500 relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-b from-white/[0.03] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className={`w-16 h-16 ${feature.bg} rounded-[20px] flex items-center justify-center mb-8 group-hover:scale-110 transition-transform duration-500 relative z-10`}>
                <feature.icon className={feature.color} size={32} />
              </div>
              <h3 className="text-2xl font-bold mb-4 relative z-10 group-hover:text-white transition-colors">{feature.title}</h3>
              <p className="text-white/50 leading-relaxed relative z-10 text-[15px]">{feature.desc}</p>
              
              {/* Subtle indicator */}
              <div className="absolute bottom-10 right-10 opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-x-4 group-hover:translate-x-0">
                <ArrowRight size={20} className={feature.color} />
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-8 py-20 border-t border-white/5 relative z-10">
        <div className="flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="Studyverse Logo" className="w-8 h-8 rounded-lg" />
            <span className="text-xl font-bold tracking-tight">studyverse</span>
          </div>
          <div className="flex gap-8 text-sm text-gray-500">
            <a href="#" className="hover:text-white transition-colors">Privacy</a>
            <a href="#" className="hover:text-white transition-colors">Terms</a>
            <a href="#" className="hover:text-white transition-colors">Contact</a>
          </div>
          <div className="text-sm text-gray-500">
            © Studyverse. All rights reserved.
          </div>
        </div>
      </footer>

      {/* Floating Chat Icon */}
      <div className="fixed bottom-8 right-8 z-50">
        <button className="w-16 h-16 bg-indigo-600 rounded-full flex items-center justify-center shadow-2xl shadow-indigo-500/40 hover:scale-110 transition-transform group">
          <MessageSquare className="text-white" />
          <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-[#0a051a]" />
        </button>
      </div>
    </div>
  );
}
