import React from "react";
import { GraduationCap, Trophy, Milestone, CheckCircle } from "lucide-react";
import { motion } from "motion/react";

interface GraduationTrackerProps {
  creditsRequired: number;
  creditsCompleted: number;
  creditsRemaining: number;
  expectedGraduationTerm: string;
  darkMode?: boolean;
}

export const GraduationTracker: React.FC<GraduationTrackerProps> = ({
  creditsRequired = 120,
  creditsCompleted = 0,
  creditsRemaining = 120,
  expectedGraduationTerm = "N/A",
  darkMode = false,
}) => {
  const percent = Math.min(100, Math.max(0, parseFloat(((creditsCompleted / creditsRequired) * 100).toFixed(1))));

  return (
    <div className={`p-6 rounded-3xl border transition-all ${
      darkMode 
        ? "bg-[#1C1C1E] border-white/10 text-white" 
        : "bg-white border-[#E5E5EA] text-black"
    }`}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-sm font-semibold text-[#86868B] uppercase tracking-wider">Predictive Tracker</h3>
          <h2 className="text-xl font-bold flex items-center gap-2 mt-0.5">
            <GraduationCap className="text-[#34C759]" size={24} />
            Graduation Progress Matrix
          </h2>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-bold leading-none ${
          percent >= 75 
            ? "bg-[#34C759]/20 text-[#34C759]" 
            : percent >= 40 
              ? "bg-[#FF9500]/20 text-[#FF9500]" 
              : "bg-[#FF3B30]/20 text-[#FF3B30]"
        }`}>
          {percent}% Achieved
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"} flex items-center gap-3`}>
          <div className="p-2.5 rounded-full bg-[#007AFF]/10 text-[#007AFF]">
            <Milestone size={20} />
          </div>
          <div>
            <p className="text-xs text-[#86868B]">Credits Required</p>
            <p className="text-lg font-bold">{creditsRequired}</p>
          </div>
        </div>

        <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"} flex items-center gap-3`}>
          <div className="p-2.5 rounded-full bg-[#34C759]/10 text-[#34C759]">
            <CheckCircle size={20} />
          </div>
          <div>
            <p className="text-xs text-[#86868B]">Completed</p>
            <p className="text-lg font-bold">{creditsCompleted}</p>
          </div>
        </div>

        <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"} flex items-center gap-3`}>
          <div className="p-2.5 rounded-full bg-[#FF3B30]/10 text-[#FF3B30]">
            <Milestone size={20} />
          </div>
          <div>
            <p className="text-xs text-[#86868B]">Remaining</p>
            <p className="text-lg font-bold">{creditsRemaining}</p>
          </div>
        </div>

        <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"} flex items-center gap-3`}>
          <div className="p-2.5 rounded-full bg-[#AF52DE]/10 text-[#AF52DE]">
            <Trophy size={20} />
          </div>
          <div>
            <p className="text-xs text-[#86868B]">Expected Graduation</p>
            <p className="text-lg font-bold truncate">{expectedGraduationTerm}</p>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs font-semibold">
          <span className="text-[#86868B]">Freshman</span>
          <span className="text-[#86868B]">Senior Clearance</span>
        </div>
        <div className="w-full h-4 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden relative">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${percent}%` }}
            transition={{ duration: 1.2, ease: "easeOut" }}
            className="h-full bg-gradient-to-r from-[#007AFF] via-[#AF52DE] to-[#34C759] rounded-full"
          />
        </div>
        <p className="text-xs text-[#86868B] text-center italic mt-1">
          Graduation roadmap is dynamically calculated based on current active credit registry rules.
        </p>
      </div>
    </div>
  );
};
