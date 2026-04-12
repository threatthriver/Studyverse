import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowRight,
  Brain,
  Clock3,
  Flame,
  Globe2,
  Headphones,
  Menu,
  X,
  Sparkles,
  Users2,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface LandingPageProps {
  onExplore: () => void;
}

const orbitCards = [
  { label: "Focus sprint", value: "52 min", tone: "from-[#ea7a31]/30 to-transparent", position: "left-[4%] top-[16%]" },
  { label: "Live scholars", value: "3.4k", tone: "from-[#5fb2ff]/30 to-transparent", position: "right-[6%] top-[22%]" },
  { label: "Daily streaks", value: "91%", tone: "from-[#8ae4c1]/30 to-transparent", position: "left-[10%] bottom-[18%]" },
];

const features = [
  {
    icon: Users2,
    title: "Rooms that feel inhabited",
    description: "Join active focus rooms with visible momentum, ambient presence, and social accountability that does not become noise.",
  },
  {
    icon: Clock3,
    title: "Rhythms for real study",
    description: "Run timed sessions, warm-up rituals, and cooldown checkpoints so long work blocks feel sustainable instead of punitive.",
  },
  {
    icon: Headphones,
    title: "Sound designed for concentration",
    description: "Layer lofi, rain, and low-distraction ambience directly inside the workspace instead of juggling extra tabs.",
  },
];

const stats = [
  { value: "24/7", label: "open study flow" },
  { value: "50m", label: "deep work sessions" },
  { value: "global", label: "peer momentum" },
];

