import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  BookOpen,
  Calendar,
  Settings,
  LogOut,
  Search,
  Bell,
  FileText,
  Activity,
  ChevronRight,
  CreditCard,
  Check,
  AlertCircle,
  AlertTriangle,
  GraduationCap,
  Clock,
  Download,
  Users,
  ShieldCheck,
  TrendingUp,
  MapPin,
  ExternalLink,
  Lock,
  ChevronDown
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";
import api from "../lib/api.ts";
import { useToast } from "../context/ToastContext.tsx";

interface ParentPortalProps {
  user: any;
  onLogout: () => void;
}

export function ParentPortal({ user, onLogout }: ParentPortalProps) {
  const toast = useToast();
  const [children, setChildren] = useState<any[]>([]);
  const [selectedChild, setSelectedChild] = useState<any>(null);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [attendanceData, setAttendanceData] = useState<any>(null);
  const [resultsData, setResultsData] = useState<any>(null);
  const [examsData, setExamsData] = useState<any>(null);
  const [financeData, setFinanceData] = useState<any>(null);
  const [graduationData, setGraduationData] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);

  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [loading, setLoading] = useState<boolean>(true);
  const [tabLoading, setTabLoading] = useState<boolean>(false);
  const currentYear = useMemo(() => new Date().getFullYear(), []);

  // Load children linked to this parent account
  useEffect(() => {
    async function fetchChildren() {
      try {
        setLoading(true);
        const res = await api.get("/parent/student");
        if (res.data && res.data.children && res.data.children.length > 0) {
          setChildren(res.data.children);
          setSelectedChild(res.data.children[0]);
        } else {
          setChildren([]);
          setSelectedChild(null);
        }
      } catch (err: any) {
        toast.error(err.response?.data?.message || "Failed to load linked children records.");
      } finally {
        setLoading(false);
      }
    }
    fetchChildren();
  }, [toast]);

  const studentId = selectedChild?.studentId;

  const fetchDashboardData = useCallback(async () => {
    if (!studentId) return;

    try {
      setTabLoading(true);
      const res = await api.get(`/parent/dashboard?studentId=${studentId}`);
      setDashboardData(res.data);
    } catch (err: any) {
      toast.error("Failed to fetch dashboard summaries.");
    } finally {
      setTabLoading(false);
    }
  }, [studentId, toast]);

  const fetchAttendanceData = useCallback(async () => {
    try {
      setTabLoading(true);
      const res = await api.get(`/parent/attendance?studentId=${selectedChild.studentId}`);
      setAttendanceData(res.data);
    } catch (err: any) {
      toast.error("Failed to load attendance breakdown.");
    } finally {
      setTabLoading(false);
    }
  }, [selectedChild?.studentId, toast]);

  const fetchResultsData = useCallback(async () => {
    try {
      setTabLoading(true);
      const res = await api.get(`/parent/results?studentId=${selectedChild.studentId}`);
      setResultsData(res.data);
    } catch (err: any) {
      toast.error("Failed to compile marksheet details.");
    } finally {
      setTabLoading(false);
    }
  }, [selectedChild?.studentId, toast]);

  const fetchExamsData = useCallback(async () => {
    try {
      setTabLoading(true);
      const res = await api.get(`/parent/examinations?studentId=${selectedChild.studentId}`);
      setExamsData(res.data);
    } catch (err: any) {
      toast.error("Failed to query exam roster.");
    } finally {
      setTabLoading(false);
    }
  }, [selectedChild?.studentId, toast]);

  const fetchFinanceData = useCallback(async () => {
    try {
      setTabLoading(true);
      const res = await api.get(`/parent/finance?studentId=${selectedChild.studentId}`);
      setFinanceData(res.data);
    } catch (err: any) {
      toast.error("Failed to sync structural ledger data.");
    } finally {
      setTabLoading(false);
    }
  }, [selectedChild?.studentId, toast]);

  const fetchGraduationData = useCallback(async () => {
    try {
      setTabLoading(true);
      const res = await api.get(`/parent/graduation?studentId=${selectedChild.studentId}`);
      setGraduationData(res.data);
    } catch (err: any) {
      toast.error("Failed to fetch graduation clearance checklist.");
    } finally {
      setTabLoading(false);
    }
  }, [selectedChild?.studentId, toast]);

  const fetchNotifications = useCallback(async () => {
    try {
      setTabLoading(true);
      const res = await api.get("/parent/notifications");
      setNotifications(res.data);
    } catch (err: any) {
      toast.error("Failed to pull parents notifications feed.");
    } finally {
      setTabLoading(false);
    }
  }, [toast]);

  /**
   * Intentional coordination effect.
   * Tab-specific data depends on both the active tab and the
   * currently selected child. Centralizing fetch routing here
   * avoids duplicating tab-loading logic across tab buttons and
   * child selection handlers.
   */
  // Fetch tab-specific details when selecting a new tab or child
  const loadTabData = useCallback(() => {
    if (!selectedChild) return;

    switch (activeTab) {
      case "dashboard":
        fetchDashboardData();
        break;
      case "attendance":
        fetchAttendanceData();
        break;
      case "results":
        fetchResultsData();
        break;
      case "examinations":
        fetchExamsData();
        break;
      case "finance":
        fetchFinanceData();
        break;
      case "graduation":
        fetchGraduationData();
        break;
      case "notifications":
        fetchNotifications();
        break;
    }
  }, [
    activeTab,
    selectedChild,
    fetchAttendanceData,
    fetchDashboardData,
    fetchResultsData,
    fetchExamsData,
    fetchFinanceData,
    fetchGraduationData,
    fetchNotifications,
  ]);
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[80vh] space-y-4">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-slate-900 dark:border-neutral-200"></div>
        <p className="text-sm font-medium text-[#86868B]">Setting up secure Guardian workspace links...</p>
      </div>
    );
  }

  if (children.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[85vh] p-8 max-w-lg mx-auto text-center space-y-6">
        <div className="p-4 bg-amber-50 dark:bg-neutral-900 border border-amber-200 rounded-full">
          <AlertTriangle className="h-12 w-12 text-amber-500" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-neutral-100">No Student Profiles Linked</h1>
        <p className="text-sm leading-relaxed text-[#86868B]">
          There are currently no active students associated with this parent email profile. Please contact the University administration or your child to initiate a student linkage mapping.
        </p>
        <button
          onClick={onLogout}
          type="button"
          className="px-6 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition font-medium text-sm inline-flex items-center gap-2"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>
    );
  }

  const permissions = dashboardData?.permissions || {
    canViewAttendance: true,
    canViewResults: true,
    canViewFinance: true,
    canViewExaminations: true,
    canViewGraduation: true
  };

  return (
    <div className="min-h-screen bg-[#F5F5F7] dark:bg-black text-slate-900 dark:text-neutral-100 transition-colors duration-200">

      {/* Read-Only Top Header Guard */}
      <div className="bg-amber-50 dark:bg-yellow-950/20 border-b border-amber-200 dark:border-yellow-900/30 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-amber-600 dark:text-amber-500 animate-pulse" />
          <span className="text-xs font-semibold text-amber-800 dark:text-amber-400 uppercase tracking-wider">Guardian Active Viewport</span>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-amber-700 dark:text-amber-500">
          <Lock className="h-3.5 w-3.5" />
          Protected Read-Only Session
        </div>
      </div>

      <header className="bg-white dark:bg-neutral-950 border-b border-slate-200 dark:border-neutral-900 px-6 py-4 sticky top-0 z-30 shadow-sm transition-colors duration-200">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">

          {/* Logo & Parent Greeting */}
          <div className="flex items-center gap-4">
            <div className="p-2.5 bg-slate-900 dark:bg-neutral-800 rounded-xl text-white">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-neutral-100">UniERP Guardian</h1>
              <p className="text-xs text-[#86868B] font-medium">Signed in as {user.fullName}</p>
            </div>
          </div>

          {/* Child Picker & Actions */}
          <div className="flex flex-wrap items-center gap-3 md:self-end">

            {/* Child Selector */}
            <div className="relative">
              <select
                value={selectedChild?.studentId || ""}
                onChange={(e) => {
                  const sId = parseInt(e.target.value);
                  const child = children.find(c => c.studentId === sId);

                  if (child) {
                    setSelectedChild(child);
                    setActiveTab("dashboard");
                  }
                }}
                className="appearance-none bg-slate-50 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-lg px-4 py-2 pr-10 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-slate-900 transition cursor-pointer"
              >
                {children.map((child) => (
                  <option key={child.studentId} value={child.studentId}>
                    Child: {child.fullName} ({child.rollNumber})
                  </option>
                ))}
              </select>
              <ChevronDown className="h-4 w-4 text-[#86868B] absolute right-3.5 top-3 pointer-events-none" />
            </div>

            {/* Logout Button */}
            <button
              onClick={onLogout}
              type="button"
              className="px-4 py-2 rounded-lg bg-red-50 hover:bg-red-100 dark:bg-neutral-900 dark:hover:bg-neutral-850 border border-red-200 dark:border-neutral-800 text-red-600 transition font-semibold text-sm inline-flex items-center gap-1.5"
            >
              <LogOut className="h-4 w-4" /> Sign Out
            </button>
          </div>

        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">

        {/* Child Roster Details Card */}
        {selectedChild && (
          <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-900 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 transition-colors duration-200">
            <div className="space-y-2">
              <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 dark:bg-neutral-900 text-slate-800 dark:text-neutral-300 rounded-full">
                Active Ward Profile
              </span>
              <h2 className="text-xl font-bold tracking-tight mt-1">{selectedChild.fullName}</h2>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-[#86868B]">
                <span className="inline-flex items-center gap-1">
                  Roll #: <strong className="text-slate-900 dark:text-neutral-200 font-mono">{selectedChild.rollNumber}</strong>
                </span>
                <span className="h-1 w-1 bg-slate-300 rounded-full" />
                <span className="inline-flex items-center gap-1">
                  Email: <strong className="text-slate-900 dark:text-neutral-200">{selectedChild.email}</strong>
                </span>
                <span className="h-1 w-1 bg-slate-300 rounded-full" />
                <span className="inline-flex items-center gap-1">
                  Curr Semester: <strong className="text-slate-900 dark:text-neutral-200">Sem {selectedChild.currentSemester}</strong>
                </span>
              </div>
            </div>

            {/* Quick Status Pill */}
            <div className="flex gap-2">
              <div className="px-4 py-3 bg-slate-50 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl text-center min-w-[100px]">
                <p className="text-[10px] font-bold text-[#86868B] uppercase tracking-wider">Attendance</p>
                <p className="text-lg font-bold font-mono text-emerald-500 mt-0.5">
                  {dashboardData ? `${dashboardData.kpis.attendancePercentage}%` : "100%"}
                </p>
              </div>
              <div className="px-4 py-3 bg-slate-50 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl text-center min-w-[100px]">
                <p className="text-[10px] font-bold text-[#86868B] uppercase tracking-wider">CGPA</p>
                <p className="text-lg font-bold font-mono text-slate-900 dark:text-neutral-100 mt-0.5 animate-pulse-fade">
                  {dashboardData ? `${dashboardData.kpis.cgpa}` : "0.00"}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Modular Navigation Tabs */}
        <div className="border-b border-slate-200 dark:border-neutral-900 flex overflow-x-auto gap-6 scrollbar-none">
          {[
            { id: "dashboard", label: "Overview Hub", icon: FileText, show: true },
            { id: "attendance", label: "Attendance Report", icon: Activity, show: permissions.canViewAttendance },
            { id: "results", label: "Gradebook Sheets", icon: BookOpen, show: permissions.canViewResults },
            { id: "examinations", label: "Exam Schedules", icon: Calendar, show: permissions.canViewExaminations },
            { id: "finance", label: "Finance Ledger", icon: CreditCard, show: permissions.canViewFinance },
            { id: "graduation", label: "Graduation Tracker", icon: GraduationCap, show: permissions.canViewGraduation },
            { id: "notifications", label: "Alert Feeds", icon: Bell, show: true },
          ].filter(t => t.show).map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                loadTabData();
              }}
              type="button"
              className={`pb-4 px-1 text-sm font-semibold border-b-2 transition flex items-center gap-2 whitespace-nowrap ${activeTab === tab.id
                ? "border-slate-900 text-slate-900 dark:border-neutral-100 dark:text-neutral-100"
                : "border-transparent text-[#86868B] hover:text-slate-600 dark:hover:text-neutral-300"
                }`}
            >
              <tab.icon className="h-4.5 w-4.5" /> {tab.label}
            </button>
          ))}
        </div>

        {tabLoading ? (
          <div className="flex flex-col items-center justify-center min-h-[40vh] space-y-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900 dark:border-neutral-300"></div>
            <p className="text-xs text-[#86868B]">Syncing ERP databases...</p>
          </div>
        ) : (
          <div className="space-y-8 animate-fade-in">

            {/* Tab 1: Dashboard Overview */}
            {activeTab === "dashboard" && dashboardData && (
              <div className="space-y-8">

                {/* Visual KPI Grid */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">

                  {/* Attendance Card */}
                  <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-900 p-6 rounded-2xl space-y-4">
                    <p className="text-xs font-bold text-[#86868B] uppercase tracking-wider">Attendance Rate</p>
                    {permissions.canViewAttendance ? (
                      <div>
                        <p className="text-3xl font-extrabold font-mono tracking-tight text-emerald-500">
                          {dashboardData.kpis.attendancePercentage}%
                        </p>
                        <p className={`text-xs font-bold mt-1.5 ${dashboardData.kpis.attendanceRisk === "Defaulter" ? "text-red-500" : "text-emerald-500"
                          }`}>
                          Risk Class: {dashboardData.kpis.attendanceRisk}
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-red-500 font-semibold inline-flex items-center gap-1"><Lock className="h-3 w-3" /> Revoked by admin</p>
                    )}
                  </div>

                  {/* CGPA / SGPA Card */}
                  <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-900 p-6 rounded-2xl space-y-4">
                    <p className="text-xs font-bold text-[#86868B] uppercase tracking-wider">Cumulative GPA (CGPA)</p>
                    {permissions.canViewResults ? (
                      <div>
                        <p className="text-3xl font-extrabold font-mono tracking-tight text-slate-900 dark:text-neutral-150">
                          {dashboardData.kpis.cgpa}
                        </p>
                        <p className="text-xs font-bold text-[#86868B] mt-1.5">
                          Latest Semester: {dashboardData.kpis.sgpa} SGPA
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-red-500 font-semibold inline-flex items-center gap-1"><Lock className="h-3 w-3" /> Revoked by admin</p>
                    )}
                  </div>

                  {/* Dues Card */}
                  <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-900 p-6 rounded-2xl space-y-4">
                    <p className="text-xs font-bold text-[#86868B] uppercase tracking-wider">Outstanding Dues</p>
                    {permissions.canViewFinance ? (
                      <div>
                        <p className={`text-3xl font-extrabold font-mono tracking-tight ${dashboardData.kpis.outstandingBalance > 0 ? "text-amber-500" : "text-emerald-500"
                          }`}>
                          ₹{dashboardData.kpis.outstandingBalance.toLocaleString()}
                        </p>
                        <p className="text-xs font-bold text-[#86868B] mt-1.5">
                          {dashboardData.kpis.outstandingBalance > 0 ? "Payment clearance required" : "Treasury balance clear"}
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-red-500 font-semibold inline-flex items-center gap-1"><Lock className="h-3 w-3" /> Revoked by admin</p>
                    )}
                  </div>

                  {/* Grad Card */}
                  <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-900 p-6 rounded-2xl space-y-4">
                    <p className="text-xs font-bold text-[#86868B] uppercase tracking-wider">Graduation Status</p>
                    {permissions.canViewGraduation ? (
                      <div>
                        <p className="text-xl font-extrabold text-slate-800 dark:text-neutral-200 mt-1 uppercase">
                          {dashboardData.kpis.graduationStatus === "eligible" ? "Eligible" : dashboardData.kpis.graduationStatus === "graduated" ? " Degree Conferred" : "In Progress"}
                        </p>
                        <p className="text-xs font-semibold text-indigo-500 mt-3">
                          Earned: {dashboardData.kpis.graduationProgress}% credits
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-red-500 font-semibold inline-flex items-center gap-1"><Lock className="h-3 w-3" /> Revoked by admin</p>
                    )}
                  </div>

                </div>

                {/* Info Split: Recent Notifications Feed & Child Permission Rules */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

                  {/* Notifications Feed */}
                  <div className="md:col-span-2 bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-900 p-6 rounded-2xl space-y-4">
                    <h3 className="font-bold text-base tracking-tight inline-flex items-center gap-2">
                      Recent Safe Feeds & Warnings
                    </h3>

                    {dashboardData.recentNotifications.length === 0 ? (
                      <p className="text-sm text-[#86868B] py-8 text-center font-medium">No recent notifications issued to your account.</p>
                    ) : (
                      <div className="space-y-3.5">
                        {dashboardData.recentNotifications.map((notif: any) => (
                          <div key={notif.id} className="p-4 bg-slate-50 dark:bg-neutral-900 rounded-xl flex items-start gap-4">
                            <div className={`p-1.5 rounded-full ${notif.severity === "CRITICAL" ? "bg-red-50 text-red-600 dark:bg-red-950/20" : "bg-blue-50 text-blue-600 dark:bg-blue-950/20"
                              }`}>
                              <AlertCircle className="h-4.5 w-4.5" />
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs font-extrabold">{notif.title}</p>
                              <p className="text-xs text-[#86868B] font-medium leading-relaxed">{notif.message}</p>
                              <span className="text-[10px] text-[#86868B] block font-semibold">
                                {new Date(notif.createdAt * 1000).toLocaleString()}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Administrative Permissions Display */}
                  <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-900 p-6 rounded-2xl space-y-6">
                    <div>
                      <h3 className="font-bold text-base tracking-tight">Access Permissions</h3>
                      <p className="text-xs text-[#86868B] mt-1 font-medium">Verified settings by ERP control board.</p>
                    </div>

                    <div className="space-y-4">
                      {[
                        { label: "Attendance Report", key: "canViewAttendance" },
                        { label: "Grade Sheets", key: "canViewResults" },
                        { label: "Finance Ledger", key: "canViewFinance" },
                        { label: "Exam Rosters", key: "canViewExaminations" },
                        { label: "Graduation Evaluation", key: "canViewGraduation" }
                      ].map((perm) => (
                        <div key={perm.key} className="flex items-center justify-between border-b border-slate-100 dark:border-neutral-900 pb-2">
                          <span className="text-xs font-semibold text-slate-700 dark:text-neutral-300">{perm.label}</span>
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${permissions[perm.key]
                            ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30"
                            : "bg-red-50 text-red-600 dark:bg-red-950/30"
                            }`}>
                            {permissions[perm.key] ? "Authorized" : "Revoked"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>

              </div>
            )}

            {/* Tab 2: Attendance Report with Subject Breakdown */}
            {activeTab === "attendance" && attendanceData && (
              <div className="space-y-8 bg-white dark:bg-neutral-950 p-6 border border-slate-200 dark:border-neutral-900 rounded-2xl">
                <div>
                  <h3 className="font-bold text-lg tracking-tight">Cumulative Attendance Report</h3>
                  <p className="text-xs text-[#86868B] font-medium">Subject-by-subject present ratio and monthly progress trend.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

                  {/* Recharts Monthly Progress Column */}
                  <div className="md:col-span-2 space-y-3">
                    <p className="text-xs font-bold text-slate-700 dark:text-neutral-200">Attendance Ratio Monthly Progress</p>
                    <div className="h-64 border border-slate-200/60 dark:border-neutral-900 rounded-xl p-4 bg-slate-50 dark:bg-neutral-900/40">
                      {attendanceData.trend.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={attendanceData.trend}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="month" stroke="#86868B" fontSize={11} strokeWidth={0.5} />
                            <YAxis stroke="#86868B" domain={[0, 100]} fontSize={11} strokeWidth={0.5} />
                            <Tooltip formatter={(value) => [`${value}%`, 'Attendance']} />
                            <Bar dataKey="percentage" fill="#10B981" radius={[4, 4, 0, 0]} barSize={35} />
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-[#86868B]">Insufficient monthly histories.</div>
                      )}
                    </div>
                  </div>

                  {/* Summary Side Card */}
                  <div className="p-6 bg-slate-50 dark:bg-neutral-900 rounded-xl flex flex-col justify-between">
                    <div className="space-y-2">
                      <p className="text-xs font-extrabold text-[#86868B] uppercase tracking-wider">Cumulative Balance</p>
                      <p className="text-4xl font-extrabold font-mono text-emerald-500">{attendanceData.overall}%</p>
                      <p className="text-xs text-[#86868B] leading-relaxed">
                        A minimum of <strong>75.0%</strong> attendance is strictly required per course parameter to remain eligible for semester exam registration boards.
                      </p>
                    </div>

                    <div className={`mt-6 p-3 rounded-lg text-xs font-semibold flex items-center gap-2 ${attendanceData.overall >= 75.0 ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30" : "bg-red-50 text-red-600 dark:bg-red-950/30"
                      }`}>
                      <Check className="h-4 w-4" />
                      {attendanceData.overall >= 75.0 ? "Syllabus Compliance Status Clear" : "Attendance Shortage: Action Needed"}
                    </div>
                  </div>

                </div>

                {/* Breakdown List Table */}
                <div className="space-y-4">
                  <h4 className="font-bold text-sm">Course Subject Matrix</h4>
                  <div className="overflow-x-auto border border-slate-200 dark:border-neutral-900 rounded-xl">
                    <table className="w-full text-left text-xs font-medium border-collapse">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-neutral-900 border-b border-slate-100 dark:border-neutral-900 text-[#86868B]">
                          <th className="px-6 py-4">Subject</th>
                          <th className="px-6 py-4">Code</th>
                          <th className="px-6 py-4 text-center">Conducted Classes</th>
                          <th className="px-6 py-4 text-center">Classes Attended</th>
                          <th className="px-6 py-4 text-right">Attendance Ratio</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-neutral-900">
                        {attendanceData.subjects.map((sub: any) => (
                          <tr key={sub.courseCode} className="hover:bg-slate-50 dark:hover:bg-neutral-900/30 transition">
                            <td className="px-6 py-4.5 font-bold">{sub.courseName}</td>
                            <td className="px-6 py-4.5 font-mono font-semibold text-[#86868B]">{sub.courseCode}</td>
                            <td className="px-6 py-4.5 font-semibold text-center">{sub.total} classes</td>
                            <td className="px-6 py-4.5 font-semibold text-center">{sub.presents} presents</td>
                            <td className="px-6 py-4.5 text-right font-bold">
                              <span className={sub.percentage < 75.0 ? "text-red-500" : "text-emerald-500"}>
                                {sub.percentage}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* History list */}
                <div className="space-y-4">
                  <h4 className="font-bold text-sm">Recent Attendance Logs</h4>
                  <div className="overflow-x-auto border border-slate-200 dark:border-neutral-900 rounded-xl">
                    <table className="w-full text-left text-xs font-medium border-collapse">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-neutral-900 border-b border-slate-100 dark:border-neutral-900 text-[#86868B]">
                          <th className="px-6 py-4">Date</th>
                          <th className="px-6 py-4">Subject Course</th>
                          <th className="px-6 py-4 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-neutral-900">
                        {attendanceData.history.slice(0, 10).map((log: any) => (
                          <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-neutral-900/30">
                            <td className="px-6 py-3 font-mono font-bold">{log.date}</td>
                            <td className="px-6 py-3">{log.courseName}</td>
                            <td className="px-6 py-3 text-right">
                              <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-extrabold ${log.status === "present" ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"
                                }`}>
                                {log.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            )}

            {/* Tab 3: Results Worksheet */}
            {activeTab === "results" && resultsData && (
              <div className="space-y-8 bg-white dark:bg-neutral-950 p-6 border border-slate-200 dark:border-neutral-900 rounded-2xl">
                <div className="flex md:items-center justify-between gap-4 flex-col md:flex-row">
                  <div>
                    <h3 className="font-bold text-lg tracking-tight">Gradebook & Examination Cards</h3>
                    <p className="text-xs text-[#86868B] font-medium">Cumulative point indices, semester SGPA lists, and stand flags.</p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl text-center">
                    <span className="text-[10px] text-[#86868B] uppercase font-bold tracking-wider">Primary Grade Point Standing</span>
                    <p className="text-3xl font-extrabold text-blue-600 dark:text-blue-500 tracking-tight font-mono">{resultsData.cgpa} CGPA</p>
                    <p className="text-[10px] text-emerald-500 font-semibold mt-1">Class Standing: {resultsData.academicStanding}</p>
                  </div>
                </div>

                {/* SGPA curves progress chart */}
                <div className="space-y-3">
                  <p className="text-xs font-bold text-slate-700 dark:text-neutral-200">Point Progression per Academic Term</p>
                  <div className="h-64 border border-slate-200/60 dark:border-neutral-900 rounded-xl p-4 bg-slate-50 dark:bg-neutral-900/40">
                    {resultsData.gpaHistory.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={resultsData.gpaHistory}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} />
                          <XAxis dataKey="semester" stroke="#86868B" fontSize={11} tickFormatter={(val) => `Sem ${val}`} strokeWidth={0.5} />
                          <YAxis stroke="#86868B" domain={[0, 10]} fontSize={11} strokeWidth={0.5} />
                          <Tooltip formatter={(value) => [value, 'SGPA']} />
                          <Area type="monotone" dataKey="sgpa" stroke="#3B82F6" fill="#3B82F6" strokeWidth={2} fillOpacity={0.1} />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-[#86868B]">Incomplete grade evaluation sheets.</div>
                    )}
                  </div>
                </div>

                {/* Grade sheets breakdown */}
                <div className="space-y-4">
                  <h4 className="font-bold text-sm">Course Assessment Scores</h4>
                  <div className="overflow-x-auto border border-slate-200 dark:border-neutral-900 rounded-xl">
                    <table className="w-full text-left text-xs font-medium border-collapse">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-neutral-900 border-b border-slate-100 dark:border-neutral-900 text-[#86868B]">
                          <th className="px-6 py-4">Subject</th>
                          <th className="px-6 py-4">Code</th>
                          <th className="px-6 py-4 text-center">Subject Credits</th>
                          <th className="px-6 py-4 text-center">Grade Points</th>
                          <th className="px-6 py-4 text-right">Award Grade</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-neutral-900">
                        {resultsData.declaredGrades.map((grade: any) => (
                          <tr key={grade.courseCode} className="hover:bg-slate-50 dark:hover:bg-neutral-900/30">
                            <td className="px-6 py-4.5 font-bold">{grade.courseName}</td>
                            <td className="px-6 py-4.5 font-mono font-semibold text-[#86868B]">{grade.courseCode}</td>
                            <td className="px-6 py-4.5 font-semibold text-center">{grade.credits} Credits</td>
                            <td className="px-6 py-4.5 font-semibold text-center">{grade.gradePoints} / 10.0</td>
                            <td className="px-6 py-4.5 text-right font-extrabold font-mono text-slate-800 dark:text-neutral-200">
                              <span className={grade.grade === "F" ? "text-red-500" : "text-blue-500"}>
                                {grade.grade}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Supplementary Backlog warnings */}
                {resultsData.failedCoursesCount > 0 && (
                  <div className="p-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 rounded-xl flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-red-600">Active Board Overstanding Backlogs detected ({resultsData.failedCoursesCount})</p>
                      <p className="text-xs leading-relaxed text-[#86868B]">
                        The student currently holds failed course marks. Supplementary exam attempts must be registered as soon as the respective core scheduler publishes timings:
                      </p>
                      <ul className="text-xs pl-4 list-disc mt-2 text-slate-700 dark:text-neutral-300 font-semibold space-y-1">
                        {resultsData.supplementaryRequirements.map((reqStr: string) => (
                          <li key={reqStr}>{reqStr}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

              </div>
            )}

            {/* Tab 4: Examination schedules and seating */}
            {activeTab === "examinations" && examsData && (
              <div className="space-y-8 bg-white dark:bg-neutral-950 p-6 border border-slate-200 dark:border-neutral-900 rounded-2xl">
                <div>
                  <h3 className="font-bold text-lg tracking-tight">Active Exam Calendars & Admit Slots</h3>
                  <p className="text-xs text-[#86868B] font-medium">Timetables, halls, seating desk numbers, and official university hall passes.</p>
                </div>

                {examsData.schedules.length === 0 ? (
                  <p className="text-sm text-[#86868B] py-10 text-center font-medium">No formal exam schedules mapped for this term.</p>
                ) : (
                  <div className="space-y-6">

                    {/* Admit Hall Card indicators */}
                    <div className="p-4 bg-blue-50 dark:bg-neutral-900 border border-blue-200 dark:border-neutral-800 rounded-xl flex items-center justify-between flex-wrap gap-4">
                      <div className="flex items-center gap-3">
                        <Check className="h-5 w-5 text-blue-600" />
                        <div>
                          <p className="text-xs font-bold text-blue-800 dark:text-blue-400">Official Board Hall Passes Available</p>
                          <p className="text-[10px] text-[#86868B]">Admit card number printed on registration receipts below.</p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold px-2.5 py-1 bg-green-500 text-white rounded-full">Cleared and Verified</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {examsData.schedules.map((ex: any) => {
                        const matchingSeat = examsData.seating.find((s: any) => s.examId === ex.examId);

                        return (
                          <div key={ex.id} className="p-5 border border-slate-200 dark:border-neutral-800 rounded-xl bg-slate-50 dark:bg-neutral-900/35 space-y-4">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-mono px-2 py-0.5 bg-slate-250 dark:bg-neutral-800 rounded text-slate-700 dark:text-neutral-300">
                                {ex.courseCode}
                              </span>
                              <span className="text-[10px] font-bold text-blue-500 uppercase tracking-wild bg-blue-50 dark:bg-blue-950/20 px-2 py-0.5 rounded">
                                Admit: {ex.admitCardNumber || "Verified"}
                              </span>
                            </div>

                            <div className="space-y-1">
                              <h4 className="font-bold text-sm tracking-tight">{ex.courseName}</h4>
                              <p className="text-xs font-semibold text-blue-600 capitalize">{ex.examName} ({ex.examType})</p>
                            </div>

                            <hr className="border-slate-200/55 dark:border-neutral-800" />

                            <div className="grid grid-cols-2 gap-3 text-xs font-semibold">
                              <div>
                                <p className="text-[#86868B] text-[10px] font-bold uppercase">Date & Hours</p>
                                <p className="mt-0.5 text-slate-800 dark:text-neutral-200">{new Date(ex.examDate).toLocaleDateString()}</p>
                                <p className="text-[#86868B] text-[10px] mt-0.5">{ex.startTime} - {ex.endTime}</p>
                              </div>
                              <div>
                                <p className="text-[#86868B] text-[10px] font-bold uppercase">Location Hall</p>
                                <p className="mt-0.5 text-slate-800 dark:text-neutral-200">Room {ex.roomNumber}</p>
                                <p className="text-[10px] text-indigo-500 mt-0.5 font-bold">
                                  {matchingSeat ? `Row ${matchingSeat.rowNumber}, Column ${matchingSeat.columnNumber} (Desk: ${matchingSeat.deskCode})` : "Desk allotment unverified"}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                  </div>
                )}
              </div>
            )}

            {/* Tab 5: Dynamic Transaction history ledger */}
            {activeTab === "finance" && financeData && (
              <div className="space-y-8 bg-white dark:bg-neutral-950 p-6 border border-slate-200 dark:border-neutral-900 rounded-2xl">
                <div className="flex md:items-center justify-between gap-4 flex-col md:flex-row border-b border-slate-100 dark:border-neutral-900 pb-6">
                  <div>
                    <h3 className="font-bold text-lg tracking-tight">University Ledger Reports</h3>
                    <p className="text-xs text-[#86868B] font-medium">Credit processing receipts, manual debits, allowances, and outstanding calculations.</p>
                  </div>

                  <div className="p-4 bg-slate-50 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-850 rounded-xl text-center min-w-[200px]">
                    <span className="text-[10px] text-[#86868B] uppercase font-bold">ERP Treasury Net Dues</span>
                    <p className={`text-3xl font-extrabold tracking-tight font-mono ${financeData.outstandingBalance > 0 ? "text-amber-500" : "text-emerald-500"
                      }`}>
                      ₹{financeData.outstandingBalance.toLocaleString()}
                    </p>
                    <p className="text-[10px] text-[#86868B] mt-1 font-semibold">
                      {financeData.outstandingBalance > 0 ? "Please wire pending balances" : "All Accounts Clear"}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                  {[
                    { label: "Base & Debits", value: financeData.totalCharges, color: "text-slate-900 dark:text-neutral-200" },
                    { label: "Payments (Credit)", value: financeData.totalPayments, color: "text-emerald-500" },
                    { label: "Scholarships", value: financeData.totalScholarships, color: "text-indigo-500" },
                    { label: "Treasury Refunds", value: financeData.totalRefunds, color: "text-red-500" }
                  ].map((it) => (
                    <div key={it.label} className="p-4 bg-slate-50 dark:bg-neutral-900 rounded-xl space-y-1">
                      <p className="text-[10px] font-bold text-[#86868B] uppercase">{it.label}</p>
                      <p className={`text-lg font-bold font-mono ${it.color}`}>₹{it.value.toLocaleString()}</p>
                    </div>
                  ))}
                </div>

                {/* Transaction list */}
                <div className="space-y-4">
                  <h4 className="font-bold text-sm">Receipts & Allowance Timeline</h4>
                  <div className="overflow-x-auto border border-slate-200 dark:border-neutral-900 rounded-xl">
                    <table className="w-full text-left text-xs font-medium border-collapse">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-neutral-900 border-b border-slate-100 dark:border-neutral-900 text-[#86868B]">
                          <th className="px-6 py-4">Transaction Code</th>
                          <th className="px-6 py-4">Date</th>
                          <th className="px-6 py-4">Description Category</th>
                          <th className="px-6 py-4">Status</th>
                          <th className="px-6 py-4 text-right">Sum Change</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-neutral-900">
                        {financeData.ledgerHistory.map((tx: any) => (
                          <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-neutral-900/30">
                            <td className="px-6 py-4 font-mono font-bold text-[#86868B]">{tx.transactionId || `TXN-REF-${tx.id}`}</td>
                            <td className="px-6 py-4 font-mono">{new Date(tx.createdAt).toLocaleDateString()}</td>
                            <td className="px-6 py-4 font-semibold capitalize">{tx.description || tx.type}</td>
                            <td className="px-6 py-4">
                              <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-emerald-50 text-emerald-600">
                                {tx.status}
                              </span>
                            </td>
                            <td className={`px-6 py-4 text-right font-bold font-mono ${tx.type === "credit" || tx.type === "scholarship" ? "text-emerald-500" : "text-red-500"
                              }`}>
                              {tx.type === "credit" || tx.type === "scholarship" ? "+" : "-"} ₹{tx.amount.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            )}

            {/* Tab 6: Graduation clearance tracker */}
            {activeTab === "graduation" && graduationData && (
              <div className="space-y-8 bg-white dark:bg-neutral-950 p-6 border border-slate-200 dark:border-neutral-900 rounded-2xl">
                <div className="flex md:items-center justify-between gap-4 flex-col md:flex-row">
                  <div>
                    <h3 className="font-bold text-lg tracking-tight">Active Academic Graduation Audits</h3>
                    <p className="text-xs text-[#86868B] font-medium">Compliance validations for core credits, library dues, financial locks, and senate degree awards.</p>
                  </div>

                  <span className={`px-4 py-2 border rounded-xl text-xs font-bold uppercase tracking-wider text-center ${graduationData.status === "eligible" || graduationData.status === "approved" || graduationData.status === "graduated"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-600"
                    : "bg-amber-50 border-amber-200 text-amber-500"
                    }`}>
                    SENATE STATUS: {graduationData.status}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="space-y-2.5">
                  <div className="flex justify-between items-center text-xs font-bold">
                    <span>Credit Achievements Timeline</span>
                    <span>{graduationData.completedCredits} / {graduationData.totalRequiredCredits} Credits ({Math.round((graduationData.completedCredits / graduationData.totalRequiredCredits) * 100)}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-neutral-900 h-3 rounded-full overflow-hidden">
                    <div
                      className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, (graduationData.completedCredits / graduationData.totalRequiredCredits) * 100)}%` }}
                    />
                  </div>
                </div>

                {/* Checklist criteria */}
                <div className="space-y-4">
                  <h4 className="font-bold text-sm">Automated ERP Senate Audit Checklist</h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                    {[
                      {
                        title: "Credit Threshold Reached",
                        desc: `Minimum required credit bar is ${graduationData.totalRequiredCredits}. Student completed ${graduationData.completedCredits}.`,
                        isPassed: graduationData.completedCredits >= graduationData.totalRequiredCredits
                      },
                      {
                        title: "Core Curriculum Clearance",
                        desc: "No failed marks pending over fundamental pre-requisite course syllabi.",
                        isPassed: !graduationData.failedCoreCourses
                      },
                      {
                        title: "Treasury and Balance Settlement",
                        desc: "Zero outstanding university tuition balances on current student accounts.",
                        isPassed: !graduationData.hasFinancialHold
                      },
                      {
                        title: "Disciplinary Board Clearance",
                        desc: "Clean behavioral status without active administrative locks.",
                        isPassed: !graduationData.hasDisciplinaryHold
                      }
                    ].map((crit) => (
                      <div key={crit.title} className="p-4 border border-slate-105 dark:border-neutral-850 rounded-xl flex items-start gap-4">
                        <div className={`p-1 rounded-full ${crit.isPassed ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"
                          }`}>
                          {crit.isPassed ? <Check className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs font-bold">{crit.title}</p>
                          <p className="text-[10px] text-[#86868B] font-medium leading-relaxed">{crit.desc}</p>
                        </div>
                      </div>
                    ))}

                  </div>
                </div>

              </div>
            )}

            {/* Tab 7: Alert feeds */}
            {activeTab === "notifications" && (
              <div className="space-y-8 bg-white dark:bg-neutral-950 p-6 border border-slate-200 dark:border-neutral-900 rounded-2xl">
                <div>
                  <h3 className="font-bold text-lg tracking-tight">Parent Administrative Feed</h3>
                  <p className="text-xs text-[#86868B] font-medium">Historical timelines of notices, academic alerts, and balance due warnings.</p>
                </div>

                {notifications.length === 0 ? (
                  <p className="text-sm text-[#86868B] py-12 text-center font-medium">No system notifications or historical alerts mapped.</p>
                ) : (
                  <div className="space-y-4">
                    {notifications.map((notif) => (
                      <div key={notif.id} className="p-5 border border-slate-150 dark:border-neutral-900 rounded-xl bg-slate-50 dark:bg-neutral-900/25 flex items-start gap-4">
                        <div className={`p-1.5 rounded-full ${notif.severity === "CRITICAL" ? "bg-red-50 text-red-600 dark:bg-red-950/20" : "bg-blue-50 text-blue-600 dark:bg-blue-950/20"
                          }`}>
                          <AlertCircle className="h-5 w-5" />
                        </div>
                        <div className="space-y-1 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold">{notif.title}</span>
                            <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${notif.severity === "CRITICAL" ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"
                              }`}>
                              {notif.severity}
                            </span>
                          </div>
                          <p className="text-[#86868B] font-medium mt-1 leading-relaxed">{notif.message}</p>
                          <span className="text-[10px] text-[#86868B] font-bold block mt-3">
                            Logged: {new Date(notif.createdAt * 1000).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>
        )}

      </main>

      <footer className="max-w-7xl mx-auto px-6 py-12 border-t border-slate-200 dark:border-neutral-900 text-center text-[#86868B] text-xs font-medium space-y-2 transition-colors duration-200">
        <p>© {currentYear} UniERP Institutional Workspace Academic Registry.</p>
        <p className="text-[10px]">Secure multi-lateral portal verification protocols active.</p>
      </footer>

    </div>
  );
}
