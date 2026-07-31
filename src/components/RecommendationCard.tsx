import React from "react";
import { AlertTriangle, BookOpen, Brain, Zap, CheckCircle2 } from "lucide-react";
import { motion } from "motion/react";

interface RecommendationCardProps {
  recommendedCreditLoad: number;
  recommendedCourseLoadText: string;
  weakSubjects: {
    courseName: string;
    estimatedRisk: string;
    remedialAdvice: string;
  }[];
  studyStrategies: {
    objective: string;
    actionSteps: string[];
  }[];
  darkMode?: boolean;
}

const EMPTY_WEAK_SUBJECTS: any[] = [];
const EMPTY_STUDY_STRATEGIES: string[] = [];

export const RecommendationCard: React.FC<RecommendationCardProps> = ({
  recommendedCreditLoad = 18,
  recommendedCourseLoadText = "",
  weakSubjects = EMPTY_WEAK_SUBJECTS,
  studyStrategies = EMPTY_STUDY_STRATEGIES,
  darkMode = false,
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Subject Weak Areas Alert Hub */}
      <div className={`p-6 rounded-3xl border transition-all ${darkMode
        ? "bg-[#1C1C1E] border-white/10 text-white"
        : "bg-white border-[#E5E5EA] text-black"
        }`}>
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-[#FF9500]/10 text-[#FF9500] rounded-xl">
            <AlertTriangle size={20} />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-[#86868B] uppercase tracking-wider">Predictive Weakness Indicators</h3>
            <h2 className="text-lg font-bold">Priority Remedial Action Items</h2>
          </div>
        </div>

        {weakSubjects.length === 0 ? (
          <div className="p-8 text-center text-[#86868B] italic">
            No active academic grade risk elements detected. Excellent performance trend!
          </div>
        ) : (
          <div className="space-y-4">
            {weakSubjects.map((subject, idx) => (
              <motion.div
                key={subject.courseCode}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.1 }}
                className={`p-4 rounded-2xl border ${darkMode ? "bg-white/5 border-white/5" : "bg-[#F5F5F7] border-[#E5E5EA]"
                  }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-bold flex items-center gap-2 text-sm">
                    <BookOpen size={16} className="text-[#007AFF]" />
                    {subject.courseName}
                  </h4>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${subject.estimatedRisk === "High"
                    ? "bg-[#FF3B30]/10 text-[#FF3B30] border border-[#FF3B30]/30"
                    : subject.estimatedRisk === "Medium"
                      ? "bg-[#FF9500]/10 text-[#FF9500] border border-[#FF9500]/30"
                      : "bg-[#34C759]/10 text-[#34C759] border border-[#34C759]/30"
                    }`}>
                    {subject.estimatedRisk} Risk
                  </span>
                </div>
                <p className="text-xs text-[#86868B] leading-relaxed">
                  {subject.remedialAdvice}
                </p>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Recommended Strategy Guidance */}
      <div className={`p-6 rounded-3xl border transition-all ${darkMode
        ? "bg-[#1C1C1E] border-white/10 text-white"
        : "bg-white border-[#E5E5EA] text-black"
        }`}>
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-[#AF52DE]/10 text-[#AF52DE] rounded-xl">
            <Brain size={20} />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-[#86868B] uppercase tracking-wider">AI Strategist</h3>
            <h2 className="text-lg font-bold">Personalized Study Directives</h2>
          </div>
        </div>

        <div className="mb-4">
          <div className={`p-4 rounded-2xl ${darkMode ? "bg-[#34C759]/10" : "bg-[#34C759]/5"} border border-[#34C759]/20 mb-4`}>
            <p className="text-xs font-semibold text-[#34C759] uppercase tracking-wider flex items-center gap-1">
              <Zap size={14} /> Recommended Credit Boundary
            </p>
            <p className="text-sm font-semibold mt-1">
              Limit upcoming registry term to <strong className="text-lg text-[#34C759]">{recommendedCreditLoad} Credits</strong>.
            </p>
            <p className="text-xs text-[#86868B] mt-1 leading-relaxed">
              {recommendedCourseLoadText || "Manageable courseload ensures balanced grade recovery with regular feedback cycles."}
            </p>
          </div>
        </div>

        {studyStrategies.length === 0 ? (
          <div className="p-8 text-center text-[#86868B] italic">
            Formulating strategy guidelines...
          </div>
        ) : (
          <div className="space-y-4">
            {studyStrategies.map((strategy) => (
              <div key={strategy.objective} className="space-y-2">
                <h4 className="text-xs font-bold text-[#86868B] uppercase tracking-wider">
                  Target: {strategy.objective}
                </h4>
                <ul className="space-y-1.5 list-none pl-0">
                  {strategy.actionSteps.map((step) => (
                    <li key={step} className="text-xs flex items-start gap-2 text-neutral-600 dark:text-neutral-300">
                      <CheckCircle2 size={14} className="text-[#34C759] mt-0.5 shrink-0" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
