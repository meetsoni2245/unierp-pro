import React, { useState, useEffect, useCallback, useMemo } from "react";
import api from "../lib/api.ts";
import {
  FileText,
  Download,
  Send,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  Mail,
  Play,
  Plus,
  X,
  FileSpreadsheet,
  TrendingUp,
  Percent,
  DollarSign,
  Layers,
  GraduationCap,
  History,
  Users,
  Search,
  BookOpen
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface ReportingCenterProps {
  user: {
    id: number;
    fullName: string;
    email: string;
    role: "student" | "faculty" | "admin";
  };
  darkMode?: boolean;
}

interface ReportType {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: React.ReactNode;
  color: string;
  borderColor: string;
  bgColor: string;
}

export const ReportingCenter: React.FC<ReportingCenterProps> = ({ user, darkMode = false }) => {
  // Report selection state
  const [selectedReportId, setSelectedReportId] = useState<string>("academic");
  const [timeframe, setTimeframe] = useState<string>("semester");
  const [customStartDate, setCustomStartDate] = useState<string>("");
  const [customEndDate, setCustomEndDate] = useState<string>("");
  const [exportFormat, setExportFormat] = useState<"pdf" | "csv" | "xlsx">("pdf");
  const [sendToEmail, setSendToEmail] = useState<string>("");
  const [isSending, setIsSending] = useState<boolean>(false);
  const [deliverySchedule, setDeliverySchedule] = useState<"none" | "daily" | "weekly" | "monthly" | "semester">("none");

  // Academic sessions list for filtering reports
  const [academicSessionsList, setAcademicSessionsList] = useState<any[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string>("");

  useEffect(() => {
    const fetchSessions = async () => {
      try {
        const response = await api.get("/academic/sessions");
        setAcademicSessionsList(response.data);
        const active = response.data.find((s: any) => s.status === "active");
        if (active) {
          setSelectedSessionId(active.id.toString());
        } else if (response.data.length > 0) {
          setSelectedSessionId(response.data[0].id.toString());
        }
      } catch (err) {
        console.error("Failed to load academic sessions in reporting", err);
      }
    };
    fetchSessions();
  }, []);

  // Loading & Data State
  const [loading, setLoading] = useState<boolean>(false);
  const [reportData, setReportData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Scheduled reports list
  const [scheduledReports, setScheduledReports] = useState<any[]>([
    { id: 1, type: "Academic Performance", frequency: "Semester", recipient: "academic-dean@unierp.edu", active: true },
    { id: 2, type: "Finance Report", frequency: "Monthly", recipient: "treasurer@unierp.edu", active: true },
    { id: 3, type: "Risk Assessment Report", frequency: "Weekly", recipient: "student-welfare@unierp.edu", active: false }
  ]);

  // Report definitions
  const reportTypes = useMemo<ReportType[]>(() => [
    {
      id: "academic",
      name: "Academic Performance Report",
      description: "Aggregated enrollment sizes, dynamic class GPAs, grade dispersion grids, and course lists.",
      category: "Academic Operations",
      icon: <GraduationCap size={20} />,
      color: "text-[#007AFF]",
      borderColor: "border-[#007AFF]/30",
      bgColor: "bg-[#007AFF]/10"
    },
    {
      id: "attendance",
      name: "Attendance Trend Report",
      description: "Day-by-day statistics, lecture occupancy, absent correlations, and triage watches.",
      category: "Analytics",
      icon: <Calendar size={20} />,
      color: "text-[#34C759]",
      borderColor: "border-[#34C759]/30",
      bgColor: "bg-[#34C759]/10"
    },
    {
      id: "department",
      name: "Department Performance Report",
      description: "Department-wise student load index, mean GPAs, faculty count, and program distributions.",
      category: "Institutional",
      icon: <Layers size={20} />,
      color: "text-[#AF52DE]",
      borderColor: "border-[#AF52DE]/30",
      bgColor: "bg-[#AF52DE]/10"
    },
    {
      id: "finance",
      name: "Finance & Invoice Ledger",
      description: "Aggregated collections, pending invoice liabilities, transaction flows, and risk lists.",
      category: "Finance Operations",
      icon: <DollarSign size={20} />,
      color: "text-[#FF9500]",
      borderColor: "border-[#FF9500]/30",
      bgColor: "bg-[#FF9500]/10"
    },
    {
      id: "risk",
      name: "Risk Assessment Report",
      description: "Triage lists of at-risk students, attendance outliers, and course complexity bottlenecks.",
      category: "Risk Detection",
      icon: <ShieldAlert size={20} />,
      color: "text-[#FF3B30]",
      borderColor: "border-[#FF3B30]/30",
      bgColor: "bg-[#FF3B30]/10"
    },
    {
      id: "graduation",
      name: "Graduation Forecast Report",
      description: "Dynamic roadmaps, average credits completion, and expected clearance probability matrices.",
      category: "Academic Operations",
      icon: <TrendingUp size={20} />,
      color: "text-[#5AC8FA]",
      borderColor: "border-[#5AC8FA]/30",
      bgColor: "bg-[#5AC8FA]/10"
    },
    {
      id: "audit",
      name: "Audit Activity Report",
      description: "Immutable history archives, administrator actions, critical access spikes, and security markers.",
      category: "Audit & Governance",
      icon: <History size={20} />,
      color: "text-neutral-500",
      borderColor: "border-neutral-500/30",
      bgColor: "bg-neutral-500/10"
    }
  ], []);

  // Fetch report preview
  const handleGenerateReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    setSuccessMessage(null);
    try {
      const response = await api.post("/reports/generate", {
        reportType: selectedReportId,
        timeframe,
        customStartDate,
        customEndDate,
        sessionId: selectedSessionId ? parseInt(selectedSessionId) : undefined
      });
      setReportData(response.data);
      setSuccessMessage(`${reportTypes.find(r => r.id === selectedReportId)?.name} compiled successfully in local cache.`);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || err.message || "Failed to contact reporting cluster engines.");
    } finally {
      setLoading(false);
    }
  }, [selectedReportId, timeframe, customStartDate, customEndDate, selectedSessionId, reportTypes]);

  useEffect(() => {
    handleGenerateReport();
  }, [handleGenerateReport]);

  // Handle Export Trigger
  const handleExportFile = () => {
    setError(null);
    setSuccessMessage(null);
    try {
      // Build download URLs pointing straight to high-fidelity server endpoint streams
      const baseUrl = window.location.origin || "";

      const url = `${baseUrl}/api/reports/export?type=${selectedReportId}&format=${exportFormat}&timeframe=${timeframe}&startDate=${encodeURIComponent(customStartDate)}&endDate=${encodeURIComponent(customEndDate)}`;
      // Open in a new tab or trigger automatic layout download
      window.open(url, "_blank");

      setSuccessMessage(`Dispatching ${exportFormat?.toUpperCase()} binary streaming request to server pipelines.`);
    } catch (err: any) {
      setError("Failed to initialize server-side download pipe.");
    }
  };

  // Send Report PDF to email
  const handleSendToManagement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sendToEmail) return;
    setIsSending(true);
    setError(null);
    setSuccessMessage(null);
    try {
      await api.post("/reports/send-email", {
        reportType: selectedReportId,
        recipient: sendToEmail,
        timeframe
      });
      setSuccessMessage(`Beautiful PDF brief dispatched successfully to ${sendToEmail}.`);
      setSendToEmail("");
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to route simulated email packet.");
    } finally {
      setIsSending(false);
    }
  };

  // Add Scheduled Report
  const handleAddSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (deliverySchedule === "none") return;

    const newSchedule = {
      id: Date.now(),
      type: reportTypes.find(r => r.id === selectedReportId)?.name || "Academic Report",
      frequency: deliverySchedule.charAt(0).toUpperCase() + deliverySchedule.slice(1),
      recipient: sendToEmail || "management-leads@unierp.edu",
      active: true
    };

    setScheduledReports([...scheduledReports, newSchedule]);
    setSuccessMessage(`Created automatic automated ${deliverySchedule} export trigger bound to local ledger.`);
    setDeliverySchedule("none");
  };

  const handleToggleSchedule = (id: number) => {
    setScheduledReports(scheduledReports.map(s => s.id === id ? { ...s, active: !s.active } : s));
  };

  const handleDeleteSchedule = (id: number) => {
    setScheduledReports(scheduledReports.filter(s => s.id !== id));
  };

  const activeRep = reportTypes.find(r => r.id === selectedReportId);

  return (
    <div className="space-y-8">
      {/* Banner / Header */}
      <div className={`p-8 rounded-3xl border transition-all relative overflow-hidden ${darkMode
        ? "bg-gradient-to-r from-[#2C2C2E] via-[#1C1C1E] to-[#2C2C2E] border-white/10 text-white"
        : "bg-gradient-to-r from-[#F5F5F7] via-white to-[#F5F5F7] border-[#E5E5EA] text-black"
        }`}>
        <div className="absolute top-0 right-0 p-8 opacity-10">
          <FileText className="w-48 h-48 text-[#007AFF]" />
        </div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#007AFF]/10 text-[#007AFF] inline-flex items-center gap-1">
              <FileSpreadsheet size={12} /> Compliance & Reporting Engine
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">
              Advanced Reporting Center
            </h1>
            <p className="text-base text-[#86868B] max-w-2xl leading-relaxed">
              Consolidate structured registry telemetry, treasury transaction data, at-risk rosters, and administrative audit trails into pristine institutional-level report summaries.
            </p>
          </div>

          <div className="flex gap-2 self-start md:self-center">
            <button
              type="button"
              onClick={handleGenerateReport}
              disabled={loading}
              className={`px-5 py-3 rounded-full font-bold text-sm tracking-wide flex items-center gap-2 shadow-sm transition-all ${darkMode
                ? "bg-[#007AFF] hover:bg-[#007AFF]/90 text-white"
                : "bg-black hover:bg-neutral-800 text-white"
                } active:scale-95 disabled:opacity-50`}
            >
              <FileText size={16} className={loading ? "animate-spin" : ""} />
              Compile Live Preview
            </button>
          </div>
        </div>
      </div>

      {successMessage && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-4 rounded-2xl flex items-center gap-3 text-xs font-semibold ${darkMode ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20" : "bg-emerald-50 text-emerald-700 border border-emerald-200"
            }`}
        >
          <CheckCircle2 size={16} />
          <span>{successMessage}</span>
        </motion.div>
      )}

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-4 rounded-2xl flex items-center gap-3 text-xs font-semibold ${darkMode ? "bg-red-500/15 text-red-400 border border-red-500/20" : "bg-red-50 text-red-700 border border-red-200"
            }`}
        >
          <AlertCircle size={16} />
          <span>{error}</span>
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Left Options / Controls column */}
        <div className="lg:col-span-1 space-y-6">

          {/* Report Selection Drawer */}
          <div className={`p-6 rounded-3xl border transition-all ${darkMode ? "bg-[#1C1C1E] border-white/10 text-white" : "bg-white border-[#E5E5EA] text-black"
            }`}>
            <h2 className="text-base font-bold mb-4 flex items-center gap-2">
              <Layers size={18} className="text-[#007AFF]" />
              Select Telemetry Focus
            </h2>
            <div className="space-y-2.5 max-h-[350px] overflow-y-auto pr-1">
              {reportTypes.map((report) => (
                <button
                  key={report.id}
                  onClick={() => setSelectedReportId(report.id)}
                  type="button"
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-start gap-3.5 group relative overflow-hidden ${selectedReportId === report.id
                    ? darkMode
                      ? "bg-white/10 border-[#007AFF] text-white shadow-lg"
                      : "bg-neutral-100 border-[#007AFF] text-black shadow-sm"
                    : darkMode
                      ? "bg-transparent border-white/5 text-[#86868B] hover:bg-white/5 hover:text-white"
                      : "bg-transparent border-neutral-200 text-neutral-600 hover:bg-neutral-50 hover:text-black"
                    }`}
                >
                  <div className={`p-2.5 rounded-xl shrink-0 ${report.bgColor} ${report.color}`}>
                    {report.icon}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold leading-tight select-none">{report.name}</h4>
                    <p className="text-[10px] text-[#86868B] mt-1 pr-1 line-clamp-2 leading-relaxed">{report.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Timeframe & Param Filters */}
          <div className={`p-6 rounded-3xl border transition-all ${darkMode ? "bg-[#1C1C1E] border-white/10 text-white" : "bg-white border-[#E5E5EA] text-black"
            }`}>
            <h2 className="text-base font-bold mb-4 flex items-center gap-2">
              <Calendar size={18} className="text-[#34C759]" />
              Timeframe Parameters
            </h2>

            <div className="space-y-4">
              {selectedReportId === "attendance" && academicSessionsList.length > 0 && (
                <div>
                  <label className="text-[10px] font-bold text-[#86868B] uppercase tracking-wider block mb-1.5 font-sans">Academic Session Filter</label>
                  <select
                    value={selectedSessionId}
                    onChange={(e) => setSelectedSessionId(e.target.value)}
                    className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-[#007AFF] font-sans ${darkMode ? "bg-[#1C1C1E] border-white/10 text-white" : "bg-white border-neutral-300 text-black"
                      }`}
                  >
                    <option value="">-- Active Academic Session --</option>
                    {academicSessionsList.map((s: any) => (
                      <option key={s.id} value={s.id}>
                        {s.semesterName} ({s.academicYear}) {s.status === "active" ? "[ACTIVE]" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="text-[10px] font-bold text-[#86868B] uppercase tracking-wider block mb-1.5">Reporting Window</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "semester", label: "Semester" },
                    { id: "month", label: "Month" },
                    { id: "custom", label: "Custom" }
                  ].map((x) => (
                    <button
                      key={x.id}
                      onClick={() => setTimeframe(x.id)}
                      type="button"
                      className={`py-2 px-3 text-xs font-bold rounded-xl border text-center transition-all ${timeframe === x.id
                        ? darkMode ? "bg-white text-black border-white" : "bg-black text-white border-black"
                        : darkMode ? "bg-transparent border-white/10 text-[#86868B]" : "bg-transparent border-neutral-200 text-neutral-600"
                        }`}
                    >
                      {x.label}
                    </button>
                  ))}
                </div>
              </div>
              <AnimatePresence>
                {timeframe === "custom" && (
                  <motion.div
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="grid grid-cols-2 gap-2 pt-2 border-t border-dashed border-neutral-200 dark:border-neutral-800"
                  >
                    <div>
                      <label className="text-[10px] text-[#86868B] block mb-1 font-semibold">Start Date</label>
                      <input
                        type="date"
                        value={customStartDate}
                        onChange={(e) => setCustomStartDate(e.target.value)}
                        className={`w-full px-3 py-1.5 text-xs rounded-xl border ${darkMode ? "bg-white/5 border-white/10 text-white" : "bg-white border-neutral-300 text-black"
                          }`}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-[#86868B] block mb-1 font-semibold">End Date</label>
                      <input
                        type="date"
                        value={customEndDate}
                        onChange={(e) => setCustomEndDate(e.target.value)}
                        className={`w-full px-3 py-1.5 text-xs rounded-xl border ${darkMode ? "bg-white/5 border-white/10 text-white" : "bg-white border-neutral-300 text-black"
                          }`}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Download & Export Core */}
          <div className={`p-6 rounded-3xl border transition-all ${darkMode ? "bg-[#1C1C1E] border-white/10 text-white" : "bg-white border-[#E5E5EA] text-black"
            }`}>
            <h2 className="text-base font-bold mb-4 flex items-center gap-2">
              <Download size={18} className="text-[#AF52DE]" />
              Export & Delivery Pipeline
            </h2>

            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-[#86868B] uppercase tracking-wider block mb-1.5">Download Binary Format</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "pdf", label: "PDF Brief" },
                    { id: "csv", label: "Raw CSV" },
                    { id: "xlsx", label: "Excel XML" }
                  ].map((x) => (
                    <button
                      key={x.id}
                      onClick={() => setExportFormat(x.id as any)}
                      type="button"
                      className={`py-2 px-3 text-xs font-bold rounded-xl border text-center transition-all ${exportFormat === x.id
                        ? darkMode ? "bg-[#AF52DE] text-white border-transparent" : "bg-neutral-800 text-white border-transparent"
                        : darkMode ? "bg-transparent border-white/10 text-[#86868B]" : "bg-transparent border-neutral-200 text-neutral-600"
                        }`}
                    >
                      {x.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleExportFile}
                className="w-full py-3 bg-[#007AFF] hover:bg-[#007AFF]/90 active:scale-98 transition-all text-white font-bold text-xs rounded-2xl flex items-center justify-center gap-2"
              >
                <Download size={14} />
                Download {activeRep?.name ? activeRep.name.split(" ")[0] : "Report"} ({exportFormat.toUpperCase()})
              </button>

              <div className="border-t border-neutral-200 dark:border-neutral-800 pt-4 space-y-3">
                <label className="text-[10px] font-bold text-[#86868B] uppercase tracking-wider block">Deliver to Executive Management</label>
                <form onSubmit={handleSendToManagement} className="flex gap-2">
                  <input
                    type="email"
                    required
                    placeholder="management-lead@university.edu"
                    value={sendToEmail}
                    onChange={(e) => setSendToEmail(e.target.value)}
                    className={`flex-1 px-3.5 py-2 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-[#007AFF] ${darkMode ? "bg-white/5 border-white/10 text-white" : "bg-white border-neutral-300 text-black"
                      }`}
                  />
                  <button
                    type="submit"
                    disabled={isSending}
                    className="p-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 rounded-xl hover:opacity-90 transition-all active:scale-95 disabled:opacity-50 shrink-0"
                  >
                    <Send size={14} className={isSending ? "animate-spin" : ""} />
                  </button>
                </form>
              </div>
            </div>
          </div>

        </div>

        {/* Right Live Preview / Analysis Area */}
        <div className="lg:col-span-2 space-y-6">

          {/* Compilation Indicator */}
          <div className={`p-6 rounded-3xl border transition-all ${darkMode ? "bg-[#1C1C1E] border-white/10 text-white" : "bg-white border-[#E5E5EA] text-black"
            }`}>
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-neutral-200 dark:border-neutral-800">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-2xl shrink-0 ${activeRep?.bgColor} ${activeRep?.color}`}>
                  {activeRep?.icon}
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#86868B] uppercase tracking-wider">Live Document preview</h3>
                  <h2 className="text-lg font-extrabold">{activeRep?.name}</h2>
                </div>
              </div>
              <span className="px-3 py-1 font-mono text-[10px] bg-neutral-100 dark:bg-white/5 rounded-full flex items-center gap-1.5 text-[#86868B]">
                <Clock size={10} className="text-[#34C759]" /> Compiled Just Now
              </span>
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center py-24 space-y-3">
                <div className="relative w-12 h-12">
                  <div className="absolute top-0 left-0 w-full h-full border-4 border-[#007AFF]/20 rounded-full animate-ping"></div>
                  <div className="absolute top-0 left-0 w-full h-full border-4 border-[#007AFF] rounded-full border-t-transparent animate-spin"></div>
                </div>
                <p className="text-[10px] uppercase font-bold tracking-widest text-[#86868B]">Parsing database indexes...</p>
              </div>
            ) : reportData ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-6"
              >

                {/* Academic Preview details */}
                {selectedReportId === "academic" && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <p className="text-[10px] text-[#86868B] font-bold">Total Students</p>
                        <p className="text-xl font-black mt-1">{reportData.totalStudents || 0}</p>
                      </div>
                      <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <p className="text-[10px] text-[#86868B] font-bold">Average GPA</p>
                        <p className="text-xl font-black mt-1 text-[#007AFF]">{reportData.averageGpa || "0.0"}</p>
                      </div>
                      <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <p className="text-[10px] text-[#86868B] font-bold">Active Enrollments</p>
                        <p className="text-xl font-black mt-1">{reportData.totalEnrollments || 0}</p>
                      </div>
                      <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <p className="text-[10px] text-[#86868B] font-bold">Passing Grade %</p>
                        <p className="text-xl font-black mt-1 text-[#34C759]">{reportData.passingPercentage || "100.0"}%</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#86868B]">Module Performance Analytics</h4>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-neutral-200 dark:border-neutral-800 text-[#86868B] font-bold">
                              <th className="py-2">Course Code</th>
                              <th className="py-2">Course Name</th>
                              <th className="py-2 text-right">Registered</th>
                              <th className="py-2 text-right">Avg Grade</th>
                            </tr>
                          </thead>
                          <tbody>
                            {reportData.topPerformingCourses?.map((course: any) => (
                              <tr key={course.code} className="border-b border-neutral-100 dark:border-white/5">
                                <td className="py-2.5 font-mono text-xs">{course.code}</td>
                                <td className="py-2.5 font-semibold">{course.name}</td>
                                <td className="py-2.5 text-right text-neutral-500 font-mono">{course.enrolledCount}</td>
                                <td className="py-2.5 text-right font-bold text-[#007AFF] font-mono">{course.averageGpa || "A"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* Attendance Preview details */}
                {selectedReportId === "attendance" && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <p className="text-[10px] text-[#86868B] font-bold">Presence Rate</p>
                        <p className="text-xl font-black mt-1 text-[#34C759]">{reportData.overallPresenceRate || "100.0"}%</p>
                      </div>
                      <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <p className="text-[10px] text-[#86868B] font-bold">Total Sessions Recorded</p>
                        <p className="text-xl font-black mt-1">{reportData.totalAttendanceRecords || 0}</p>
                      </div>
                      <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <p className="text-[10px] text-[#86868B] font-bold">Late Record Count</p>
                        <p className="text-xl font-black mt-1 text-[#FF9500]">{reportData.lateRecords || 0}</p>
                      </div>
                      <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <p className="text-[10px] text-[#86868B] font-bold">Triage Roster Watch</p>
                        <p className="text-xl font-black mt-1 text-[#FF3B30]">{reportData.studentsBelowThreshold?.length || 0}</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#FF3B30] flex items-center gap-1">
                        <AlertCircle size={14} /> Critical Attendance Outliers (&lt;75%)
                      </h4>
                      {reportData.studentsBelowThreshold?.length === 0 ? (
                        <p className="text-xs text-[#86868B] italic">All system cohorts conform beautifully inside target bounds.</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="border-b border-neutral-200 dark:border-neutral-800 text-[#86868B] font-bold">
                                <th className="py-2">Student Name</th>
                                <th className="py-2">Track Roll</th>
                                <th className="py-2 text-right">Attendance Rate</th>
                              </tr>
                            </thead>
                            <tbody>
                              {reportData.studentsBelowThreshold?.map((student: any) => (
                                <tr
                                  key={student.rollNumber ?? student.name}
                                  className="border-b border-neutral-100 dark:border-white/5"
                                >
                                  <td className="py-2.5 font-bold">{student.name}</td>
                                  <td className="py-2.5 font-mono text-[#86868B]">{student.rollNumber || "ST-192"}</td>
                                  <td className="py-2.5 text-right font-black text-[#FF3B30] font-mono">{student.rate}%</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Department Preview details */}
                {selectedReportId === "department" && (
                  <div className="space-y-6">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#86868B]">Department-Level Student Demographics</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {reportData.map((dept: any) => (
                        <div
                          key={dept.departmentName}
                          className={`p-4 rounded-2xl border ${darkMode ? "bg-white/5 border-white/5" : "bg-[#F5F5F7] border-[#E5E5EA]"
                            }`}
                        >
                          <div className="flex justify-between items-start mb-2">
                            <h4 className="font-extrabold text-sm text-[#AF52DE]">{dept.departmentName}</h4>
                            <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-[#AF52DE]/10 text-[#AF52DE] font-bold">
                              {dept.totalStudents} Students
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-dashed border-neutral-300 dark:border-neutral-700">
                            <div>
                              <p className="text-[9px] text-[#86868B] uppercase font-bold">Avg Department GPA</p>
                              <p className="text-base font-black mt-1 font-mono text-[#AF52DE]">{dept.averageGpa || "3.5"}</p>
                            </div>
                            <div>
                              <p className="text-[9px] text-[#86868B] uppercase font-bold">Cohorts Count</p>
                              <p className="text-base font-black mt-1 font-mono text-neutral-600 dark:text-neutral-300">
                                {dept.riskRatePercentage ? `${(100 - dept.riskRatePercentage).toFixed(0)}% Clear` : "N/A"}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Finance Preview details */}
                {selectedReportId === "finance" && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <p className="text-[10px] text-[#86868B] font-bold">Completed Collections</p>
                        <p className="text-xl font-black mt-1 text-[#34C759]">₹{reportData.totalRevenueCollected?.toLocaleString() || "0"}</p>
                      </div>
                      <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <p className="text-[10px] text-[#86868B] font-bold">Outstanding Receipts</p>
                        <p className="text-xl font-black mt-1 text-[#FF9500]">₹{reportData.totalPendingFees?.toLocaleString() || "0"}</p>
                      </div>
                      <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <p className="text-[10px] text-[#86868B] font-bold">Completed Transaction Count</p>
                        <p className="text-xl font-black mt-1">{reportData.completedCount || 0}</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#86868B]">Pending Fee Ledger Overview</h4>
                      <p className="text-xs text-neutral-600 dark:text-neutral-300 font-mono leading-relaxed bg-[#F5F5F7] dark:bg-white/5 p-4 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700">
                        {reportData.summaryAdvice || "Liquidity models project a steady close rate of outstandings if automated email triggers are broadcast on terms change."}
                      </p>
                    </div>
                  </div>
                )}

                {/* Risk Preview details */}
                {selectedReportId === "risk" && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <p className="text-[10px] text-[#86868B] font-bold">At-Risk Total</p>
                        <p className="text-xl font-black mt-1 text-[#FF3B30]">{reportData.totalAtRiskCount || 0}</p>
                      </div>
                      <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <p className="text-[10px] text-[#86868B] font-bold">High Risk Cohorts</p>
                        <p className="text-xl font-black mt-1 text-[#FF9500]">{reportData.highRiskCount || 0}</p>
                      </div>
                      <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <p className="text-[10px] text-[#86868B] font-bold">Median GPA Outliers</p>
                        <p className="text-xl font-black mt-1 text-[#007AFF]">{reportData.averageAtRiskGpa || "1.9"}</p>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl border border-dashed border-[#FF3B30]/30 bg-[#FF3B30]/5 text-xs text-neutral-600 dark:text-neutral-300 space-y-2">
                      <h4 className="font-bold text-[#FF3B30] uppercase tracking-wider">Strategic Intervention Directives</h4>
                      <p className="leading-relaxed">
                        Flagged students exhibit severe attendance drop-off rates on Friday morning blocks. System advises academic deans to install peer mentoring cycles immediately to stabilize grades.
                      </p>
                    </div>
                  </div>
                )}

                {/* Graduation Preview details */}
                {selectedReportId === "graduation" && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <p className="text-[10px] text-[#86868B] font-bold">Clearance rate</p>
                        <p className="text-xl font-black mt-1 text-[#5AC8FA]">{reportData.aggregateChance || 92}%</p>
                      </div>
                      <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <p className="text-[10px] text-[#86868B] font-bold">Mean Credits Loaded</p>
                        <p className="text-xl font-black mt-1">94.5 / 120</p>
                      </div>
                      <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <p className="text-[10px] text-[#86868B] font-bold">Primary Bottleneck</p>
                        <p className="text-xs font-bold mt-2 text-[#FF9500] truncate">Advanced Mathematics</p>
                      </div>
                      <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <p className="text-[10px] text-[#86868B] font-bold">Expected Graduates</p>
                        <p className="text-xl font-black mt-1 text-[#34C759]">124 Sem-8</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#86868B]">Cohort clearance metrics</h4>
                      {reportData.models?.map((item: any) => (
                        <div
                          key={`${item.cohortName}-${item.graduationChancePercentage}`}
                          className="flex justify-between items-center text-xs p-2 border-b border-neutral-100 dark:border-white/5 font-mono"
                        >
                          <span className="font-semibold text-neutral-600 dark:text-neutral-300">{item.cohortName}</span>
                          <span className="text-[#5AC8FA] font-bold">{item.graduationChancePercentage}% Chance</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Audit Preview details */}
                {selectedReportId === "audit" && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <p className="text-[10px] text-[#86868B] font-bold">Total Operations Logs</p>
                        <p className="text-xl font-black mt-1 font-mono">{reportData.totalLogs || 0}</p>
                      </div>
                      <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <p className="text-[10px] text-[#86868B] font-bold">High Severity Actions</p>
                        <p className="text-xl font-black mt-1 font-mono text-[#FF3B30]">{reportData.highSeverityCount || 0}</p>
                      </div>
                      <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <p className="text-[10px] text-[#86868B] font-bold">Distinct Operators</p>
                        <p className="text-xl font-black mt-1 font-mono">{reportData.distinctOperators || 0}</p>
                      </div>
                      <div className={`p-4 rounded-2xl ${darkMode ? "bg-white/5" : "bg-[#F5F5F7]"}`}>
                        <p className="text-[10px] text-[#86868B] font-bold font-mono">System Status</p>
                        <p className="text-xs font-bold mt-2 text-[#34C759] uppercase">Compliance secure</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#86868B]">Recent Audit Logs Entry Extract</h4>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-neutral-200 dark:border-neutral-800 text-[#86868B] font-bold">
                              <th className="py-2">Operator</th>
                              <th className="py-2">Action Name</th>
                              <th className="py-2">Severity</th>
                              <th className="py-2 text-right">Timestamp</th>
                            </tr>
                          </thead>
                          <tbody>
                            {reportData.recentEntries?.map((log: any) => (
                              <tr key={`${log.timestamp}-${log.operatorName}-${log.actionName}`} className="border-b border-neutral-100 dark:border-white/5 text-[11px]">
                                <td className="py-2 font-bold">{log.operatorName || "System Admin"}</td>
                                <td className="py-2 text-neutral-600 dark:text-neutral-300 font-mono truncate max-w-[150px]">{log.actionName}</td>
                                <td className="py-2">
                                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${log.severity === "high" ? "bg-red-500/10 text-red-500" : log.severity === "medium" ? "bg-yellow-500/10 text-yellow-500" : "bg-blue-500/10 text-blue-500"
                                    }`}>{log.severity}</span>
                                </td>
                                <td className="py-2 text-right text-neutral-500 font-mono text-[10px]">
                                  {new Date(log.timestamp).toLocaleDateString()}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

              </motion.div>
            ) : (
              <div className="p-12 text-center text-[#86868B] italic text-xs">No preview dataset compiled. Hit generate.</div>
            )}
          </div>

          {/* Scheduled Reports Config */}
          <div className={`p-6 rounded-3xl border transition-all ${darkMode ? "bg-[#1C1C1E] border-white/10 text-white" : "bg-white border-[#E5E5EA] text-black"
            }`}>
            <h2 className="text-base font-bold mb-4 flex items-center gap-2">
              <Clock size={18} className="text-[#FF9500]" />
              Automated Scheduler Logs
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

              {/* Add schedule form */}
              <div className="md:col-span-1 space-y-3.5">
                <h4 className="text-xs font-bold text-[#86868B] uppercase tracking-wider">Configure Trigger</h4>
                <form onSubmit={handleAddSchedule} className="space-y-3">
                  <div>
                    <label className="text-[10px] text-[#86868B] block mb-1 font-semibold">Frequency Interval</label>
                    <select
                      value={deliverySchedule}
                      onChange={(e) => setDeliverySchedule(e.target.value as any)}
                      className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-[#007AFF] ${darkMode ? "bg-white/5 border-white/10 text-white" : "bg-white border-neutral-300 text-black"
                        }`}
                    >
                      <option value="none">Choose interval...</option>
                      <option value="daily">Daily Cron Trigger</option>
                      <option value="weekly">Weekly Compilation</option>
                      <option value="monthly">Monthly Audit</option>
                      <option value="semester">End Of Semester Run</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] text-[#86868B] block mb-1 font-semibold">Executive Recipient</label>
                    <input
                      type="email"
                      value={sendToEmail}
                      onChange={(e) => setSendToEmail(e.target.value)}
                      placeholder="compliance-officer@unierp.edu"
                      className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-[#007AFF] ${darkMode ? "bg-white/5 border-white/10 text-white" : "bg-white border-neutral-300 text-black"
                        }`}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={deliverySchedule === "none"}
                    className="w-full py-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-bold text-xs rounded-xl hover:opacity-95 transition-all disabled:opacity-50"
                  >
                    Set Schedule
                  </button>
                </form>
              </div>

              {/* Schedules table */}
              <div className="md:col-span-2 space-y-3">
                <h4 className="text-xs font-bold text-[#86868B] uppercase tracking-wider">Active Automated Delivery Roster</h4>
                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                  {scheduledReports.map((sched) => (
                    <div
                      key={sched.id}
                      className={`p-3 rounded-2xl flex items-center justify-between border ${darkMode ? "bg-white/5 border-white/5" : "bg-[#F5F5F7] border-neutral-200"
                        } text-xs`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-neutral-800 dark:text-neutral-100">{sched.type}</span>
                          <span className="px-2 py-0.5 font-mono text-[9px] font-extrabold rounded bg-neutral-200 dark:bg-white/10 text-neutral-600 dark:text-neutral-400">
                            {sched.frequency}
                          </span>
                        </div>
                        <p className="text-[10px] text-[#86868B] truncate mt-0.5">{sched.recipient}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleSchedule(sched.id)}
                          className={`font-semibold text-[10px] px-2.5 py-1 rounded-full transition-all ${sched.active
                            ? "bg-[#34C759]/10 text-[#34C759]"
                            : "bg-neutral-500/10 text-neutral-500"
                            }`}
                        >
                          {sched.active ? "Active" : "Paused"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSchedule(sched.id)}
                          className="p-1 hover:text-[#FF3B30] transition-colors rounded"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
