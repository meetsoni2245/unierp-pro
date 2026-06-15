import React from "react";
import { motion } from "motion/react";
import { Award, GraduationCap, Percent, ShieldCheck } from "lucide-react";

interface GPAWidgetProps {
  gpa: number;
  cgpa: number;
  totalCredits: number;
  earnedCredits: number;
  darkMode: boolean;
}

export const GPAWidget: React.FC<GPAWidgetProps> = ({
  gpa = 0,
  cgpa = 0,
  totalCredits = 0,
  earnedCredits = 0,
  darkMode
}) => {
  const safeCgpa = typeof cgpa === "number" ? cgpa : (parseFloat(cgpa) || 0);
  const safeGpa = typeof gpa === "number" ? gpa : (parseFloat(gpa) || 0);
  const safeTotalCredits = typeof totalCredits === "number" ? totalCredits : (parseFloat(totalCredits) || 0);
  const safeEarnedCredits = typeof earnedCredits === "number" ? earnedCredits : (parseFloat(earnedCredits) || 0);

  // Classification
  const getClassification = (score: number) => {
    if (score >= 3.8) return "First Class Exemplary (Summa Cum Laude)";
    if (score >= 3.5) return "First Class Distinction (Magna Cum Laude)";
    if (score >= 3.0) return "First Division High Standing";
    if (score >= 2.0) return "Second Division Pass Standing";
    return "Remedial / Under Probation";
  };

  const standing = getClassification(safeCgpa);

  // Simple progress ring calculation for CGPA (max 4.0 scale)
  const capVal = Math.min(4.0, Math.max(0, safeCgpa));
  const percentageOfMax = (capVal / 4.0) * 100;
  const radius = 50;
  const strokeWidth = 8;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentageOfMax / 100) * circumference;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* 1. CGPA Ring Indicator */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className={`p-6 rounded-[32px] border flex items-center justify-between gap-4 transition-colors duration-500 ${
          darkMode ? "bg-[#1D1D1F] border-white/10 text-white" : "bg-white border-black/[0.05] shadow-sm text-black"
        }`}
      >
        <div className="space-y-3 flex-1 min-w-0">
          <p className="text-[10px] font-bold text-[#86868B] uppercase tracking-widest flex items-center gap-1.5">
            <GraduationCap size={14} className="text-[#0071E3]" />
            Cumulative CGPA
          </p>
          <div className="space-y-1">
            <h3 className="text-4xl font-extrabold tracking-tight">{safeCgpa.toFixed(2)}</h3>
            <span className="text-[10px] text-[#86868B] font-bold uppercase tracking-tight block">
              Cumulative on 4.0 scale
            </span>
          </div>
          <div className="pt-2">
            <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
              safeCgpa >= 3.5
                ? "bg-emerald-500/10 text-emerald-500"
                : safeCgpa >= 3.0
                ? "bg-blue-500/10 text-blue-500"
                : safeCgpa >= 2.0
                ? "bg-amber-500/10 text-amber-500"
                : "bg-red-500/10 text-red-500 animate-pulse"
            }`}>
              {safeCgpa >= 2.0 ? "Satisfied Standing" : "Ineligible / Critical"}
            </span>
          </div>
        </div>

        {/* SVG Circle Gauge */}
        <div className="relative w-28 h-28 flex items-center justify-center flex-shrink-0">
          <svg className="w-full h-full transform -rotate-90">
            {/* Background circle */}
            <circle
              cx="56"
              cy="56"
              r={radius}
              className={`${darkMode ? "stroke-white/5" : "stroke-black/[0.04]"}`}
              strokeWidth={strokeWidth}
              fill="transparent"
            />
            {/* Active circle */}
            <motion.circle
              cx="56"
              cy="56"
              r={radius}
              className={`${
                safeCgpa >= 3.5 ? "stroke-emerald-500" : safeCgpa >= 3.0 ? "stroke-[#0071E3]" : "stroke-amber-500"
              }`}
              strokeWidth={strokeWidth}
              fill="transparent"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset }}
              transition={{ duration: 1.2, ease: "easeOut" }}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xs text-[#86868B] font-bold uppercase">Ratio</span>
            <span className="text-base font-black tracking-tight">{(percentageOfMax).toFixed(0)}%</span>
          </div>
        </div>
      </motion.div>

      {/* 2. Semester GPA Standing Card */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className={`p-6 rounded-[32px] border flex flex-col justify-between transition-colors duration-500 ${
          darkMode ? "bg-[#1D1D1F] border-white/10 text-white" : "bg-white border-black/[0.05] shadow-sm text-black"
        }`}
      >
        <div className="space-y-3">
          <p className="text-[10px] font-bold text-[#86868B] uppercase tracking-widest flex items-center gap-1.5">
            <Award size={14} className="text-[#0071E3]" />
            Academic Classification
          </p>
          <h4 className="text-lg font-bold tracking-tight leading-snug line-clamp-2 pt-1">
            {standing}
          </h4>
        </div>

        <div className="pt-4 border-t border-black/[0.03] dark:border-white/5 flex justify-between items-center text-[10px] font-bold text-[#86868B] uppercase tracking-wide">
          <span>COOPERATIVE RANKING</span>
          <span className="flex items-center gap-1">
            <ShieldCheck size={14} className="text-emerald-500" />
            Active
          </span>
        </div>
      </motion.div>

      {/* 3. Earned Credits Ratio Widget */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className={`p-6 rounded-[32px] border flex flex-col justify-between transition-colors duration-500 ${
          darkMode ? "bg-[#1D1D1F] border-white/10 text-white" : "bg-white border-black/[0.05] shadow-sm text-black"
        }`}
      >
        <div>
          <p className="text-[10px] font-bold text-[#86868B] uppercase tracking-widest flex items-center gap-1.5">
            <Percent size={14} className="text-[#0071E3]" />
            Sessional Credit Hours Completed
          </p>
          <h3 className="text-4xl font-extrabold tracking-tight mt-3">
            {safeEarnedCredits} <span className="text-lg text-[#86868B] font-medium">/ {safeTotalCredits} hrs</span>
          </h3>
        </div>

        <div className="space-y-2 mt-4">
          <div className="w-full bg-black/[0.05] dark:bg-white/10 h-1.5 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${safeTotalCredits > 0 ? (safeEarnedCredits / safeTotalCredits) * 100 : 0}%` }}
              transition={{ duration: 1, ease: "easeOut" }}
              className="h-full rounded-full bg-[#0071E3]"
            />
          </div>
          <div className="flex justify-between items-center text-[9px] font-bold text-[#86868B] uppercase tracking-wider">
            <span>Progress: {safeTotalCredits > 0 ? ((safeEarnedCredits / safeTotalCredits) * 100).toFixed(0) : 0}% Course Completion</span>
            <span>Passing Mandates</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
