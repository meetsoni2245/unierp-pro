import React, { useState, useEffect, useCallback, useReducer } from "react";
import api from "../lib/api.ts";
import { GraduationTracker } from "./GraduationTracker.tsx";
import { RecommendationCard } from "./RecommendationCard.tsx";
import { ForecastChart } from "./ForecastChart.tsx";
import {
  Sparkles,
  HelpCircle,
  RefreshCw,
  TrendingUp,
  AlertTriangle,
  Users,
  DollarSign,
  Percent,
  BookOpen,
  GraduationCap,
  Layers
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface AcademicPlannerProps {
  user: {
    id: number;
    fullName: string;
    email: string;
    role: "student" | "faculty" | "admin";
  };
  darkMode?: boolean;
}

type AcademicPlannerState = {
  loading: boolean;
  error: string | null;
  plannerData: any;
  searchTerm: string;
  simulatedStudentUser: any | null;
  simulatingLoading: boolean;
};

const initialAcademicPlannerState: AcademicPlannerState = {
  loading: true,
  error: null,
  plannerData: null,
  searchTerm: "",
  simulatedStudentUser: null,
  simulatingLoading: false,
};

type AcademicPlannerAction =
  | { type: "SET_LOADING"; payload: boolean }
  | { type: "SET_ERROR"; payload: string | null }
  | { type: "SET_PLANNER_DATA"; payload: any }
  | { type: "SET_SEARCH_TERM"; payload: string }
  | { type: "SET_SIMULATED_STUDENT"; payload: any | null }
  | { type: "SET_SIMULATING_LOADING"; payload: boolean };

function academicPlannerReducer(
  state: AcademicPlannerState,
  action: AcademicPlannerAction
): AcademicPlannerState {
  switch (action.type) {
    case "SET_LOADING":
      return { ...state, loading: action.payload };

    case "SET_ERROR":
      return { ...state, error: action.payload };

    case "SET_PLANNER_DATA":
      return { ...state, plannerData: action.payload };

    case "SET_SEARCH_TERM":
      return { ...state, searchTerm: action.payload };

    case "SET_SIMULATED_STUDENT":
      return { ...state, simulatedStudentUser: action.payload };

    case "SET_SIMULATING_LOADING":
      return { ...state, simulatingLoading: action.payload };

    default:
      return state;
  }
}

export const AcademicPlanner: React.FC<AcademicPlannerProps> = ({ user, darkMode = false }) => {
  const [state, dispatch] = useReducer(academicPlannerReducer, initialAcademicPlannerState);
  const {
    loading,
    error,
    plannerData,
    searchTerm,
    simulatedStudentUser,
    simulatingLoading,
  } = state;


  const fetchPlannerDetails = useCallback(async () => {
    dispatch({ type: "SET_LOADING", payload: true });
    dispatch({ type: "SET_ERROR", payload: null }); try {
      let endpoint = "/planner/student";
      if (user.role === "faculty") {
        endpoint = "/planner/faculty";
      } else if (user.role === "admin") {
        endpoint = "/planner/admin";
      }

      const response = await api.post(endpoint, {});
      dispatch({ type: "SET_PLANNER_DATA", payload: response.data });
    } catch (err: any) {
      console.error("AI Planner Loading Error:", err);
      dispatch({ type: "SET_ERROR", payload: err.response?.data?.message || err.message || "Failed to contact predictive AI modeling nodes." });
    } finally {
      dispatch({ type: "SET_LOADING", payload: false });
    }
  }, [user.role]);

  useEffect(() => {
    fetchPlannerDetails();
  }, [fetchPlannerDetails]);

  const handleSimulateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    dispatch({
      type: "SET_SIMULATING_LOADING",
      payload: true,
    });
    dispatch({
      type: "SET_ERROR",
      payload: null,
    });
    try {
      const response = await api.post("/planner/student", { userId: parseInt(searchTerm) });
      dispatch({
        type: "SET_SIMULATED_STUDENT",
        payload: response.data,
      });
    } catch (err: any) {
      dispatch({
        type: "SET_ERROR",
        payload: "Unable to simulate academic planning matrix for that user ID. Ensure ID is valid.",
      });
    } finally {
      dispatch({
        type: "SET_SIMULATING_LOADING",
        payload: false,
      });
    }
  };

  return (
    <div className="space-y-8">
      {/* Premium Modern Header Banner */}
      <div className={`p-8 rounded-3xl border transition-all relative overflow-hidden ${darkMode
        ? "bg-gradient-to-r from-[#2C2C2E] via-[#1C1C1E] to-[#2C2C2E] border-white/10 text-white"
        : "bg-gradient-to-r from-[#F5F5F7] via-white to-[#F5F5F7] border-[#E5E5EA] text-black"
        }`}>
        <div className="absolute top-0 right-0 p-8 opacity-10">
          <Sparkles className="w-48 h-48 text-[#AF52DE]" />
        </div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#AF52DE]/10 text-[#AF52DE] flex items-center gap-1">
                <Sparkles size={12} /> Intelligent Advisor & Planner
              </span>
              <span className="text-xs text-[#86868B] font-mono">UniERP v4.2 PRO</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">
              Academic Advisor & Planner
            </h1>
            <p className="text-base text-[#86868B] max-w-2xl leading-relaxed font-sans">
              Analyzing historical academic performances, attendance, action indicators, and registration balances to map graduation paths, estimate course outcomes, and clear administrative obstacles.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchPlannerDetails}
            disabled={loading}
            className={`px-5 py-3 rounded-full font-bold text-sm tracking-wide flex items-center gap-2 shadow-sm transition-all self-start md:self-center ${darkMode
              ? "bg-[#AF52DE] hover:bg-[#AF52DE]/90 text-white"
              : "bg-black hover:bg-neutral-800 text-white"
              } active:scale-95 disabled:opacity-50`}
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh Advising Report
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <div className="relative w-16 h-16">
            <div className="absolute top-0 left-0 w-full h-full border-4 border-[#AF52DE]/20 rounded-full animate-ping"></div>
            <div className="absolute top-0 left-0 w-full h-full border-4 border-[#007AFF] rounded-full border-t-transparent animate-spin"></div>
          </div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#86868B] animate-pulse">
            Processing metric values and advisor rules...
          </p>
        </div>
      ) : error ? (
        <div className={`p-6 rounded-3xl border ${darkMode ? "bg-red-500/10 border-red-500/20 text-red-400" : "bg-red-50 border-red-200 text-red-700"
          } flex items-start gap-4`}>
          <AlertTriangle className="shrink-0 mt-0.5" size={24} />
          <div>
            <h3 className="font-bold text-base">Advising Service Offline</h3>
            <p className="text-sm mt-1 leading-relaxed">{error}</p>
            <button
              type="button"
              onClick={fetchPlannerDetails}
              className="mt-3 px-4 py-1.5 rounded-full text-xs font-bold leading-none bg-[#FF3B30] text-white hover:bg-[#FF3B30]/90 transition-all"
            >
              Retry Reconnection
            </button>
          </div>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          {user.role === "student" && plannerData && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
            >
              {/* Top graduation matrix tracker */}
              <GraduationTracker
                creditsRequired={plannerData.graduationTracker?.creditsRequired ?? 120}
                creditsCompleted={plannerData.graduationTracker?.creditsCompleted ?? 0}
                creditsRemaining={plannerData.graduationTracker?.creditsRemaining ?? 120}
                expectedGraduationTerm={plannerData.graduationTracker?.expectedGraduationTerm ?? "N/A"}
                darkMode={darkMode}
              />

              {/* Course load & Action advice */}
              <RecommendationCard
                recommendedCreditLoad={plannerData.recommendedCreditLoad ?? 18}
                recommendedCourseLoadText={plannerData.recommendedCourseLoadText ?? ""}
                weakSubjects={plannerData.weakSubjects ?? []}
                studyStrategies={plannerData.studyStrategies ?? []}
                darkMode={darkMode}
              />
            </motion.div>
          )}

          {user.role === "faculty" && plannerData && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Credit workload summaries */}
                <div className={`p-6 rounded-3xl border transition-all ${darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"
                  }`}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2.5 rounded-xl bg-[#007AFF]/10 text-[#007AFF]">
                      <Users size={20} />
                    </div>
                    <div>
                      <p className="text-xs text-[#86868B] font-semibold uppercase tracking-wider">Advising Attention Required</p>
                      <h4 className="text-2xl font-black">{plannerData.atRiskCohortGuidance?.reduce((sum: number, cur: any) => sum + cur.estimatedStudents, 0) || plannerData.atRiskCohortGuidance?.length || 0}</h4>
                    </div>
                  </div>
                  <p className="text-xs text-[#86868B] leading-relaxed">
                    Students with attendance issues or lagging grades who may need target counseling.
                  </p>
                </div>

                <div className={`p-6 rounded-3xl border transition-all ${darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"
                  }`}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2.5 rounded-xl bg-[#34C759]/10 text-[#34C759]">
                      <Percent size={20} />
                    </div>
                    <div>
                      <p className="text-xs text-[#86868B] font-semibold uppercase tracking-wider">Estimated Class Success Rate</p>
                      <h4 className="text-2xl font-black">
                        {(plannerData.predictedPassRates?.reduce((sum: number, c: any) => sum + c.passRatePercentage, 0) / (plannerData.predictedPassRates?.length || 1)).toFixed(1)}%
                      </h4>
                    </div>
                  </div>
                  <p className="text-xs text-[#86868B] leading-relaxed">
                    Average estimated pass rate across assigned study groups.
                  </p>
                </div>

                <div className={`p-6 rounded-3xl border transition-all ${darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"
                  }`}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2.5 rounded-xl bg-[#AF52DE]/10 text-[#AF52DE]">
                      <Layers size={20} />
                    </div>
                    <div>
                      <p className="text-xs text-[#86868B] font-semibold uppercase tracking-wider">Taught Classes</p>
                      <h4 className="text-2xl font-black">{plannerData.predictedPassRates?.length || 0} Modules</h4>
                    </div>
                  </div>
                  <p className="text-xs text-[#86868B] leading-relaxed">
                    Total university class curriculums active in current workspace registers.
                  </p>
                </div>
              </div>

              {/* Pass rates prediction chart and Course difficulty matrix */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2">
                  <ForecastChart
                    mode="faculty_pass_rates"
                    passRatePredictions={plannerData.predictedPassRates}
                    darkMode={darkMode}
                  />
                </div>

                {/* Course Difficulty Side Bar cards */}
                <div className={`p-6 rounded-3xl border ${darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"
                  }`}>
                  <div className="flex items-center gap-2 mb-6">
                    <Layers className="text-[#FF9500]" size={18} />
                    <h3 className="text-base font-bold">Difficulty Analysis & Plans</h3>
                  </div>

                  <div className="space-y-4 max-h-[280px] overflow-y-auto pr-1">
                    {plannerData.courseDifficultyAnalysis?.map((course: any, idx: number) => (
                      <div
                        key={`${course.courseName}-${course.bottleneckDescription}`} className="p-3.5 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700">
                        <div className="flex justify-between items-center mb-1">
                          <p className="text-xs font-bold">{course.courseName}</p>
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${course.difficultyLevel === "High" ? "bg-red-500/10 text-red-500" : "bg-blue-500/10 text-blue-500"
                            }`}>{course.difficultyLevel}</span>
                        </div>
                        <p className="text-[11px] text-[#86868B] font-mono leading-tight mb-2">
                          {course.bottleneckDescription}
                        </p>
                        <p className="text-[11px] text-[#34C759] font-semibold">
                          Plan: {course.remediationAction}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Cohort guidance tables & attendance mappings */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Attendance correlations */}
                <div className={`p-6 rounded-3xl border ${darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"}`}>
                  <h3 className="text-[#86868B] text-xs font-bold uppercase tracking-wider mb-2">Attendance-to-Grade Correlations</h3>
                  <h4 className="text-lg font-bold mb-3">{plannerData.attendanceCorrelations?.summary}</h4>
                  <p className="text-xs text-[#86868B] leading-relaxed mb-4">
                    {plannerData.attendanceCorrelations?.impactOnGrades}
                  </p>
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#86868B]">Suggested Intervention Outlines</p>
                    {plannerData.attendanceCorrelations?.suggestedAttendanceInterventions?.map((iv: string, idx: number) => (
                      <div key={`${iv}-${idx}`} className="flex gap-2 items-start text-xs text-neutral-600 dark:text-neutral-300">
                        <span className="p-1 h-1.5 w-1.5 rounded-full bg-[#AF52DE] shrink-0 mt-1.5" />
                        <span>{iv}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Cohort Recovery matrix */}
                <div className={`p-6 rounded-3xl border ${darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"}`}>
                  <h3 className="text-[#86868B] text-xs font-bold uppercase tracking-wider mb-4">Cohort Recovery Risk Matrix</h3>
                  <div className="space-y-4">
                    {plannerData.atRiskCohortGuidance?.map((cohort: any) => (
                      <div key={cohort.category} className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <div className="flex justify-between items-center mb-1">
                          <p className="text-xs font-bold text-[#AF52DE] uppercase tracking-wider">{cohort.category}</p>
                          <p className="text-xs font-bold">{cohort.estimatedStudents} Students</p>
                        </div>
                        <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-1">
                          {cohort.interventionStrategy}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {user.role === "admin" && plannerData && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
            >
              {/* Admin KPI Ribbon */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className={`p-5 rounded-3xl border ${darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"}`}>
                  <p className="text-xs text-[#86868B] font-semibold uppercase tracking-wider">Projected Registrations</p>
                  <p className="text-2xl font-black mt-2">
                    +{plannerData.enrollmentProjections?.[0]?.projectedNewRegistrants || 150} Students
                  </p>
                  <span className="text-[10px] text-emerald-500 font-semibold font-mono">
                    📈 {plannerData.enrollmentProjections?.[0]?.growthTrend || "Steadily Growing"}
                  </span>
                </div>

                <div className={`p-5 rounded-3xl border ${darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"}`}>
                  <p className="text-xs text-[#86868B] font-semibold uppercase tracking-wider">Target Tuition Receipts</p>
                  <p className="text-2xl font-black mt-2">
                    ₹{plannerData.revenueForecasts?.projectedCollectionsNextTerm?.toLocaleString() || "1,250,000"}
                  </p>
                  <span className="text-[10px] text-emerald-500 font-semibold font-mono">
                    Estimated Receivables target complete
                  </span>
                </div>

                <div className={`p-5 rounded-3xl border ${darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"}`}>
                  <p className="text-xs text-[#86868B] font-semibold uppercase tracking-wider">Pending Receivables</p>
                  <p className="text-2xl font-black mt-2">
                    ₹{plannerData.revenueForecasts?.uncollectedLiabilityRisk?.toLocaleString() || "120,000"}
                  </p>
                  <span className="text-[10px] text-red-500 font-bold font-mono">
                    Needs Attention
                  </span>
                </div>

                <div className={`p-5 rounded-3xl border ${darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"}`}>
                  <p className="text-xs text-[#86868B] font-semibold uppercase tracking-wider">Graduation Target Rate</p>
                  <p className="text-2xl font-black mt-2">
                    {plannerData.graduationProbabilityModels?.reduce((sum: number, c: any) => sum + c.graduationChancePercentage, 0) ? (
                      `${(plannerData.graduationProbabilityModels?.reduce((sum: number, c: any) => sum + c.graduationChancePercentage, 0) / (plannerData.graduationProbabilityModels?.length || 1)).toFixed(1)}%`
                    ) : "91.2% Mean Clear"}
                  </p>
                  <span className="text-[10px] text-[#AF52DE] font-semibold">
                    Expected Graduation Probability
                  </span>
                </div>
              </div>

              {/* Admin charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <ForecastChart
                  mode="admin_enrollment"
                  enrollmentProjections={plannerData.enrollmentProjections}
                  darkMode={darkMode}
                />

                <ForecastChart
                  mode="admin_risk"
                  departmentRisks={plannerData.departmentRiskForecasts}
                  darkMode={darkMode}
                />
              </div>

              {/* Department intelligence, treasury advice, and graduation rate model lists */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Cohort Graduation models */}
                <div className={`col-span-1 md:col-span-2 p-6 rounded-3xl border ${darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"}`}>
                  <h3 className="text-base font-bold flex items-center gap-2 mb-4">
                    <GraduationCap className="text-[#AF52DE]" size={20} />
                    Cohort Level Graduation Probabilities
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {plannerData.graduationProbabilityModels?.map((cohort: any) => (
                      <div key={`${cohort.cohortName}-${cohort.primaryBottleneck}`} className={`p-4 rounded-2xl border ${darkMode ? "bg-white/5 border-white/10" : "bg-[#F5F5F7] border-[#E5E5EA]"}`}>
                        <div className="flex justify-between items-center mb-1">
                          <p className="font-bold text-xs">{cohort.cohortName}</p>
                          <span className={`text-xs font-bold ${cohort.graduationChancePercentage >= 80 ? "text-[#34C759]" : cohort.graduationChancePercentage >= 50 ? "text-[#FF9500]" : "text-[#FF3B30]"
                            }`}>{cohort.graduationChancePercentage}% Probability</span>
                        </div>
                        <p className="text-xs text-[#86868B] leading-tight mb-2 mt-1">
                          Bottleneck: <strong className="text-neutral-700 dark:text-neutral-300">{cohort.primaryBottleneck}</strong>
                        </p>
                        <p className="text-xs text-[#007AFF] font-medium">
                          Goal: {cohort.remediationGoal}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Treasury Strategic Advice */}
                <div className={`p-6 rounded-3xl border ${darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"}`}>
                  <h3 className="text-base font-bold flex items-center gap-2 mb-4">
                    <DollarSign className="text-[#34C759]" size={20} />
                    Advising & Tuition Alerts
                  </h3>
                  <div className={`p-4 rounded-2xl ${darkMode ? "bg-[#FF9500]/10" : "bg-[#FF9500]/5"} border border-[#FF9500]/20 font-mono text-xs mb-4`}>
                    OUTSTANDING TUITIONS & REVENUE REPORT
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    {plannerData.revenueForecasts?.treasuryAdvice || "Strategizing outstanding collections targets through friendly installment options with automated alert filters."}
                  </p>
                </div>
              </div>

              {/* Admin Sandbox Tools (Simulate Student academic path) */}
              <div className={`p-6 rounded-3xl border ${darkMode ? "bg-neutral-900 border-white/10" : "bg-white border-[#E5E5EA]"
                }`}>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-base font-bold flex items-center gap-2">
                      <Layers className="text-[#AF52DE]" size={20} />
                      Academic Sandbox Simulation
                    </h3>
                    <p className="text-xs text-[#86868B]">Identify any student by user ID to preview their recommendation guidelines in simulated mode.</p>
                  </div>
                </div>

                <form onSubmit={handleSimulateStudent} className="flex gap-3 max-w-md">
                  <input
                    type="number"
                    value={searchTerm}
                    onChange={(e) =>
                      dispatch({
                        type: "SET_SEARCH_TERM",
                        payload: e.target.value,
                      })
                    }
                    placeholder="Enter Student User ID (e.g. 1, 2, ...)"
                    className={`flex-1 px-4 py-2 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-[#AF52DE] ${darkMode ? "bg-white/5 border-white/10 text-white" : "bg-white border-neutral-300 text-black"
                      }`}
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#AF52DE] text-white rounded-xl text-xs font-bold tracking-wider hover:bg-[#AF52DE]/90 transition-all"
                  >
                    Simulate
                  </button>
                </form>

                {simulatingLoading && (
                  <p className="text-xs text-[#86868B] animate-pulse mt-3 font-mono">Retrieving simulated telemetry...</p>
                )}

                {simulatedStudentUser && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-6 border-t border-neutral-200 dark:border-neutral-800 pt-6 space-y-6"
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-3 py-1 font-bold rounded-lg text-[10px] bg-[#007AFF]/10 text-[#007AFF] uppercase tracking-widest font-mono">Sandbox Sandbox Record</span>
                      <button
                        type="button"
                        onClick={() =>
                          dispatch({
                            type: "SET_SIMULATED_STUDENT",
                            payload: null,
                          })
                        }
                        className="text-xs text-[#86868B] hover:text-[#FF3B30] transition-colors"
                      >
                        Reset Simulator
                      </button>
                    </div>

                    <GraduationTracker
                      creditsRequired={simulatedStudentUser.graduationTracker?.creditsRequired ?? 120}
                      creditsCompleted={simulatedStudentUser.graduationTracker?.creditsCompleted ?? 0}
                      creditsRemaining={simulatedStudentUser.graduationTracker?.creditsRemaining ?? 120}
                      expectedGraduationTerm={simulatedStudentUser.graduationTracker?.expectedGraduationTerm ?? "N/A"}
                      darkMode={darkMode}
                    />

                    <RecommendationCard
                      recommendedCreditLoad={simulatedStudentUser.recommendedCreditLoad ?? 18}
                      recommendedCourseLoadText={simulatedStudentUser.recommendedCourseLoadText ?? ""}
                      weakSubjects={simulatedStudentUser.weakSubjects ?? []}
                      studyStrategies={simulatedStudentUser.studyStrategies ?? []}
                      darkMode={darkMode}
                    />
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
};
