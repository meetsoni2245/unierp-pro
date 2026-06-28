import React, { useState, useEffect, useCallback } from "react";
import {
  Calendar,
  Search,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Award,
  BookOpen,
  ArrowRight,
  Layout,
  QrCode,
  User,
  PlusCircle,
  RefreshCw,
  FileCheck,
  Building,
  Sliders,
  ChevronRight
} from "lucide-react";
import api from "../lib/api.ts";
import { cn } from "../lib/utils.ts";

interface ExaminationEngineProps {
  user: {
    id: number;
    fullName: string;
    role: string;
    email: string;
  };
  darkMode: boolean;
  showNotify: (message: string, type: "success" | "error" | "warning" | "info") => void;
}

export default function ExaminationEngine({ user, darkMode, showNotify }: ExaminationEngineProps) {
  // General State
  const [loading, setLoading] = useState(true);
  const [scheduleData, setScheduleData] = useState<any[]>([]);
  const [studentStatus, setStudentStatus] = useState<any>(null);
  const [adminRoster, setAdminRoster] = useState<any>(null);
  const [selectedExamForMarks, setSelectedExamForMarks] = useState<any | null>(null);
  const [activeSession, setActiveSession] = useState<any>(null);

  // Seating Adjustment state
  const [editingSeating, setEditingSeating] = useState<any | null>(null);
  const [seatingForm, setSeatingForm] = useState({
    hallName: "",
    rowNumber: "",
    columnNumber: "",
    deskCode: "",
    invigilatorName: ""
  });

  // Sub Tab Navigation
  // Students: "schedule" | "admit_card" | "seating" | "results"
  // Faculty/Admin: "admin_schedule" | "seating_chart" | "gradings" | "configure"
  const [activeSubTab, setActiveSubTab] = useState<string>(
    user.role === "student" ? "schedule" : "admin_schedule"
  );

  // Search Filters
  const [searchText, setSearchText] = useState("");
  const [studentSearch, setStudentSearch] = useState("");

  // Create Exam Form
  const [coursesList, setCoursesList] = useState<any[]>([]);
  const [creationForm, setCreationForm] = useState({
    courseId: "",
    name: "Final Term Theory Examination",
    examType: "final",
    examDate: "",
    startTime: "09:00",
    endTime: "12:00",
    roomNumber: "Multi-Purpose Auditorium",
    totalMarks: "100",
    passingMarks: "40"
  });
  const [submittingExam, setSubmittingExam] = useState(false);

  // Submit Result Scores state
  const [marksSubmission, setMarksSubmission] = useState<{
    obtainedMarks: string;
    attendanceStatus: "present" | "absent" | "malpractice";
  }>({
    obtainedMarks: "",
    attendanceStatus: "present"
  });
  const [submittingMarks, setSubmittingMarks] = useState(false);

  // Refresh and load data
  const loadExamOverviewData = useCallback(async () => {
    setLoading(true);
    try {
      // 1. Fetch schedule and personal standing
      const scheduleRes = await api.get("/examinations/schedule");
      if (scheduleRes.data) {
        setScheduleData(scheduleRes.data.exams || []);
        setActiveSession(scheduleRes.data.activeSession || null);
        if (scheduleRes.data.studentStatus) {
          setStudentStatus(scheduleRes.data.studentStatus);
        }
      }

      // 2. Fetch admin master rosters & course index
      if (user.role === "faculty" || user.role === "admin") {
        const rosterRes = await api.get("/examinations/admin-roster");
        if (rosterRes.data) {
          setAdminRoster(rosterRes.data);

          // Re-sync selectedExamForMarks to pull the newest results inside rosterRes.data
          if (rosterRes.data.exams && rosterRes.data.exams.length > 0) {
            const preservedId = selectedExamForMarks?.id;
            const resyncedObj = preservedId
              ? rosterRes.data.exams.find((x: any) => x.id === preservedId)
              : rosterRes.data.exams[0];
            setSelectedExamForMarks(resyncedObj || rosterRes.data.exams[0]);
          }
        }

        // Load active courses for the creation picker
        const coursesRes = await api.get("/courses");
        if (coursesRes.data && Array.isArray(coursesRes.data)) {
          setCoursesList(coursesRes.data.filter((c: any) => c.isActive));
        } else if (coursesRes.data && Array.isArray(coursesRes.data.courses)) {
          setCoursesList(coursesRes.data.courses.filter((c: any) => c.isActive));
        }
      }
    } catch (err: any) {
      console.error("Failed to load exam engine datasets:", err);
      showNotify(err.response?.data?.message || "Failed to download examination rosters.", "error");
    } finally {
      setLoading(false);
    }
  }, [user.role, selectedExamForMarks, showNotify]);

  useEffect(() => {
    loadExamOverviewData();
  }, [loadExamOverviewData]);

  // Axiom Mock Seeder
  const handleAxiomAutoSeed = async () => {
    try {
      const res = await api.post("/examinations/seed", {});
      showNotify(res.data.message || "Academic session test slots configured!", "success");
      await loadExamOverviewData();
    } catch (err: any) {
      showNotify(err.response?.data?.message || "Mock seeding failed.", "error");
    }
  };

  // Student Registers for an Examination slot
  const handleRegisterExam = async (examId: number) => {
    try {
      const res = await api.post("/examinations/register", { examId });
      showNotify(res.data.message || "Registration cleared & admit voucher dispatched!", "success");
      await loadExamOverviewData();
    } catch (err: any) {
      showNotify(err.response?.data?.message || "Eligibility audit failed: Registration rejected.", "error");
    }
  };

  // Admin Schedules a new exam date
  const handleCreateExamSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!creationForm.courseId || !creationForm.examDate || !creationForm.startTime || !creationForm.endTime) {
      showNotify("Please input complete course and date boundaries.", "warning");
      return;
    }
    setSubmittingExam(true);
    try {
      await api.post("/examinations/schedule-exam", creationForm);
      showNotify("Examination scheduled and student rosters updated.", "success");
      // Reset date/times
      setCreationForm(prev => ({ ...prev, examDate: "" }));
      await loadExamOverviewData();
      setActiveSubTab("admin_schedule");
    } catch (err: any) {
      showNotify(err.response?.data?.message || "Failed to catalog examination.", "error");
    } finally {
      setSubmittingExam(false);
    }
  };

  // Faculty registers or overrides scoring details
  const submitStudentMarksValue = async (studentId: number) => {
    if (!selectedExamForMarks) return;
    setSubmittingMarks(true);
    try {
      await api.post("/examinations/submit-marks", {
        examId: selectedExamForMarks.id,
        studentId,
        obtainedMarks: marksSubmission.obtainedMarks || "0",
        attendanceStatus: marksSubmission.attendanceStatus
      });
      showNotify("Student academic scores logged & locked.", "success");
      // Reset scoring field
      setMarksSubmission({ obtainedMarks: "", attendanceStatus: "present" });
      await loadExamOverviewData();
    } catch (err: any) {
      showNotify(err.response?.data?.message || "Submissions failed verification diagnostics.", "error");
    } finally {
      setSubmittingMarks(false);
    }
  };

  // Seating Allocation & Invigilator Adjustment API Action
  const handleUpdateSeatingPlacement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSeating) return;
    try {
      await api.post("/examinations/update-seating", {
        seatingId: editingSeating.id,
        ...seatingForm
      });
      showNotify("Seating coordinate coordinates and room invigilator adjusted.", "success");
      setEditingSeating(null);
      await loadExamOverviewData();
    } catch (err: any) {
      showNotify(err.response?.data?.message || "Failed reallocating seat coordinates.", "error");
    }
  };

  // Marks Entry Locking flow
  const handleLockMarks = async (examId: number) => {
    try {
      const res = await api.post("/examinations/lock-marks", { examId });
      showNotify(res.data.message || "All student marks for this paper locked.", "success");
      await loadExamOverviewData();
    } catch (err: any) {
      showNotify(err.response?.data?.message || "Marks locking process failed.", "error");
    }
  };

  // Downstream publication pipeline matching enrollments
  const handlePublishResults = async (examId: number) => {
    try {
      const res = await api.post("/examinations/publish-results", { examId });
      showNotify(res.data.message || "Results verified and published downstream.", "success");
      await loadExamOverviewData();
    } catch (err: any) {
      showNotify(err.response?.data?.message || "Results publication execution rejected.", "error");
    }
  };

  // Direct candidate-by-candidate score logging and modifications
  const submitStudentMarksDirect = async (studentId: number, marks: string, attendance: string) => {
    if (!selectedExamForMarks) return;
    try {
      await api.post("/examinations/submit-marks", {
        examId: selectedExamForMarks.id,
        studentId,
        obtainedMarks: marks,
        attendanceStatus: attendance
      });
      showNotify("Student grade score logged successfully.", "success");
      await loadExamOverviewData();
    } catch (err: any) {
      showNotify(err.response?.data?.message || "Failure maintaining candidate score.", "error");
    }
  };

  // Utility styling classes
  const getThemeBg = () => darkMode ? "bg-[#1E1E1F] border-white/10 text-white" : "bg-white border-black/[0.08] text-black";
  const getSubCardBg = () => darkMode ? "bg-neutral-900 border-white/5" : "bg-neutral-50 border-black/[0.03]";

  return (
    <div className="space-y-6">
      {/* 1. Header Command Ribbon */}
      <div className={cn(
        "p-6 rounded-[32px] border flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-sm",
        darkMode ? "bg-gradient-to-r from-neutral-950 via-neutral-900 to-neutral-950 border-white/10" : "bg-gradient-to-r from-[#F5F5F7] via-white to-[#F5F5F7] border-black/[0.05]"
      )}>
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-xl bg-indigo-500/10 text-indigo-500">
              <Building size={16} />
            </span>
            <span className="text-[10px] font-black uppercase tracking-wider text-[#86868B]">
              University Examination Controller
            </span>
          </div>
          <h2 className="text-2xl font-black tracking-tight mt-1">Examination Engine</h2>
          {activeSession && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black bg-indigo-500/10 text-indigo-500 mt-1 uppercase border border-indigo-500/15">
              <span className="animate-pulse">●</span> Active Session: {activeSession.semesterName} (Year {activeSession.academicYear})
            </div>
          )}
          <p className="text-xs text-[#86868B] font-medium mt-1.5">
            Audit academic qualifications, desk allocations, digital admit cards, and publish scores.
          </p>
        </div>

        <div className="flex gap-2">
          {(user.role === "admin" || user.role === "faculty") && (
            <button
              type="button"
              onClick={handleAxiomAutoSeed}
              className="px-4 py-2 text-[11px] font-extrabold uppercase bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl transition-all shadow-sm cursor-pointer"
            >
              Seed active semesters mock exams
            </button>
          )}
          <button
            type="button"
            onClick={loadExamOverviewData}
            className={cn(
              "p-2 rounded-2xl border flex items-center justify-center transition-all cursor-pointer",
              darkMode ? "border-white/10 text-white hover:bg-white/10" : "border-black/10 text-black hover:bg-black/5"
            )}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-24 text-center space-y-4">
          <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin mx-auto" />
          <p className="text-xs font-bold text-[#86868B] uppercase tracking-widest">Running dynamic audits ...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* ========================================== */}
          {/* LEFT SIDEBAR: NAVIGATION SELECTOR          */}
          {/* ========================================== */}
          <div className="lg:col-span-1 space-y-4">
            <div className={cn("p-4 rounded-[28px] border", getThemeBg())}>
              <span className="text-[10px] font-black uppercase text-[#86868B] px-2 block mb-3 tracking-widest">
                Operational Panels
              </span>

              <div className="space-y-1.5">
                {user.role === "student" ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveSubTab("schedule")}
                      className={cn(
                        "w-full text-left px-4 py-3 rounded-2xl text-xs font-black flex items-center justify-between transition-all cursor-pointer",
                        activeSubTab === "schedule"
                          ? "bg-[#0071E3] text-white shadow-sm"
                          : "text-[#86868B] hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <Calendar size={14} /> Schedule & Eligible Status
                      </span>
                      <ChevronRight size={12} />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveSubTab("admit_card")}
                      className={cn(
                        "w-full text-left px-4 py-3 rounded-2xl text-xs font-black flex items-center justify-between transition-all cursor-pointer",
                        activeSubTab === "admit_card"
                          ? "bg-[#0071E3] text-white shadow-sm"
                          : "text-[#86868B] hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <QrCode size={14} /> Digital Admit Card
                      </span>
                      <ChevronRight size={12} />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveSubTab("seating")}
                      className={cn(
                        "w-full text-left px-4 py-3 rounded-2xl text-xs font-black flex items-center justify-between transition-all cursor-pointer",
                        activeSubTab === "seating"
                          ? "bg-[#0071E3] text-white shadow-sm"
                          : "text-[#86868B] hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <Layout size={14} /> Seating & Hall locator
                      </span>
                      <ChevronRight size={12} />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveSubTab("results")}
                      className={cn(
                        "w-full text-left px-4 py-3 rounded-2xl text-xs font-black flex items-center justify-between transition-all cursor-pointer",
                        activeSubTab === "results"
                          ? "bg-[#0071E3] text-white shadow-sm"
                          : "text-[#86868B] hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <Award size={14} /> Published Exam Grades
                      </span>
                      <ChevronRight size={12} />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveSubTab("admin_schedule")}
                      className={cn(
                        "w-full text-left px-4 py-3 rounded-2xl text-xs font-black flex items-center justify-between transition-all cursor-pointer",
                        activeSubTab === "admin_schedule"
                          ? "bg-[#0071E3] text-white shadow-sm"
                          : "text-[#86868B] hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <Calendar size={14} /> Scheduled Exams
                      </span>
                      <ChevronRight size={12} />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveSubTab("seating_chart")}
                      className={cn(
                        "w-full text-left px-4 py-3 rounded-2xl text-xs font-black flex items-center justify-between transition-all cursor-pointer",
                        activeSubTab === "seating_chart"
                          ? "bg-[#0071E3] text-white shadow-sm"
                          : "text-[#86868B] hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <Layout size={14} /> Hall Desk Arrangement
                      </span>
                      <ChevronRight size={12} />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveSubTab("gradings")}
                      className={cn(
                        "w-full text-left px-4 py-3 rounded-2xl text-xs font-black flex items-center justify-between transition-all cursor-pointer",
                        activeSubTab === "gradings"
                          ? "bg-[#0071E3] text-white shadow-sm"
                          : "text-[#86868B] hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <FileCheck size={14} /> Marks Entry Ledger
                      </span>
                      <ChevronRight size={12} />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveSubTab("configure")}
                      className={cn(
                        "w-full text-left px-4 py-3 rounded-2xl text-xs font-black flex items-center justify-between transition-all cursor-pointer",
                        activeSubTab === "configure"
                          ? "bg-[#0071E3] text-white shadow-sm"
                          : "text-[#86868B] hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <PlusCircle size={14} /> Schedule New Exam
                      </span>
                      <ChevronRight size={12} />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Quick Standing Widget */}
            {user.role === "student" && studentStatus && (
              <div className={cn("p-5 rounded-[28px] border text-xs space-y-3", getThemeBg())}>
                <span className="text-[10px] font-black uppercase text-[#86868B] tracking-wider block">
                  Registrar Standing
                </span>

                <div className="flex justify-between items-center bg-black/[0.01] dark:bg-white/[0.01]">
                  <span className="text-[#86868B] font-bold">Academic Roll:</span>
                  <span className="font-mono font-black">{studentStatus.rollNumber}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-[#86868B] font-bold">Tuition Account:</span>
                  <span className={cn(
                    "px-2 py-0.5 rounded-lg text-[9px] font-black uppercase",
                    studentStatus.feeStatus === "paid" ? "bg-emerald-500/10 text-emerald-500" : "bg-red-500/10 text-red-500"
                  )}>
                    {studentStatus.feeStatus === "paid" ? "Account Settled" : "Balance Pending"}
                  </span>
                </div>

                <div className="pt-2 border-t border-black/[0.05] dark:border-white/5 space-y-1">
                  <span className="text-[9px] font-black uppercase text-[#86868B] block">Admit Card Release Rule:</span>
                  <p className="text-[10px] leading-relaxed text-[#86868B] font-medium">
                    Automated clearance requires overall <strong className="text-black dark:text-white">attendance ≥ 75%</strong> on active lectures and a fully paid tuition account.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* ========================================== */}
          {/* RIGHT VIEWPORT: ACTIVE DISPLAY CONSOLE       */}
          {/* ========================================== */}
          <div className="lg:col-span-3 space-y-6">

            {/* ---------------------------------------- */}
            {/* STUDENT SCHEDULE & REGISTRATION TAB      */}
            {/* ---------------------------------------- */}
            {activeSubTab === "schedule" && studentStatus && (
              <div className={cn("p-6 rounded-[32px] border space-y-4", getThemeBg())}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-black/[0.05] dark:border-white/5 pb-4">
                  <div>
                    <h3 className="font-extrabold text-lg tracking-tight">Active Exam Eligibility & Scheduling</h3>
                    <p className="text-xs text-[#86868B] font-medium">Verify your registration clearance status and sign up for individual papers.</p>
                  </div>
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2 text-[#86868B]" size={12} />
                    <input
                      type="text"
                      placeholder="Filter course..."
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      className={`text-[11px] font-bold rounded-xl pl-8 pr-3 py-1.5 border outline-none w-full sm:w-48 ${darkMode ? "bg-neutral-900 border-white/10 text-white" : "bg-neutral-50 border-black/10"}`}
                    />
                  </div>
                </div>

                {studentStatus.examsList?.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[#86868B] font-bold">
                    No active examinations have been scheduled for this semester. Contact the Academic HOD.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {studentStatus.examsList?.filter((ex: any) => ex.courseName.toLowerCase().includes(searchText.toLowerCase()) || ex.courseCode.toLowerCase().includes(searchText.toLowerCase())).map((ex: any) => {
                      const isRegistered = ex.registration !== null;
                      const isBarred = ex.eligibilityStatus.startsWith("barred_");

                      return (
                        <div
                          key={ex.id}
                          className={cn(
                            "p-5 rounded-2xl border transition-all flex flex-col md:flex-row justify-between items-start md:items-center gap-4",
                            getSubCardBg()
                          )}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-black uppercase bg-[#0071E3]/15 text-[#0071E3] px-2.5 py-0.5 rounded-full">
                                {ex.courseCode}
                              </span>
                              <span className="text-[10px] font-semibold text-[#86868B] capitalize">{ex.examType} Exam</span>
                            </div>
                            <h4 className="font-extrabold text-base tracking-tight">{ex.courseName}</h4>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1.5 font-mono text-[10px] text-[#86868B] font-bold">
                              <span className="flex items-center gap-1"><Calendar size={11} /> {ex.examDate}</span>
                              <span className="flex items-center gap-1">⏱️ {ex.startTime} - {ex.endTime}</span>
                              <span className="flex items-center gap-1"><MapPin size={11} /> {ex.roomNumber}</span>
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full md:w-auto justify-end">
                            {/* Attendance / Fee diagnostics parameters */}
                            <div className="text-right hidden sm:block">
                              <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-black/[0.03] dark:bg-white/[0.03] text-[#86868B] block w-max ml-auto">
                                Att: {ex.courseAttendanceRate ? ex.courseAttendanceRate.toFixed(0) : 100}%
                              </span>
                              <span className="text-[9px] font-black text-[#86868B] block mt-1 uppercase">
                                Threshold: 75%
                              </span>
                            </div>

                            <div className="w-full sm:w-auto">
                              {isRegistered ? (
                                <div className="space-y-1 text-right">
                                  <span className="inline-flex items-center gap-1.5 text-xs text-emerald-500 font-extrabold bg-emerald-500/10 px-3 py-1 rounded-full">
                                    <CheckCircle2 size={12} className="shrink-0" /> Registered
                                  </span>
                                  <span className="block font-mono text-[9px] text-[#86868B] font-black">
                                    CARD: {ex.registration.admitCardNumber}
                                  </span>
                                </div>
                              ) : isBarred ? (
                                <div className="space-y-1">
                                  <span className="inline-flex items-center gap-1.5 text-xs text-red-500 font-extrabold bg-red-400/10 px-3 py-1 rounded-full">
                                    <AlertTriangle size={12} className="shrink-0" /> Barred from Exam
                                  </span>
                                  <span className="block text-[9px] text-red-400 font-black uppercase text-left sm:text-right">
                                    {ex.blockReason}
                                  </span>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleRegisterExam(ex.id)}
                                  className="w-full sm:w-auto px-4 py-2 bg-[#0071E3] hover:bg-[#0071E3]/80 text-white rounded-xl text-[10px] font-black uppercase tracking-wider shadow-sm transition-all cursor-pointer flex items-center justify-center gap-1.5"
                                >
                                  Register & Sign Sheet <ArrowRight size={11} />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}


            {/* ---------------------------------------- */}
            {/* STUDENT DIGITAL ADMIT CARD GENERATOR TAB */}
            {/* ---------------------------------------- */}
            {activeSubTab === "admit_card" && studentStatus && (
              <div className="space-y-6">
                <div className={cn("p-6 rounded-[32px] border space-y-4", getThemeBg())}>
                  <h3 className="font-extrabold text-lg tracking-tight">Personal Examination Admit Voucher</h3>
                  <p className="text-xs text-[#86868B]">
                    Below is your authenticated virtual gatepass. Show this admit code voucher at exam center entrance control points.
                  </p>
                </div>

                {/* Admit Card Canvas Container */}
                {studentStatus.examsList?.filter((ex: any) => ex.registration !== null).length === 0 ? (
                  <div className={cn("p-12 rounded-[32px] border text-center space-y-2", getThemeBg())}>
                    <QrCode size={40} className="text-[#86868B] mx-auto opacity-40 animate-pulse" />
                    <h4 className="font-extrabold text-sm mt-3">No Admit Schedules Mapped</h4>
                    <p className="text-xs text-[#86868B] max-w-sm mx-auto font-medium">
                      You need to register for your eligible course papers in the Schedule tab to trigger digital admit card releases.
                    </p>
                  </div>
                ) : (
                  studentStatus.examsList?.filter((ex: any) => ex.registration !== null).map((ex: any) => (
                    <div
                      key={ex.id}
                      className={cn(
                        "p-8 border-2 border-dashed rounded-[32px] relative overflow-hidden space-y-6 shadow-md transition-all select-none hover:shadow-lg",
                        darkMode
                          ? "bg-neutral-950 border-[#0071E3]/35 text-white"
                          : "bg-white border-[#0071E3]/15 text-black"
                      )}
                    >
                      {/* Realistic Board Stamp Watermark background */}
                      <div className="absolute right-[-40px] bottom-[-40px] opacity-5 pointer-events-none transform rotate-12">
                        <QrCode size={300} />
                      </div>

                      {/* Top Branding Section */}
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b-2 border-black/[0.04] dark:border-white/5 pb-5 gap-3">
                        <div className="space-y-0.5">
                          <h4 className="text-sm font-black uppercase tracking-wider text-[#0071E3]">BOARD OF EXAMINATIONS</h4>
                          <h3 className="text-lg font-black tracking-tight">HALL ADMIT VOUCHER</h3>
                          <span className="text-[9px] font-mono font-bold text-[#86868B] block uppercase">
                            REGISTRY ISSUED DATE: {ex.registration.registeredAt ? new Date(ex.registration.registeredAt).toLocaleDateString() : "Active Session"}
                          </span>
                        </div>

                        {/* Approved Clearance Seal */}
                        <div className="px-3.5 py-1.5 rounded-2xl border border-dashed border-emerald-500/40 bg-emerald-500/10 text-emerald-500 text-[10px] font-black uppercase tracking-widest text-center">
                          ELIGIBILITY RELEASED: SECURED
                        </div>
                      </div>

                      {/* Middle Details Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs border-b border-black/[0.04] dark:border-white/5 pb-5">
                        <div className="space-y-1">
                          <span className="text-[10px] font-black uppercase text-[#86868B] tracking-wide block">Examinee Candidate info:</span>
                          <span className="font-extrabold text-sm block">{user.fullName}</span>
                          <span className="text-[#86868B] font-bold block">{user.email}</span>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10px] font-black uppercase text-[#86868B] tracking-wide block">Candidate Roll Number:</span>
                          <span className="font-mono font-black text-sm block">{studentStatus.rollNumber}</span>
                          <span className="text-[#86868B] font-bold block">Active Seat Roster No: {ex.id * 11 + 2}</span>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10px] font-black uppercase text-[#86868B] tracking-wide block">Admit Clearance Registry:</span>
                          <span className="font-mono font-black text-sm text-[#0071E3] block">{ex.registration.admitCardNumber}</span>
                          <span className="text-[#86868B] font-bold block">Status: CLEARED</span>
                        </div>
                      </div>

                      {/* Course Schedule Detail Row */}
                      <div className="space-y-3">
                        <span className="text-[10px] font-black uppercase text-[#86868B] tracking-wide block">Configured Syllabus Schedule:</span>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="p-4 rounded-xl bg-black/[0.01] dark:bg-white/[0.01] border border-black/[0.03] dark:border-white/5 space-y-1">
                            <span className="text-[9px] font-black uppercase text-[#0071E3]">{ex.courseCode}</span>
                            <h5 className="font-extrabold text-sm">{ex.courseName}</h5>
                            <span className="text-[10px] text-[#86868B] font-bold block">Approved Credits: {ex.credits || 4} credits</span>
                          </div>

                          <div className="p-4 rounded-xl bg-black/[0.01] dark:bg-white/[0.01] border border-black/[0.03] dark:border-white/5 space-y-1 text-left md:text-right">
                            <span className="text-[9px] font-black uppercase text-[#86868B]">Scheduled Session</span>
                            <h5 className="font-extrabold text-sm">{ex.examDate}</h5>
                            <span className="text-[10px] text-[#0071E3] font-bold block">{ex.startTime} - {ex.endTime}</span>
                          </div>
                        </div>
                      </div>

                      {/* Card barcode simulation */}
                      <div className="flex flex-col sm:flex-row items-center justify-between pt-2 gap-4">
                        <div className="flex items-center gap-3">
                          <QrCode size={48} className="text-black dark:text-white shrink-0 p-1 bg-white rounded-lg border" />
                          <div className="text-left">
                            <span className="text-[9px] text-[#86868B] font-black block uppercase">Security Barcode:</span>
                            <span className="text-[11px] font-mono font-bold tracking-widest text-[#86868B]">
                              ||||| | |||| || ||| |||| | {ex.id * 89}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            window.print();
                          }}
                          className="px-4 py-2 bg-black hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 dark:text-black text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition-all shadow-sm cursor-pointer"
                        >
                          Print Board Ticket
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}


            {/* ---------------------------------------- */}
            {/* STUDENT EXAM HALL SEATING ARRANGEMENT TAB*/}
            {/* ---------------------------------------- */}
            {activeSubTab === "seating" && studentStatus && (
              <div className="space-y-6">
                <div className={cn("p-6 rounded-[32px] border space-y-4", getThemeBg())}>
                  <h3 className="font-extrabold text-lg tracking-tight">Active Hall Seat Allocations</h3>
                  <p className="text-xs text-[#86868B]">
                    Trace your exact assigned seat placement, room schedules, and supervisor invigilator details.
                  </p>
                </div>

                {studentStatus.examsList?.filter((ex: any) => ex.seating !== null).length === 0 ? (
                  <div className={cn("p-12 rounded-[32px] border text-center space-y-2", getThemeBg())}>
                    <Layout size={40} className="text-[#86868B] mx-auto opacity-40" />
                    <h4 className="font-extrabold text-sm mt-3">No Room Map Allocated Yet</h4>
                    <p className="text-xs text-[#86868B] max-w-sm mx-auto font-medium">
                      You must sign up for a paper and have an approved admit card number to trigger automatic seat and desk allocations.
                    </p>
                  </div>
                ) : (
                  studentStatus.examsList?.filter((ex: any) => ex.seating !== null).map((ex: any) => (
                    <div key={ex.id} className={cn("p-6 rounded-[32px] border space-y-6", getThemeBg())}>
                      <div className="flex justify-between items-center bg-black/[0.01] dark:bg-white/[0.01] p-3 rounded-2xl">
                        <div>
                          <span className="text-[9px] font-black uppercase text-[#0071E3]">{ex.courseCode}</span>
                          <h4 className="font-black text-sm">{ex.courseName}</h4>
                        </div>
                        <span className="text-xs font-black text-[#86868B] font-mono">Exam Hall: {ex.seating.hallName}</span>
                      </div>

                      {/* Seating Parameters & Grid Simulation */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Invigilator Card */}
                        <div className={`p-5 rounded-2xl border ${getSubCardBg()} flex flex-col justify-between`}>
                          <span className="text-[9px] font-black uppercase text-[#86868B] tracking-widest block">Chief Invigilator:</span>
                          <div className="mt-4">
                            <span className="text-sm font-extrabold block text-[#0071E3]"><User size={14} className="inline mr-1" /> {ex.seating.invigilatorName || "Unassigned"}</span>
                            <span className="text-[9px] font-bold text-[#86868B] tracking-wider block mt-0.5 uppercase">Certified Supervisor</span>
                          </div>
                        </div>

                        {/* Row Col Assignment info */}
                        <div className={`p-5 rounded-2xl border ${getSubCardBg()} flex flex-col justify-between`}>
                          <span className="text-[9px] font-black uppercase text-[#86868B] tracking-widest block">Desk Allocation No:</span>
                          <div className="mt-4">
                            <span className="text-base font-black text-indigo-500 block">{ex.seating.deskCode}</span>
                            <span className="text-[9px] font-bold text-[#86868B] tracking-wider block mt-0.5 uppercase">ROW {ex.seating.rowNumber} — COLUMN {ex.seating.columnNumber}</span>
                          </div>
                        </div>

                        {/* Room Location Code */}
                        <div className={`p-5 rounded-2xl border ${getSubCardBg()} flex flex-col justify-between`}>
                          <span className="text-[9px] font-black uppercase text-[#86868B] tracking-widest block">Exam Hall Access:</span>
                          <div className="mt-4">
                            <span className="text-base font-black block text-emerald-500"><MapPin size={15} className="inline mr-1" /> {ex.roomNumber}</span>
                            <span className="text-[9px] font-bold text-[#86868B] tracking-wider block mt-0.5 uppercase">BUILDING CENTRE A, FLOOR 2</span>
                          </div>
                        </div>
                      </div>

                      {/* Interactive Visual grid illustration */}
                      <div className="space-y-4">
                        <div className="w-full h-8 rounded-lg bg-[#86868B]/10 flex items-center justify-center text-[10px] font-black uppercase tracking-widest text-[#86868B]">
                          [ EXAMINATION HALL SCREEN BOARD / FRONT STAGE ]
                        </div>

                        {/* Desk matrix simulated map */}
                        <div className="grid grid-cols-6 gap-3">
                          {Array.from({ length: 18 }).map((_, idx) => {
                            const deskRow = Math.floor(idx / 6) + 1;
                            const deskCol = (idx % 6) + 1;
                            const isMyDesk = ex.seating.rowNumber === deskRow && ex.seating.columnNumber === deskCol;

                            return (
                              <div
                                key={idx}
                                className={cn(
                                  "py-3 rounded-xl border text-center transition-all",
                                  isMyDesk
                                    ? "bg-[#0071E3] border-[#0071E3] font-bold text-white scale-105 shadow-sm animate-pulse"
                                    : "bg-black/[0.02] dark:bg-white/[0.02] border-black/[0.05] dark:border-white/5 text-[#86868B]/50"
                                )}
                              >
                                <span className="block text-[8px] font-bold select-none uppercase">R{deskRow}C{deskCol}</span>
                                <span className="text-[10px] font-black uppercase tracking-wider block font-mono">
                                  {isMyDesk ? "MINE" : `Desk ${idx + 1}`}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}


            {/* ---------------------------------------- */}
            {/* STUDENT EXAM PUBLISHED RESULTS TAB       */}
            {/* ---------------------------------------- */}
            {activeSubTab === "results" && studentStatus && (
              <div className="space-y-6">
                <div className={cn("p-6 rounded-[32px] border space-y-4", getThemeBg())}>
                  <h3 className="font-extrabold text-lg tracking-tight">Official Term Results</h3>
                  <p className="text-xs text-[#86868B]">
                    Inspect semester graded examinations, score breakups, obtained marks, and grade points verified by examiners.
                  </p>
                </div>

                {studentStatus.examsList?.filter((ex: any) => ex.grades !== null).length === 0 ? (
                  <div className={cn("p-12 rounded-[32px] border text-center space-y-2", getThemeBg())}>
                    <Award size={40} className="text-[#86868B] mx-auto opacity-40" />
                    <h4 className="font-extrabold text-sm mt-3">Examiners Evaluations Pending</h4>
                    <p className="text-xs text-[#86868B] max-w-sm mx-auto font-medium">
                      Student exam scripts or grades have not been cataloged as verified results yet. Checking back after grade publications.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {studentStatus.examsList?.filter((ex: any) => ex.grades !== null).map((ex: any) => {
                      const gradeColor = ex.grades.grade === "A+" || ex.grades.grade === "A" ? "text-emerald-500" : (ex.grades.grade === "F" ? "text-red-500" : "text-indigo-500");

                      return (
                        <div key={ex.id} className={cn("p-5 rounded-3xl border flex justify-between items-center gap-4", getThemeBg())}>
                          <div className="space-y-1">
                            <span className="text-[10px] font-black uppercase text-[#86868B]">{ex.courseCode}</span>
                            <h4 className="font-extrabold text-sm">{ex.courseName}</h4>
                            <div className="flex items-center gap-3 text-[10px] text-[#86868B] font-bold pt-1">
                              <span>Obtained: {ex.grades.obtainedMarks} / {ex.totalMarks} Marks</span>
                              <span>•</span>
                              <span>Attendance: {ex.grades.attendanceStatus}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-4 text-right">
                            <div>
                              <span className={cn("text-2xl font-black block tracking-tight", gradeColor)}>
                                {ex.grades.grade}
                              </span>
                              <span className="text-[8px] font-mono font-black text-[#86868B] uppercase">GP: {ex.grades.gradePoints.toFixed(1)}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}


            {/* ---------------------------------------- */}
            {/* ADMIN / FACULTY: SCHEDULES OVERVIEW TAB  */}
            {/* ---------------------------------------- */}
            {activeSubTab === "admin_schedule" && (
              <div className={cn("p-6 rounded-[32px] border space-y-4", getThemeBg())}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-black/[0.05] dark:border-white/5 pb-4">
                  <div>
                    <h3 className="font-extrabold text-lg tracking-tight">Scheduled Examinations</h3>
                    <p className="text-xs text-[#86868B] font-medium">Active academic assessments scheduled for active course curriculums.</p>
                  </div>
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2 text-[#86868B]" size={12} />
                    <input
                      type="text"
                      placeholder="Filter syllabus..."
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      className={`text-[11px] font-bold rounded-xl pl-8 pr-3 py-1.5 border outline-none w-full sm:w-48 ${darkMode ? "bg-neutral-900 border-white/10 text-white" : "bg-neutral-50 border-black/10"}`}
                    />
                  </div>
                </div>

                {!adminRoster?.exams || adminRoster.exams.length === 0 ? (
                  <div className="py-24 text-center">
                    <Calendar size={40} className="text-[#86868B] mx-auto opacity-35" />
                    <h4 className="font-extrabold text-sm mt-3">No Examination Catalogs Cataloged</h4>
                    <p className="text-xs text-[#86868B] max-w-sm mx-auto font-medium mt-1">
                      Setup or append new mock exam schedulers above to instantly prepare test blocks, or head to Schedule New Exam.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {adminRoster.exams.filter((ex: any) => ex.courseName.toLowerCase().includes(searchText.toLowerCase()) || ex.courseCode.toLowerCase().includes(searchText.toLowerCase())).map((ex: any) => {
                      const totalRegistered = adminRoster.registrations?.filter((r: any) => r.examId === ex.id).length || 0;

                      return (
                        <div key={ex.id} className={cn("p-5 rounded-2xl border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4", getSubCardBg())}>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-[9px] font-black uppercase tracking-wider text-[#0071E3] bg-[#0071E3]/15 px-2 py-0.5 rounded-full">
                                {ex.courseCode}
                              </span>
                              <span className="text-[10px] text-[#86868B] font-black uppercase text-xs">{ex.examType} Entry</span>
                            </div>
                            <h4 className="font-extrabold text-base tracking-tight">{ex.courseName}</h4>
                            <p className="text-[10px] text-[#86868B] font-bold uppercase tracking-wider">
                              📅 {ex.examDate} @ {ex.startTime} - {ex.endTime} ({ex.roomNumber})
                            </p>
                          </div>

                          <span className="px-3.5 py-1.5 rounded-2xl bg-indigo-500/10 text-indigo-500 font-extrabold text-[10px] uppercase block tracking-wider">
                            Registered: {totalRegistered} student{totalRegistered !== 1 ? "s" : ""}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}


            {/* ---------------------------------------- */}
            {/* ADMIN / FACULTY: ALLOCATION & DESKS TAB   */}
            {/* ---------------------------------------- */}
            {activeSubTab === "seating_chart" && (
              <div className={cn("p-6 rounded-[32px] border space-y-6", getThemeBg())}>
                <div>
                  <h3 className="font-extrabold text-lg tracking-tight">Active Seating & Hall Allocations</h3>
                  <p className="text-xs text-[#86868B] font-medium">Global ledger of exam halls, supervisor invigilators, and desk coordinates.</p>
                </div>

                {editingSeating && (
                  <div className="p-5 rounded-2xl border border-indigo-500/30 bg-indigo-500/[0.02] space-y-4">
                    <div className="flex justify-between items-center pb-2 border-b border-black/[0.05] dark:border-white/5">
                      <h4 className="font-black text-[11px] uppercase tracking-wider text-indigo-500">
                        Adjust Seat Assignment & Supervisor
                      </h4>
                      <button
                        type="button"
                        onClick={() => setEditingSeating(null)}
                        className="text-[10px] font-bold uppercase text-red-500 hover:underline cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                    <form onSubmit={handleUpdateSeatingPlacement} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 text-xs">
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-[#86868B] block">Hall / Room:</label>
                        <input
                          type="text"
                          required
                          value={seatingForm.hallName}
                          onChange={(e) => setSeatingForm({ ...seatingForm, hallName: e.target.value })}
                          className={`w-full font-bold px-3 py-1.5 rounded-xl border outline-none ${darkMode ? "bg-neutral-900 border-white/10 text-white" : "bg-white border-black/10"}`}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-[#86868B] block">Supervising Invigilator:</label>
                        <input
                          type="text"
                          required
                          value={seatingForm.invigilatorName}
                          onChange={(e) => setSeatingForm({ ...seatingForm, invigilatorName: e.target.value })}
                          className={`w-full font-bold px-3 py-1.5 rounded-xl border outline-none ${darkMode ? "bg-neutral-900 border-white/10 text-white" : "bg-white border-black/10"}`}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-[#86868B] block">Desk Identifier Code:</label>
                        <input
                          type="text"
                          required
                          value={seatingForm.deskCode}
                          onChange={(e) => setSeatingForm({ ...seatingForm, deskCode: e.target.value })}
                          className={`w-full font-bold px-3 py-1.5 rounded-xl border outline-none ${darkMode ? "bg-neutral-900 border-white/10 text-white" : "bg-white border-black/10"}`}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-[#86868B] block">Row / Col:</label>
                        <div className="flex gap-1.5">
                          <input
                            type="number"
                            required
                            placeholder="Row"
                            value={seatingForm.rowNumber}
                            onChange={(e) => setSeatingForm({ ...seatingForm, rowNumber: e.target.value })}
                            className={`w-full text-center font-bold py-1.5 rounded-xl border outline-none ${darkMode ? "bg-neutral-900 border-white/10 text-white" : "bg-white border-black/10"}`}
                          />
                          <input
                            type="number"
                            required
                            placeholder="Col"
                            value={seatingForm.columnNumber}
                            onChange={(e) => setSeatingForm({ ...seatingForm, columnNumber: e.target.value })}
                            className={`w-full text-center font-bold py-1.5 rounded-xl border outline-none ${darkMode ? "bg-neutral-900 border-white/10 text-white" : "bg-white border-black/10"}`}
                          />
                        </div>
                      </div>
                      <div className="flex items-end">
                        <button
                          type="submit"
                          className="w-full py-2 bg-indigo-600 text-white text-[10px] font-black uppercase tracking-wider rounded-xl cursor-pointer hover:bg-indigo-700 active:scale-95 transition-all shadow-sm"
                        >
                          Save Override
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {!adminRoster?.registrations || adminRoster.registrations.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[#86868B] font-bold">
                    No student registrations found. Seat allocations are vacant.
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Search student seat */}
                    <div className="relative">
                      <Search className="absolute left-3 top-2.5 text-[#86868B]" size={14} />
                      <input
                        type="text"
                        placeholder="Search student or roll number..."
                        value={studentSearch}
                        onChange={(e) => setStudentSearch(e.target.value)}
                        className={`w-full text-xs font-bold rounded-2xl pl-10 pr-4 py-2.5 border outline-none ${darkMode ? "bg-neutral-900 border-white/10 text-white" : "bg-neutral-50 border-black/10"}`}
                      />
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="border-b border-black/[0.05] dark:border-white/5 text-[10px] font-black uppercase text-[#86868B] tracking-wider">
                            <th className="pb-3 px-3">Student Name</th>
                            <th className="pb-3 px-3">Roll Number</th>
                            <th className="pb-3 px-3">Exam Paper</th>
                            <th className="pb-3 px-3">Room / Chief Invigilator</th>
                            <th className="pb-3 px-3">Admit Card</th>
                            <th className="pb-3 px-3 text-right">Desk Code</th>
                            <th className="pb-3 px-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/[0.02] dark:divide-white/[0.02]">
                          {adminRoster.registrations.filter((r: any) => r.studentName.toLowerCase().includes(studentSearch.toLowerCase()) || r.rollNumber.toLowerCase().includes(studentSearch.toLowerCase())).map((reg: any) => {
                            const seat = adminRoster.seatings?.find((s: any) => s.studentId === reg.studentId && s.examId === reg.examId);
                            const examItem = adminRoster.exams?.find((ex: any) => ex.id === reg.examId);

                            return (
                              <tr key={reg.id} className="hover:bg-black/[0.01]">
                                <td className="py-3 px-3 font-bold text-xs">{reg.studentName}</td>
                                <td className="py-3 px-3 font-mono text-xs text-[#86868B] font-bold">{reg.rollNumber}</td>
                                <td className="py-3 px-3 font-bold text-xs">
                                  <span className="block text-[8px] font-black uppercase text-[#86868B]">{examItem?.courseCode}</span>
                                  {examItem?.name || "Exam Slot"}
                                </td>
                                <td className="py-3 px-3 font-bold text-xs">
                                  <div className="text-black dark:text-white font-extrabold">{seat?.hallName || examItem?.roomNumber || "Automatic Room"}</div>
                                  <div className="text-[10px] text-[#86868B] uppercase tracking-wider font-mono">Supervisor: {seat?.invigilatorName || "Unassigned Staff"}</div>
                                </td>
                                <td className="py-3 px-3 font-mono text-xs text-indigo-500 font-bold">{reg.admitCardNumber}</td>
                                <td className="py-3 px-3 text-right font-black text-xs text-emerald-500 font-mono">
                                  {seat ? `${seat.deskCode} (R${seat.rowNumber}C${seat.columnNumber})` : "Unallocated"}
                                </td>
                                <td className="py-3 px-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingSeating(seat || { id: -1, examId: reg.examId, studentId: reg.studentId });
                                      setSeatingForm({
                                        hallName: seat?.hallName || examItem?.roomNumber || "Main Auditory Hall 101",
                                        rowNumber: seat?.rowNumber ? String(seat.rowNumber) : "1",
                                        columnNumber: seat?.columnNumber ? String(seat.columnNumber) : "1",
                                        deskCode: seat?.deskCode || "Row 1 Desk 1",
                                        invigilatorName: seat?.invigilatorName || "Prof. Davidson"
                                      });
                                    }}
                                    className="px-2 py-1 text-[9px] font-black uppercase tracking-wider border border-indigo-500/20 text-indigo-500 bg-indigo-500/5 hover:bg-indigo-500 hover:text-white rounded-lg transition-all cursor-pointer"
                                  >
                                    Reallocate
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}


            {/* ---------------------------------------- */}
            {/* ADMIN / FACULTY: SCORE MANIPULATION TAB   */}
            {/* ---------------------------------------- */}
            {activeSubTab === "gradings" && (
              <div className={cn("p-6 rounded-[32px] border space-y-6", getThemeBg())}>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-black/[0.05] dark:border-white/5 pb-4">
                  <div>
                    <h3 className="font-extrabold text-lg tracking-tight">Marks & Grading Console</h3>
                    <p className="text-xs text-[#86868B] font-medium">Register obtained marks and verify grading scores across examinees.</p>
                  </div>

                  {/* Dropdown to switch exam */}
                  {adminRoster?.exams && adminRoster.exams.length > 0 && (
                    <select
                      value={selectedExamForMarks?.id || ""}
                      onChange={(e) => {
                        const exObj = adminRoster.exams.find((x: any) => x.id === parseInt(e.target.value));
                        setSelectedExamForMarks(exObj);
                      }}
                      className={`text-xs font-bold rounded-xl px-3.5 py-2 border outline-none ${darkMode ? "bg-neutral-900 border-white/10 text-white" : "bg-white border-black/[0.08]"}`}
                    >
                      {adminRoster.exams.map((ex: any) => (
                        <option key={ex.id} value={ex.id}>
                          {ex.courseCode} - {ex.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {selectedExamForMarks ? (() => {
                  const examResultsForSelection = adminRoster.results?.filter((r: any) => r.examId === selectedExamForMarks.id) || [];
                  const isVerified = examResultsForSelection.some((res: any) => res.status === "verified");
                  const isLocked = examResultsForSelection.some((res: any) => res.status === "submitted") || isVerified;

                  return (
                    <div className="space-y-6">
                      {/* Operational Workflow Board */}
                      <div className={`p-5 rounded-[24px] border ${getSubCardBg()} flex flex-col md:flex-row justify-between items-start md:items-center gap-4`}>
                        <div className="space-y-1">
                          <span className="text-[9px] font-black uppercase text-[#86868B] block">Marks Workflow Pipeline Status:</span>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={cn(
                              "px-2.5 py-1 rounded-full text-[10px] font-black uppercase",
                              isVerified
                                ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                                : (isLocked
                                  ? "bg-amber-500/10 text-amber-500 border border-amber-500/20"
                                  : "bg-[#0071E3]/10 text-[#0071E3] border border-[#0071E3]/15")
                            )}>
                              {isVerified ? "Verified & Published" : (isLocked ? "Locked & Frozen" : "Draft / Entry Open")}
                            </span>
                            <span className="text-[10px] text-[#86868B] font-bold">
                              {isVerified
                                ? "Grades propagated downstream & locked under official transcripts."
                                : (isLocked
                                  ? "Faculty entries frozen. Board verification pending."
                                  : "Ongoing entries permitted for authorized course faculty.")}
                            </span>
                          </div>
                        </div>

                        <div className="flex gap-2 w-full md:w-auto">
                          {!isLocked && (
                            <button
                              type="button"
                              onClick={() => handleLockMarks(selectedExamForMarks.id)}
                              className="w-full md:w-auto px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-[10px] font-black uppercase tracking-wider shadow-sm transition-all cursor-pointer"
                            >
                              Lock & Freeze Marks
                            </button>
                          )}
                          {isLocked && !isVerified && user.role === "admin" && (
                            <button
                              type="button"
                              onClick={() => handlePublishResults(selectedExamForMarks.id)}
                              className="w-full md:w-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider shadow-sm transition-all cursor-pointer"
                            >
                              Verify & Publish Downstream
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Selected Exam Information Details */}
                      <div className={`p-4 rounded-2xl border ${getSubCardBg()} space-y-1 text-xs`}>
                        <div className="flex justify-between font-bold">
                          <span className="text-[#86868B]">Syllabus Code:</span>
                          <span className="font-black text-black dark:text-white uppercase">{selectedExamForMarks.courseCode}</span>
                        </div>
                        <div className="flex justify-between font-bold">
                          <span className="text-[#86868B]">Assessment Type:</span>
                          <span className="font-black text-black dark:text-white capitalize">{selectedExamForMarks.examType}</span>
                        </div>
                        <div className="flex justify-between font-bold">
                          <span className="text-[#86868B]">Total Maximum Marks:</span>
                          <span className="font-black text-[#0071E3]">{selectedExamForMarks.totalMarks} Marks</span>
                        </div>
                        <div className="flex justify-between font-bold">
                          <span className="text-[#86868B]">Required Passing Marks:</span>
                          <span className="font-black text-red-500">{selectedExamForMarks.passingMarks} Marks</span>
                        </div>
                      </div>

                      {/* Examinee scores lists */}
                      <div className="space-y-4">
                        <span className="text-[10px] font-black uppercase tracking-wider text-[#86868B] block">Examinee Candidate Registry list:</span>

                        {adminRoster.registrations?.filter((r: any) => r.examId === selectedExamForMarks.id).length === 0 ? (
                          <div className="py-8 text-center text-xs text-[#86868B] font-bold">
                            No students registered for this specific examination paper.
                          </div>
                        ) : (
                          <div className="space-y-4">
                            {adminRoster.registrations?.filter((r: any) => r.examId === selectedExamForMarks.id).map((reg: any) => {
                              const resultRow = adminRoster.results?.find((x: any) => x.studentId === reg.studentId && x.examId === selectedExamForMarks.id);

                              return (
                                <div key={reg.id} className={cn("p-4 rounded-2xl border flex flex-col md:flex-row justify-between items-start md:items-center gap-4", getSubCardBg())}>
                                  <div>
                                    <h5 className="font-extrabold text-sm">{reg.studentName}</h5>
                                    <div className="flex items-center gap-2 text-[10px] text-[#86868B] font-bold font-mono">
                                      <span>ROLL: {reg.rollNumber}</span>
                                      <span>•</span>
                                      <span>ADMIT CARD: {reg.admitCardNumber}</span>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2.5 w-full md:w-auto">
                                    {isVerified ? (
                                      <div className="flex items-center gap-3 bg-emerald-500/5 border border-emerald-500/10 px-4 py-2 rounded-xl text-xs font-bold leading-normal ml-auto">
                                        <span className="text-[#86868B]">Official Grade:</span>
                                        <span className="font-black text-emerald-500">{resultRow?.obtainedMarks} / {selectedExamForMarks.totalMarks}</span>
                                        <span className="px-2.5 py-0.5 rounded font-black bg-emerald-500/10 text-emerald-500 uppercase">
                                          Grade {resultRow?.grade}
                                        </span>
                                      </div>
                                    ) : (
                                      <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                                        <input
                                          type="number"
                                          defaultValue={resultRow ? String(resultRow.obtainedMarks) : ""}
                                          placeholder="Enter Score"
                                          id={`score-input-${reg.studentId}`}
                                          disabled={isLocked && user.role !== "admin"}
                                          className={`w-28 text-xs font-bold rounded-xl px-3 py-1.5 border outline-none ${darkMode ? "bg-neutral-900 border-white/10 text-white" : "bg-white border-black/10"} disabled:opacity-50 disabled:cursor-not-allowed`}
                                        />
                                        <button
                                          type="button"
                                          disabled={isLocked && user.role !== "admin"}
                                          onClick={() => {
                                            const inputEl = document.getElementById(`score-input-${reg.studentId}`) as HTMLInputElement;
                                            const scoreVal = inputEl?.value;
                                            if (!scoreVal || scoreVal === "") {
                                              showNotify("Please input candidate percentage/score.", "warning");
                                              return;
                                            }
                                            submitStudentMarksDirect(reg.studentId, scoreVal, "present");
                                          }}
                                          className="px-3.5 py-1.5 bg-[#0071E3] hover:bg-[#0071E3]/80 text-white rounded-xl text-[10px] font-black uppercase tracking-wider shadow-sm transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                          {resultRow ? "Refine Score" : "Log Score"}
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })() : null}
              </div>
            )}


            {/* ---------------------------------------- */}
            {/* ADMIN / FACULTY: CONFIGURE NEW EXAM TAB  */}
            {/* ---------------------------------------- */}
            {activeSubTab === "configure" && (
              <div className={cn("p-6 rounded-[32px] border space-y-6", getThemeBg())}>
                <div>
                  <h3 className="font-extrabold text-lg tracking-tight">Catalogs New Examination Schedule</h3>
                  <p className="text-xs text-[#86868B] font-medium">Schedule exam timelines and hall rooms for the present academic session.</p>
                </div>

                <form onSubmit={handleCreateExamSchedule} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black uppercase text-[#86868B] tracking-wider block">Course Syllabus:</label>
                      <select
                        value={creationForm.courseId}
                        onChange={(e) => setCreationForm({ ...creationForm, courseId: e.target.value })}
                        className={`w-full text-xs font-bold rounded-2xl px-4 py-2.5 border outline-none ${darkMode ? "bg-neutral-900 border-white/10 text-white" : "bg-neutral-50 border-black/10"}`}
                      >
                        <option value="">Select course...</option>
                        {coursesList.map((c: any) => (
                          <option key={c.id} value={c.id}>
                            {c.code} - {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black uppercase text-[#86868B] tracking-wider block">Examination title name:</label>
                      <input
                        type="text"
                        placeholder="e.g. End Semester Written Board"
                        value={creationForm.name}
                        onChange={(e) => setCreationForm({ ...creationForm, name: e.target.value })}
                        className={`w-full text-xs font-bold rounded-2xl px-4 py-2.5 border outline-none ${darkMode ? "bg-neutral-900 border-white/10 text-white" : "bg-neutral-50 border-black/10"}`}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black uppercase text-[#86868B] tracking-wider block">Assessment category:</label>
                      <select
                        value={creationForm.examType}
                        onChange={(e) => setCreationForm({ ...creationForm, examType: e.target.value })}
                        className={`w-full text-xs font-bold rounded-2xl px-4 py-2.5 border outline-none ${darkMode ? "bg-neutral-900 border-white/10 text-white" : "bg-neutral-50 border-black/10"}`}
                      >
                        <option value="final">Final Term Exam</option>
                        <option value="midterm">Midterm Exam</option>
                        <option value="quiz">Interactive Quiz</option>
                        <option value="practical">Lab / Practical Exam</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black uppercase text-[#86868B] tracking-wider block">Examination calendar date:</label>
                      <input
                        type="date"
                        value={creationForm.examDate}
                        onChange={(e) => setCreationForm({ ...creationForm, examDate: e.target.value })}
                        className={`w-full text-xs font-bold rounded-2xl px-4 py-2.5 border outline-none ${darkMode ? "bg-neutral-900 border-white/10 text-white" : "bg-neutral-50 border-black/10"}`}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black uppercase text-[#86868B] tracking-wider block">Start Time (HH:MM):</label>
                        <input
                          type="text"
                          placeholder="09:00"
                          value={creationForm.startTime}
                          onChange={(e) => setCreationForm({ ...creationForm, startTime: e.target.value })}
                          className={`w-full text-xs font-bold rounded-2xl px-4 py-2.5 border outline-none ${darkMode ? "bg-neutral-900 border-white/10 text-white" : "bg-neutral-50 border-black/10"}`}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black uppercase text-[#86868B] tracking-wider block">End Time (HH:MM):</label>
                        <input
                          type="text"
                          placeholder="12:00"
                          value={creationForm.endTime}
                          onChange={(e) => setCreationForm({ ...creationForm, endTime: e.target.value })}
                          className={`w-full text-xs font-bold rounded-2xl px-4 py-2.5 border outline-none ${darkMode ? "bg-neutral-900 border-white/10 text-white" : "bg-neutral-50 border-black/10"}`}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black uppercase text-[#86868B] tracking-wider block">Hall room allotment location:</label>
                      <input
                        type="text"
                        placeholder="Room 403 or Seminar Hall C"
                        value={creationForm.roomNumber}
                        onChange={(e) => setCreationForm({ ...creationForm, roomNumber: e.target.value })}
                        className={`w-full text-xs font-bold rounded-2xl px-4 py-2.5 border outline-none ${darkMode ? "bg-neutral-900 border-white/10 text-white" : "bg-neutral-50 border-black/10"}`}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black uppercase text-[#86868B] tracking-wider block">Maximum Total Marks:</label>
                        <input
                          type="number"
                          placeholder="100"
                          value={creationForm.totalMarks}
                          onChange={(e) => setCreationForm({ ...creationForm, totalMarks: e.target.value })}
                          className={`w-full text-xs font-bold rounded-2xl px-4 py-2.5 border outline-none ${darkMode ? "bg-neutral-900 border-white/10 text-white" : "bg-neutral-50 border-black/10"}`}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black uppercase text-[#86868B] tracking-wider block">Minimum Passing Marks:</label>
                        <input
                          type="number"
                          placeholder="40"
                          value={creationForm.passingMarks}
                          onChange={(e) => setCreationForm({ ...creationForm, passingMarks: e.target.value })}
                          className={`w-full text-xs font-bold rounded-2xl px-4 py-2.5 border outline-none ${darkMode ? "bg-neutral-900 border-white/10 text-white" : "bg-neutral-50 border-black/10"}`}
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submittingExam}
                    className="w-full py-3 mt-4 bg-[#0071E3] hover:bg-[#0071E3]/80 text-white text-xs font-black uppercase tracking-widest rounded-2xl shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    {submittingExam ? "Configuring assessment slot..." : "Catalog Examination Schedule"}
                  </button>
                </form>
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
}
