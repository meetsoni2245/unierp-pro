import React, { useState, useEffect, useCallback, useReducer } from "react";
import api from "../lib/api.ts";
import { useToast } from "../context/ToastContext.tsx";
import {
  Layers,
  Calendar,
  Loader2,
  Plus,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  ArrowRight,
  TrendingUp,
  Activity,
  Sparkles,
  BookOpen,
  DollarSign,
  ShieldCheck,
  UserCheck,
  DollarSign as MoneyIcon,
  RefreshCw
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface AcademicSession {
  id: number;
  academicYear: string;
  semesterName: string;
  semesterValue: number;
  status: "active" | "archived" | "upcoming";
  startDate: string | null;
  endDate: string | null;
  totalTuitionFee: number;
  createdAt: string;
}

interface Batch {
  id: number;
  name: string;
  departmentId: number;
  departmentName: string;
  departmentCode: string;
  startYear: number;
  endYear: number;
}

interface EngineStatus {
  activeSession: AcademicSession | null;
  metrics: {
    totalStudentsCount: number;
    activeEnrollmentsCount: number;
    activeTermBillingSum: number;
    activeScheduledTimetableCount: number;
  };
}

interface AcademicSessionEngineProps {
  darkMode?: boolean;
}

type EngineState = {
  sessions: AcademicSession[];
  batches: Batch[];
  engineStatus: EngineStatus | null;
  loading: boolean;
  actionLoading: boolean;
};

const initialEngineState: EngineState = {
  sessions: [],
  batches: [],
  engineStatus: null,
  loading: true,
  actionLoading: false,
};

type EngineAction =
  | { type: "SET_LOADING"; payload: boolean }
  | { type: "SET_SESSIONS"; payload: AcademicSession[] }
  | { type: "SET_BATCHES"; payload: Batch[] }
  | { type: "SET_ENGINE_STATUS"; payload: EngineStatus | null }
  | { type: "SET_ACTION_LOADING"; payload: boolean };

function engineReducer(state: EngineState, action: EngineAction): EngineState {
  switch (action.type) {
    case "SET_LOADING":
      return { ...state, loading: action.payload };

    case "SET_SESSIONS":
      return { ...state, sessions: action.payload };

    case "SET_BATCHES":
      return { ...state, batches: action.payload };

    case "SET_ENGINE_STATUS":
      return { ...state, engineStatus: action.payload };

    case "SET_ACTION_LOADING":
      return { ...state, actionLoading: action.payload };

    default:
      return state;
  }
}

export default function AcademicSessionEngine({ darkMode = false }: AcademicSessionEngineProps) {
  const { addToast } = useToast();
  const [engineState, dispatchEngine] = useReducer(
    engineReducer,
    initialEngineState
  );
  const { loading } = engineState;

  // States
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [engineStatus, setEngineStatus] = useState<EngineStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Create New Session Form States
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newYear, setNewYear] = useState("2026-2027");
  const [newName, setNewName] = useState("");
  const [newValue, setNewValue] = useState(1);
  const [newFee, setNewFee] = useState(2500);
  const [newStartDate, setNewStartDate] = useState("");
  const [newEndDate, setNewEndDate] = useState("");

  // Promotion Wizard States
  const [selectedBatchId, setSelectedBatchId] = useState<string>("");
  const [targetSessionId, setTargetSessionId] = useState<string>("");
  const [overrideFinancials, setOverrideFinancials] = useState(false);
  const [overrideAcademics, setOverrideAcademics] = useState(false);
  const [promotionResult, setPromotionResult] = useState<any | null>(null);
  const [isPromoting, setIsPromoting] = useState(false);

  // Initialize and load
  const loadEngineData = useCallback(async () => {
    setLoading(true);
    try {
      const [sessionsRes, batchesRes, statusRes] = await Promise.all([
        api.get("/academic/sessions"),
        api.get("/batches"),
        api.get("/academic/engine/status")
      ]);
      setSessions(sessionsRes.data);
      setBatches(batchesRes.data);
      setEngineStatus(statusRes.data);

      // Auto-select first batch and upcoming session if relevant
      if (batchesRes.data.length > 0 && !selectedBatchId) {
        setSelectedBatchId(batchesRes.data[0].id.toString());
      }
      const upcoming = sessionsRes.data.find((s: AcademicSession) => s.status === "upcoming" || s.status === "archived");
      if (upcoming && !targetSessionId) {
        setTargetSessionId(upcoming.id.toString());
      } else if (sessionsRes.data.length > 0 && !targetSessionId) {
        setTargetSessionId(sessionsRes.data[0].id.toString());
      }
    } catch (err: any) {
      console.error(err);
      addToast("Failed loading Academic Session Engine registers.", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEngineData();
  }, [loadEngineData]);

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newYear || !newName || !newValue) {
      addToast("Please fill in all mandatory fields.", "error");
      return;
    }
    setActionLoading(true);
    try {
      await api.post("/academic/sessions", {
        academicYear: newYear,
        semesterName: newName,
        semesterValue: newValue,
        totalTuitionFee: newFee,
        startDate: newStartDate ? new Date(newStartDate) : null,
        endDate: newEndDate ? new Date(newEndDate) : null,
        status: "upcoming"
      });
      addToast("Successfully created upcoming scholastic session.", "success");
      setShowCreateForm(false);
      loadEngineData();
    } catch (err: any) {
      addToast(err.response?.data?.message || "Failed creating academic term.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleActivateSession = async (id: number) => {
    setActionLoading(true);
    try {
      const res = await api.post(`/academic/sessions/${id}/activate`);
      addToast(res.data.message || "Active academic session updated.", "success");
      loadEngineData();
    } catch (err: any) {
      addToast(err.response?.data?.message || "Failed activating academic session.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleExecutePromotion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchId || !targetSessionId) {
      addToast("Please choose a target cohort batch and target academic term.", "error");
      return;
    }
    setIsPromoting(true);
    setPromotionResult(null);
    try {
      const res = await api.post("/academic/engine/promote", {
        batchId: parseInt(selectedBatchId),
        targetSessionId: parseInt(targetSessionId),
        overrideFinancials,
        overrideAcademics
      });
      setPromotionResult(res.data);
      if (res.data.summary?.promoted > 0) {
        addToast(`Promotion cycle processed: ${res.data.summary.promoted} advanced!`, "success");
      } else if (res.data.summary?.flagged > 0) {
        addToast(`Promotion stopped. ${res.data.summary.flagged} students flagged. Review requirements.`, "info");
      }
      // Reload stats
      const statusRes = await api.get("/academic/engine/status");
      setEngineStatus(statusRes.data);
    } catch (err: any) {
      addToast(err.response?.data?.message || "Engine failed to process promotion sequence.", "error");
    } finally {
      setIsPromoting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <Loader2 className="w-10 h-10 animate-spin text-[#0071E3]" />
        <span className="text-xs text-[#86868B] font-mono tracking-widest uppercase">Consulting core ledger registers...</span>
      </div>
    );
  }

  const activeSession = engineStatus?.activeSession;
  const metrics = engineStatus?.metrics;

  return (
    <div className="space-y-6">
      {/* AUTHORITATIVE TELEMETRY SYSTEM ROW */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-neutral-200/50 dark:border-white/5 rounded-2xl p-4 flex items-center gap-4">
          <div className="w-10 h-10 bg-[#0071E3]/10 dark:bg-[#0071E3]/20 rounded-xl flex items-center justify-center text-[#0071E3]">
            <Calendar size={20} />
          </div>
          <div>
            <span className="block text-[10px] uppercase font-bold text-[#86868B] tracking-wider">Active Academic Term</span>
            <span className="text-sm font-black text-[#1D1D1F] dark:text-white truncate max-w-[150px] block">
              {activeSession ? activeSession.semesterName : "No Active Term"}
            </span>
            <span className="text-[10px] text-[#86868B] font-mono font-bold block mt-0.5">
              {activeSession ? `Year ${activeSession.academicYear}` : "Configure one below"}
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-neutral-200/50 dark:border-white/5 rounded-2xl p-4 flex items-center gap-4">
          <div className="w-10 h-10 bg-emerald-500/10 dark:bg-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-500">
            <BookOpen size={20} />
          </div>
          <div>
            <span className="block text-[10px] uppercase font-bold text-[#86868B] tracking-wider">Term Active Enrollments</span>
            <span className="text-xl font-black text-[#1D1D1F] dark:text-white block mt-0.5">
              {metrics?.activeEnrollmentsCount || 0}
            </span>
            <span className="text-[10px] text-[#86868B] block font-mono">Courses selected in term</span>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-neutral-200/50 dark:border-white/5 rounded-2xl p-4 flex items-center gap-4">
          <div className="w-10 h-10 bg-indigo-500/10 dark:bg-indigo-500/20 rounded-xl flex items-center justify-center text-indigo-500">
            <DollarSign size={20} />
          </div>
          <div>
            <span className="block text-[10px] uppercase font-bold text-[#86868B] tracking-wider">Term Ledger Billings</span>
            <span className="text-xl font-black text-[#1D1D1F] dark:text-white block mt-0.5">
              ${metrics?.activeTermBillingSum.toLocaleString() || 0}
            </span>
            <span className="text-[10px] text-[#86868B] block font-mono">Assigned tuition bills</span>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-neutral-200/50 dark:border-white/5 rounded-2xl p-4 flex items-center gap-4">
          <div className="w-10 h-10 bg-amber-500/10 dark:bg-amber-500/20 rounded-xl flex items-center justify-center text-amber-500">
            <Activity size={20} />
          </div>
          <div>
            <span className="block text-[10px] uppercase font-bold text-[#86868B] tracking-wider">Academic Headcount</span>
            <span className="text-xl font-black text-[#1D1D1F] dark:text-white block mt-0.5">
              {metrics?.totalStudentsCount || 0}
            </span>
            <span className="text-[10px] text-[#86868B] block font-mono">Active matriculants</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* LEFT TWO COLUMNS: SESSION CONTROL + PROMOTION CONSOLE */}
        <div className="lg:col-span-2 space-y-6">

          {/* HIGH-INTEGRITY PROMOTION CYCLE WIZARD */}
          <div className="bg-white dark:bg-zinc-900 border border-neutral-200/50 dark:border-white/5 rounded-3xl p-6 shadow-sm">
            <div className="flex justify-between items-center mb-6">
              <div className="space-y-1">
                <span className="text-[10px] font-black tracking-widest text-[#0071E3] uppercase flex items-center gap-1">
                  <Sparkles size={11} /> Academic Session Engine Controller
                </span>
                <h3 className="text-lg font-extrabold text-[#1D1D1F] dark:text-white">Batch Cohort Promotion Engine</h3>
                <p className="text-xs text-[#86868B]">Process structural student transitions and automatically generate required tuition billing ledger records.</p>
              </div>
              <button
                onClick={loadEngineData}
                type="button"
                className="p-2 bg-[#F5F5F7] dark:bg-white/5 rounded-xl text-neutral-500 hover:text-black dark:hover:text-white cursor-pointer"
                title="Force refresh database status statistics"
              >
                <RefreshCw size={14} />
              </button>
            </div>

            <form onSubmit={handleExecutePromotion} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-1.5 ml-1">Target Student Cohort Batch</label>
                  <select
                    value={selectedBatchId}
                    onChange={(e) => setSelectedBatchId(e.target.value)}
                    className="w-full px-4 py-3 bg-[#F5F5F7] dark:bg-white/5 border-none rounded-xl text-xs font-semibold focus:ring-2 focus:ring-[#0071E3] outline-none text-[#1D1D1F] dark:text-white cursor-pointer"
                    required
                  >
                    {batches.length === 0 ? (
                      <option value="">No batches configured...</option>
                    ) : (
                      batches.map(b => (
                        <option key={b.id} value={b.id}>
                          {b.name} — CS/ME ({b.departmentName})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-1.5 ml-1">Target Scholastic Academic Term</label>
                  <select
                    value={targetSessionId}
                    onChange={(e) => setTargetSessionId(e.target.value)}
                    className="w-full px-4 py-3 bg-[#F5F5F7] dark:bg-white/5 border-none rounded-xl text-xs font-semibold focus:ring-2 focus:ring-[#0071E3] outline-none text-[#1D1D1F] dark:text-white cursor-pointer"
                    required
                  >
                    {sessions.length === 0 ? (
                      <option value="">No semesters available...</option>
                    ) : (
                      sessions.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.semesterName} ({s.academicYear}) — Sem Value: {s.semesterValue}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              {/* INTEGRITY GATES AND OVERRIDES */}
              <div className="bg-[#F5F5F7]/60 dark:bg-white/5 p-4 rounded-2xl space-y-3">
                <span className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-1">
                  Engine Protection Governance & Gates
                </span>

                <div className="space-y-2">
                  <label className="flex items-start gap-2.5 cursor-pointer text-xs group">
                    <input
                      type="checkbox"
                      checked={overrideFinancials}
                      onChange={(e) => setOverrideFinancials(e.target.checked)}
                      className="mt-0.5 rounded border-neutral-300 dark:border-neutral-700 text-[#0071E3]"
                    />
                    <div>
                      <span className="font-bold text-neutral-700 dark:text-neutral-300 group-hover:text-black dark:group-hover:text-white">
                        Allow unpaid financial holdings to pass
                      </span>
                      <p className="text-[10px] text-[#86868B] mt-0.5">
                        Students with open unpaid balances across preceding terms are flagged and halted. Toggle to grant exceptions.
                      </p>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer text-xs group pt-2.5 border-t border-neutral-200/50 dark:border-white/5">
                    <input
                      type="checkbox"
                      checked={overrideAcademics}
                      onChange={(e) => setOverrideAcademics(e.target.checked)}
                      className="mt-0.5 rounded border-neutral-300 dark:border-neutral-700 text-[#0071E3]"
                    />
                    <div>
                      <span className="font-bold text-neutral-700 dark:text-neutral-300 group-hover:text-black dark:group-hover:text-white">
                        Waiver active academic/failed course blockages
                      </span>
                      <p className="text-[10px] text-[#86868B] mt-0.5">
                        Checks previous semester for unsubmitted grades and failed subjects ("F"). Toggle to promote students with unresolved backlogs.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              <button
                type="submit"
                disabled={isPromoting || batches.length === 0 || sessions.length === 0}
                className="w-full bg-[#0071E3] hover:bg-[#0077ED] text-white py-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-all shadow-md"
              >
                {isPromoting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Executing cohort analysis and transactional ledger writes...</span>
                  </>
                ) : (
                  <>
                    <UserCheck size={14} />
                    <span>Process Dynamic Cohort Promotion & auto-bill semester fee</span>
                  </>
                )}
              </button>
            </form>

            {/* RESULTS FROM CORE PROMOTION SEQUENCE */}
            <AnimatePresence>
              {promotionResult && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-6 border-t border-neutral-100 dark:border-white/5 pt-6 space-y-4"
                >
                  <div className="bg-emerald-500/10 border border-emerald-500/20 text-[#30B651] p-4 rounded-xl text-xs font-bold leading-normal flex gap-3">
                    <CheckCircle2 size={18} className="shrink-0 text-emerald-500 mt-1" />
                    <div>
                      Cohort Promotion Engine Finished Process Execution Cycles <br />
                      <span className="font-normal text-[#86868B] mt-1 block">
                        Promoted count: <strong>{promotionResult.summary?.promoted}</strong>, Flagged/Halted anomalies: <strong>{promotionResult.summary?.flagged}</strong>.
                      </span>
                    </div>
                  </div>

                  {promotionResult.flaggedStudents?.length > 0 && (
                    <div className="space-y-2">
                      <span className="block text-[10px] uppercase font-bold text-rose-500 tracking-wider flex items-center gap-1">
                        <AlertTriangle size={11} /> Flagged Accounts Requiring Vetting Clearance ({promotionResult.flaggedStudents.length})
                      </span>
                      <div className="border border-neutral-200/50 dark:border-white/5 bg-[#F5F5F7]/30 dark:bg-black/20 rounded-2xl overflow-hidden max-h-60 overflow-y-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-neutral-150/50 dark:bg-white/5 text-[#86868B] font-bold text-[10px] uppercase tracking-wider">
                              <th className="p-3">Roll Number</th>
                              <th className="p-3">Student Name</th>
                              <th className="p-3">Prior Term</th>
                              <th className="p-3 text-right">Reason for Lock/Hold</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-neutral-100 dark:divide-white/5">
                            {promotionResult.flaggedStudents.map((flagged: any) => (
                              <tr key={flagged.id} className="hover:bg-neutral-100/30 dark:hover:bg-white/5">
                                <td className="p-3 font-mono font-bold text-[#0071E3]">{flagged.rollNumber}</td>
                                <td className="p-3 font-bold text-[#1D1D1F] dark:text-neutral-200">{flagged.name}</td>
                                <td className="p-3">Semester {flagged.currentSemester}</td>
                                <td className="p-3 text-right text-rose-500 font-medium">
                                  {flagged.reasons.join(", ")}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {promotionResult.billingLog?.length > 0 && (
                    <div className="p-4 bg-blue-500/5 border border-blue-500/10 rounded-2xl space-y-2">
                      <span className="text-[10px] uppercase font-bold text-blue-600 block">Tuition Ledger Receipts Automatically Invoiced</span>
                      <p className="text-[10px] text-neutral-400">Successfully created ledger debit invoices mapped to the new active session:</p>
                      <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pt-1">
                        {promotionResult.billingLog.map((logStr: string, idx: number) => (
                          <span key={idx} className="bg-blue-500/10 text-blue-600 px-2 py-0.5 rounded text-[10px] font-mono">
                            {logStr}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* RIGHT COLUMN: LIST OF TERMS + CREATE TERM */}
        <div className="space-y-6">

          {/* DEFINED ACADEMIC SESSIONS PANEL */}
          <div className="bg-white dark:bg-zinc-900 border border-neutral-200/50 dark:border-white/5 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-sm font-extrabold text-[#1D1D1F] dark:text-white">Academic Terms</h3>
                <p className="text-[10px] text-[#86868B]">List of managed semesters in network.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateForm(!showCreateForm)}
                className="px-2.5 py-1 bg-[#0071E3] text-white rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus size={11} /> Create
              </button>
            </div>

            {/* CREATE SCHOLASTIC TERM FORM */}
            <AnimatePresence>
              {showCreateForm && (
                <motion.form
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  onSubmit={handleCreateSession}
                  className="bg-[#F5F5F7] dark:bg-white/5 p-4 rounded-2xl space-y-3 text-xs overflow-hidden"
                >
                  <span className="font-bold block text-[10px] uppercase text-[#86868B] tracking-wider mb-1">
                    New School Term Parameters
                  </span>

                  <div>
                    <label className="block text-[9px] font-bold text-[#86868B] mb-1">Academic Calendar Year Range</label>
                    <input
                      type="text"
                      value={newYear}
                      onChange={(e) => setNewYear(e.target.value)}
                      placeholder="e.g. 2026-2027"
                      className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border-none rounded-lg outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-bold text-[#86868B] mb-1">Semester/Term Screen Title</label>
                    <input
                      type="text"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="e.g. Semester 4 (Spring 2027)"
                      className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border-none rounded-lg outline-none"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[9px] font-bold text-[#86868B] mb-1">Semester Value</label>
                      <input
                        type="number"
                        value={newValue}
                        onChange={(e) => setNewValue(parseInt(e.target.value) || 1)}
                        className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border-none rounded-lg outline-none"
                        required
                        min="1"
                        max="8"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-bold text-[#86868B] mb-1">Tuition Dues</label>
                      <input
                        type="number"
                        value={newFee}
                        onChange={(e) => setNewFee(parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border-none rounded-lg outline-none"
                        required
                        min="0"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[9px] font-bold text-[#86868B] mb-1">Start Date</label>
                      <input
                        type="date"
                        value={newStartDate}
                        onChange={(e) => setNewStartDate(e.target.value)}
                        className="w-full px-2 py-1.5 bg-white dark:bg-zinc-900 border-none rounded-lg outline-none text-[10px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-bold text-[#86868B] mb-1">End Date</label>
                      <input
                        type="date"
                        value={newEndDate}
                        onChange={(e) => setNewEndDate(e.target.value)}
                        className="w-full px-2 py-1.5 bg-white dark:bg-zinc-900 border-none rounded-lg outline-none text-[10px]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="w-full bg-[#0071E3] text-white py-2 rounded-lg font-bold text-[11px] hover:bg-[#0077ED] cursor-pointer"
                  >
                    {actionLoading ? "Writing changes..." : "Dispatch Setup Proposal"}
                  </button>
                </motion.form>
              )}
            </AnimatePresence>

            {/* SESSIONS LIST */}
            <div className="space-y-2.5">
              {sessions.map((s) => {
                const isActive = s.status === "active";
                return (
                  <div
                    key={s.id}
                    className={`p-3.5 rounded-2xl border transition-all text-xs text-left ${isActive
                      ? "bg-[#0071E3]/5 border-[#0071E3]/20"
                      : s.status === "archived"
                        ? "bg-neutral-50/50 dark:bg-black/10 border-neutral-200/50 dark:border-white/5 opacity-70"
                        : "bg-white dark:bg-zinc-900 border-neutral-200/50 dark:border-white/5"
                      }`}
                  >
                    <div className="flex justify-between items-start">
                      <div className="space-y-0.5">
                        <span className="font-extrabold text-[#1D1D1F] dark:text-neutral-200">{s.semesterName}</span>
                        <div className="flex items-center gap-1 text-[10px] text-[#86868B]">
                          <span>Year {s.academicYear}</span>
                          <span>•</span>
                          <span className="font-mono">Value: {s.semesterValue}</span>
                        </div>
                      </div>

                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold tracking-wider ${isActive ? "bg-[#34C759]/10 text-[#30B651]" :
                        s.status === "archived" ? "bg-neutral-100 text-neutral-400" :
                          "bg-blue-500/10 text-blue-600"
                        }`}>
                        {s.status.toUpperCase()}
                      </span>
                    </div>

                    <div className="mt-3 flex justify-between items-center text-[10px] text-neutral-400 border-t border-dashed border-neutral-100 dark:border-white/5 pt-2">
                      <span>Baseline tuition: <strong>${s.totalTuitionFee}</strong></span>

                      {!isActive && (
                        <button
                          type="button"
                          onClick={() => handleActivateSession(s.id)}
                          disabled={actionLoading}
                          className="text-[#0071E3] hover:underline cursor-pointer font-bold select-none text-[10px] flex items-center gap-0.5"
                        >
                          Activate Term <ChevronRight size={10} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
