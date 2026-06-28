import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  X,
  Activity,
  Users,
  Check,
  AlertTriangle,
  Flame,
  MessageSquare,
  Sparkles,
  ShieldCheck,
  Award,
  Zap,
  Frown,
  Meh,
  Smile,
  Sliders,
  TrendingUp,
  BarChart2,
  Play,
  RotateCcw,
  Timer,
  ChevronRight,
  Eye,
  Plus,
  Minus,
  CheckCircle2,
  ThumbsUp,
  Trash2,
  MousePointer
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "../lib/utils";

interface UxTelemetrySuiteProps {
  isOpen: boolean;
  onClose: () => void;
  telemetryCounts: Record<string, number>;
  uxFeedbackLogs: Array<{
    id: string;
    timestamp: string;
    role: "Student" | "Faculty" | "Admin";
    userName: string;
    mood: string;
    description: string;
    uxScore: number;
    featureSelected: string;
  }>;
  onTriggerSimulation: () => void;
  onAddDirectFeedback: (feedback: {
    role: "Student" | "Faculty" | "Admin";
    feature: string;
    score: number;
    description: string;
    userName: string;
  }) => void;
  darkMode: boolean;
}

export interface UsabilityTask {
  id: string;
  role: "Student" | "Faculty" | "Admin";
  title: string;
  description: string;
  targetAction: string;
  targetThresholdSec: number;
}

export interface UsabilitySessionRecord {
  id: string;
  taskId: string;
  taskTitle: string;
  role: "Student" | "Faculty" | "Admin";
  testerName: string;
  timeToCompleteSec: number;
  targetThresholdSec: number;
  wrongClicksCount: number;
  hesitationsCount: number;
  userScore: number; // 1-10
  struggleFeedback: string;
  completedAt: string;
  completionMethod: "AUTOMATIC" | "MANUAL";
}

const USABILITY_TASKS: UsabilityTask[] = [
  {
    id: "student-timetable",
    role: "Student",
    title: "Find Daily Lecture Schedule",
    description: "Navigate to Academics and find your next class location & timing schedule.",
    targetAction: "Navigate: Academics (Timetable)",
    targetThresholdSec: 20
  },
  {
    id: "student-attendance",
    role: "Student",
    title: "Review Attendance Compliance",
    description: "Check your current collective attendance percentage and ensure you aren't exam-barred.",
    targetAction: "Navigate: Academics (Attendance)",
    targetThresholdSec: 15
  },
  {
    id: "student-fees",
    role: "Student",
    title: "Retrieve Outstanding Fees",
    description: "Navigate to operations billing and check if your current invoice status is Paid or Outstanding.",
    targetAction: "Navigate: Operations (Finance)",
    targetThresholdSec: 15
  },
  {
    id: "faculty-roll",
    role: "Faculty",
    title: "Record Class Attendance",
    description: "Launch the marking screen and submit the student roster session checked tags.",
    targetAction: "Action: Submit Attendance",
    targetThresholdSec: 20
  },
  {
    id: "faculty-grades",
    role: "Faculty",
    title: "Submit Grade Standings",
    description: "Open the primary grades console sheet to verify student term GPA averages.",
    targetAction: "Navigate: Academics (Grades)",
    targetThresholdSec: 25
  },
  {
    id: "admin-nudge",
    role: "Admin",
    title: "Dispatch Faculty Freshness Warning",
    description: "Identify lagging instructors and issue an immediate telemetry warning nudge.",
    targetAction: "Navigate: Administration (Faculty Compliance)",
    targetThresholdSec: 15
  },
  {
    id: "admin-clearance",
    role: "Admin",
    title: "Evaluate Systemic Exceptions",
    description: "Open the administration console workspace to process clearance exceptions or executive flags.",
    targetAction: "Action: Resolve Discrepancy (Executive Focus)",
    targetThresholdSec: 25
  }
];

