import React from "react";
import { motion } from "motion/react";
import { Sparkles, Bug, ArrowUpRight, Palette, History, Award, Music, Coffee, Clock } from "lucide-react";
import { CHANGELOG_DATA } from "../../data/changelog";
import { cn } from "@/lib/utils";

const ChangelogView = () => {
  return (
    <div className="flex-1 min-h-screen bg-[#05060f] text-white font-sans overflow-y-auto custom-scrollbar selection:bg-indigo-500/30 relative">
      {/* Dynamic Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-600/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-600/10 rounded-full blur-[120px]" />
        <div className="absolute top-[20%] right-[10%] w-[20%] h-[20%] bg-blue-600/5 rounded-full blur-[100px]" />
      </div>

      <div className="relative max-w-5xl mx-auto px-6 py-24 lg:py-32">
        {/* Header Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-32 text-center lg:text-left"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 mb-8 backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
            <span className="text-[11px] font-black uppercase tracking-[0.2em] text-white/60">Product Evolution</span>
          </div>
          
          <h1 className="text-6xl lg:text-8xl font-black tracking-tighter mb-8 bg-gradient-to-r from-white via-white to-white/20 bg-clip-text text-transparent italic">
            Changelog<span className="text-indigo-500 not-italic">.</span>
          </h1>
          <p className="text-lg lg:text-xl text-white/40 max-w-2xl font-medium leading-relaxed">
            The journey of Studyverse — documenting every step towards the world's most immersive collaborative study environment.
          </p>
        </motion.div>

        {/* Timeline Content */}
        <div className="relative">
          {/* Central Line */}
          <div className="absolute left-[27px] lg:left-[140px] top-0 bottom-0 w-px bg-gradient-to-b from-indigo-500/50 via-white/5 to-transparent" />

          <div className="space-y-32">
            {CHANGELOG_DATA.map((entry, idx) => (
              <motion.div 
                key={entry.version}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.6, delay: idx * 0.1 }}
                className="relative grid grid-cols-1 lg:grid-cols-[200px_1fr] gap-12 group"
              >
                {/* Version & Date Column */}
                <div className="hidden lg:flex flex-col items-end pr-12 pt-2 text-right">
                  <div className="text-[14px] font-black text-white/20 uppercase tracking-[0.1em] group-hover:text-white/40 transition-colors">
                    {entry.date}
                  </div>
                  <div className="text-[42px] font-black text-white group-hover:text-indigo-400 transition-all duration-500 tracking-tighter">
                    {entry.version}
                  </div>
                </div>

                {/* Content Card */}
                <div className="relative pl-14 lg:pl-0">
                  {/* Version Dot (Centrally aligned to the timeline line) */}
                  <div className="absolute left-[3px] lg:left-[-132px] top-[14px] w-12 h-12 rounded-full bg-[#05060f] border-2 border-indigo-500/30 flex items-center justify-center z-10 transition-all duration-500 group-hover:border-indigo-500 group-hover:scale-110 shadow-[0_0_20px_rgba(79,70,229,0.1)]">
                    <div className="w-4 h-4 rounded-full bg-indigo-500/20 group-hover:bg-indigo-500 transition-all shadow-[0_0_15px_rgba(79,70,229,0.4)]" />
                  </div>

                  <div className="bg-white/5 backdrop-blur-3xl rounded-[40px] p-8 lg:p-12 border border-white/5 hover:border-white/10 transition-all duration-500 shadow-2xl relative overflow-hidden group/card">
                    {/* Inner Accent Glow */}
                    <div className="absolute -top-24 -right-24 w-64 h-64 bg-indigo-600/5 rounded-full blur-[80px] group-hover/card:bg-indigo-600/10 transition-all" />

                    <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
                      <h2 className="text-3xl lg:text-4xl font-black tracking-tight text-white group-hover/card:translate-x-1 transition-transform">
                        {entry.title}
                      </h2>
                      <div className={cn(
                        "px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border",
                        entry.type === 'major' ? "bg-indigo-600/20 border-indigo-500/50 text-indigo-400" :
                        entry.type === 'minor' ? "bg-purple-600/20 border-purple-500/50 text-purple-400" :
                        "bg-white/5 border-white/10 text-white/40"
                      )}>
                        {entry.type}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                      {entry.changes.map((category) => (
                        <div key={category.category} className="space-y-6">
                          <div className="flex items-center gap-3">
                            {category.category === 'Features' && <Sparkles className="text-yellow-400" size={18} />}
                            {category.category === 'Fixes' && <Bug className="text-red-400" size={18} />}
                            {category.category === 'Improvements' && <ArrowUpRight className="text-green-400" size={18} />}
                            {category.category === 'UI/UX' && <Palette className="text-blue-400" size={18} />}
                            <h3 className="text-[12px] font-black uppercase tracking-[0.3em] text-white/40 italic">
                              {category.category}
                            </h3>
                          </div>
                          <ul className="space-y-4">
                            {category.items.map((item, i) => (
                              <li key={i} className="flex gap-4 group/item">
                                <div className="mt-1.5 w-1 h-1 rounded-full bg-white/20 shrink-0 group-hover/item:bg-indigo-500 transition-colors" />
                                <span className="text-[15px] text-white/60 leading-relaxed font-medium group-hover/item:text-white/90 transition-colors">
                                  {item}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Footer Navigation */}
        <motion.div 
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          className="mt-48 pt-12 border-t border-white/5 text-center flex flex-col items-center gap-12"
        >
          <div className="inline-flex items-center gap-6 px-10 py-5 bg-white/5 rounded-3xl border border-white/5 backdrop-blur-xl">
            <div className="flex flex-col text-left">
              <span className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em]">Future Milestone</span>
              <span className="text-[13px] font-black text-white leading-none">Collaborative Tasks & Messaging</span>
            </div>
            <div className="w-10 h-10 rounded-full bg-indigo-600/20 flex items-center justify-center border border-indigo-500/20">
              <Award className="text-indigo-400" size={18} />
            </div>
          </div>

          <a href="/hub" className="inline-flex items-center gap-3 text-white/30 hover:text-white transition-all font-black uppercase tracking-[0.2em] group">
            <ArrowUpRight className="rotate-[225deg] group-hover:rotate-[180deg] transition-transform" />
            Back to Study Hub
          </a>
        </motion.div>
      </div>
    </div>
  );
};

export default ChangelogView;