export default function LandingPage({ onExplore }: LandingPageProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#050505] text-white">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="warm-grid absolute inset-0 opacity-[0.08]" />
        <div className="absolute inset-x-0 top-0 h-[42rem] bg-[radial-gradient(circle_at_top,rgba(234,122,49,0.18),transparent_45%)]" />
        <div className="absolute right-[-8rem] top-[8rem] h-[28rem] w-[28rem] rounded-full bg-[#5fb2ff]/15 blur-[120px]" />
        <div className="absolute left-[-8rem] top-[24rem] h-[26rem] w-[26rem] rounded-full bg-[#ea7a31]/14 blur-[110px]" />
        <div className="absolute bottom-[-8rem] left-1/3 h-[24rem] w-[24rem] rounded-full bg-[#8ae4c1]/10 blur-[120px]" />

        {Array.from({ length: 70 }).map((_, i) => (
          <motion.div
            key={i}
            className="absolute h-[2px] w-[2px] rounded-full bg-white/80"
            initial={{
              opacity: Math.random() * 0.35 + 0.15,
              x: `${Math.random() * 100}%`,
              y: `${Math.random() * 100}%`,
              scale: Math.random() * 1.2 + 0.4,
            }}
            animate={{ opacity: [0.15, 0.9, 0.15] }}
            transition={{ duration: 3 + Math.random() * 5, repeat: Infinity }}
          />
        ))}
      </div>

      <header className="sticky top-0 z-40 border-b border-white/8 bg-[#050505]/70 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-8">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="Studyverse Logo" className="h-11 w-11 rounded-2xl border border-white/10 shadow-[0_12px_40px_rgba(234,122,49,0.2)]" />
            <div>
              <p className="font-display text-3xl leading-none tracking-wide">Studyverse</p>
              <p className="text-[10px] uppercase tracking-[0.35em] text-white/45">focus with atmosphere</p>
            </div>
          </div>

          <nav className="hidden items-center gap-8 text-sm text-white/65 md:flex">
            <a href="#features" className="transition-colors hover:text-white">Features</a>
            <a href="#experience" className="transition-colors hover:text-white">Experience</a>
            <a href="#join" className="transition-colors hover:text-white">Join</a>
          </nav>

          <div className="flex items-center gap-3">
            <Button
              onClick={onExplore}
              className="hidden rounded-full bg-[#f7e7d2] px-6 text-[#16110d] hover:bg-[#fff4e8] md:inline-flex"
            >
              Enter Studyverse
            </Button>
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label={isMobileMenuOpen ? "Close navigation" : "Open navigation"}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white md:hidden"
            >
              {isMobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="md:hidden border-t border-white/8 bg-[#050505]/95 backdrop-blur-xl overflow-hidden"
            >
              <nav className="flex flex-col gap-2 px-5 py-6">
                <a
                  href="#features"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="py-3 px-4 rounded-xl text-white/65 hover:text-white hover:bg-white/5 transition-colors"
                >
                  Features
                </a>
                <a
                  href="#experience"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="py-3 px-4 rounded-xl text-white/65 hover:text-white hover:bg-white/5 transition-colors"
                >
                  Experience
                </a>
                <a
                  href="#join"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="py-3 px-4 rounded-xl text-white/65 hover:text-white hover:bg-white/5 transition-colors"
                >
                  Join
                </a>
                <Button
                  onClick={() => {
                    onExplore();
                    setIsMobileMenuOpen(false);
                  }}
                  className="mt-2 rounded-full bg-[#ea7a31] px-6 text-white hover:bg-[#f18c4d] md:hidden"
                >
                  Enter Studyverse
                </Button>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="relative z-10">
        <section className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-7xl items-center gap-16 px-5 py-14 md:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="mb-6 inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/6 px-4 py-2 text-xs uppercase tracking-[0.28em] text-[#f6c28d]"
            >
              <Sparkles size={14} />
              Designed for disciplined, social studying
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.05 }}
              className="max-w-4xl font-display text-6xl leading-[0.92] text-[#fff8ef] sm:text-7xl md:text-[6.75rem]"
            >
              Make focus
              <span className="ml-3 inline-block text-[#f09a56]">visible.</span>
              <br />
              Study with a room
              <span className="ml-3 inline-block text-[#8dd2ff]">full of momentum.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.12 }}
              className="mt-8 max-w-2xl text-lg leading-8 text-white/68 md:text-xl"
            >
              Studyverse turns online study into a shared ritual: immersive rooms, guided timers,
              ambient sound, and progress cues that help you stay in flow without turning your desk
              into another noisy social feed.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="mt-10 flex flex-col gap-4 sm:flex-row"
            >
              <Button
                onClick={onExplore}
                className="group h-14 rounded-full bg-[#ea7a31] px-8 text-base font-semibold text-white hover:bg-[#f18c4d]"
              >
                Explore public rooms
                <ArrowRight className="ml-2 transition-transform group-hover:translate-x-1" size={18} />
              </Button>
              <a
                href="#features"
                className="inline-flex h-14 items-center justify-center rounded-full border border-white/12 bg-white/5 px-8 text-base text-white/80 transition-colors hover:text-white"
              >
                See what changes when focus has a place
              </a>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.28 }}
              className="mt-14 grid grid-cols-3 gap-3 sm:max-w-xl"
            >
              {stats.map((stat) => (
                <div key={stat.label} className="glass-panel rounded-[1.75rem] px-4 py-5 text-center">
                  <p className="font-display text-3xl text-[#fff4e6] md:text-4xl">{stat.value}</p>
                  <p className="mt-2 text-xs uppercase tracking-[0.28em] text-white/45">{stat.label}</p>
                </div>
              ))}
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.18 }}
            className="relative mx-auto w-full max-w-[38rem]"
          >
            {orbitCards.map((card) => (
              <div
                key={card.label}
                className={`glass-panel absolute hidden w-40 rounded-[1.8rem] p-4 text-left lg:block ${card.position}`}
              >
                <div className={`absolute inset-0 rounded-[1.8rem] bg-gradient-to-br ${card.tone}`} />
                <p className="relative text-[10px] uppercase tracking-[0.28em] text-white/45">{card.label}</p>
                <p className="relative mt-3 font-display text-4xl text-white">{card.value}</p>
              </div>
            ))}

            <div className="glass-panel relative overflow-hidden rounded-[2.5rem] p-4">
              <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white/12 to-transparent" />
              <div className="rounded-[2.1rem] border border-white/8 bg-[#120f0e]/90 p-5 md:p-6">
                <div className="flex items-center justify-between border-b border-white/8 pb-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.34em] text-[#f5b277]">Live room</p>
                    <h2 className="mt-2 font-display text-4xl text-[#fff5ea]">Orbital Library</h2>
                  </div>
                  <div className="rounded-full border border-emerald-400/20 bg-emerald-400/12 px-3 py-1 text-xs uppercase tracking-[0.28em] text-emerald-200">
                    18 active
                  </div>
                </div>

                <div className="mt-6 grid gap-4 md:grid-cols-[1.2fr_0.8fr]">
                  <div className="rounded-[1.75rem] border border-white/8 bg-[linear-gradient(145deg,rgba(95,178,255,0.18),rgba(255,255,255,0.02))] p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs uppercase tracking-[0.28em] text-white/45">Current sprint</p>
                        <p className="mt-2 text-4xl font-semibold text-white">42:18</p>
                      </div>
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/8 text-[#8dd2ff]">
                        <Clock3 size={22} />
                      </div>
                    </div>
                    <div className="mt-5 h-2 rounded-full bg-white/8">
                      <div className="h-2 w-[72%] rounded-full bg-gradient-to-r from-[#ea7a31] via-[#f4bd7a] to-[#8dd2ff]" />
                    </div>
                    <div className="mt-5 grid grid-cols-3 gap-3 text-sm">
                      <div className="rounded-2xl bg-black/20 p-3">
                        <p className="text-white/45">Mode</p>
                        <p className="mt-1 text-white">Silent</p>
                      </div>
                      <div className="rounded-2xl bg-black/20 p-3">
                        <p className="text-white/45">Sound</p>
                        <p className="mt-1 text-white">Rain + lofi</p>
                      </div>
                      <div className="rounded-2xl bg-black/20 p-3">
                        <p className="text-white/45">Goal</p>
                        <p className="mt-1 text-white">2 chapters</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="rounded-[1.75rem] border border-white/8 bg-white/[0.04] p-4">
                      <div className="flex items-center justify-between">
                        <p className="text-xs uppercase tracking-[0.28em] text-white/45">Room energy</p>
                        <Flame className="text-[#f09a56]" size={18} />
                      </div>
                      <div className="mt-4 flex items-end gap-2">
                        {[38, 56, 44, 70, 62, 80, 74].map((value, index) => (
                          <div key={index} className="flex-1 rounded-full bg-white/6 p-1">
                            <div
                              className="rounded-full bg-gradient-to-t from-[#ea7a31] to-[#8dd2ff]"
                              style={{ height: `${value}px` }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-[1.75rem] border border-white/8 bg-white/[0.04] p-4">
                      <p className="text-xs uppercase tracking-[0.28em] text-white/45">What people remember</p>
                      <div className="mt-4 space-y-3">
                        {[
                          "Focused rooms that look alive",
                          "Warm visuals instead of cold dashboards",
                          "Accountability without performance theater",
                        ].map((item) => (
                          <div key={item} className="flex items-start gap-3 rounded-2xl bg-black/20 px-3 py-3 text-sm text-white/78">
                            <Brain className="mt-0.5 shrink-0 text-[#f5b277]" size={16} />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        <section id="features" className="mx-auto max-w-7xl px-5 py-12 md:px-8 md:py-24">
          <div className="mb-12 max-w-2xl">
            <p className="text-xs uppercase tracking-[0.34em] text-[#f5b277]">Features</p>
            <h2 className="mt-4 font-display text-5xl leading-tight text-[#fff7ef] md:text-6xl">
              A study tool with mood, pacing, and social texture.
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.6, delay: index * 0.08 }}
                className="glass-panel rounded-[2rem] p-6"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-[1.2rem] bg-white/8 text-[#f5b277]">
                  <feature.icon size={24} />
                </div>
                <h3 className="mt-6 text-2xl font-semibold text-white">{feature.title}</h3>
                <p className="mt-4 leading-7 text-white/65">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </section>

        <section id="experience" className="mx-auto grid max-w-7xl gap-8 px-5 py-10 md:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:py-24">
          <div className="glass-panel rounded-[2.5rem] p-8">
            <p className="text-xs uppercase tracking-[0.32em] text-[#8dd2ff]">Experience</p>
            <h3 className="mt-4 font-display text-5xl leading-tight text-[#fff8ef]">
              Less app switching.
              <br />
              More time actually studying.
            </h3>
            <p className="mt-6 max-w-xl leading-8 text-white/68">
              The best part of the product is not a feature list. It is the feeling that the room is
              already in motion when you arrive. You see a timer moving, people settling in, sound
              already tuned, and your own goals becoming part of a shared cadence.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {[
              {
                icon: Globe2,
                title: "Global room discovery",
                body: "Jump into public rooms fast, find a tone that matches your energy, and stop wasting attention before the work even starts.",
              },
              {
                icon: Sparkles,
                title: "Progress with feedback",
                body: "Track streaks, sessions, and room participation with cues that encourage consistency instead of vanity metrics.",
              },
              {
                icon: Headphones,
                title: "Ambient by default",
                body: "Music and background sound are embedded into the ritual, so the space feels designed rather than assembled from tabs.",
              },
              {
                icon: Flame,
                title: "Momentum you can read",
                body: "The interface surfaces energy, occupancy, and timing at a glance, making it easier to choose the right room for deep work.",
              },
            ].map((item) => (
              <div key={item.title} className="rounded-[2rem] border border-white/10 bg-black/20 p-6">
                <item.icon className="text-[#f09a56]" size={24} />
                <h4 className="mt-5 text-xl font-semibold text-white">{item.title}</h4>
                <p className="mt-3 leading-7 text-white/62">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="join" className="mx-auto max-w-7xl px-5 pb-16 pt-10 md:px-8 md:pb-24">
          <div className="glass-panel overflow-hidden rounded-[2.75rem] p-8 md:p-12">
            <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr]">
              <div>
                <p className="text-xs uppercase tracking-[0.34em] text-[#f5b277]">Join now</p>
                <h2 className="mt-4 font-display text-5xl text-[#fff7ef] md:text-6xl">
                  Bring structure back to your study hours.
                </h2>
                <p className="mt-6 max-w-2xl text-lg leading-8 text-white/68">
                  Enter a room, lock into a timer, and let the atmosphere do part of the work. The
                  site now leads with a clearer identity and a more usable mobile experience to match.
                </p>
              </div>

              <div className="flex flex-col gap-4 sm:flex-row lg:justify-end">
                <Button
                  onClick={onExplore}
                  className="group h-14 rounded-full bg-[#f7e7d2] px-8 text-base text-[#17120f] hover:bg-[#fff3e7]"
                >
                  Start studying
                  <ArrowRight className="ml-2 transition-transform group-hover:translate-x-1" size={18} />
                </Button>
                <a
                  href="#features"
                  className="inline-flex h-14 items-center justify-center rounded-full border border-white/12 bg-white/5 px-8 text-base text-white/80 transition-colors hover:text-white"
                >
                  View features
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
