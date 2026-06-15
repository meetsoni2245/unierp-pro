import React, { useState, useEffect } from "react";
import { 
  GraduationCap, 
  Award, 
  FileCheck, 
  History, 
  Lock, 
  Unlock, 
  Download, 
  Search, 
  AlertTriangle, 
  FileText, 
  CheckCircle2, 
  Ban, 
  DollarSign, 
  AlertCircle,
  Plus, 
  RefreshCw, 
  Sliders, 
  Database, 
  TrendingUp, 
  Sparkles,
  ShieldCheck,
  UserCheck,
  FileMinus
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import api from "../lib/api.ts";
import { useToast } from "../context/ToastContext.tsx";

interface CompletionModuleProps {
  darkMode?: boolean;
  user: {
    id: number;
    email: string;
    role: string;
    fullName: string;
  };
}

export const CompletionModule: React.FC<CompletionModuleProps> = ({
  darkMode = false,
  user
}) => {
  const toast = useToast();
  const [activeTab, setActiveTab3] = useState<"graduation" | "transcripts" | "analytics">(
    user.role === "student" ? "graduation" : "analytics"
  );

  // Core Student States
  const [studentGradRecord, setStudentGradRecord] = useState<any>(null);
  const [studentTranscripts, setStudentTranscripts] = useState<any[]>([]);
  const [latestTransDetails, setLatestTransDetails] = useState<any>(null);
  const [loadingStudentData, setLoadingStudentData] = useState(false);
  const [downloading, setDownloading] = useState(false);

  // Admin/Faculty States
  const [searchQuery, setSearchQuery] = useState("");
  const [studentRoster, setStudentRoster] = useState<any[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [selectedStudentGrad, setSelectedStudentGrad] = useState<any>(null);
  const [selectedStudentTrans, setSelectedStudentTrans] = useState<any[]>([]);
  const [selectedLiveTransDetails, setSelectedLiveTransDetails] = useState<any>(null);
  const [loadingSelectedStudent, setLoadingSelectedStudent] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Admin Analytics States
  const [analytics, setAnalytics] = useState<any>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  // Form states
  const [disciplinaryHoldInput, setDisciplinaryHoldInput] = useState(false);
  const [revokeReason, setRevokeReason] = useState("");
  const [showRevokeModal, setShowRevokeModal] = useState(false);

  useEffect(() => {
    if (user.role === "student") {
      fetchStudentData();
    } else {
      fetchAnalytics();
      fetchRoster();
    }
  }, [user.role]);

  // Fetch Student Dashboard Information
  const fetchStudentData = async () => {
    try {
      setLoadingStudentData(true);
      const [gradRes, transListRes, latestTransRes] = await Promise.all([
        api.get("/graduation/status"),
        api.get("/transcripts/my"),
        api.get("/transcripts/my/latest")
      ]);

      setStudentGradRecord(gradRes.data);
      setStudentTranscripts(transListRes.data);
      setLatestTransDetails(latestTransRes.data.details);
    } catch (err: any) {
      console.error(err);
      toast.error("Failed to fetch personal academic completion records.");
    } finally {
      setLoadingStudentData(false);
    }
  };

  // Fetch Admin Analytics
  const fetchAnalytics = async () => {
    try {
      setLoadingAnalytics(true);
      const res = await api.get("/graduation/analytics");
      setAnalytics(res.data);
    } catch (err: any) {
      console.error(err);
      toast.error("Failed to fetch graduation system analytics.");
    } finally {
      setLoadingAnalytics(false);
    }
  };

  // Fetch Student Roster for Faculty/Admin Selection
  const fetchRoster = async () => {
    try {
      // Fetch matching courses / students list. For simplicity we look up all students
      const res = await api.get("/students");
      setStudentRoster(res.data);
    } catch (err: any) {
      console.error(err);
    }
  };

  // Load Particular Student Folio
  const handleSelectStudent = async (student: any) => {
    try {
      setLoadingSelectedStudent(true);
      setSelectedStudent(student);
      setRevokeReason("");
      
      const [gradRes, transRes] = await Promise.all([
        api.get(`/graduation/student/${student.id}`),
        api.get(`/transcripts/student/${student.id}`)
      ]);

      setSelectedStudentGrad(gradRes.data.statusRecord);
      setSelectedStudentTrans(transRes.data.versions);
      setSelectedLiveTransDetails(transRes.data.liveDetails);
      setDisciplinaryHoldInput(gradRes.data.statusRecord?.hasDisciplinaryHold || false);
    } catch (err: any) {
      console.error(err);
      toast.error(`Failed to fetch records for student ${student.rollNumber}`);
    } finally {
      setLoadingSelectedStudent(false);
    }
  };

  // Trigger Live System Recalculation
  const handleEvaluate = async (studentId: number) => {
    try {
      setActionLoading(true);
      const res = await api.post("/graduation/evaluate", {
        studentId,
        hasDisciplinaryHold: disciplinaryHoldInput
      });

      toast.success(`Completed evaluation check. Eligibility status is: ${res.data.statusRecord.status.toUpperCase()}`);
      
      // Refresh current folio background stats
      if (selectedStudent && selectedStudent.id === studentId) {
        await handleSelectStudent(selectedStudent);
      } else {
        await fetchStudentData();
      }
      fetchAnalytics();
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to trigger evaluation execution.");
    } finally {
      setActionLoading(false);
    }
  };

  // Issue Seal on Transcript Snapshots
  const handleIssueTranscript = async (studentId: number, status: "draft" | "official" = "official") => {
    try {
      setActionLoading(true);
      const res = await api.post("/transcripts/generate", { studentId, status });
      toast.success(res.data.message);
      
      if (selectedStudent && selectedStudent.id === studentId) {
        await handleSelectStudent(selectedStudent);
      } else {
        await fetchStudentData();
      }
      fetchAnalytics();
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || "Snapshot generation aborted.");
    } finally {
      setActionLoading(false);
    }
  };

  // Force Full Version History Re-calculation
  const handleRegenerateTranscript = async (studentId: number) => {
    try {
      setActionLoading(true);
      const res = await api.post("/transcripts/regenerate", { studentId });
      toast.success(res.data.message);
      
      if (selectedStudent && selectedStudent.id === studentId) {
        await handleSelectStudent(selectedStudent);
      }
      fetchAnalytics();
    } catch (err: any) {
      console.error(err);
      toast.error("Regeneration failed.");
    } finally {
      setActionLoading(false);
    }
  };

  // Archive Transcript version
  const handleArchiveTranscript = async (transcriptId: number) => {
    try {
      if (!confirm("Are you sure you want to ARCHIVE this official transcript? This is irreversible and notifies the student.")) return;
      setActionLoading(true);
      const res = await api.post("/transcripts/archive", { transcriptId });
      toast.success(res.data.message);
      
      if (selectedStudent) {
        await handleSelectStudent(selectedStudent);
      } else {
        await fetchStudentData();
      }
      fetchAnalytics();
    } catch (err: any) {
      console.error(err);
      toast.error("Archivable action failed.");
    } finally {
      setActionLoading(false);
    }
  };

  // Confer manual degree
  const handleConferDegree = async (studentId: number) => {
    try {
      if (!confirm("Confirm award & conferment of Degree? Student progress status will be set permanently to GRADUATED.")) return;
      setActionLoading(true);
      const res = await api.post("/graduation/approve", { studentId });
      toast.success(res.data.message);
      
      if (selectedStudent && selectedStudent.id === studentId) {
        await handleSelectStudent(selectedStudent);
      }
      fetchAnalytics();
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || "Degree conferment failed.");
    } finally {
      setActionLoading(false);
    }
  };

  // Revoke manual degree
  const handleRevokeDegree = async () => {
    if (!selectedStudent) return;
    if (!revokeReason.trim()) {
      toast.error("Please enter a factual revocation reason and command notice.");
      return;
    }
    try {
      setActionLoading(true);
      const res = await api.post("/graduation/revoke", {
        studentId: selectedStudent.id,
        reason: revokeReason
      });
      toast.success(res.data.message);
      setShowRevokeModal(false);
      await handleSelectStudent(selectedStudent);
      fetchAnalytics();
    } catch (err: any) {
      console.error(err);
      toast.error("Degree revocation aborted.");
    } finally {
      setActionLoading(false);
    }
  };

  // Stream Official Transcript PDF
  const handleDownloadPDF = async (studentId?: number) => {
    try {
      setDownloading(true);
      const url = studentId ? `/transcripts/download?studentId=${studentId}` : `/transcripts/download`;
      
      // Perform response blob fetch mapping through axios
      const response = await api.get(url, { responseType: "blob" });
      const blob = new Blob([response.data], { type: "application/pdf" });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.setAttribute("download", `official_transcript_${studentId || "my"}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("Sealed transcript PDF exported and saved successfully.");
    } catch (err: any) {
      console.error(err);
      toast.error("Failed to pull and compile digital certificate PDF.");
    } finally {
      setDownloading(false);
    }
  };

  const filteredRoster = studentRoster.filter(s => 
    s.rollNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div id="unierp-completion-module-wrapper" className="space-y-6 w-full max-w-7xl mx-auto px-4 sm:px-6">
      
      {/* Title Header Hero Banner */}
      <div id="completion-header" className={`p-6 rounded-3xl border transition-all ${
        darkMode ? "bg-gradient-to-r from-[#1C1C1E] to-[#2C2C2E] border-white/10" : "bg-white border-[#E5E5EA]"
      } flex flex-col md:flex-row items-start md:items-center justify-between gap-4`}>
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-gradient-to-br from-[#AF52DE] to-[#007AFF] rounded-2xl text-white shadow-lg">
            <GraduationCap size={28} />
          </div>
          <div>
            <span className="text-[10px] font-bold tracking-widest text-[#AF52DE] uppercase block mb-1">Authoritative Academic Completion Layer</span>
            <h1 className="text-2xl font-black tracking-tight leading-none">Transcript System & Graduation Engine</h1>
          </div>
        </div>

        {/* Global Tab Switchers based on role permission matrix */}
        <div className="flex items-center bg-[#F5F5F7] dark:bg-white/5 p-1 rounded-full border border-black/[0.03] dark:border-white/5">
          {user.role === "student" ? (
            <>
              <button
                onClick={() => setActiveTab3("graduation")}
                className={`px-5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "graduation"
                    ? "bg-white dark:bg-neutral-800 text-black dark:text-white shadow-sm"
                    : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                }`}
              >
                Graduation Review
              </button>
              <button
                onClick={() => setActiveTab3("transcripts")}
                className={`px-5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "transcripts"
                    ? "bg-white dark:bg-neutral-800 text-black dark:text-white shadow-sm"
                    : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                }`}
              >
                Official Transcripts
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setActiveTab3("analytics")}
                className={`px-5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "analytics"
                    ? "bg-white dark:bg-neutral-800 text-black dark:text-white shadow-sm"
                    : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                }`}
              >
                Completion Stats & Analytics
              </button>
              <button
                onClick={() => setActiveTab3("graduation")}
                className={`px-5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "graduation"
                    ? "bg-white dark:bg-neutral-800 text-black dark:text-white shadow-sm"
                    : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                }`}
              >
                Registrar Audit Desks & Roster
              </button>
            </>
          )}
        </div>
      </div>

      {/* RENDER STUDENT GRADUATION SUITE */}
      <AnimatePresence mode="wait">
        {activeTab === "graduation" && user.role === "student" && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-6"
          >
            {/* Eligibility Progress Indicator */}
            <div className={`col-span-1 lg:col-span-2 p-6 rounded-3xl border ${
              darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"
            } space-y-6`}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-black tracking-widest text-[#86868B] uppercase">Student Degree Audit matrix</h3>
                  <h2 className="text-lg font-bold">Graduation Clearance Checklist</h2>
                </div>
                {studentGradRecord?.statusRecord?.status && (
                  <span className={`px-4 py-1.5 rounded-full text-xs font-extrabold uppercase ${
                    studentGradRecord.statusRecord.status === "graduated"
                      ? "bg-[#34C759]/20 text-[#34C759] border border-[#34C759]/30"
                      : studentGradRecord.statusRecord.status === "eligible"
                        ? "bg-[#007AFF]/20 text-[#007AFF] border border-[#007AFF]/30"
                        : studentGradRecord.statusRecord.status === "on_hold"
                          ? "bg-[#FF9500]/20 text-[#FF9500] border border-[#FF9500]/30"
                          : "bg-[#FF3B30]/20 text-[#FF3B30] border border-[#FF3B30]/30"
                  }`}>
                    {studentGradRecord.statusRecord.status.replace("_", " ")}
                  </span>
                )}
              </div>

              {/* Progress bar card */}
              <div className="p-5 rounded-2xl bg-[#F5F5F7] dark:bg-white/5 space-y-3">
                <div className="flex justify-between items-center text-xs font-bold">
                  <span>Credit Completion Ratio</span>
                  <span className="text-[#AF52DE]">
                    {studentGradRecord?.statusRecord?.earnedCredits || 0} / 20 Credits (Minimum Required)
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-[#007AFF] to-[#AF52DE] rounded-full transition-all duration-1000"
                    style={{ width: `${Math.min(100, ((studentGradRecord?.statusRecord?.earnedCredits || 0) / 20) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Grid of exact rules */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Rule CGPA */}
                <div className={`p-4 rounded-2xl border flex items-center justify-between ${
                  studentGradRecord?.requirements?.cgpaCleared
                    ? "bg-[#34C759]/5 border-[#34C759]/20"
                    : "bg-[#FF3B30]/5 border-[#FF3B30]/20"
                }`}>
                  <div className="flex items-center gap-3">
                    <TrendingUp className={studentGradRecord?.requirements?.cgpaCleared ? "text-[#34C759]" : "text-[#FF3B30]"} size={22} />
                    <div>
                      <h4 className="text-xs font-bold">Cumulative CGPA Check</h4>
                      <p className="text-[10px] text-[#86868B]">Min CGPA 2.0 needed. Current: {studentGradRecord?.requirements?.currentCgpa?.toFixed(2) || "0.00"}</p>
                    </div>
                  </div>
                  {studentGradRecord?.requirements?.cgpaCleared ? (
                    <CheckCircle2 size={18} className="text-[#34C759]" />
                  ) : (
                    <Ban size={18} className="text-[#FF3B30]" />
                  )}
                </div>

                {/* Rule Credits */}
                <div className={`p-4 rounded-2xl border flex items-center justify-between ${
                  studentGradRecord?.requirements?.creditsCleared
                    ? "bg-[#34C759]/5 border-[#34C759]/20"
                    : "bg-[#FF3B30]/5 border-[#FF3B30]/20"
                }`}>
                  <div className="flex items-center gap-3">
                    <Award className={studentGradRecord?.requirements?.creditsCleared ? "text-[#34C759]" : "text-[#FF3B30]"} size={22} />
                    <div>
                      <h4 className="text-xs font-bold">Credit Registry Threshold</h4>
                      <p className="text-[10px] text-[#86868B]">Min 20 credits. Earned: {studentGradRecord?.requirements?.currentCredits || 0}</p>
                    </div>
                  </div>
                  {studentGradRecord?.requirements?.creditsCleared ? (
                    <CheckCircle2 size={18} className="text-[#34C759]" />
                  ) : (
                    <Ban size={18} className="text-[#FF3B30]" />
                  )}
                </div>

                {/* Core Courses Check */}
                <div className={`p-4 rounded-2xl border flex items-center justify-between ${
                  !studentGradRecord?.requirements?.failedCoursesBlock
                    ? "bg-[#34C759]/5 border-[#34C759]/20"
                    : "bg-[#FF3B30]/5 border-[#FF3B30]/20"
                }`}>
                  <div className="flex items-center gap-3">
                    <FileText className={!studentGradRecord?.requirements?.failedCoursesBlock ? "text-[#34C759]" : "text-[#FF3B30]"} size={22} />
                    <div>
                      <h4 className="text-xs font-bold">No Failures / Backlogs</h4>
                      <p className="text-[10px] text-[#86868B]">{studentGradRecord?.requirements?.failedCoursesBlock ? "Failed Core Courses Present" : "Clear Core Course Audit"}</p>
                    </div>
                  </div>
                  {!studentGradRecord?.requirements?.failedCoursesBlock ? (
                    <CheckCircle2 size={18} className="text-[#34C759]" />
                  ) : (
                    <Ban size={18} className="text-[#FF3B30]" />
                  )}
                </div>

                {/* financial hold check */}
                <div className={`p-4 rounded-2xl border flex items-center justify-between ${
                  !studentGradRecord?.requirements?.financialBlock
                    ? "bg-[#34C759]/5 border-[#34C759]/20"
                    : "bg-[#FF9500]/10 border-[#FF9500]/30"
                }`}>
                  <div className="flex items-center gap-3">
                    <DollarSign className={!studentGradRecord?.requirements?.financialBlock ? "text-[#34C759]" : "text-[#FF9500]"} size={22} />
                    <div>
                      <h4 className="text-xs font-bold">Financial Clearance (Dues)</h4>
                      <p className="text-[10px] text-[#86868B]">
                        {studentGradRecord?.requirements?.financialBlock 
                          ? `Outstanding Dues: $${studentGradRecord.outstandingDues || 0}` 
                          : "Accounts cleared. Zero Dues."
                        }
                      </p>
                    </div>
                  </div>
                  {!studentGradRecord?.requirements?.financialBlock ? (
                    <CheckCircle2 size={18} className="text-[#34C759]" />
                  ) : (
                    <AlertTriangle size={18} className="text-[#FF9500]" />
                  )}
                </div>

                {/* disciplinary hold check */}
                <div className={`p-4 rounded-2xl border flex items-center justify-between ${
                  !studentGradRecord?.requirements?.disciplinaryBlock
                    ? "bg-[#34C759]/5 border-[#34C759]/20"
                    : "bg-[#FF3B30]/5 border-[#FF3B30]/20"
                }`}>
                  <div className="flex items-center gap-3">
                    <ShieldCheck className={!studentGradRecord?.requirements?.disciplinaryBlock ? "text-[#34C759]" : "text-[#FF3B30]"} size={22} />
                    <div>
                      <h4 className="text-xs font-bold">Disciplinary Standing Clear</h4>
                      <p className="text-[10px] text-[#86868B]">{studentGradRecord?.requirements?.disciplinaryBlock ? "Disciplinary Hold Active!" : "Good Character Standing"}</p>
                    </div>
                  </div>
                  {!studentGradRecord?.requirements?.disciplinaryBlock ? (
                    <CheckCircle2 size={18} className="text-[#34C759]" />
                  ) : (
                    <AlertCircle size={18} className="text-[#FF3B30]" />
                  )}
                </div>

                {/* Pending supplementaries check */}
                <div className={`p-4 rounded-2xl border flex items-center justify-between ${
                  !studentGradRecord?.requirements?.pendingSupplementariesBlock
                    ? "bg-[#34C759]/5 border-[#34C759]/20"
                    : "bg-[#FF3B30]/5 border-[#FF3B30]/20"
                }`}>
                  <div className="flex items-center gap-3">
                    <RefreshCw className={!studentGradRecord?.requirements?.pendingSupplementariesBlock ? "text-[#34C759]" : "text-[#FF3B30]"} size={22} />
                    <div>
                      <h4 className="text-xs font-bold">Supplementary Exam Audit</h4>
                      <p className="text-[10px] text-[#86868B]">{studentGradRecord?.requirements?.pendingSupplementariesBlock ? "Pending Supplementary Registrations" : "No pending supplementary examinations"}</p>
                    </div>
                  </div>
                  {!studentGradRecord?.requirements?.pendingSupplementariesBlock ? (
                    <CheckCircle2 size={18} className="text-[#34C759]" />
                  ) : (
                    <Ban size={18} className="text-[#FF3B30]" />
                  )}
                </div>

              </div>

              {/* Summary Note */}
              {studentGradRecord?.statusRecord?.status === "graduated" && (
                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 text-xs font-semibold leading-relaxed">
                  🏆 Conferred Degree Cleared! Your formal degree has been approved by the registrar's desk. You are now officially graduated.
                </div>
              )}
            </div>

            {/* Side summary panel */}
            <div className={`col-span-1 p-6 rounded-3xl border ${
              darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"
            } space-y-6`}>
              <h3 className="text-sm font-bold tracking-tight">Academic Completion standing</h3>
              
              <div className="space-y-4">
                <div className="flex justify-between items-center py-2 border-b border-black/[0.03] dark:border-white/5">
                  <span className="text-xs text-[#86868B]">Cumulative GPA</span>
                  <span className="text-sm font-extrabold text-[#007AFF]">{studentGradRecord?.statusRecord?.cgpa?.toFixed(2) || "0.00"}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-black/[0.03] dark:border-white/5">
                  <span className="text-xs text-[#86868B]">Completed Semesters</span>
                  <span className="text-sm font-bold">{studentGradRecord?.statusRecord?.completedSemesters || 0}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-black/[0.03] dark:border-white/5">
                  <span className="text-xs text-[#86868B]">Award Eligibility</span>
                  <span className="text-xs font-bold">
                    {studentGradRecord?.statusRecord?.status === "eligible" || studentGradRecord?.statusRecord?.status === "graduated" ? (
                      <span className="text-[#34C759]">Ready for Degrees</span>
                    ) : (
                      <span className="text-[#FF3B30]">Academic/Financial Holds Active</span>
                    )}
                  </span>
                </div>
              </div>

              <div className="pt-4 text-center">
                <button
                  disabled={downloading}
                  onClick={() => handleDownloadPDF()}
                  className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#007AFF] text-white text-xs font-bold shadow-md hover:bg-[#007AFF]/90 transition-all cursor-pointer disabled:opacity-50"
                >
                  <Download size={16} />
                  {downloading ? "Compiling PDF..." : "Download Official sealed Transcript"}
                </button>
                <span className="text-[9px] text-[#86868B] block mt-2">Includes authenticated cryptographic hash & security QR block.</span>
              </div>
            </div>
          </motion.div>
        )}

        {/* STUDENT OFFICAL TRANSCRIPTS VIEW */}
        {activeTab === "transcripts" && user.role === "student" && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6"
          >
            {/* Left lists of versions */}
            <div className={`col-span-1 p-6 rounded-3xl border ${
              darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"
            } space-y-4`}>
              <h2 className="text-lg font-bold flex items-center gap-2">
                <History className="text-[#007AFF]" size={20} />
                Sealed Transcript Ledger
              </h2>
              <p className="text-xs text-[#86868B]">Historical snapshots sealed at specific points of registration and exam results. Drafts are temporary fallbacks; official versions cannot be modified.</p>
              
              <div className="space-y-2">
                {studentTranscripts.length === 0 ? (
                  <div className="text-center py-8 text-xs text-[#86868B] border border-dashed border-black/10 dark:border-white/5 rounded-2xl">
                    No frozen transcript snapshots found.
                  </div>
                ) : (
                  studentTranscripts.map((t) => (
                    <div 
                      key={t.id} 
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex justify-between items-center ${
                        darkMode 
                          ? "bg-white/5 border-white/5 hover:bg-white/10" 
                          : "bg-[#F5F5F7] border-[#E5E5EA] hover:bg-neutral-100"
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-extrabold text-[#007AFF]">Version {t.version}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[8.5px] font-extrabold uppercase ${
                            t.status === "official"
                              ? "bg-emerald-500/20 text-[#34C759]"
                              : t.status === "superseded"
                                ? "bg-amber-500/20 text-amber-500"
                                : "bg-blue-500/20 text-blue-500"
                          }`}>
                            {t.status}
                          </span>
                        </div>
                        <p className="text-[10px] text-[#86868B] mt-0.5">Sealed: {new Date(t.generatedAt).toLocaleDateString()}</p>
                      </div>
                      <button
                        onClick={() => handleDownloadPDF()}
                        className="p-1.5 rounded-full hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                      >
                        <Download size={14} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Right: Live Coursework Transcript Ledger details preview */}
            <div className={`col-span-1 md:col-span-2 p-6 rounded-3xl border ${
              darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"
            } space-y-6`}>
              <div className="flex justify-between items-center border-b border-black/[0.03] dark:border-white/5 pb-4">
                <div>
                  <h3 className="text-xs font-black tracking-widest text-[#86868B] uppercase">University Authorized Student Folio</h3>
                  <h2 className="text-lg font-bold">Academic Transcript coursework Matrix</h2>
                </div>
              </div>

              {/* Coursework loop */}
              {latestTransDetails && latestTransDetails.semesters ? (
                Object.keys(latestTransDetails.semesters).map((semIndex) => {
                  const semester = latestTransDetails.semesters[semIndex];
                  return (
                    <div key={semIndex} className="space-y-3 bg-[#F5F5F7] dark:bg-white/5 p-4 rounded-2xl">
                      <div className="flex justify-between items-center pb-2 border-b border-black/[0.05] dark:border-white/5">
                        <span className="text-xs font-black text-[#AF52DE]">SEMESTER {semIndex}</span>
                        <div className="flex gap-4 text-[10px] font-bold text-[#86868B]">
                          <span>Credits Registered: {semester.totalCredits}</span>
                          <span>Earned: {semester.earnedCredits}</span>
                          <span className="text-[#007AFF]">SGPA: {semester.sgpa?.toFixed(2) || "N/A"}</span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {semester.courses && semester.courses.length > 0 ? (
                          semester.courses.map((course: any, idx: number) => (
                            <div key={idx} className="flex justify-between items-center text-xs">
                              <div className="flex flex-col">
                                <span className="font-semibold">{course.courseName}</span>
                                <span className="text-[10px] text-[#86868B]">{course.courseCode}</span>
                              </div>
                              <div className="flex gap-6 font-bold">
                                <span>{course.credits} Cr</span>
                                <span className="text-[#AF52DE] w-6 text-right">{course.grade || "W"}</span>
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="text-[10px] text-[#86868B] italic">No courses captured for this semester index.</p>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-12 text-xs text-[#86868B] border border-dashed border-black/10 dark:border-white/5 rounded-2xl">
                  No active coursework semester logs recorded on file.
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* ADMIN ANALYTICS DASHBOARD VIEW */}
        {activeTab === "analytics" && user.role !== "student" && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-6"
          >
            {/* Statistical Counter Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              
              {/* Card Total Evaluated */}
              <div className={`p-5 rounded-3xl border ${darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"} space-y-2`}>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-[#86868B] font-bold">Evaluated Students</span>
                  <Sliders className="text-blue-500" size={18} />
                </div>
                <div className="text-2xl font-black">{analytics?.summary?.totalEvaluated || 0}</div>
                <div className="text-[9px] text-gray-500">Graduation reviews ran</div>
              </div>

              {/* Card Eligible */}
              <div className={`p-5 rounded-3xl border ${darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"} space-y-2`}>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-[#86868B] font-bold">Pending Clearance</span>
                  <Award className="text-indigo-500" size={18} />
                </div>
                <div className="text-2xl font-black text-indigo-500">{analytics?.summary?.totalEligible || 0}</div>
                <div className="text-[9px] text-gray-500">Academically clear for conferment</div>
              </div>

              {/* Card On Hold */}
              <div className={`p-5 rounded-3xl border ${darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"} space-y-2`}>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-[#86868B] font-bold">Financial/Disciplinary holds</span>
                  <Ban className="text-amber-500" size={18} />
                </div>
                <div className="text-2xl font-black text-amber-500">{analytics?.summary?.totalOnHold || 0}</div>
                <div className="text-[9px] text-gray-500">Needs administrative release</div>
              </div>

              {/* Card Conferred */}
              <div className={`p-5 rounded-3xl border ${darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"} space-y-2`}>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-[#86868B] font-bold">Conferred Degrees</span>
                  <CheckCircle2 className="text-[#34C759]" size={18} />
                </div>
                <div className="text-2xl font-black text-[#34C759]">{analytics?.summary?.totalGraduated || 0}</div>
                <div className="text-[9px] text-[#86868B]">Official graduates fully archived</div>
              </div>

            </div>

            {/* At-Risk Roster Table Panel */}
            <div className={`p-6 rounded-3xl border ${
              darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"
            } space-y-4`}>
              <div>
                <h3 className="text-xs font-black tracking-widest text-red-500 uppercase flex items-center gap-1.5">
                  <AlertCircle size={14} />
                  Critical Registrar Warning lists
                </h3>
                <h2 className="text-lg font-bold">At-Risk Student Completion Roster</h2>
                <p className="text-xs text-[#86868B] mt-1">Students who have completed 2 or more semesters but are currently flagged as NOT ELIGIBLE due to low GPA, fail marks, or financial holds.</p>
              </div>

              <div id="at-risk-table-scroller" className="overflow-x-auto w-full">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-black/[0.05] dark:border-white/5 text-[#86868B] uppercase font-semibold">
                      <th className="py-3 px-4">Student Roll</th>
                      <th className="py-3 px-4">Contact</th>
                      <th className="py-3 px-4 text-center">CGPA</th>
                      <th className="py-3 px-4 text-center">Credits</th>
                      <th className="py-3 px-4 text-center">Backlogs</th>
                      <th className="py-3 px-4 text-center">Financial Hold</th>
                      <th className="py-3 px-4 text-center">Disciplinary Hold</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics?.atRiskRoster && analytics.atRiskRoster.length > 0 ? (
                      analytics.atRiskRoster.map((item: any, id: number) => (
                        <tr key={id} className="border-b border-black/[0.03] dark:border-white/[0.03]">
                          <td className="py-3 px-4 font-bold">{item.fullName} <span className="text-[10px] text-[#86868B] block mt-0.5">{item.rollNumber}</span></td>
                          <td className="py-3 px-4 text-[#86868B]">{item.email}</td>
                          <td className={`py-3 px-4 text-center font-bold ${item.cgpa >= 2.0 ? "text-[#34C759]" : "text-[#FF3B30]"}`}>{item.cgpa?.toFixed(2) || "0.00"}</td>
                          <td className="py-3 px-4 text-center font-medium">{item.earnedCredits} Cr</td>
                          <td className="py-3 px-4 text-center font-semibold">
                            {item.hasFailedCoreCourses ? (
                              <span className="text-[#FF3B30] bg-[#FF3B30]/10 px-2.5 py-0.5 rounded-full text-[10px]">FAILED COURSES</span>
                            ) : (
                              <span className="text-[#34C759] font-bold">CLEAR</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {item.hasFinancialHold ? (
                              <span className="text-amber-500 font-extrabold text-[13px]">● ON HOLD</span>
                            ) : (
                              <span className="text-[#34C759]">Cleared</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {item.hasDisciplinaryHold ? (
                              <span className="text-red-500 font-extrabold text-[13px]">● BLOCKED</span>
                            ) : (
                              <span className="text-[#34C759]">Cleared</span>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-[#86868B] italic">No immediate at-risk students registered currently. Clear records!</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* REGISTRAR AUDIT DESK AND STUDENT ROSTER (FACULTY & ADMINS) */}
        {activeTab === "graduation" && user.role !== "student" && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-6"
          >
            {/* Left sidebar: student selector */}
            <div className={`col-span-1 p-6 rounded-3xl border h-[620px] flex flex-col ${
              darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"
            } space-y-4`}>
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Search className="text-[#007AFF]" size={20} />
                Student Lookup
              </h2>
              
              {/* Search text inputs */}
              <div className="relative">
                <input
                  type="text"
                  placeholder="Filter by roll or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full py-2.5 pl-9 pr-4 rounded-xl text-xs font-bold border transition-all ${
                    darkMode 
                      ? "bg-white/5 border-white/10 text-white focus:border-[#AF52DE]" 
                      : "bg-[#F5F5F7] border-[#E5E5EA] text-black focus:border-[#AF52DE]"
                  }`}
                />
                <Search className="absolute left-3 top-3 text-[#86868B]" size={14} />
              </div>

              {/* roster index lists */}
              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {filteredRoster.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => handleSelectStudent(s)}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      selectedStudent?.id === s.id
                        ? "bg-[#AF52DE]/10 border-[#AF52DE] text-[#AF52DE]"
                        : darkMode
                          ? "bg-white/5 border-white/5 hover:bg-white/10"
                          : "bg-[#F5F5F7] border-[#E5E5EA] hover:bg-neutral-100"
                    }`}
                  >
                    <span className="text-xs font-black block">{s.rollNumber}</span>
                    <span className="text-[10px] text-[#86868B] block truncate">{s.email}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Desk: detailed student folio controls */}
            <div className="col-span-1 lg:col-span-2 h-[620px] overflow-y-auto space-y-6">
              {loadingSelectedStudent ? (
                <div id="selected-student-loading" className={`p-12 rounded-3xl border h-full flex flex-col items-center justify-center text-center ${
                  darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"
                }`}>
                  <RefreshCw className="animate-spin text-[#AF52DE] mb-4" size={32} />
                  <p className="text-xs text-[#86868B]">Parsing database audit matrices...</p>
                </div>
              ) : selectedStudent ? (
                <div className="space-y-6">

                  {/* Top student card overview */}
                  <div className={`p-6 rounded-3xl border ${
                    darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"
                  } flex justify-between items-start`}>
                    <div>
                      <span className="text-[9px] font-black tracking-widest text-[#AF52DE] uppercase block mb-1">Active Registrar Audit Folio</span>
                      <h2 className="text-xl font-bold">{selectedStudent.email}</h2>
                      <p className="text-xs text-[#86868B] mt-0.5">Roll Number Reference: <span className="font-bold text-black dark:text-white">{selectedStudent.rollNumber}</span></p>
                    </div>

                    <span className={`px-4 py-1.5 rounded-full text-xs font-extrabold uppercase ${
                      selectedStudentGrad?.status === "graduated"
                        ? "bg-[#34C759]/20 text-[#34C759] border border-[#34C759]/30"
                        : selectedStudentGrad?.status === "eligible"
                          ? "bg-blue-500/20 text-[#007AFF] border border-blue-500/30"
                          : selectedStudentGrad?.status === "on_hold"
                            ? "bg-[#FF9500]/20 text-[#FF9500] border border-[#FF9500]/30"
                            : "bg-red-500/20 text-[#FF3B30] border border-red-500/30"
                    }`}>
                      {selectedStudentGrad?.status?.replace("_", " ") || "No Status evaluated"}
                    </span>
                  </div>

                  {/* Eligibility parameters checkers cards */}
                  <div className={`p-6 rounded-3xl border ${
                    darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"
                  } space-y-4`}>
                    <h3 className="text-sm font-bold">Graduation Criteria & Status Checks</h3>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      
                      <div className="p-3.5 bg-black/[0.02] dark:bg-white/5 rounded-xl border border-black/[0.05] dark:border-white/5 flex items-center justify-between">
                        <div>
                          <p className="text-[10px] text-[#86868B] font-bold uppercase">CGPA Metric</p>
                          <p className="text-sm font-bold text-black dark:text-white">{(selectedStudentGrad?.cgpa || 0.00).toFixed(2)}</p>
                        </div>
                        {selectedStudentGrad?.cgpa >= 2.0 ? (
                          <span className="text-[#34C759] text-[10px] bg-[#34C759]/10 px-2 py-0.5 rounded font-extrabold">PASS</span>
                        ) : (
                          <span className="text-[#FF3B30] text-[10px] bg-[#FF3B30]/10 px-2 py-0.5 rounded font-extrabold">FAIL</span>
                        )}
                      </div>

                      <div className="p-3.5 bg-black/[0.02] dark:bg-white/5 rounded-xl border border-black/[0.05] dark:border-white/5 flex items-center justify-between">
                        <div>
                          <p className="text-[10px] text-[#86868B] font-bold uppercase">Earned Credits</p>
                          <p className="text-sm font-bold text-black dark:text-white">{selectedStudentGrad?.earnedCredits || 0} Credits</p>
                        </div>
                        {selectedStudentGrad?.earnedCredits >= 20 ? (
                          <span className="text-[#34C759] text-[10px] bg-[#34C759]/10 px-2 py-0.5 rounded font-extrabold">MET</span>
                        ) : (
                          <span className="text-[#FF3B30] text-[10px] bg-[#FF3B30]/10 px-2 py-0.5 rounded font-extrabold">MIN 20 REQ</span>
                        )}
                      </div>

                      <div className="p-3.5 bg-black/[0.02] dark:bg-white/5 rounded-xl border border-black/[0.05] dark:border-white/5 flex items-center justify-between">
                        <div>
                          <p className="text-[10px] text-[#86868B] font-bold uppercase">Core Failures Check</p>
                          <p className="text-[11px] font-semibold text-black dark:text-white">
                            {selectedStudentGrad?.hasFailedCoreCourses ? "Core Course failures flag active" : "Passed all Core Courses"}
                          </p>
                        </div>
                        {!selectedStudentGrad?.hasFailedCoreCourses ? (
                          <ShieldCheck className="text-[#34C759]" size={18} />
                        ) : (
                          <AlertCircle className="text-[#FF3B30]" size={18} />
                        )}
                      </div>

                      <div className="p-3.5 bg-black/[0.02] dark:bg-white/5 rounded-xl border border-black/[0.05] dark:border-white/5 flex items-center justify-between">
                        <div>
                          <p className="text-[10px] text-[#86868B] font-bold uppercase">Financial Holds (Txns)</p>
                          <p className="text-[11px] font-semibold text-black dark:text-white">
                            {selectedStudentGrad?.hasFinancialHold ? "Outstanding Account Balance!" : "Account Paid & Cleared"}
                          </p>
                        </div>
                        {!selectedStudentGrad?.hasFinancialHold ? (
                          <ShieldCheck className="text-[#34C759]" size={18} />
                        ) : (
                          <AlertTriangle className="text-amber-500" size={18} />
                        )}
                      </div>

                    </div>
                  </div>

                  {/* Execution Desk Controls */}
                  <div className={`p-6 rounded-3xl border ${
                    darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"
                  } space-y-4`}>
                    <h3 className="text-sm font-bold flex items-center gap-1.5">
                      <Sliders size={18} className="text-[#AF52DE]" />
                      Administrative Control Room
                    </h3>

                    {/* Disciplinary hold toggle checkbox */}
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-black/[0.02] dark:bg-white/5">
                      <input
                        type="checkbox"
                        id="discHoldCheck"
                        checked={disciplinaryHoldInput}
                        onChange={(e) => setDisciplinaryHoldInput(e.target.checked)}
                        className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                      />
                      <label htmlFor="discHoldCheck" className="text-xs font-semibold cursor-pointer">
                        Impose Disciplinary Hold on Evaluation Check
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      
                      <button
                        disabled={actionLoading}
                        onClick={() => handleEvaluate(selectedStudent.id)}
                        className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#F5F5F7] hover:bg-neutral-200 dark:bg-white/10 dark:hover:bg-white/15 text-xs font-bold leading-none cursor-pointer transition-colors"
                      >
                        <RefreshCw size={14} className={actionLoading ? "animate-spin" : ""} />
                        Run Eligibility Evaluation Check
                      </button>

                      <button
                        disabled={actionLoading}
                        onClick={() => handleIssueTranscript(selectedStudent.id, "official")}
                        className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#007AFF] text-white text-xs font-bold leading-none cursor-pointer hover:bg-[#007AFF]/90 transition-colors"
                      >
                        <FileCheck size={14} />
                        Issue Sealed Transcript Snapshot
                      </button>

                      {user.role === "admin" && (
                        <>
                          <button
                            disabled={actionLoading || selectedStudentGrad?.status === "graduated"}
                            onClick={() => handleConferDegree(selectedStudent.id)}
                            className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-500 text-white text-xs font-bold leading-none cursor-pointer hover:bg-emerald-600 transition-colors disabled:opacity-40"
                          >
                            <UserCheck size={14} />
                            Confer Degree (Approve Graduation)
                          </button>

                          <button
                            disabled={actionLoading || selectedStudentGrad?.status !== "graduated"}
                            onClick={() => setShowRevokeModal(true)}
                            className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-red-500 text-white text-xs font-bold leading-none cursor-pointer hover:bg-red-600 transition-colors disabled:opacity-40"
                          >
                            <FileMinus size={14} />
                            Revoke Conferred Degree
                          </button>
                        </>
                      )}

                    </div>
                  </div>

                  {/* Transcript snapshot listing for student */}
                  <div className={`p-6 rounded-3xl border ${
                    darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"
                  } space-y-4`}>
                    <h3 className="text-sm font-bold flex items-center gap-2">
                      <History size={18} className="text-[#007AFF]" />
                      Sealed Snapshots Ledger History ({selectedStudentTrans.length})
                    </h3>

                    <div className="space-y-2">
                      {selectedStudentTrans.length === 0 ? (
                        <p className="text-xs text-[#86868B] italic">No archived snapshots recorded for this student. Use control desk above to generate first snapshot.</p>
                      ) : (
                        selectedStudentTrans.map((t) => (
                          <div 
                            key={t.id} 
                            className="p-3 bg-neutral-50 dark:bg-white/5 border border-black/[0.05] dark:border-white/5 rounded-xl flex items-center justify-between text-xs"
                          >
                            <div>
                              <span className="font-extrabold text-[#007AFF]">Version {t.version}</span>
                              <span className="text-[10px] font-bold text-[#86868B] ml-2">({t.status.toUpperCase()})</span>
                              <span className="text-[10px] text-[#86868B] block mt-0.5">Generated At: {new Date(t.generatedAt).toLocaleString()}</span>
                            </div>

                            <div className="flex gap-2">
                              <button
                                onClick={() => handleDownloadPDF(selectedStudent.id)}
                                className="p-1 rounded bg-[#007AFF]/10 text-[#007AFF] hover:bg-[#007AFF]/20 transition-colors"
                                title="Download PDF"
                              >
                                <Download size={14} />
                              </button>
                              {t.status !== "archived" && user.role === "admin" && (
                                <button
                                  onClick={() => handleArchiveTranscript(t.id)}
                                  className="p-1 rounded bg-red-500/15 text-red-500 hover:bg-red-500/20 transition-colors"
                                  title="Archive / Seal"
                                >
                                  <Ban size={14} />
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                </div>
              ) : (
                <div id="no-student-selected" className={`p-12 rounded-3xl border h-full flex flex-col items-center justify-center text-center ${
                  darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-[#E5E5EA]"
                }`}>
                  <Search className="text-[#86868B] mb-4 animate-pulse" size={36} />
                  <h3 className="text-sm font-bold">No active student selected</h3>
                  <p className="text-xs text-[#86868B] max-w-sm mt-1">Please select an active student roll profile on the left lookup index side column to manage clearance desk audits.</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Manual Revoke Reason Modal dialog */}
      {showRevokeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs px-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={`w-full max-w-md p-6 rounded-3xl border ${
              darkMode ? "bg-[#1C1C1E] border-white/10 text-white" : "bg-white border-[#E5E5EA] text-black"
            } space-y-4`}
          >
            <div>
              <h3 className="text-lg font-black tracking-tight text-red-500 flex items-center gap-1.5">
                <AlertCircle />
                Confirm Degree Revocation
              </h3>
              <p className="text-xs text-[#86868B] mt-1">This will permanently revoke the student's conferred degree status. Please enter the formal disciplinary or administrative code justification.</p>
            </div>

            <textarea
              placeholder="Reason for revoking degree (e.g., Plagiarism discovery, grade forgery, disciplinary breach)..."
              value={revokeReason}
              onChange={(e) => setRevokeReason(e.target.value)}
              className={`w-full p-3 rounded-xl border text-xs font-semibold h-24 transition-all focus:border-red-500 ${
                darkMode ? "bg-white/5 border-white/10 text-white" : "bg-[#F5F5F7] border-[#E5E5EA] text-black"
              }`}
            />

            <div className="flex gap-3 justify-end pt-2">
              <button
                onClick={() => setShowRevokeModal(false)}
                className="px-4 py-2 rounded-xl bg-neutral-200 dark:bg-neutral-800 text-xs font-bold leading-none cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleRevokeDegree}
                className="px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-bold leading-none cursor-pointer"
              >
                Revoke Permanently
              </button>
            </div>
          </motion.div>
        </div>
      )}

    </div>
  );
};
