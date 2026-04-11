import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { User as FirebaseUser } from "firebase/auth";
import { doc, updateDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Rocket, User, Target, Check, ArrowRight, Sparkles } from "lucide-react";

interface OnboardingProps {
  user: FirebaseUser;
  onComplete: () => void;
}

const GOALS = [
  "Deep Work",
  "Exam Prep",
  "Coding",
  "Reading",
  "Language Learning",
  "Creative Writing",
  "Math & Science",
  "History",
];

import { usePreferences } from "@/lib/preferences";

export default function Onboarding({ user, onComplete }: OnboardingProps) {
  const [step, setStep] = usePreferences(user.uid, "onboarding_step", 1);
  const [displayName, setDisplayName] = useState(user.displayName || "");
  const [bio, setBio] = useState("");
  const [selectedGoals, setSelectedGoals] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const handleToggleGoal = (goal: string) => {
    setSelectedGoals((prev) =>
      prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal]
    );
  };

  const handleFinish = async () => {
    setLoading(true);
    try {
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        displayName,
        bio,
        studyGoals: selectedGoals,
        onboarded: true,
      });
      onComplete();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0a051a] flex items-center justify-center p-4 overflow-hidden">
      {/* Animated Background Stars */}
      <div className="absolute inset-0 pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-white rounded-full"
            initial={{ 
              x: Math.random() * 100 + "%", 
              y: Math.random() * 100 + "%", 
              opacity: Math.random() 
            }}
            animate={{ 
              opacity: [0.2, 0.8, 0.2],
              scale: [1, 1.5, 1]
            }}
            transition={{ 
              duration: 2 + Math.random() * 3, 
              repeat: Infinity, 
              delay: Math.random() * 5 
            }}
          />
        ))}
      </div>

      <Card className="w-full max-w-lg bg-[#151030]/80 backdrop-blur-xl border-indigo-500/20 p-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-indigo-900/30">
          <motion.div 
            className="h-full bg-indigo-500"
            initial={{ width: "0%" }}
            animate={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="text-center space-y-2">
                <div className="w-16 h-16 bg-indigo-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <User className="text-indigo-400" size={32} />
                </div>
                <h2 className="text-2xl font-bold text-white">Welcome to Studyverse</h2>
                <p className="text-gray-400">Let's start with your profile</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-300">Display Name</label>
                  <Input 
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="How should we call you?"
                    className="bg-[#0a051a] border-indigo-500/20 text-white h-12"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-300">Bio (Optional)</label>
                  <textarea 
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tell us a bit about your study journey..."
                    className="w-full bg-[#0a051a] border border-indigo-500/20 rounded-md px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[100px] resize-none"
                  />
                </div>
              </div>

              <Button 
                onClick={() => setStep(2)}
                className="w-full bg-indigo-600 hover:bg-indigo-700 h-12 rounded-xl gap-2"
              >
                Next Step
                <ArrowRight size={18} />
              </Button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="text-center space-y-2">
                <div className="w-16 h-16 bg-indigo-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Target className="text-indigo-400" size={32} />
                </div>
                <h2 className="text-2xl font-bold text-white">What are your goals?</h2>
                <p className="text-gray-400">Select the topics you're focusing on</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {GOALS.map((goal) => (
                  <button
                    key={goal}
                    onClick={() => handleToggleGoal(goal)}
                    className={`p-3 rounded-xl border text-sm font-medium transition-all ${
                      selectedGoals.includes(goal)
                        ? "bg-indigo-600 border-indigo-500 text-white"
                        : "bg-[#0a051a] border-indigo-500/20 text-gray-400 hover:border-indigo-500/40"
                    }`}
                  >
                    {goal}
                  </button>
                ))}
              </div>

              <div className="flex gap-4">
                <Button 
                  variant="ghost"
                  onClick={() => setStep(1)}
                  className="flex-1 h-12 rounded-xl text-gray-400 hover:text-white hover:bg-white/5"
                >
                  Back
                </Button>
                <Button 
                  onClick={() => setStep(3)}
                  disabled={selectedGoals.length === 0}
                  className="flex-[2] bg-indigo-600 hover:bg-indigo-700 h-12 rounded-xl gap-2"
                >
                  Almost there
                  <ArrowRight size={18} />
                </Button>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6 text-center"
            >
              <div className="w-20 h-20 bg-indigo-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Rocket className="text-indigo-400" size={40} />
              </div>
              <h2 className="text-3xl font-bold text-white">You're all set!</h2>
              <p className="text-gray-400 max-w-xs mx-auto">
                Welcome to the Studyverse community. Your journey to deep focus starts now.
              </p>

              <div className="bg-[#0a051a] p-4 rounded-2xl border border-indigo-500/20 text-left space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center">
                    <Check className="text-green-500" size={16} />
                  </div>
                  <span className="text-sm text-gray-300">Profile created successfully</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center">
                    <Check className="text-green-500" size={16} />
                  </div>
                  <span className="text-sm text-gray-300">{selectedGoals.length} goals identified</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center">
                    <Sparkles className="text-indigo-400" size={16} />
                  </div>
                  <span className="text-sm text-gray-300">Ready to explore study rooms</span>
                </div>
              </div>

              <Button 
                onClick={handleFinish}
                disabled={loading}
                className="w-full bg-indigo-600 hover:bg-indigo-700 h-14 rounded-2xl text-lg font-bold shadow-lg shadow-indigo-600/20"
              >
                {loading ? "Preparing your space..." : "Enter Studyverse"}
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </div>
  );
}
