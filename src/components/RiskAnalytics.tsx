import React, { useState, useEffect } from "react";
import axios from "axios";
import { RiskCard } from "./RiskCard";
import { RiskTable, StudentRiskItem } from "./RiskTable";
import { RiskBadge } from "./RiskBadge";
import { 
  AlertTriangle, ShieldAlert, Cpu, CheckCircle2, 
  HelpCircle, UserCheck, ArrowLeft, RefreshCw, BarChart2,
  Users, TrendingUp, ChevronRight, Landmark, Layers
} from "lucide-react";

interface RiskAnalyticsProps {
  user: {
    id: number;
    email: string;
    fullName: string;
    role: "admin" | "faculty" | "student";
  };
  darkMode: boolean;
}

const api = axios.create({
  baseURL: "/api"
});

// Set up JWT auth token on every api request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const RiskAnalytics: React.FC<RiskAnalyticsProps> = ({ user, darkMode }) => {
  const [loading, setLoading] = useState(true);
  const [allRiskData, setAllRiskData] = useState<StudentRiskItem[]>([]);
  const [studentRiskData, setStudentRiskData] = useState<any>(null);
  const [selectedStudentDetail, setSelectedStudentDetail] = useState<any>(null);
  const [selectedStudentLoading, setSelectedStudentLoading] = useState(false);
  
  // Faculty course filter state
  const [facultyCourses, setFacultyCourses] = useState<any[]>([]);

  const fetchRiskData = async () => {
    setLoading(true);
    try {
      if (user.role === "student") {
        // Retrieve logged-in student's risk profile details
        const res = await api.get(`/risk/student/${user.id}`);
        setStudentRiskData(res.data);
      } else {
        // Retrieve master cohort risk metrics
        const res = await api.get("/risk/all");
        const rawData = res.data?.results || res.data?.risks || (Array.isArray(res.data) ? res.data : []);
        setAllRiskData(Array.isArray(rawData) ? rawData : []);

        // Fetch faculty's assigned courses to populate Faculty view filters if faculty
        if (user.role === "faculty") {
          const coursesRes = await api.get("/courses");
          const coursesList = coursesRes.data?.results || coursesRes.data?.courses || (Array.isArray(coursesRes.data) ? coursesRes.data : []);
          // If teaching specific classes, filter them out
          const taught = coursesList.filter((c: any) => c.facultyId === user.id);
          setFacultyCourses(taught);
        }
      }
    } catch (err) {
      console.error("Failed to load risk analytics dataset:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRiskData();
  }, [user]);

  const viewStudentReport = async (studentId: number) => {
    setSelectedStudentLoading(true);
    try {
      const res = await api.get(`/risk/student/${studentId}`);
      setSelectedStudentDetail(res.data);
    } catch (err) {
      console.error("Failed to drilldown student counsel report:", err);
    } finally {
      setSelectedStudentLoading(false);
    }
  };

  // Convert Gemini Markdown output securely in pure React
  const parseMarkdownHighlights = (text: string) => {
    if (!text) return <p className="text-sm text-gray-500 font-mono">Loading Advisor Directives...</p>;
    const lines = text.split("\n");
    return lines.map((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith("### ")) {
        return (
          <h4 key={idx} className="text-xs font-mono font-bold uppercase text-indigo-600 dark:text-indigo-400 mt-4 mb-1 border-b border-black/[0.04] dark:border-white/5 pb-1">
            {trimmed.replace("### ", "")}
          </h4>
        );
      }
      if (trimmed.startsWith("## ")) {
        return (
          <h3 key={idx} className="text-sm font-semibold text-gray-900 dark:text-gray-100 mt-5 mb-2">
            {trimmed.replace("## ", "")}
          </h3>
        );
      }
      if (trimmed.startsWith("# ")) {
        return (
          <h2 key={idx} className="text-base font-bold text-gray-900 dark:text-gray-50 mt-6 mb-3">
            {trimmed.replace("# ", "")}
          </h2>
        );
      }
      if (trimmed.startsWith("1. ") || trimmed.startsWith("2. ") || trimmed.startsWith("3. ") || trimmed.startsWith("4. ")) {
        return (
          <p key={idx} className="text-xs font-semibold text-gray-900 dark:text-gray-100 mt-3 font-mono tracking-tight">
            {trimmed}
          </p>
        );
      }
      if (trimmed.startsWith("- ")) {
        return (
          <div key={idx} className="flex items-start space-x-2 my-1 pl-3">
            <span className="text-xs text-indigo-500 mt-0.5">•</span>
            <span className="text-xs text-gray-650 dark:text-gray-300 font-sans">{trimmed.replace("- ", "")}</span>
          </div>
        );
      }
      if (trimmed === "") return <div key={idx} className="h-1.5" />;
      return (
        <p key={idx} className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed font-sans mt-1">
          {trimmed}
        </p>
      );
    });
  };

  // ---------------- ADMIN VIEW CALCULATIONS ----------------
  // 1. Department Risk Heatmap counts
  const getDeptHeatmap = () => {
    const map: Record<string, { total: number, critical: number, high: number, medium: number, name: string }> = {};
    (allRiskData || []).forEach(s => {
      const code = s?.departmentCode || "GEN";
      if (!map[code]) {
        map[code] = { total: 0, critical: 0, high: 0, medium: 0, name: s?.departmentName || "General" };
      }
      map[code].total++;
      if (s?.riskLevel === "CRITICAL") map[code].critical++;
      if (s?.riskLevel === "HIGH") map[code].high++;
      if (s?.riskLevel === "MEDIUM") map[code].medium++;
    });
    return Object.entries(map).map(([code, stats]) => ({ code, ...stats }));
  };

  // 2. Batch Vulnerability comparison averages
  const getBatchAverages = () => {
    const map: Record<string, { sum: number, count: number }> = {};
    (allRiskData || []).forEach(s => {
      const batch = s?.batchName || "N/A";
      if (!map[batch]) {
        map[batch] = { sum: 0, count: 0 };
      }
      map[batch].sum += s?.score || 0;
      map[batch].count++;
    });
    return Object.entries(map).map(([batch, stats]) => ({
      batch,
      avgScore: Math.round(stats.sum / stats.count)
    }));
  };

  // 3. Admin summary metrics
  const criticalCount = (allRiskData || []).filter(s => s?.riskLevel === "CRITICAL").length;
  const highCount = (allRiskData || []).filter(s => s?.riskLevel === "HIGH").length;
  const mediumCount = (allRiskData || []).filter(s => s?.riskLevel === "MEDIUM").length;

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <ShieldAlert className="text-red-500 animate-pulse" size={24} />
            <span className="text-indigo-600 dark:text-indigo-400 font-mono text-xs font-semibold uppercase tracking-wider">Predictive Diagnostics Core</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight mt-1 text-gray-900 dark:text-gray-50">Student Risk Workstation</h2>
          <p className="text-xs text-gray-500 mt-1 font-mono">Active monitoring engine querying grade points, tuition ledgers, and attendance check-ins.</p>
        </div>

        <button
          onClick={fetchRiskData}
          disabled={loading}
          className="inline-flex items-center space-x-2 px-3 py-2 rounded-xl text-xs font-semibold border border-black/[0.05] bg-white text-black hover:bg-gray-50 dark:border-white/10 dark:bg-neutral-800 dark:text-white dark:hover:bg-neutral-700 transition-all disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          <span>Sync Workspace</span>
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-3">
          <Cpu className="text-gray-400 animate-spin" size={32} />
          <p className="text-xs text-gray-500 font-mono">Consolidating institutional ledger registers and attendance logs...</p>
        </div>
      ) : selectedStudentDetail ? (
        /* SINGLE STUDENT counseling card DETAIL DRILLDOWN VIEW */
        <div className="space-y-6">
          <button
            onClick={() => setSelectedStudentDetail(null)}
            className="inline-flex items-center space-x-2 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white"
          >
            <ArrowLeft size={14} />
            <span>Return to Risk Console</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 space-y-6">
              <div className={`p-6 border rounded-2xl ${darkMode ? "border-white/10 bg-neutral-950" : "border-black/[0.05] bg-gray-50/40"}`}>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[10px] uppercase font-mono font-bold tracking-wide text-gray-400">Student Profile</span>
                  <RiskBadge level={selectedStudentDetail.riskLevel} />
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">{selectedStudentDetail.fullName}</h3>
                <p className="text-xs text-gray-400 font-mono mt-0.5">{selectedStudentDetail.rollNumber}</p>

                <div className="mt-4 space-y-2 border-t border-black/[0.04] dark:border-white/5 pt-4 text-xs font-mono text-gray-500">
                  <div className="flex justify-between">
                    <span>Department:</span>
                    <span className="text-gray-800 dark:text-gray-200 font-semibold">{selectedStudentDetail.departmentName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Current Semester:</span>
                    <span className="text-gray-800 dark:text-gray-200 font-semibold">Semester {selectedStudentDetail.currentSemester}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Batch:</span>
                    <span className="text-gray-800 dark:text-gray-200 font-semibold">{selectedStudentDetail.batchName}</span>
                  </div>
                </div>
              </div>

              <RiskCard
                attendance={selectedStudentDetail.attendance}
                cgpa={selectedStudentDetail.cgpa}
                pendingFees={selectedStudentDetail.pendingFees}
                riskLevel={selectedStudentDetail.riskLevel}
                score={selectedStudentDetail.score}
                factors={selectedStudentDetail.factors}
                darkMode={darkMode}
              />
            </div>

            <div className="lg:col-span-2 space-y-6">
              {/* AI Gemini advisor guidance */}
              <div className={`p-6 border rounded-2xl bg-gradient-to-br ${darkMode ? "from-neutral-900 via-neutral-950 to-neutral-900 border-indigo-900/40" : "from-white via-indigo-50/[0.05] to-white border-indigo-100"} shadow-sm`}>
                <div className="flex items-center space-x-2 mb-4">
                  <Cpu className="text-indigo-500 animate-pulse" size={18} />
                  <h4 className="text-sm font-mono font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Gemini Institutional Advisor</h4>
                </div>
                <div className="space-y-3">
                  {parseMarkdownHighlights(selectedStudentDetail.aiAdvisorSuggestion)}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : user.role === "student" ? (
        /* ---------------- STUDENT COHORT risk card feed VIEW ---------------- */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-6">
            <div className={`p-6 border rounded-2xl ${darkMode ? "border-white/10 bg-neutral-950" : "border-black/[0.05] bg-gray-50/40"}`}>
              <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">My Risk Status</h3>
              <p className="text-xs text-gray-500 mt-1 font-mono">Personal workstation diagnostics scorecard query matching live administrative audits.</p>
              
              {studentRiskData && (
                <div className="mt-4 flex items-center justify-between border-t border-black/[0.04] dark:border-white/5 pt-4 text-xs font-mono text-gray-500">
                  <span>Current Standing:</span>
                  <RiskBadge level={studentRiskData.riskLevel} />
                </div>
              )}

              {localStorage.getItem("uni-erp-compliance-attendance-autopilot") !== "false" && (
                <div className="mt-4 p-3 rounded-xl bg-indigo-550/[0.04] dark:bg-indigo-500/[0.08] border border-indigo-500/20 text-[10px] text-indigo-750 dark:text-indigo-300 font-mono flex items-start gap-2 max-w-full leading-normal">
                  <span className="relative flex h-1.5 w-1.5 shrink-0 mt-1">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                  </span>
                  <span>
                    <strong>STALENESS GUARD OPT-IN:</strong> Active entry latency compensators are live. Gaps in faculty logs are dynamically estimated by the system to secure continuous risk-model validity.
                  </span>
                </div>
              )}
            </div>

            {studentRiskData && (
              <RiskCard
                attendance={studentRiskData.attendance}
                cgpa={studentRiskData.cgpa}
                pendingFees={studentRiskData.pendingFees}
                riskLevel={studentRiskData.riskLevel}
                score={studentRiskData.score}
                factors={studentRiskData.factors}
                darkMode={darkMode}
              />
            )}

            <div className={`p-6 border rounded-2xl ${darkMode ? "border-white/10 bg-neutral-950" : "border-black/[0.05] bg-gray-50/40"} space-y-3`}>
              <h4 className="text-xs font-mono font-bold uppercase tracking-wide text-gray-500">ERP Recommended Actions</h4>
              <div className="space-y-2 text-xs">
                {(!studentRiskData || studentRiskData.riskLevel === "LOW") ? (
                  <div className="flex items-start space-x-2 text-emerald-600">
                    <CheckCircle2 size={14} className="shrink-0 mt-0.5" />
                    <span>Maintain class attendances and CGPA margins to qualify for Dean honor registries.</span>
                  </div>
                ) : (
                  <>
                    {studentRiskData.attendance < 75.0 && (
                      <div className="flex items-start space-x-2 text-red-600 dark:text-red-400">
                        <AlertTriangle size={14} className="shrink-0 mt-0.5 text-red-500" />
                        <span>Schedule diagnostic check-ins with respective course faculty advisors to correct critical attendance rates.</span>
                      </div>
                    )}
                    {studentRiskData.cgpa < 6.0 && (
                      <div className="flex items-start space-x-2 text-red-600 dark:text-red-400">
                        <AlertTriangle size={14} className="shrink-0 mt-0.5 text-red-500" />
                        <span>Coordinate supplementary study plans at the Student Academic Success office.</span>
                      </div>
                    )}
                    {studentRiskData.pendingFees > 0 && (
                      <div className="flex items-start space-x-2 text-amber-600 dark:text-amber-400">
                        <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-500" />
                        <span>Visit administrative account kiosks regarding pending fee installment timelines.</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            {/* AI Advisor Response Cards */}
            <div className={`p-6 border rounded-2xl bg-gradient-to-br ${darkMode ? "from-neutral-900 via-neutral-950 to-neutral-900 border-indigo-900/40" : "from-white via-indigo-50/[0.05] to-white border-indigo-100"} shadow-sm`}>
              <div className="flex items-center space-x-2 mb-4">
                <Cpu className="text-indigo-500 animate-pulse" size={18} />
                <h4 className="text-sm font-mono font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 font-mono">Advisor Intelligence Engine</h4>
              </div>
              <div className="space-y-3">
                {studentRiskData ? parseMarkdownHighlights(studentRiskData.aiAdvisorSuggestion) : (
                  <p className="text-xs text-gray-500 font-mono">Consolidating Advisor Suggestions...</p>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ---------------- ADMINISTRATIVE AND FACULTY WORKSTATION VIEW ---------------- */
        <div className="space-y-6">
          {/* STATS OVERVIEW CARDS */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className={`p-5 border rounded-2xl ${darkMode ? "border-white/10 bg-neutral-900" : "border-black/[0.03] bg-white"} shadow-sm`}>
              <p className="text-[10px] font-mono font-semibold uppercase tracking-wider text-gray-400">Master Vulnerability Index</p>
              <div className="flex items-baseline space-x-2 mt-2">
                <span className="text-2xl font-bold font-mono text-gray-950 dark:text-white">
                  {allRiskData.length}
                </span>
                <span className="text-xs text-gray-500 font-sans">students auditted</span>
              </div>
            </div>

            <div className={`p-5 border rounded-2xl border-red-100 dark:border-red-950/40 bg-red-500/[0.02] shadow-sm`}>
              <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-red-500">CRITICAL LEVEL STAGE</p>
              <div className="flex items-baseline space-x-2 mt-2">
                <span className="text-2xl font-bold font-mono text-red-600 dark:text-red-400">
                  {criticalCount}
                </span>
                <span className="text-xs text-gray-500 font-sans">needs intervention</span>
              </div>
            </div>

            <div className={`p-5 border rounded-2xl border-orange-100 dark:border-orange-950/40 bg-orange-500/[0.02] shadow-sm`}>
              <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-orange-500">HIGH RISK STAGE</p>
              <div className="flex items-baseline space-x-2 mt-2">
                <span className="text-2xl font-bold font-mono text-orange-600 dark:text-orange-400">
                  {highCount}
                </span>
                <span className="text-xs text-gray-500 font-sans">flag alerts</span>
              </div>
            </div>

            <div className={`p-5 border rounded-2xl border-amber-100 dark:border-amber-950/40 bg-amber-500/[0.02] shadow-sm`}>
              <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-500">MEDIUM RISK STAGE</p>
              <div className="flex items-baseline space-x-2 mt-2">
                <span className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">
                  {mediumCount}
                </span>
                <span className="text-xs text-gray-500 font-sans">attention flags</span>
              </div>
            </div>
          </div>

          {/* CHIEF ROLE-SPECIFIC ANALYTICS BLOCKS */}
          {user.role === "admin" ? (
            /* ADMIN GRID MODULES: HEATMAP, BATCH COMPARISON, ROSTER */
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Dept Risk Heatmap */}
              <div className={`p-6 border rounded-2xl ${darkMode ? "border-white/10 bg-neutral-900" : "border-black/[0.04] bg-white"} space-y-4`}>
                <div className="flex items-center space-x-2 border-b border-black/[0.04] dark:border-white/5 pb-3">
                  <Landmark className="text-indigo-500" size={16} />
                  <h4 className="text-sm font-mono font-bold uppercase tracking-wider text-gray-900 dark:text-gray-100">Departmental Cohort Heatmap</h4>
                </div>
                <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                  {getDeptHeatmap().map((d, index) => {
                    const totalRisk = d.critical + d.high;
                    const pct = d.total > 0 ? Math.round((totalRisk / d.total) * 100) : 0;
                    return (
                      <div key={index} className="p-3 rounded-xl border border-black/[0.02] dark:border-white/5 bg-gray-50/50 dark:bg-white/[0.01]">
                        <div className="flex justify-between text-xs mb-1">
                          <div>
                            <span className="font-mono font-bold text-gray-900 dark:text-gray-100">{d.code}</span>
                            <span className="text-gray-400 text-[10px] ml-2">({d.name})</span>
                          </div>
                          <span className="font-mono font-semibold text-red-500">{pct}% At-Risk (CRIT/HIGH)</span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-neutral-800 rounded-full h-2 overflow-hidden mt-1.5">
                          <div 
                            className="bg-red-500 h-2 rounded-full" 
                            style={{ width: `${Math.max(4, pct)}%` }} 
                          />
                        </div>
                        <div className="flex space-x-4 mt-2 text-[10px] font-mono text-gray-400">
                          <span>CRITICAL: {d.critical}</span>
                          <span>HIGH: {d.high}</span>
                          <span>MEDIUM: {d.medium}</span>
                          <span>Total: {d.total}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Batch Risk Comparison */}
              <div className={`p-6 border rounded-2xl ${darkMode ? "border-white/10 bg-neutral-900" : "border-black/[0.04] bg-white"} space-y-4`}>
                <div className="flex items-center space-x-2 border-b border-black/[0.04] dark:border-white/5 pb-3">
                  <Layers className="text-teal-500" size={16} />
                  <h4 className="text-sm font-mono font-bold uppercase tracking-wider text-gray-900 dark:text-gray-100">Batch Vulnerability Compare</h4>
                </div>
                <div className="space-y-4 max-h-64 overflow-y-auto pr-1">
                  {getBatchAverages().map((b, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 rounded-xl border border-black/[0.02] dark:border-white/5 bg-gray-50/50 dark:bg-white/[0.01]">
                      <div>
                        <span className="text-xs font-mono font-bold text-gray-800 dark:text-gray-200">{b.batch}</span>
                        <p className="text-[10px] text-gray-400">Average Risk Index Score</p>
                      </div>
                      <div className="flex items-center space-x-3">
                        <span className={`font-mono text-sm font-bold ${b.avgScore >= 60 ? "text-red-500" : b.avgScore >= 35 ? "text-orange-500" : "text-emerald-500"}`}>
                          {b.avgScore}/100
                        </span>
                        <RiskBadge level={b.avgScore >= 60 ? "CRITICAL" : b.avgScore >= 35 ? "HIGH" : b.avgScore >= 15 ? "MEDIUM" : "LOW"} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* FACULTY VIEW SECTIONS: ASSIGNED CLASSES AND ALERTS */
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Taught classes enrollment risk status */}
              <div className="lg:col-span-1 space-y-4">
                <div className={`p-6 border rounded-2xl ${darkMode ? "border-white/10 bg-neutral-900" : "border-black/[0.04] bg-white"} space-y-4 shadow-sm`}>
                  <div className="flex items-center space-x-2 border-b border-black/[0.04] dark:border-white/5 pb-3">
                    <Layers className="text-indigo-500" size={16} />
                    <h4 className="text-sm font-mono font-bold uppercase tracking-wider text-gray-900 dark:text-gray-100">My Taught Courses Risk</h4>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto font-mono text-xs text-gray-400">
                    {facultyCourses.length === 0 ? (
                      <p className="text-center py-6">No classes assigned to your faculty identifier in ERP catalog.</p>
                    ) : (
                      facultyCourses.map((c, index) => {
                        // Count students enrolled in this course that have high or critical risk levels
                        return (
                          <div key={index} className="flex justify-between p-2 rounded border border-black/[0.01] dark:border-white/5">
                            <span className="font-semibold text-gray-800 dark:text-gray-200">{c.code}</span>
                            <span className="text-xs text-gray-500 truncate max-w-2xs text-right whitespace-nowrap overflow-ellipsis">{c.name}</span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className={`p-6 border rounded-2xl ${darkMode ? "border-white/10 bg-neutral-900" : "border-black/[0.04] bg-white"} space-y-4 shadow-sm`}>
                  <div className="flex items-center space-x-2 text-amber-500 border-b border-black/[0.04] dark:border-white/5 pb-3">
                    <AlertTriangle size={16} />
                    <h4 className="text-sm font-mono font-bold uppercase tracking-wider text-gray-900 dark:text-gray-100">Risk Triggers</h4>
                  </div>
                  <div className="space-y-1.5 text-xs text-gray-500">
                    <p className="font-semibold text-gray-700 dark:text-gray-300">SYSTEM WARNINGS:</p>
                    <ul className="list-disc pl-4 space-y-1">
                      <li>Attendance &lt; 75% = Risk Threshold</li>
                      <li>Cumulative CGPA &lt; 6.0 = Risk Threshold</li>
                      <li>Balances &gt; ₹15,000 = Critical Stage</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Faculty Action lists: Attendance intervention and Academic decline alerts */}
              <div className="lg:col-span-2 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Attendance intervention */}
                  <div className={`p-6 border rounded-2xl ${darkMode ? "border-white/10 bg-neutral-900" : "border-black/[0.04] bg-white"} space-y-3`}>
                    <h4 className="text-sm font-mono font-bold uppercase tracking-wider text-red-500 flex items-center space-x-1.5">
                      <AlertTriangle size={14} />
                      <span>Attendance Intervention List</span>
                    </h4>
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {(allRiskData || []).filter(s => s && s.attendance < 75.0).length === 0 ? (
                        <p className="text-xs text-gray-400 font-mono">No students under mandatory attendance check threshold.</p>
                      ) : (
                        (allRiskData || []).filter(s => s && s.attendance < 75.0).map((student, i) => (
                          <div key={i} className="flex justify-between items-center p-2.5 rounded-xl bg-gray-50 dark:bg-white/[0.02] border border-black/[0.02] mt-1.5">
                            <div>
                              <p className="text-xs font-semibold text-gray-900 dark:text-gray-50">{student?.fullName || "Student"}</p>
                              <p className="text-[9px] text-gray-400 font-mono">{student?.rollNumber || "N/A"}</p>
                            </div>
                            <span className="font-mono text-xs font-bold text-red-500 bg-red-50 dark:bg-red-500/10 px-1 py-0.5 rounded">
                              {student?.attendance || 0}%
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Academic performance decline */}
                  <div className={`p-6 border rounded-2xl ${darkMode ? "border-white/10 bg-neutral-900" : "border-black/[0.04] bg-white"} space-y-3`}>
                    <h4 className="text-sm font-mono font-bold uppercase tracking-wider text-amber-500 flex items-center space-x-1.5">
                      <TrendingUp size={14} />
                      <span>Academic Alert List</span>
                    </h4>
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {(allRiskData || []).filter(s => s && s.cgpa < 6.0).length === 0 ? (
                        <p className="text-xs text-gray-400 font-mono">All active students satisfy grading benchmarks.</p>
                      ) : (
                        (allRiskData || []).filter(s => s && s.cgpa < 6.0).map((student, i) => (
                          <div key={i} className="flex justify-between items-center p-2.5 rounded-xl bg-gray-50 dark:bg-white/[0.02] border border-black/[0.02] mt-1.5">
                            <div>
                              <p className="text-xs font-semibold text-gray-900 dark:text-gray-50">{student?.fullName || "Student"}</p>
                              <p className="text-[9px] text-gray-400 font-mono">{student?.rollNumber || "N/A"}</p>
                            </div>
                            <span className="font-mono text-xs font-bold text-amber-500 bg-amber-50 dark:bg-amber-500/10 px-1 py-0.5 rounded">
                              {student?.cgpa || 0} CGPA
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* MASTER DETAILED RISK DATABASE TABLE */}
          <RiskTable 
            data={allRiskData} 
            onSelectStudent={viewStudentReport}
            darkMode={darkMode}
          />
        </div>
      )}
    </div>
  );
};