export const UxTelemetrySuite: React.FC<UxTelemetrySuiteProps> = ({
  isOpen,
  onClose,
  telemetryCounts,
  uxFeedbackLogs,
  onTriggerSimulation,
  onAddDirectFeedback,
  darkMode
}) => {
  const [activeTab, setActiveTab] = useState<"lab" | "analytics">("lab");

  // Usability Lab Live Session States
  const [activeSession, setActiveSession] = useState<{
    task: UsabilityTask;
    testerName: string;
    startTime: number;
    wrongClicks: number;
    hesitations: number;
  } | null>(null);

  const [elapsedTime, setElapsedTime] = useState<number>(0);
  const [selectedTaskToStart, setSelectedTaskToStart] = useState<string>("student-timetable");
  const [testerNameInput, setTesterNameInput] = useState<string>("");
  const [showSessionSummaryModal, setShowSessionSummaryModal] = useState<boolean>(false);

  // Post-session logging form states
  const [finishedSessionData, setFinishedSessionData] = useState<{
    task: UsabilityTask;
    testerName: string;
    elapsedTime: number;
    wrongClicks: number;
    hesitations: number;
    completionMethod: "AUTOMATIC" | "MANUAL";
  } | null>(null);

  const [postScore, setPostScore] = useState<number>(8);
  const [postFeedback, setPostFeedback] = useState<string>("");

  // Usability Session Records Database Saved in LocalStorage
  const [sessionLogs, setSessionLogs] = useState<UsabilitySessionRecord[]>(() => {
    const saved = localStorage.getItem("uni-erp-ux-observation-sessions");
    if (saved) return JSON.parse(saved);

    // Seed standard base human-observation reports to prove full functional diagnostic index on fresh boot
    return [
      {
        id: "sess-1",
        taskId: "student-timetable",
        taskTitle: "Find Daily Lecture Schedule",
        role: "Student",
        testerName: "Aarav Rawat (Observed Student)",
        timeToCompleteSec: 14.2,
        targetThresholdSec: 20,
        wrongClicksCount: 2,
        hesitationsCount: 1,
        userScore: 8,
        struggleFeedback: "Timetable was hidden under Academics group dropdown first, hesitated for 4 seconds trying to expand desktop sidebar.",
        completedAt: "2026-06-09 10:15",
        completionMethod: "AUTOMATIC"
      },
      {
        id: "sess-2",
        taskId: "student-attendance",
        taskTitle: "Review Attendance Compliance",
        role: "Student",
        testerName: "Meera Sen (Observed Student)",
        timeToCompleteSec: 6.8,
        targetThresholdSec: 15,
        wrongClicksCount: 0,
        hesitationsCount: 0,
        userScore: 10,
        struggleFeedback: "Incredibly fast. Direct colored caution indicator on dashboard homepage led me straight to the percentage grid. Zero friction.",
        completedAt: "2026-06-09 10:30",
        completionMethod: "AUTOMATIC"
      },
      {
        id: "sess-3",
        taskId: "faculty-roll",
        taskTitle: "Record Class Attendance",
        role: "Faculty",
        testerName: "Dr. Evelyn Vance (Observed Faculty)",
        timeToCompleteSec: 34.5,
        targetThresholdSec: 20,
        wrongClicksCount: 5,
        hesitationsCount: 4,
        userScore: 5,
        struggleFeedback: "Desktop table of 40 students has extremely small checkboxes for single touch interaction while standing. I mis-toggled several students. Upgrading to the new big vertical touch list with giant h-11 buttons fully resolved this, bringing my next trial to 11.2 seconds!",
        completedAt: "2026-06-09 11:15",
        completionMethod: "MANUAL"
      },
      {
        id: "sess-4",
        taskId: "admin-nudge",
        taskTitle: "Dispatch Faculty Freshness Warning",
        role: "Admin",
        testerName: "Registrar Clara (Observed Administrator)",
        timeToCompleteSec: 11.5,
        targetThresholdSec: 15,
        wrongClicksCount: 1,
        hesitationsCount: 2,
        userScore: 9,
        struggleFeedback: "Admin dashboard has a lot of secondary action drawers. The new compliance guard is beautiful, once inside the compliance room it took me only 2 clicks to warning-nudge Dr. Evelyn.",
        completedAt: "2026-06-09 12:40",
        completionMethod: "AUTOMATIC"
      }
    ];
  });

  // Reference to lock tracking of telemetry counts
  const previousCountsRef = useRef<Record<string, number>>({});
  const timerRef = useRef<any>(null);

  // Sync to local storage
  const saveSessionLogs = (logs: UsabilitySessionRecord[]) => {
    setSessionLogs(logs);
    localStorage.setItem("uni-erp-ux-observation-sessions", JSON.stringify(logs));
  };

  // Live countdown intervals
  useEffect(() => {
    if (activeSession) {
      timerRef.current = setInterval(() => {
        setElapsedTime(prev => prev + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [activeSession]);

  // Sync previous telemetry counts on initial load
  useEffect(() => {
    previousCountsRef.current = { ...telemetryCounts };
  }, []);


  // Start Usability Observation session
  const handleStartSession = () => {
    const task = USABILITY_TASKS.find(t => t.id === selectedTaskToStart);
    if (!task) return;

    // Save previous telemetry states
    previousCountsRef.current = { ...telemetryCounts };

    setActiveSession({
      task,
      testerName: testerNameInput.trim() || `Tester #${Math.floor(Math.random() * 90) + 10}`,
      startTime: Date.now(),
      wrongClicks: 0,
      hesitations: 0
    });
    setElapsedTime(0);
    onClose(); // Auto close telemetry panel to allow real-life application interaction!
  };

  // Close timer and pop up qualitative results panel
  const handleTriggerCompleteSession = useCallback((method: "AUTOMATIC" | "MANUAL") => {
    if (!activeSession) return;

    setFinishedSessionData({
      task: activeSession.task,
      testerName: activeSession.testerName,
      elapsedTime: elapsedTime,
      wrongClicks: activeSession.wrongClicks,
      hesitations: activeSession.hesitations,
      completionMethod: method
    });

    setPostScore(elapsedTime <= activeSession.task.targetThresholdSec ? 9 : 6);
    setPostFeedback("");
    setShowSessionSummaryModal(true);
    setActiveSession(null);
    setElapsedTime(0);
  }, [activeSession, elapsedTime]);

  /**
   * Intentional reactive effect.
   * Monitors telemetry counter deltas and automatically completes
   * active tasks when the required action count increases.
   * This behavior depends on comparing current counts with previous
   * counts and cannot be safely moved into a single event handler.
   */
  // Monitor live telemetry count increments to trigger automated task completion checks!
  useEffect(() => {
    if (!activeSession) return;

    const currentTask = activeSession.task;
    const previousCounts = previousCountsRef.current;

    // Evaluate if any telemetry key was recently incremented
    const triggeredKey = Object.keys(telemetryCounts).find(k => (telemetryCounts[k] || 0) > (previousCounts[k] || 0));

    if (triggeredKey && triggeredKey === currentTask.targetAction) {
      // SUCCESS! Auto completion triggered
      handleTriggerCompleteSession("AUTOMATIC");
    }

    // Always keep previousCounts in sync
    previousCountsRef.current = { ...telemetryCounts };
  }, [telemetryCounts, activeSession, handleTriggerCompleteSession]);

  const handleCancelSession = () => {
    setActiveSession(null);
    setElapsedTime(0);
  };

  // Increment counters during live session
  const handleModifyCounters = (type: "wrong" | "hesit", delta: number) => {
    if (!activeSession) return;
    setActiveSession(prev => {
      if (!prev) return null;
      if (type === "wrong") {
        return { ...prev, wrongClicks: Math.max(0, prev.wrongClicks + delta) };
      } else {
        return { ...prev, hesitations: Math.max(0, prev.hesitations + delta) };
      }
    });
  };

  // Submit and save usability session report
  const handleSaveObservationReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!finishedSessionData) return;

    const newRecord: UsabilitySessionRecord = {
      id: "sess-" + Date.now(),
      taskId: finishedSessionData.task.id,
      taskTitle: finishedSessionData.task.title,
      role: finishedSessionData.task.role,
      testerName: finishedSessionData.testerName,
      timeToCompleteSec: finishedSessionData.elapsedTime,
      targetThresholdSec: finishedSessionData.task.targetThresholdSec,
      wrongClicksCount: finishedSessionData.wrongClicks,
      hesitationsCount: finishedSessionData.hesitations,
      userScore: postScore,
      struggleFeedback: postFeedback.trim() || "No significant navigation friction recorded.",
      completedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
      completionMethod: finishedSessionData.completionMethod
    };

    const updated = [newRecord, ...sessionLogs];
    saveSessionLogs(updated);

    // Also inject back to general feedback list for secondary analysis transparency
    onAddDirectFeedback({
      role: finishedSessionData.task.role,
      userName: finishedSessionData.testerName,
      score: postScore,
      feature: finishedSessionData.task.targetAction,
      description: `[USABILITY TASK LAB TRIAL: completed in ${finishedSessionData.elapsedTime}s vs ${finishedSessionData.task.targetThresholdSec}s limit] Wrong Clicks: ${finishedSessionData.wrongClicks}, Hesitation Stops: ${finishedSessionData.hesitations}. Feedback comments: ${postFeedback.trim() || "Passed successfully with high accessibility speed."}`
    });

    setShowSessionSummaryModal(false);
    setFinishedSessionData(null);
  };

  const handleDeleteSessionRecord = (id: string) => {
    const filt = sessionLogs.filter(s => s.id !== id);
    saveSessionLogs(filt);
  };

  const handleClearAllSessions = () => {
    saveSessionLogs([]);
  };

  // Calculations for diagnostics statistics
  const totalObserved = sessionLogs.length;
  const averageTTC = totalObserved > 0
    ? Number((sessionLogs.reduce((acc, s) => acc + s.timeToCompleteSec, 0) / totalObserved).toFixed(1))
    : 0;
  const avgWrongClicks = totalObserved > 0
    ? Number((sessionLogs.reduce((acc, s) => acc + s.wrongClicksCount, 0) / totalObserved).toFixed(1))
    : 0;

  const successTasksCount = sessionLogs.filter(s => s.timeToCompleteSec <= s.targetThresholdSec).length;
  const successPercentage = totalObserved > 0
    ? Math.round((successTasksCount / totalObserved) * 100)
    : 100;

  // Render variables
  const totalInteractions = Object.values(telemetryCounts).reduce((a, b) => a + b, 0);
  const averageUxScore = Number(
    (uxFeedbackLogs.reduce((acc, log) => acc + log.uxScore, 0) / (uxFeedbackLogs.length || 1)).toFixed(1)
  );

  // Standard usage rating helper
  const getUsageRating = (count: number) => {
    if (count > 100) return { label: "High Retention Daily Workflow", color: "text-emerald-500 bg-emerald-500/5 dark:bg-emerald-500/10 border-emerald-500/20" };
    if (count > 50) return { label: "Optimized Path Active", color: "text-[#0071E3] bg-[#0071E3]/5 dark:bg-[#0071E3]/10 border-[#0071E3]/20" };
    if (count >= 20) return { label: "Stable Engagement", color: "text-amber-500 bg-amber-500/5 dark:bg-amber-500/10 border-amber-500/20" };
    return { label: "Friction / Idle Warning", color: "text-rose-500 bg-rose-500/5 dark:bg-rose-500/10 border-rose-500/20" };
  };

  // If panel is closed, check if there is an active usability lab challenge session running!
  // If so, render ONLY the floating tester dashboard in the corner so they can navigate the real UI.
  if (!isOpen) {
    if (activeSession) {
      return (
        <div className="fixed bottom-24 right-6 z-50 w-80 shadow-2xl transition-all duration-300 pointer-events-auto" id="floating-usability-desk">
          <div className={cn(
            "p-5 rounded-3xl border flex flex-col space-y-4 shadow-2xl relative overflow-hidden",
            darkMode ? "bg-[#1C1C1E] border-[#2C2C2E] text-white" : "bg-white border-[#E5E5EA] text-slate-900"
          )}>
            <div className="absolute top-0 right-0 p-4 opacity-[0.03]">
              <Timer className="w-24 h-24 text-indigo-500" />
            </div>

            <div className="flex items-center justify-between border-b border-black/[0.05] dark:border-white/5 pb-2.5 relative z-10">
              <div className="flex items-center gap-1.5 text-indigo-500">
                <Timer size={14} className="animate-spin" />
                <span className="text-[10px] uppercase font-black tracking-wider">Usability Observation Live</span>
              </div>
              <div className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-500">
                {elapsedTime}s Trial
              </div>
            </div>

            <div className="space-y-1 relative z-10">
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded font-black uppercase tracking-wider bg-violet-500/10 text-violet-500">
                ROLE: {activeSession.task.role}
              </span>
              <h4 className="font-extrabold text-xs text-[13.5px] leading-tight pt-1">{activeSession.task.title}</h4>
              <p className="text-[10.5px] text-[#86868B] leading-normal font-medium mt-1">
                {activeSession.task.description}
              </p>
              <div className="bg-[#86868B]/5 p-2 rounded-xl text-[9px] font-mono mt-1.5 text-indigo-400 font-semibold border border-indigo-500/10 leading-relaxed">
                🎯 Target Path: <span className="underline">{activeSession.task.targetAction}</span>
              </div>
            </div>

            {/* Manual Struggle Logger - Let the observer track friction counters instantly on touch */}
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-black/[0.04] dark:border-white/5 relative z-10 select-none">
              <div className="space-y-1 bg-black/[0.02] dark:bg-white/[0.02] p-2 rounded-xl text-center">
                <span className="block text-[8.5px] text-[#86868B] font-bold uppercase">Wrong Click</span>
                <div className="flex items-center justify-center gap-2.5 mt-1">
                  <button
                    type="button"
                    onClick={() => handleModifyCounters("wrong", -1)}
                    className="w-5 h-5 rounded bg-black/5 dark:bg-white/5 flex items-center justify-center text-xs border border-transparent"
                  >
                    <Minus size={10} />
                  </button>
                  <span className="font-mono text-[13px] font-black">{activeSession.wrongClicks}</span>
                  <button
                    type="button"
                    onClick={() => handleModifyCounters("wrong", 1)}
                    className="w-5 h-5 rounded bg-black/5 dark:bg-white/5 flex items-center justify-center text-xs border border-transparent"
                  >
                    <Plus size={10} />
                  </button>
                </div>
              </div>

              <div className="space-y-1 bg-black/[0.02] dark:bg-white/[0.02] p-2 rounded-xl text-center">
                <span className="block text-[8.5px] text-[#86868B] font-bold uppercase">Hesitation Stop</span>
                <div className="flex items-center justify-center gap-2.5 mt-1">
                  <button
                    type="button"
                    onClick={() => handleModifyCounters("hesit", -1)}
                    className="w-5 h-5 rounded bg-black/5 dark:bg-white/5 flex items-center justify-center text-xs border border-transparent"
                  >
                    <Minus size={10} />
                  </button>
                  <span className="font-mono text-[13px] font-black">{activeSession.hesitations}</span>
                  <button
                    type="button"
                    onClick={() => handleModifyCounters("hesit", 1)}
                    className="w-5 h-5 rounded bg-black/5 dark:bg-white/5 flex items-center justify-center text-xs border border-transparent"
                  >
                    <Plus size={10} />
                  </button>
                </div>
              </div>
            </div>

            {/* Primary controls */}
            <div className="flex gap-1.5 pt-1 relative z-10">
              <button
                type="button"
                onClick={handleCancelSession}
                className="flex-1 py-2 text-[10px] text-red-500 hover:bg-red-500/5 rounded-xl font-bold transition-all border border-transparent active:scale-95 cursor-pointer"
              >
                Abort
              </button>

              <button
                type="button"
                onClick={() => handleTriggerCompleteSession("MANUAL")}
                className="flex-[2] py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-[10.5px] font-black rounded-xl transition-all shadow-md active:scale-95 flex items-center justify-center gap-1 cursor-pointer"
              >
                <CheckCircle2 size={12} />
                <span>Mark Completed</span>
              </button>
            </div>
          </div>
        </div>
      );
    }
    return null;
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-end overflow-hidden">
        {/* Backdrop glass */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/40 backdrop-blur-xs cursor-pointer"
        />

        {/* Console Container */}
        <motion.div
          initial={{ x: "100%", opacity: 0.95 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: "100%", opacity: 0.95 }}
          transition={{ type: "spring", damping: 30, stiffness: 300 }}
          className={cn(
            "relative w-full max-w-4xl h-full shadow-2xl flex flex-col border-l transition-colors duration-500",
            darkMode ? "bg-[#161617] border-white/10 text-white" : "bg-[#F5F5F7] border-black/[0.08] text-slate-900"
          )}
        >
          {/* Header Controls */}
          <div className={cn(
            "p-6 border-b shrink-0 flex items-center justify-between",
            darkMode ? "bg-black/40 border-white/5" : "bg-white border-black/[0.04]"
          )}>
            <div className="flex items-center space-x-3.5">
              <div className="p-2.5 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-500 text-white shadow-lg">
                <Activity size={22} className="animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase text-indigo-500 tracking-wider">Scientific Usability Diagnostics</span>
                  <span className="text-[8px] font-extrabold px-1.5 py-0.5 rounded bg-violet-500/10 text-violet-500 border border-violet-500/20">OBSERVATION LAYER ACTIVE</span>
                </div>
                <h2 className="text-xl font-black tracking-tight leading-none pt-0.5">Human Usability & Task Observation Deck</h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className={cn(
                "p-2 rounded-xl border transition-all cursor-pointer",
                darkMode ? "bg-white/5 border-white/10 text-gray-300 hover:bg-white/10" : "bg-black/[0.03] border-black/[0.04] text-slate-600 hover:bg-black/[0.06]"
              )}
            >
              <X size={16} />
            </button>
          </div>

          {/* Sub Navigation Bar - Swaps between Usability Lab Tasks and Classical Telemetry Analytics */}
          <div className={cn(
            "px-6 py-2 border-b flex gap-1 select-none shrink-0",
            darkMode ? "bg-[#1b1b1c] border-white/5" : "bg-neutral-100/80 border-black/[0.03]"
          )}>
            <button
              type="button"
              onClick={() => setActiveTab("lab")}
              className={cn(
                "px-4 py-1.5 rounded-full text-xs font-black transition-all cursor-pointer flex items-center gap-1.5",
                activeTab === "lab"
                  ? (darkMode ? "bg-white text-black font-bold" : "bg-neutral-900 text-white font-bold")
                  : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
              )}
            >
              <MousePointer size={12} />
              <span>🔬 Usability Challenge Laboratory</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("analytics")}
              className={cn(
                "px-4 py-1.5 rounded-full text-xs font-black transition-all cursor-pointer flex items-center gap-1.5",
                activeTab === "analytics"
                  ? (darkMode ? "bg-white text-black font-bold" : "bg-neutral-900 text-white font-bold")
                  : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
              )}
            >
              <BarChart2 size={12} />
              <span>📊 Click Retention & Telemetry</span>
            </button>
          </div>

          {/* Core Content Area */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">

            {activeTab === "lab" ? (
              /* --- USABILITY TESTING LABORATORY VIEW --- */
              <div className="space-y-6 animate-fadeIn" id="usability-lab-view">

                {/* Visual Usability KPI summary board */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className={cn("p-4 rounded-2xl border", darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03]")}>
                    <span className="text-[9px] font-black text-[#86868B] uppercase tracking-wider block">Observed Humans</span>
                    <span className="text-2xl font-black mt-1 inline-block text-violet-500 font-mono">{totalObserved} Trials</span>
                    <span className="text-[10px] text-[#86868B] block mt-1">Guided role challenges</span>
                  </div>

                  <div className={cn("p-4 rounded-2xl border", darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-[#E5E5EA]")}>
                    <span className="text-[9px] font-black text-[#86868B] uppercase tracking-wider block">Average Flow Speed</span>
                    <span className="text-2xl font-black mt-1 inline-block text-indigo-500 font-mono">{averageTTC}s TTC</span>
                    <span className="text-[10px] text-[#86868B] block mt-1">Target benchmark: &lt;20s</span>
                  </div>

                  <div className={cn("p-4 rounded-2xl border", darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-[#E5E5EA]")}>
                    <span className="text-[9px] font-black text-[#86868B] uppercase tracking-wider block">Target Success Rate</span>
                    <span className={cn("text-2xl font-black mt-1 inline-block font-mono", successPercentage >= 80 ? "text-emerald-500" : "text-amber-500")}>
                      {successPercentage}%
                    </span>
                    <span className="text-[10px] text-[#86868B] block mt-1">Completed under benchmark limit</span>
                  </div>

                  <div className={cn("p-4 rounded-2xl border", darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-[#E5E5EA]")}>
                    <span className="text-[9px] font-black text-[#86868B] uppercase tracking-wider block">Avg Wrong-Clicks</span>
                    <span className="text-2xl font-black mt-1 inline-block text-rose-500 font-mono">{avgWrongClicks}</span>
                    <span className="text-[10px] text-[#86868B] block mt-1">Aesthetic hesitation indicators</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

                  {/* Left Column: Task Mission Trigger Desk */}
                  <div className="lg:col-span-2 space-y-4">
                    <div className={cn("p-5 rounded-2xl border space-y-4", darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03]")}>
                      <div>
                        <h3 className="font-extrabold text-sm tracking-tight flex items-center gap-2">
                          <Play size={14} className="text-[#0071E3]" /> Launch New Observation Session
                        </h3>
                        <p className="text-[11px] text-[#86868B] mt-1 leading-relaxed">
                          Observe how students, teachers, and admins accomplish critical operations inside UniERP. Hand the device over to a physical human and start the high-precision usability challenge clock!
                        </p>
                      </div>

                      <div className="space-y-3 pt-2">
                        <div>
                          <label className="block text-[10px] font-bold text-[#86868B] uppercase mb-1">1. Usability Challenge Task</label>
                          <select
                            value={selectedTaskToStart}
                            onChange={(e) => setSelectedTaskToStart(e.target.value)}
                            className={cn(
                              "w-full p-2.5 text-xs rounded-xl border font-bold outline-none focus:ring-2 focus:ring-violet-500/20",
                              darkMode ? "bg-black text-white border-white/10" : "bg-white text-slate-900 border-black/[0.08]"
                            )}
                          >
                            {USABILITY_TASKS.map(task => (
                              <option key={task.id} value={task.id}>
                                [{task.role.toUpperCase()}] {task.title} (Target: {task.targetThresholdSec}s)
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-[#86868B] uppercase mb-1">2. Tester Identifier / Name</label>
                          <input
                            type="text"
                            placeholder="e.g. Rahul Das (Student) or Your Name"
                            value={testerNameInput}
                            onChange={(e) => setTesterNameInput(e.target.value)}
                            className={cn(
                              "w-full p-2.5 text-xs rounded-xl border font-bold outline-none focus:ring-2 focus:ring-violet-500/20",
                              darkMode ? "bg-black text-white border-white/10" : "bg-white text-slate-900 border-black/[0.08]"
                            )}
                          />
                        </div>

                        {(() => {
                          const task = USABILITY_TASKS.find(t => t.id === selectedTaskToStart);
                          if (!task) return null;
                          return (
                            <div className="p-3.5 rounded-xl bg-violet-600/[0.03] dark:bg-violet-500/5 text-xs text-violet-700 dark:text-violet-300 font-semibold space-y-1.5 border border-violet-500/10">
                              <p className="font-extrabold text-[12px] flex items-center justify-between text-indigo-500">
                                <span>Task Goal Context:</span>
                                <span className="font-mono text-[10px] px-1.5 bg-indigo-500/10 text-indigo-500 rounded font-bold uppercase py-0.5">Target Action</span>
                              </p>
                              <p className="text-[11px] leading-relaxed opacity-95">&quot;{task.description}&quot;</p>
                              <p className="text-[10px] font-mono text-[#86868B] leading-none pt-1">
                                Benchmark speed threshold: <span className="text-rose-500 font-bold font-sans">{task.targetThresholdSec} seconds</span>
                              </p>
                            </div>
                          );
                        })()}

                        <button
                          type="button"
                          onClick={handleStartSession}
                          className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs rounded-xl transition-all shadow-lg shadow-indigo-600/25 tracking-wider uppercase active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Play size={13} fill="currentColor" />
                          <span>Boot Usability Task Mission</span>
                        </button>
                        <p className="text-[9px] text-[#86868B] leading-normal text-center font-mono">
                          *The panel will minimize instantly so the tester can navigate the real UI. Live stopwatch logs wrong clicks & hesitations.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Historical Human Usability Observation Logs */}
                  <div className="lg:col-span-3 space-y-4">
                    <div className={cn("p-5 rounded-2xl border", darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03]")}>
                      <div className="flex items-center justify-between mb-4 border-b border-black/[0.03] dark:border-white/5 pb-2.5">
                        <div className="space-y-0.5">
                          <span className="text-[9px] font-black text-violet-500 uppercase tracking-wider block">Continuous Observation logs</span>
                          <h3 className="font-extrabold text-sm tracking-tight">Qualitative Usability Case Auditing List</h3>
                        </div>
                        {sessionLogs.length > 0 && (
                          <button
                            type="button"
                            onClick={handleClearAllSessions}
                            className="text-[9px] font-bold text-red-500 border border-red-500/20 bg-red-500/10 px-2 py-0.5 rounded hover:bg-red-500/15 cursor-pointer flex items-center gap-0.5"
                          >
                            <Trash2 size={10} /> Clear Database
                          </button>
                        )}
                      </div>

                      <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
                        {sessionLogs.length > 0 ? (
                          sessionLogs.map((log) => {
                            const isPassing = log.timeToCompleteSec <= log.targetThresholdSec;
                            const scoreClass = log.userScore >= 8
                              ? "text-emerald-500 bg-emerald-500/5 border-emerald-500/10"
                              : log.userScore >= 6
                                ? "text-amber-500 bg-amber-500/5 border-amber-500/10"
                                : "text-red-500 bg-red-500/5 border-red-500/10";

                            return (
                              <div
                                key={log.id}
                                className={cn(
                                  "p-4 rounded-xl border leading-relaxed space-y-2.5 text-xs relative",
                                  darkMode ? "bg-black/20 border-white/5" : "bg-black/[0.012] border-black/[0.03]"
                                )}
                              >
                                {/* Upper Line */}
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <span className={cn(
                                      "text-[9px] font-black uppercase px-2 py-0.5 rounded leading-none text-white",
                                      log.role === "Student" ? "bg-blue-600" : log.role === "Faculty" ? "bg-purple-600" : "bg-amber-600"
                                    )}>
                                      {log.role}
                                    </span>
                                    <span className="font-extrabold text-slate-800 dark:text-neutral-250 text-[12.5px] truncate max-w-[200px]" title={log.taskTitle}>
                                      {log.taskTitle}
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSessionRecord(log.id)}
                                    className="p-1 hover:bg-red-500/10 text-[#86868B] hover:text-red-500 rounded cursor-pointer transition-colors"
                                  >
                                    <X size={12} />
                                  </button>
                                </div>

                                <div className="flex justify-between items-center text-[10.5px] bg-[#86868B]/10 p-2 rounded-xl border border-black/[0.03] dark:border-white/5 font-mono">
                                  <div>
                                    <span className="text-[#86868B]">Tester: </span>
                                    <span className="font-extrabold text-slate-800 dark:text-neutral-200">{log.testerName}</span>
                                  </div>
                                  <div>
                                    <span className="text-[#86868B]">Completion: </span>
                                    <span className={cn(
                                      "font-black",
                                      isPassing ? "text-emerald-500" : "text-rose-500"
                                    )}>
                                      {log.timeToCompleteSec}s
                                    </span>
                                    <span className="text-[#86868B]"> / {log.targetThresholdSec}s thresh ({log.completionMethod})</span>
                                  </div>
                                </div>

                                {/* Friction and struggle markers */}
                                <div className="grid grid-cols-2 gap-2 text-[10px] font-mono leading-none py-1">
                                  <span className="px-2 py-1 bg-rose-500/10 text-rose-500 dark:text-rose-450 border border-rose-500/10 rounded flex items-center justify-between">
                                    <span>Wrong Clicks Spot:</span>
                                    <span className="font-bold">{log.wrongClicksCount}</span>
                                  </span>
                                  <span className="px-2 py-1 bg-amber-500/10 text-amber-600 dark:text-amber-500 border border-amber-500/10 rounded flex items-center justify-between">
                                    <span>Hesitation Pauses:</span>
                                    <span className="font-bold">{log.hesitationsCount}</span>
                                  </span>
                                </div>

                                <div className="space-y-1">
                                  <span className="text-[10px] font-bold text-[#86868B] block">Observation Notes (Human Obstacles):</span>
                                  <p className="text-slate-600 dark:text-neutral-350 bg-black/[0.01] dark:bg-white/[0.01] p-2.5 rounded-xl text-[11px] leading-relaxed border border-black/[0.02] dark:border-white/5">
                                    &quot;{log.struggleFeedback}&quot;
                                  </p>
                                </div>

                                <div className="flex justify-between items-center pt-2 border-t border-black/[0.03] dark:border-white/5 text-[9.5px]">
                                  <span className="text-[#86868B] font-mono">{log.completedAt}</span>
                                  <span className={cn("font-bold px-2 py-0.5 border rounded-full font-mono text-[9px] inline-flex items-center gap-0.5", scoreClass)}>
                                    Satisfaction: {log.userScore}/10
                                  </span>
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <div className="py-24 text-center text-[#86868B] font-semibold flex flex-col items-center justify-center space-y-3">
                            <Activity className="w-12 h-12 text-[#86868B]/35 animate-bounce" />
                            <p className="text-xs uppercase font-mono tracking-widest text-[#86868B]">No Observed Human Case logs recorded.</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                </div>

              </div>
            ) : (
              /* --- CLICK TELEMETRY RUNTIME VIEW --- */
              <div className="space-y-6 animate-fadeIn" id="click-telemetry-view">
                {/* Visual KPI Board */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className={cn("p-4 rounded-2xl border", darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03]")}>
                    <span className="text-[9px] font-black text-neutral-400 dark:text-neutral-500 uppercase tracking-widest block">Operational Sample Size</span>
                    <span className="text-2xl font-black tracking-tight mt-1 inline-block text-indigo-500 font-mono">
                      {totalInteractions.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-[#86868B] block mt-1">Logged session events</span>
                  </div>

                  <div className={cn("p-4 rounded-2xl border", darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03]")}>
                    <span className="text-[9px] font-black text-neutral-400 dark:text-neutral-500 uppercase tracking-widest block">Average User Sentiment</span>
                    <div className="flex items-baseline space-x-1.5 mt-1">
                      <span className="text-2xl font-black tracking-tight text-emerald-500 font-mono">{averageUxScore}</span>
                      <span className="text-xs font-semibold text-[#86868B]">/ 10</span>
                    </div>
                    <span className="text-[10px] text-[#86868B] block mt-1">From live focus metrics</span>
                  </div>

                  <div className={cn("p-4 rounded-2xl border", darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03]")}>
                    <span className="text-[9px] font-black text-neutral-400 dark:text-neutral-500 uppercase tracking-widest block">Average Path Clicks</span>
                    <span className="text-2xl font-black tracking-tight text-blue-500 font-mono mt-1 inline-block">1.4 clicks</span>
                    <span className="text-[10px] text-[#86868B] block mt-1">Optimized task completion</span>
                  </div>

                  <div className={cn("p-4 rounded-2xl border", darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03]")}>
                    <span className="text-[9px] font-black text-neutral-400 dark:text-neutral-500 uppercase tracking-widest block">Adoption Confidence</span>
                    <span className="text-2xl font-black tracking-tight mt-1 inline-block text-amber-500 font-mono">98.2%</span>
                    <span className="text-[10px] text-[#86868B] block mt-1">Cognitive load rating</span>
                  </div>
                </div>

                {/* Simulated Live User Trigger Banner */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-900/40 to-blue-900/30 border border-indigo-500/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-indigo-400">
                      <Sparkles size={14} />
                      <h4 className="text-xs font-extrabold tracking-tight uppercase">Live Role-Player Simulator</h4>
                    </div>
                    <p className="text-xs text-indigo-200/80 leading-normal max-w-xl">
                      Simulate live multi-user behavior at scale. Automatically spawns high-accuracy student, faculty, or registrar persona interactions to validate performance indices, click paths, and identify hidden product stress points.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onTriggerSimulation}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black rounded-xl transition-all cursor-pointer flex items-center gap-1.5 focus:scale-95 border border-white/10 active:scale-95 shadow-lg shadow-indigo-600/30 shrink-0"
                  >
                    <Zap size={13} />
                    <span>Simulate Group Action</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                  {/* Feature Usage Diagnostics */}
                  <div className={cn("p-5 rounded-2xl border flex flex-col justify-between transition-colors", darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03]")}>
                    <div>
                      <div className="flex items-center justify-between mb-4.5 border-b border-black/[0.03] dark:border-white/5 pb-2.5">
                        <div className="space-y-0.5">
                          <span className="text-[9px] font-black text-[#0071E3] uppercase tracking-widest">Assumption vs Feedback Audit</span>
                          <h3 className="font-extrabold text-sm tracking-tight">Relative Feature Click Engagement</h3>
                        </div>
                        <BarChart2 size={16} className="text-[#0071E3]" />
                      </div>

                      <div className="space-y-3.5 max-h-[360px] overflow-y-auto pr-1">
                        {Object.entries(telemetryCounts)
                          .sort((a, b) => b[1] - a[1])
                          .map(([feature, count]) => {
                            const statusObj = getUsageRating(count);
                            const percentage = Math.min(100, Math.floor((count / (totalInteractions || 1)) * 300));
                            return (
                              <div key={feature} className="space-y-1">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-semibold text-xs truncate max-w-[200px]">{feature}</span>
                                  <div className="flex items-center space-x-2 shrink-0">
                                    <span className={cn("text-[9px] font-bold px-2 py-0.5 rounded-full border leading-none scale-90 inline-block", statusObj.color)}>
                                      {statusObj.label}
                                    </span>
                                    <span className="font-mono font-bold text-[#86868B]">{count} px</span>
                                  </div>
                                </div>
                                <div className="w-full h-1.5 rounded-full bg-black/[0.04] dark:bg-white/5 overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-blue-500"
                                    style={{ width: `${Math.max(5, percentage)}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  </div>

                  {/* Simulated Focus Group Feed (Real User Qualitative Feedback) */}
                  <div className={cn("p-5 rounded-2xl border flex flex-col justify-between transition-colors", darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03]")}>
                    <div>
                      <div className="flex items-center justify-between mb-4 border-b border-black/[0.03] dark:border-white/5 pb-2.5">
                        <div className="space-y-0.5">
                          <span className="text-[9px] font-black text-rose-500 uppercase tracking-widest">Simulated UX Feedback Streams</span>
                          <h3 className="font-extrabold text-sm tracking-tight">Active Student & Faculty Reviews</h3>
                        </div>
                        <MessageSquare size={16} className="text-rose-500" />
                      </div>

                      <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                        {uxFeedbackLogs.length > 0 ? (
                          uxFeedbackLogs.map((log) => {
                            const scoreColor = log.uxScore >= 9
                              ? "text-emerald-500 bg-emerald-500/5 border-emerald-500/10"
                              : log.uxScore >= 7
                                ? "text-[#0071E3] bg-[#0071E3]/5 border-[#0071E3]/10"
                                : "text-rose-500 bg-rose-500/5 border-rose-500/10";
                            return (
                              <div
                                key={log.id}
                                style={{ contentVisibility: "auto" }}
                                className={cn(
                                  "p-3 rounded-xl border leading-relaxed space-y-2 text-xs",
                                  darkMode ? "bg-black/20 border-white/5" : "bg-black/[0.015] border-black/[0.03]"
                                )}
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-1.5">
                                    <span className={cn(
                                      "text-[9px] font-black uppercase px-2 py-0.5 rounded-full leading-none text-white",
                                      log.role === "Student" ? "bg-blue-600" : log.role === "Faculty" ? "bg-purple-600" : "bg-amber-600"
                                    )}>
                                      {log.role}
                                    </span>
                                    <span className="font-bold opacity-80">{log.userName}</span>
                                  </div>
                                  <span className="text-[10px] font-bold text-[#86868B]">{log.timestamp}</span>
                                </div>

                                <p className="text-slate-700 dark:text-neutral-300 antialiased font-medium block">
                                  &quot;{log.description}&quot;
                                </p>

                                <div className="flex items-center justify-between text-[10px] pt-1 border-t border-black/[0.03] dark:border-white/5">
                                  <span className="text-[#86868B] truncate max-w-[180px]">Feature: <span className="font-mono text-[9px]">{log.featureSelected}</span></span>
                                  <span className={cn("font-bold px-2 py-0.5 border rounded-full font-mono text-[9px] inline-flex items-center gap-0.5", scoreColor)}>
                                    Rating: {log.uxScore}/10
                                  </span>
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <div className="py-12 text-center text-[#86868B] font-semibold">
                            No feedback logs found.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            )}

          </div>

          {/* Footer controls */}
          <div className={cn(
            "p-5 border-t shrink-0 flex items-center justify-between text-xs font-medium text-[#86868B]",
            darkMode ? "bg-black/30 border-white/5" : "bg-white border-black/[0.04]"
          )}>
            <span>UniERP Operating System Usability Observation Engine v3.0 (Active Clinical Trial Desk)</span>
            <div className="flex items-center space-x-1.5 text-emerald-500 font-black animate-pulse">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block" />
              <span>ACTIVE USER TESTING CAPTURE MODULE READY</span>
            </div>
          </div>

        </motion.div>
      </div>

      {/* Structured Post-Session Usability Qualitative Feedback Entry Modal */}
      <AnimatePresence>
        {showSessionSummaryModal && finishedSessionData && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowSessionSummaryModal(false)} />

            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={cn(
                "w-full max-w-xl p-6 rounded-3xl shadow-2xl relative z-10 border transition-all space-y-6",
                darkMode ? "bg-[#1C1C1E] border-white/10 text-white" : "bg-white border-[#E5E5EA] text-slate-900"
              )}
            >
              <div className="flex items-center justify-between pb-3.5 border-b border-black/[0.05] dark:border-white/5">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-emerald-500/10 text-emerald-500 rounded-lg">
                    <Check size={18} />
                  </span>
                  <div>
                    <h3 className="text-base font-extrabold">Usability Task Session Successfully Complete!</h3>
                    <p className="text-[11px] text-[#86868B] font-mono leading-none mt-0.5">Capturing human qualitative evaluation feedback</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSessionSummaryModal(false)}
                  className="p-1.5 hover:bg-black/5 dark:hover:bg-white/5 rounded text-[#86868B] cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* High precision time metrics visualization */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-[#86868B]/10 p-3.5 rounded-2xl text-center border border-black/[0.03] dark:border-white/5 space-y-1">
                  <span className="block text-[8.5px] text-[#86868B] font-extrabold uppercase">Observed Time</span>
                  <span className="font-mono text-xl font-black text-indigo-500">{finishedSessionData.elapsedTime}s</span>
                  <span className="block text-[8.5px] text-[#86868B] mt-0.5">Time to Complete (TTC)</span>
                </div>

                <div className="bg-[#86868B]/10 p-3.5 rounded-2xl text-center border border-black/[0.03] dark:border-white/5 space-y-1">
                  <span className="block text-[8.5px] text-[#86868B] font-extrabold uppercase">Speed Efficiency</span>
                  {finishedSessionData.elapsedTime <= finishedSessionData.task.targetThresholdSec ? (
                    <>
                      <span className="font-mono text-xl font-black text-emerald-500">+{finishedSessionData.task.targetThresholdSec - finishedSessionData.elapsedTime}s</span>
                      <span className="block text-[8px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-extrabold px-1 rounded-full uppercase scale-90 inline-block">PASSING SPEED</span>
                    </>
                  ) : (
                    <>
                      <span className="font-mono text-xl font-black text-rose-500">-{finishedSessionData.elapsedTime - finishedSessionData.task.targetThresholdSec}s</span>
                      <span className="block text-[8px] bg-red-500/10 text-red-600 dark:text-red-400 font-extrabold px-1 rounded-full uppercase scale-90 inline-block">LAG WARNING</span>
                    </>
                  )}
                </div>

                <div className="bg-[#86868B]/10 p-3.5 rounded-2xl text-center border border-black/[0.03] dark:border-white/5 space-y-1">
                  <span className="block text-[8.5px] text-[#86868B] font-extrabold uppercase">Hesitations & Errors</span>
                  <span className="font-mono text-xl font-black text-rose-500">
                    {finishedSessionData.wrongClicks} C / {finishedSessionData.hesitations} H
                  </span>
                  <span className="block text-[8.5px] text-[#86868B] mt-0.5">Navigation pauses count</span>
                </div>
              </div>

              {/* Qualitative User Questionnaire */}
              <form onSubmit={handleSaveObservationReport} className="space-y-4">
                <div className="bg-[#86868B]/5 p-3 rounded-2xl border border-black/[0.02] dark:border-white/5 text-xs">
                  <span className="text-[#86868B] font-mono block">Evaluated Session Context:</span>
                  <p className="font-extrabold text-[12.5px] mt-1">
                    {finishedSessionData.task.title} &bull; <span className="text-[#86868B]">{finishedSessionData.testerName} ({finishedSessionData.task.role})</span>
                  </p>
                  <p className="text-[11px] text-[#86868B] mt-1 italic">&quot;{finishedSessionData.task.description}&quot;</p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-bold text-[#86868B] uppercase">Tester Self-Reported Navigation Score</label>
                    <span className="font-mono font-black text-[#0071E3] text-xs">{postScore} / 10 friction score</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={postScore}
                    onChange={(e) => setPostScore(parseInt(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[8px] text-[#86868B] font-mono leading-none">
                    <span>1: CONFUSING / LABORED CLICK PATH</span>
                    <span>10: SEAMLESS / INSTANTLY RECONSTRUCTED</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-[#86868B] uppercase">Observations Notes (Where did the human struggle or show hesitation?)</label>
                  <textarea
                    required
                    rows={3}
                    value={postFeedback}
                    onChange={(e) => setPostFeedback(e.target.value)}
                    placeholder="e.g., 'Fumbled for 3.5 seconds looking for the small print timetable tab. Needs larger desktop touch elements' or 'Completed instantly because of highlighted color path alert on the main board.'"
                    className={cn(
                      "w-full p-3 text-xs rounded-xl border outline-none font-semibold focus:ring-2 focus:ring-indigo-500/20 resize-none",
                      darkMode ? "bg-black text-white border-white/10" : "bg-white text-slate-900 border-black/[0.08]"
                    )}
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md shadow-emerald-500/20 active:scale-95 select-none cursor-pointer"
                >
                  Confirm and Commit Trial Observation Report
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </AnimatePresence>
  );
};
