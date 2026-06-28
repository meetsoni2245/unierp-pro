import { useState, useEffect, useMemo, useCallback } from "react";
import {
  AlertTriangle,
  TrendingUp,
  Calculator,
  AlertCircle,
  CheckCircle2,
  Award,
  BookOpen,
  Users,
  CheckSquare,
  Building2,
  ChevronRight,
  Search,
  BarChart2,
  Calendar,
  Layers,
  Sparkles
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  Legend,
  PieChart,
  Pie
} from "recharts";
import api from "../lib/api.ts";

interface AttendanceAnalyticsV1Props {
  user: {
    id: number;
    email: string;
    fullName: string;
    role: string;
  };
  darkMode?: boolean;
  showNotify: (message: string, type?: "success" | "error" | "info") => void;
}

export default function AttendanceAnalyticsV1({ user, darkMode = false, showNotify }: AttendanceAnalyticsV1Props) {
  // Global View States
  const [activeSubTab, setActiveSubTab] = useState<"student" | "faculty" | "hod" | "admin">("student");
  const [prevRole, setPrevRole] = useState(user.role);
  const [loading, setLoading] = useState(true);
  const [analyticsData, setAnalyticsData] = useState<any>(null);

  // Filters State
  const [selectedSessionId, setSelectedSessionId] = useState<string>("");
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string>("");

  // Search Filter for Compliance & Defaulters list
  const [complianceSearch, setComplianceSearch] = useState("");
  const [defaulterSearch, setDefaulterSearch] = useState("");

  // Academic sessions dropdown populate
  const [sessionsList, setSessionsList] = useState<any[]>([]);

  // Auto route the initial tab based on role permissions
  if (user.role !== prevRole) {
    setPrevRole(user.role);

    if (user.role === "student") {
      setActiveSubTab("student");
    } else if (user.role === "faculty") {
      setActiveSubTab("faculty");
    } else {
      setActiveSubTab("admin");
    }
  }

  // Fetch available academic sessions to toggle history
  useEffect(() => {
    api.get("/academic/sessions")
      .then((res) => {
        const sessions = Array.isArray(res.data) ? res.data : (res.data?.results || []);
        setSessionsList(sessions);
        const active = sessions.find((s: any) => s.status === "active");
        if (active) {
          setSelectedSessionId(String(active.id));
        }
      })
      .catch((err) => console.error("Failed to load sessions list", err));
  }, []);

  // Primary Data Fetch Loop with parameter overrides
  const fetchAnalytics = useCallback((
    sessionId = selectedSessionId,
    courseId = selectedCourseId,
    departmentId = selectedDepartmentId
  ) => {
    setLoading(true);
    let url = `/attendance/analytics/detailed?`;
    if (sessionId) url += `sessionId=${sessionId}&`;
    if (courseId) url += `courseId=${courseId}&`;
    if (departmentId) url += `departmentId=${departmentId}&`;

    api.get(url)
      .then((res) => {
        setAnalyticsData(res.data);
        // Pre-fill dropdown selections if not already selected
        if (res.data) {
          if (!departmentId && res.data.departmentsList?.length > 0) {
            setSelectedDepartmentId(String(res.data.departmentsList[0].id));
          }
          if (!courseId && res.data.facultyCoursesList?.length > 0) {
            setSelectedCourseId(String(res.data.facultyCoursesList[0].id));
          }
        }
      })
      .catch((err) => {
        console.error("Failed to fetch detailed attendance statistics", err);
        showNotify("Error retrieving attendance system diagnostics", "error");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [selectedSessionId, selectedCourseId, selectedDepartmentId, showNotify]);
  /**
   * Intentional cascading initialization:
   * Department selection determines available courses,
   * and course selection determines analytics scope.
   * Auto-selection is required for Attendance Analytics UX.
   */
  // Re-run whenever filters change
  useEffect(() => {
    if (
      selectedSessionId ||
      selectedCourseId ||
      selectedDepartmentId
    ) {
      fetchAnalytics();
    }
  }, [fetchAnalytics]);

  // Handle Event Bus Trigger Simulation (Refreshes metrics)
  const handleSimulateRefresh = () => {
    fetchAnalytics();
    showNotify("Analytics recalculated and synchronized successfully!", "success");
  };

  // Safe color utility classes
  const getThemeBg = () => darkMode ? "bg-[#1C1C1E] text-white border-white/10" : "bg-white text-black border-black/[0.05] shadow-sm";
  const getSubCardBg = () => darkMode ? "bg-white/[0.02]" : "bg-neutral-50";

  // Compute calculated metrics
  const displaySessionName = analyticsData?.activeSession
    ? `${analyticsData.activeSession.semesterName} (${analyticsData.activeSession.academicYear})`
    : "No active session loaded";

  return (
    <div className="space-y-6">
      {/* Dynamic Header Hub */}
      <div className={`p-6 rounded-[28px] border ${getThemeBg()} flex flex-col md:flex-row justify-between items-start md:items-center gap-4`}>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="bg-emerald-500/10 text-emerald-500 text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-full">
              Attendance Analytics v1
            </span>
            <span className="bg-blue-500/10 text-blue-500 text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-full flex items-center gap-1 animate-pulse">
              <Sparkles size={8} /> Event-Linked
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">Analytics Command Deck.</h2>
          <p className="text-xs text-[#86868B] font-medium">
            Active Semester Context: <strong className="text-blue-500">{displaySessionName}</strong>
          </p>
        </div>

        {/* Action controls & Filters */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Simulation Event trigger representing event bus */}
          <button
            onClick={handleSimulateRefresh}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0071E3] hover:bg-blue-600 text-white transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <TrendingUp size={13} /> Synchronize Live
          </button>

          {/* Academic Session Filter Select */}
          <div className="flex items-center gap-1.5">
            <label className="text-[10px] uppercase font-black text-[#86868B] leading-none">Session:</label>
            <select
              value={selectedSessionId}
              onChange={(e) => {
                const nextSessionId = e.target.value;
                setSelectedSessionId(nextSessionId);
                fetchAnalytics(nextSessionId, selectedCourseId, selectedDepartmentId);
              }}
              className={`text-xs font-bold rounded-xl px-3 py-2 border outline-none ${darkMode ? "bg-neutral-900 border-white/10 text-white" : "bg-white border-black/[0.08]"}`}
            >
              {sessionsList.map((s: any) => (
                <option key={s.id} value={s.id}>
                  {s.semesterName} ({s.academicYear}) {s.status === "active" ? "[Active]" : "[Past]"}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Role Selector Navigation (Visible to Admin and Faculty only) */}
      {(user.role === "admin" || user.role === "faculty") && (
        <div className={`p-1.5 rounded-full border flex flex-wrap gap-1 w-fit max-w-full overflow-x-auto ${darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-neutral-100 border-black/[0.05]"}`}>
          <button
            onClick={() => setActiveSubTab("student")}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${activeSubTab === "student" ? "bg-black text-white dark:bg-white dark:text-black shadow-sm" : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"}`}
          >
            My Analytics
          </button>
          <button
            onClick={() => setActiveSubTab("faculty")}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${activeSubTab === "faculty" ? "bg-black text-white dark:bg-white dark:text-black shadow-sm" : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"}`}
          >
            Faculty Dashboard
          </button>
          <button
            onClick={() => setActiveSubTab("hod")}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${activeSubTab === "hod" ? "bg-black text-white dark:bg-white dark:text-black shadow-sm" : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"}`}
          >
            HOD Department diagnostics
          </button>
          {user.role === "admin" && (
            <button
              onClick={() => setActiveSubTab("admin")}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${activeSubTab === "admin" ? "bg-black text-white dark:bg-white dark:text-black shadow-sm" : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"}`}
            >
              Institutional Overview
            </button>
          )}
        </div>
      )}

      {/* Main Content Pane */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
          <div className={`h-36 rounded-3xl ${darkMode ? "bg-white/10" : "bg-black/5"}`} />
          <div className={`h-36 rounded-3xl ${darkMode ? "bg-white/10" : "bg-black/5"}`} />
          <div className={`h-36 rounded-3xl ${darkMode ? "bg-white/10" : "bg-black/5"}`} />
          <div className={`md:col-span-3 h-96 rounded-3xl ${darkMode ? "bg-white/10" : "bg-black/5"}`} />
        </div>
      ) : (
        <div className="space-y-8">

          {/* ========================================================= */}
          {/* 1. STUDENT VIEW PANE                                      */}
          {/* ========================================================= */}
          {activeSubTab === "student" && (
            analyticsData?.student ? (
              <div className="space-y-6">
                {/* Risk alarm banner */}
                {analyticsData.student.overallPercentage < 75 && (
                  <div className="p-5 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-start gap-3.5">
                    <AlertTriangle className="text-red-500 flex-shrink-0 mt-0.5" size={20} />
                    <div>
                      <h4 className="text-red-500 font-bold text-sm">BARRED EXAM ELIGIBILITY RISK DETECTED</h4>
                      <p className="text-xs text-red-500/80 font-medium mt-1">
                        Your overall attendance rate is currently <strong>{analyticsData.student.overallPercentage}%</strong>, below the mandatory 75% limit. You must attend consecutive lectures to recover standing.
                      </p>
                    </div>
                  </div>
                )}

                {/* Scorecards Row */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* KPI 1: Overall rate */}
                  <div className={`p-6 rounded-[24px] border ${getThemeBg()} flex flex-col justify-between h-40`}>
                    <div className="flex justify-between items-start">
                      <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#86868B]">Semester Standing</span>
                      <Award className={analyticsData.student.overallPercentage >= 75 ? "text-emerald-500" : "text-red-500"} size={20} />
                    </div>
                    <div>
                      <h3 className="text-3xl font-extrabold tracking-tight">{analyticsData.student.overallPercentage}%</h3>
                      <div className="w-full bg-black/[0.05] dark:bg-white/[0.05] h-1.5 rounded-full mt-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${analyticsData.student.overallPercentage >= 75 ? "bg-[#34C759]" : "bg-[#FF3B30]"}`}
                          style={{ width: `${analyticsData.student.overallPercentage}%` }}
                        />
                      </div>
                      <span className="text-[9px] text-[#86868B] font-bold uppercase tracking-tight block mt-1.5">75.0% Institutional Requirement</span>
                    </div>
                  </div>

                  {/* KPI 2: Lecture totals */}
                  <div className={`p-6 rounded-[24px] border ${getThemeBg()} flex flex-col justify-between h-40`}>
                    <div className="flex justify-between items-start">
                      <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#86868B]">Class Attendance</span>
                      <CheckCircle2 className="text-[#0071E3]" size={20} />
                    </div>
                    <div>
                      <h3 className="text-3xl font-extrabold tracking-tight">
                        {analyticsData.student.attended} <span className="text-lg text-[#86868B] font-medium">/ {analyticsData.student.total}</span>
                      </h3>
                      <div className="flex justify-between items-center text-[10px] font-bold mt-2 text-[#86868B]">
                        <span className="text-emerald-500">{analyticsData.student.attended} Present</span>
                        <span>{analyticsData.student.total - analyticsData.student.attended} Absent/Late</span>
                      </div>
                    </div>
                  </div>

                  {/* KPI 3: Risk level */}
                  <div className={`p-6 rounded-[24px] border lg:col-span-1 ${getThemeBg()} flex flex-col justify-between h-40`}>
                    <div className="flex justify-between items-start">
                      <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#86868B]">Profile Standing</span>
                      <AlertCircle className={analyticsData.student.risk.color === "red" ? "text-red-500" : analyticsData.student.risk.color === "amber" ? "text-amber-500" : "text-emerald-500"} size={20} />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] uppercase font-black ${analyticsData.student.risk.level === "CRITICAL" ? "bg-red-500/15 text-red-500" :
                          analyticsData.student.risk.level === "CAUTION" ? "bg-amber-500/15 text-amber-500" : "bg-emerald-500/15 text-emerald-500"
                          }`}>
                          {analyticsData.student.risk.level}
                        </span>
                      </div>
                      <p className="text-[10px] text-[#86868B] font-bold mt-1 max-w-full line-clamp-2 leading-snug">
                        {analyticsData.student.risk.message}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Subject-Wise & Recovery Calculator Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Subject wise attendance list */}
                  <div className={`p-6 rounded-[28px] border lg:col-span-2 ${getThemeBg()} space-y-4`}>
                    <h3 className="font-extrabold text-lg tracking-tight flex items-center gap-2">
                      <BookOpen size={16} /> Course Standing Matrix
                    </h3>
                    <div className="space-y-4">
                      {analyticsData.student.subjectwise?.map((sub: any) => (
                        <div key={sub.courseId} className={`p-4 rounded-2xl ${getSubCardBg()} border border-black/[0.02] dark:border-white/5 space-y-1.5`}>
                          <div className="flex justify-between items-center text-xs font-bold w-full">
                            <div className="truncate max-w-[200px]">
                              <span className="text-[#86868B] text-[10px] uppercase block font-medium">{sub.courseCode}</span>
                              <span className="text-sm font-black">{sub.courseName}</span>
                            </div>
                            <span className={sub.percentage >= 75 ? "text-emerald-500 font-extrabold" : "text-red-500 font-extrabold"}>
                              {sub.percentage}% ({sub.present}/{sub.total})
                            </span>
                          </div>

                          <div className="w-full bg-black/[0.05] dark:bg-white/[0.05] h-1.5 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${sub.percentage >= 75 ? "bg-emerald-500" : "bg-red-500"}`}
                              style={{ width: `${sub.percentage}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Recovery Calculator box */}
                  <div className={`p-6 rounded-[28px] border ${getThemeBg()} space-y-4 flex flex-col justify-between`}>
                    <div>
                      <h3 className="font-extrabold text-lg tracking-tight flex items-center gap-2">
                        <Calculator size={16} fill="none" /> Recovery Calculator
                      </h3>
                      <p className="text-xs text-[#86868B] leading-relaxed font-medium mt-1">
                        Find out how many consecutive lectures you need to attend without fail from today to elevate your standing.
                      </p>

                      <div className="space-y-3.5 mt-4">
                        {analyticsData.student.recovery?.map((rec: any) => (
                          <div key={rec.target} className={`p-3 rounded-xl border border-black/[0.03] dark:border-white/5 flex justify-between items-center ${getSubCardBg()}`}>
                            <div className="space-y-0.5">
                              <span className="text-[10px] font-black uppercase text-[#86868B]">Target Rate</span>
                              <h4 className="text-sm font-black text-[#1D1D1F] dark:text-white">{rec.target}% Limit</h4>
                            </div>
                            <span className={`text-[11px] font-black uppercase px-2.5 py-1 rounded-lg ${rec.requiredClasses === 0 ? "bg-emerald-500/10 text-emerald-500" : "bg-[#0071E3]/10 text-[#0071E3]"
                              }`}>
                              {rec.requiredClasses === 0 ? "Achieved" : `+ ${rec.requiredClasses} Classes`}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="p-3 text-[10px] bg-sky-500/10 text-sky-600 rounded-xl font-medium leading-relaxed">
                      💡 Tip: Every singular lecture attendance increases overall hours. Attend lab exercises regularly.
                    </div>
                  </div>
                </div>

                {/* Chronological Trend Chart */}
                <div className={`p-6 rounded-[28px] border ${getThemeBg()} space-y-4`}>
                  <div>
                    <h3 className="font-extrabold text-lg tracking-tight">Chronological Engagement Timeline</h3>
                    <p className="text-xs text-[#86868B] font-medium">Daily attendance updates across all mapped classes in the active semester.</p>
                  </div>

                  <div className="h-64 w-full">
                    {analyticsData.student.trend && analyticsData.student.trend.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={analyticsData.student.trend}>
                          <defs>
                            <linearGradient id="studentGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#0071E3" stopOpacity={0.25} />
                              <stop offset="95%" stopColor="#0071E3" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" opacity={darkMode ? 0.05 : 0.1} />
                          <XAxis dataKey="date" tickLine={false} style={{ fontSize: 9, fill: '#86868B', fontWeight: 'bold' }} />
                          <YAxis tickLine={false} style={{ fontSize: 9, fill: '#86868B', fontWeight: 'bold' }} />
                          <Tooltip contentStyle={{ borderRadius: 12, backgroundColor: darkMode ? '#1D1D1F' : '#FFF', borderColor: 'rgba(0,0,0,0.1)', fontSize: 10, fontWeight: 'bold' }} />
                          <Area type="monotone" dataKey="status" stroke="#0071E3" strokeWidth={2} fillOpacity={1} fill="url(#studentGrad)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-[#86868B] gap-1.5 py-12">
                        <TrendingUp size={24} className="opacity-25" />
                        <span className="text-xs font-semibold select-none">No timeline signals recorded for today</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className={`p-12 text-center rounded-[28px] border ${getThemeBg()}`}>
                <AlertCircle className="mx-auto text-[#86868B] mb-2" size={24} />
                <span className="text-sm font-semibold text-[#86868B] block">No Student Attendance Profile detected</span>
                <p className="text-xs text-[#86868B]/70 max-w-sm mx-auto mt-0.5">Please ensure your enrollment status is activated for the active semester.</p>
              </div>
            )
          )}


          {/* ========================================================= */}
          {/* 2. FACULTY DASHBOARD VIEW                                 */}
          {/* ========================================================= */}
          {activeSubTab === "faculty" && (
            analyticsData?.faculty ? (
              <div className="space-y-6">
                {/* Faculty filter selections bar */}
                <div className={`p-4 rounded-2xl border ${getThemeBg()} flex flex-col sm:flex-row justify-between items-center gap-3`}>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#86868B] uppercase tracking-wider block">Assigned Catalog Toggle:</span>
                    <select
                      value={selectedCourseId}
                      onChange={(e) => {
                        setSelectedCourseId(e.target.value);
                      }}
                      className={`text-xs font-bold rounded-xl px-3 py-1.5 border outline-none ${darkMode ? "bg-neutral-900 border-white/10 text-white" : "bg-white border-black/[0.08]"}`}
                    >
                      {analyticsData.facultyCoursesList?.map((cr: any) => (
                        <option key={cr.id} value={cr.id}>
                          {cr.code} - {cr.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <span className="text-[10px] font-extrabold text-[#0071E3] uppercase bg-blue-500/10 px-3 py-1 rounded-full text-right">
                    Analyzing Course Average Roster: {analyticsData.faculty.checkedRate} Students Connected
                  </span>
                </div>

                {/* Faculty Main Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* KPI 1: Course Class average */}
                  <div className={`p-6 rounded-[24px] border ${getThemeBg()} flex flex-col justify-between h-36`}>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#86868B]">Lectured Class Average</span>
                    <div>
                      <h3 className="text-3xl font-extrabold tracking-tight">{analyticsData.faculty.classAverage}%</h3>
                      <p className="text-[9px] text-[#86868B] font-bold uppercase mt-1">Average participation density</p>
                    </div>
                  </div>

                  {/* KPI 2: Attendance records mapped */}
                  <div className={`p-6 rounded-[24px] border ${getThemeBg()} flex flex-col justify-between h-36`}>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#86868B]">Enrolled Defaulter Count</span>
                    <div>
                      <h3 className="text-3xl font-extrabold text-red-500 tracking-tight">{analyticsData.faculty.defaulters?.length}</h3>
                      <p className="text-[9px] text-red-400 font-bold uppercase mt-1">Below required 75% bar</p>
                    </div>
                  </div>

                  {/* KPI 3: Total attendance sessions taken */}
                  <div className={`p-6 rounded-[24px] border ${getThemeBg()} flex flex-col justify-between h-36`}>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#86868B]">System log footprint</span>
                    <div>
                      <h3 className="text-3xl font-extrabold text-[#0071E3] tracking-tight">{analyticsData.faculty.totalLogs}</h3>
                      <p className="text-[9px] text-blue-500 font-bold uppercase mt-1">Total physical hour marks stored</p>
                    </div>
                  </div>
                </div>

                {/* Defaulter and Distribution Row */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* List of class defaulters */}
                  <div className={`p-6 rounded-[28px] border lg:col-span-2 ${getThemeBg()} space-y-4`}>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                      <h3 className="font-extrabold text-lg tracking-tight flex items-center gap-2 text-red-500">
                        <AlertTriangle size={16} /> Course Attendance Defaulters (&lt; 75%)
                      </h3>
                      {/* Search box */}
                      <div className="relative w-full sm:w-48">
                        <Search className="absolute left-2.5 top-2 text-[#86868B]" size={12} />
                        <input
                          type="text"
                          placeholder="Search student..."
                          value={defaulterSearch}
                          onChange={(e) => setDefaulterSearch(e.target.value)}
                          className={`w-full text-[11px] font-bold rounded-xl pl-8 pr-3 py-1.5 border outline-none ${darkMode ? "bg-neutral-950 border-white/10 text-white" : "bg-neutral-50 border-black/10"}`}
                        />
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="border-b border-black/[0.05] text-[10px] font-extrabold uppercase text-[#86868B] tracking-wider">
                            <th className="pb-2">FullName</th>
                            <th className="pb-2">Roll Number</th>
                            <th className="pb-2">Batch</th>
                            <th className="pb-2 text-right">Summary Rate</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/[0.02]">
                          {analyticsData.faculty.defaulters?.filter((s: any) => s.fullName.toLowerCase().includes(defaulterSearch.toLowerCase()) || s.rollNumber.toLowerCase().includes(defaulterSearch.toLowerCase())).map((st: any) => (
                            <tr key={st.studentId} className="hover:bg-black/[0.01]">
                              <td className="py-2.5 font-bold text-xs">{st.fullName}</td>
                              <td className="py-2.5 font-mono text-xs text-[#86868B]">{st.rollNumber}</td>
                              <td className="py-2.5 text-xs text-[#86868B]">{st.batchName}</td>
                              <td className="py-2.5 text-right font-black text-xs text-red-500 bg-red-500/5 px-2 rounded-lg">
                                {st.percentage}%
                              </td>
                            </tr>
                          ))}
                          {analyticsData.faculty.defaulters?.length === 0 && (
                            <tr>
                              <td colSpan={4} className="py-8 text-center text-xs font-semibold text-[#86868B]">
                                Congratulations! Absolutely no student sits below 75% in this group.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Range distribution charts */}
                  <div className={`p-6 rounded-[28px] border ${getThemeBg()} space-y-4`}>
                    <h3 className="font-extrabold text-lg tracking-tight">Averages Distribution</h3>
                    <div className="h-64 w-full flex flex-col justify-between">
                      <ResponsiveContainer width="100%" height="80%">
                        <PieChart>
                          <Pie
                            data={analyticsData.faculty.distribution}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={70}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {analyticsData.faculty.distribution?.map((entry: any, index: number) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip contentStyle={{ borderRadius: 12, backgroundColor: darkMode ? '#1D1D1F' : '#FFF', borderColor: 'rgba(0,0,0,0.1)', fontSize: 10 }} />
                        </PieChart>
                      </ResponsiveContainer>

                      <div className="space-y-1 mt-2">
                        {analyticsData.faculty.distribution?.map((entry: any) => (
                          <div key={entry.name} className="flex justify-between items-center text-[10px] font-black">
                            <span className="flex items-center gap-1.5 font-bold text-[#86868B]">
                              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                              {entry.name}
                            </span>
                            <span>{entry.value} Students</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Faculty Trend over time */}
                <div className={`p-6 rounded-[28px] border ${getThemeBg()} space-y-4`}>
                  <h3 className="font-extrabold text-lg tracking-tight">Class attendance weekly timeline</h3>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analyticsData.faculty.weeklyTrends}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                        <XAxis dataKey="label" tickLine={false} style={{ fontSize: 9, fill: '#86868B', fontWeight: 'bold' }} />
                        <YAxis tickLine={false} style={{ fontSize: 9, fill: '#86868B', fontWeight: 'bold' }} domain={[0, 100]} />
                        <Tooltip contentStyle={{ borderRadius: 12, backgroundColor: darkMode ? '#1D1D1F' : '#FFF', borderColor: 'rgba(0,0,0,0.1)', fontSize: 10 }} />
                        <Bar dataKey="percentage" fill="#0071E3" radius={[6, 6, 0, 0]} name="Marked %">
                          {analyticsData.faculty.weeklyTrends?.map((entry: any, idx: number) => (
                            <Cell key={`cell-fac-${idx}`} fill={entry.percentage >= 75 ? "#0071E3" : "#EF4444"} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            ) : null
          )}


          {/* ========================================================= */}
          {/* 3. HOD VIEW PANE                                          */}
          {/* ========================================================= */}
          {activeSubTab === "hod" && (
            analyticsData?.hod ? (
              <div className="space-y-6">
                {/* Department selector */}
                <div className={`p-4 rounded-2xl border ${getThemeBg()} flex flex-col sm:flex-row justify-between items-center gap-3`}>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#86868B] uppercase tracking-wider block">Inspecting Department:</span>
                    <select
                      value={selectedDepartmentId}
                      onChange={(e) => {
                        setSelectedDepartmentId(e.target.value);
                      }}
                      className={`text-xs font-bold rounded-xl px-3 py-1.5 border outline-none ${darkMode ? "bg-neutral-900 border-white/10 text-white" : "bg-white border-black/[0.08]"}`}
                    >
                      {analyticsData.departmentsList?.map((dp: any) => (
                        <option key={dp.id} value={dp.id}>
                          {dp.code} - {dp.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-500 text-[10px] font-extrabold uppercase">
                    HOD Operational Clearance Platform
                  </span>
                </div>

                {/* HOD KPIs cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div className={`p-6 rounded-[24px] border ${getThemeBg()} flex flex-col justify-between h-36`}>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#86868B]">Department Average</span>
                    <div>
                      <h3 className="text-3xl font-extrabold tracking-tight">{analyticsData.hod.average}%</h3>
                      <p className="text-[9px] text-[#86868B] font-bold uppercase mt-1">Sum average across department sessions</p>
                    </div>
                  </div>

                  <div className={`p-6 rounded-[24px] border ${getThemeBg()} flex flex-col justify-between h-36`}>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#86868B]">Active Courses</span>
                    <div>
                      <h3 className="text-3xl font-extrabold text-[#0071E3] tracking-tight">{analyticsData.hod.coursesCount}</h3>
                      <p className="text-[9px] text-[#86868B] font-bold uppercase mt-1">Configured curriculums</p>
                    </div>
                  </div>

                  <div className={`p-6 rounded-[24px] border ${getThemeBg()} flex flex-col justify-between h-36`}>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#86868B]">Academic Enrollment</span>
                    <div>
                      <h3 className="text-3xl font-extrabold tracking-tight">{analyticsData.hod.studentsCount}</h3>
                      <p className="text-[9px] text-[#86868B] font-bold uppercase mt-1">Verified department students</p>
                    </div>
                  </div>

                  <div className={`p-6 rounded-[24px] border ${getThemeBg()} flex flex-col justify-between h-36`}>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#86868B]">Total Defaulters</span>
                    <div>
                      <h3 className="text-3xl font-extrabold text-red-500 tracking-tight">{analyticsData.hod.defaulterCount}</h3>
                      <p className="text-[9px] text-red-400 font-bold uppercase mt-1">Students below 75% within department</p>
                    </div>
                  </div>
                </div>

                {/* Batch comparison Chart */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Chart of batch comparison */}
                  <div className={`p-6 rounded-[28px] border lg:col-span-2 ${getThemeBg()} space-y-4`}>
                    <h3 className="font-extrabold text-lg tracking-tight">Active Batch Comparison</h3>
                    <div className="h-64 w-full">
                      {analyticsData.hod.batchComparisons?.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={analyticsData.hod.batchComparisons}>
                            <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                            <XAxis dataKey="batchName" tickLine={false} style={{ fontSize: 10, fill: '#86868B', fontWeight: 'bold' }} />
                            <YAxis tickLine={false} style={{ fontSize: 10, fill: '#86868B', fontWeight: 'bold' }} domain={[0, 100]} />
                            <Tooltip contentStyle={{ borderRadius: 12, backgroundColor: darkMode ? '#1D1D1F' : '#FFF', borderColor: 'rgba(0,0,0,0.1)', fontSize: 10 }} />
                            <Bar dataKey="percentage" fill="#ff7300" radius={[6, 6, 0, 0]} name="Averages rate %">
                              {analyticsData.hod.batchComparisons.map((b: any, idx: number) => (
                                <Cell key={`cell-hod-${idx}`} fill={b.percentage >= 75 ? "#0071E3" : "#EF4444"} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex items-center justify-center text-xs text-[#86868B]">No department batches mapped</div>
                      )}
                    </div>
                  </div>

                  {/* Defaulter split per batch */}
                  <div className={`p-6 rounded-[28px] border ${getThemeBg()} space-y-4`}>
                    <h3 className="font-extrabold text-lg tracking-tight">Defaulters split per batch</h3>
                    <div className="space-y-4 mt-2">
                      {analyticsData.hod.batchDefaulterCounts?.map((bd: any) => (
                        <div key={bd.batchName} className="flex justify-between items-center text-xs font-bold leading-normal">
                          <span className="text-[#86868B]">{bd.batchName} Class</span>
                          <span className="px-2.5 py-0.5 rounded-lg bg-red-400/10 text-red-500 font-black">
                            {bd.defaulterCount} Defaulters
                          </span>
                        </div>
                      ))}
                      {analyticsData.hod.batchDefaulterCounts?.length === 0 && (
                        <div className="py-12 text-center text-xs font-semibold text-[#86868B]">No registered defaulters in any batch.</div>
                      )}
                    </div>
                  </div>
                </div>

                {/* HOD comprehensive departmental roster of at-risk students */}
                <div className={`p-6 border rounded-[32px] ${getThemeBg()} space-y-4`}>
                  <div className="flex justify-between items-center bg-black/[0.01] p-4 rounded-3xl">
                    <div>
                      <h3 className="font-extrabold text-lg tracking-tight">Department Defaulters Ledger</h3>
                      <p className="text-xs text-[#86868B] font-medium">All students inside selected department with attendance levels under the mandatory threshold limit.</p>
                    </div>
                    <span className="px-3.5 py-1.5 rounded-full text-[10px] font-black bg-red-500/10 text-red-500">
                      Dept Alert Count: {analyticsData.hod.defaulters?.length} Students
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-black/[0.05] text-[10px] font-extrabold uppercase text-[#86868B] tracking-wider">
                          <th className="py-3 px-4">Student Name</th>
                          <th className="py-3 px-4">Roll Number</th>
                          <th className="py-3 px-4">Batch</th>
                          <th className="py-3 px-4 text-center">Department Attendance %</th>
                          <th className="py-3 px-4 text-right">Emergency Notification</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/[0.02]">
                        {analyticsData.hod.defaulters?.map((df: any) => (
                          <tr key={df.studentId} className="hover:bg-black/[0.01]">
                            <td className="py-4 px-4 font-bold text-xs">{df.fullName}</td>
                            <td className="py-4 px-4 font-mono text-xs font-bold text-[#86868B]">{df.rollNumber}</td>
                            <td className="py-4 px-4 font-bold text-xs text-[#86868B]">{df.batchName}</td>
                            <td className="py-4 px-4 text-center">
                              <span className="text-xs font-extrabold text-red-500 bg-red-400/10 px-2.5 py-0.5 rounded-full">
                                {df.percentage}%
                              </span>
                            </td>
                            <td className="py-4 px-4 text-right">
                              <button
                                onClick={() => {
                                  showNotify(`Departmental academic risk letter dispatched to ${df.fullName}!`, "success");
                                }}
                                className="text-[10px] uppercase font-black bg-[#FF3B30]/10 text-red-500 hover:bg-[#FF3B30] hover:text-white px-3 py-1.5 rounded-xl transition-all"
                              >
                                Dispatch Alert
                              </button>
                            </td>
                          </tr>
                        ))}
                        {analyticsData.hod.defaulters?.length === 0 && (
                          <tr>
                            <td colSpan={5} className="py-12 text-center text-xs font-semibold text-[#86868B]">
                              All students are above the 75% limit. Excellent department standing.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : null
          )}


          {/* ========================================================= */}
          {/* 4. ADMIN VIEW PANE                                        */}
          {/* ========================================================= */}
          {activeSubTab === "admin" && (
            analyticsData?.admin ? (
              <div className="space-y-6">
                {/* Admin high level KPIs */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  {/* KPI 1: Institution Overall average */}
                  <div className={`p-6 rounded-[24px] border ${getThemeBg()} flex flex-col justify-between h-36`}>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#86868B]">Global Institution standing</span>
                    <div>
                      <h3 className="text-3xl font-extrabold tracking-tight">{analyticsData.admin.overallAverage}%</h3>
                      <div className="w-full bg-black/[0.05] dark:bg-white/[0.05] h-1 rounded-full mt-2.5">
                        <div
                          className="bg-emerald-500 h-full rounded-full"
                          style={{ width: `${analyticsData.admin.overallAverage}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* KPI 2: Total attendance slots logged */}
                  <div className={`p-6 rounded-[24px] border ${getThemeBg()} flex flex-col justify-between h-36`}>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#86868B]">Registered Logs</span>
                    <div>
                      <h3 className="text-3xl font-extrabold text-[#0071E3] tracking-tight">{analyticsData.admin.totalClassesCount}</h3>
                      <p className="text-[9px] text-[#86868B] font-bold uppercase mt-1">Unique student session entries</p>
                    </div>
                  </div>

                  {/* KPI 3: Globally at risk students */}
                  <div className={`p-6 rounded-[24px] border ${getThemeBg()} flex flex-col justify-between h-36`}>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#86868B]">Students At Critical Risk</span>
                    <div>
                      <h3 className="text-3xl font-extrabold text-red-500 tracking-tight">{analyticsData.admin.atRiskStudentsCount}</h3>
                      <p className="text-[9px] text-red-500 font-bold uppercase mt-1">Barred warning limits under 75%</p>
                    </div>
                  </div>

                  {/* KPI 4: Compliance complianceRate */}
                  <div className={`p-6 rounded-[24px] border ${getThemeBg()} flex flex-col justify-between h-36`}>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#86868B]">Lecturer Compliance rate</span>
                    <div>
                      <h3 className="text-3xl font-extrabold text-purple-500 tracking-tight">{analyticsData.admin.complianceRate}%</h3>
                      <p className="text-[9px] text-[#86868B] font-bold uppercase mt-1">Active courses conducting daily audits</p>
                    </div>
                  </div>
                </div>

                {/* Rankings and compliance lists */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Department Rankings */}
                  <div className={`p-6 rounded-[28px] border ${getThemeBg()} space-y-4`}>
                    <h3 className="font-extrabold text-lg tracking-tight">Department Rankings</h3>
                    <div className="space-y-4">
                      {analyticsData.admin.departmentRankings?.map((dr: any, idx: number) => (
                        <div key={dr.id} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] bg-neutral-100 dark:bg-white/10 font-bold">
                              {idx + 1}
                            </span>
                            <div>
                              <h4 className="text-xs font-black">{dr.name}</h4>
                              <span className="text-[9px] text-[#86868B] font-bold uppercase">{dr.code}</span>
                            </div>
                          </div>
                          <span className={`text-xs font-black ${dr.percentage >= 75 ? "text-[#34C759]" : "text-red-500"}`}>
                            {dr.percentage}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Administration compliance audit */}
                  <div className={`p-6 rounded-[28px] border lg:col-span-2 ${getThemeBg()} space-y-4`}>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                      <div>
                        <h3 className="font-extrabold text-lg tracking-tight">Active Faculty Tracker</h3>
                        <p className="text-xs text-[#86868B] font-semibold">Checks if active courses have entered attendance sheets for this semester.</p>
                      </div>
                      <div className="relative w-full sm:w-48">
                        <Search className="absolute left-2.5 top-2 text-[#86868B]" size={12} />
                        <input
                          type="text"
                          placeholder="Search course code..."
                          value={complianceSearch}
                          onChange={(e) => setComplianceSearch(e.target.value)}
                          className={`w-full text-[11px] font-bold rounded-xl pl-8 pr-3 py-1.5 border outline-none ${darkMode ? "bg-neutral-950 border-white/10 text-white" : "bg-neutral-50 border-black/10"}`}
                        />
                      </div>
                    </div>

                    <div className="overflow-y-auto max-h-72">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="border-b border-black/[0.05] text-[10px] font-extrabold uppercase text-[#86868B] tracking-wider">
                            <th className="pb-2">Course</th>
                            <th className="pb-2 text-center">Status</th>
                            <th className="pb-2 text-center">Sheets Mapped</th>
                            <th className="pb-2 text-right">Latest Taken</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/[0.02]">
                          {analyticsData.admin.complianceList?.filter((c: any) => c.code.toLowerCase().includes(complianceSearch.toLowerCase()) || c.name.toLowerCase().includes(complianceSearch.toLowerCase())).map((co: any) => (
                            <tr key={co.id} className="hover:bg-black/[0.01]">
                              <td className="py-2.5 font-bold text-xs">
                                <span className="block text-[10px] font-bold text-[#86868B] uppercase">{co.code}</span>
                                {co.name}
                              </td>
                              <td className="py-2.5 text-center">
                                <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase ${co.isCompliant ? "bg-emerald-500/15 text-emerald-500" : "bg-red-400/15 text-red-500"
                                  }`}>
                                  {co.isCompliant ? "Compliant" : "Deficit"}
                                </span>
                              </td>
                              <td className="py-2.5 text-center font-bold text-xs">{co.sessionsMarked} days</td>
                              <td className="py-2.5 text-right font-mono text-xs text-[#86868B] font-bold">{co.lastMarkedDate}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            ) : null
          )}

        </div>
      )}
    </div>
  );
}
