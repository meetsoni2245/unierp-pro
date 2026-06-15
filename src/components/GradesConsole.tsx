import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  GraduationCap, 
  BookOpen, 
  FileText, 
  BarChart2, 
  History, 
  ShieldAlert, 
  Loader2, 
  Calculator,
  User,
  ExternalLink,
  Award,
  BookCheck,
  Search
} from "lucide-react";
import api from "../lib/api.ts";
import { GPAWidget } from "./GPAWidget.tsx";
import { PerformanceChart } from "./PerformanceChart.tsx";
import { GradeEntryTable } from "./GradeEntryTable.tsx";
import { GradeAnalytics } from "./GradeAnalytics.tsx";
import { GradeHistoryModal } from "./GradeHistoryModal.tsx";

interface GradesConsoleProps {
  user: {
    id: number;
    fullName: string;
    role: "student" | "faculty" | "admin";
    email: string;
  };
  darkMode: boolean;
  onNotify: (msg: string, type: "success" | "error") => void;
}

export const GradesConsole: React.FC<GradesConsoleProps> = ({ user, darkMode, onNotify }) => {
  const [activeSubTab, setActiveSubTab] = useState<string>("transcripts"); // transcripts, worksheet, analytics, audits
  const [loading, setLoading] = useState(false);
  
  // Student Specific states
  const [studentGrades, setStudentGrades] = useState<any>(null);
  const [semesterFilter, setSemesterFilter] = useState<number | "all">("all");

  // Faculty / Admin states
  const [courses, setCourses] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);

  // Dynamic analytic support
  const [analyticCourseId, setAnalyticCourseId] = useState<string>("");
  const [analyticRoster, setAnalyticRoster] = useState<any[]>([]);
  const [analyticCourseInfo, setAnalyticCourseInfo] = useState<any>(null);

  // Initialize
  useEffect(() => {
    if (user.role === "student") {
      fetchStudentTranscripts();
    } else {
      fetchCoursesAndAudits();
      setActiveSubTab("worksheet");
    }
  }, [user]);

  const fetchStudentTranscripts = async () => {
    setLoading(true);
    try {
      // First find student info to get correct student database ID (different from auth userId)
      let sId = user.id;
      try {
        const studentInfoRes = await api.get("/me/student");
        if (studentInfoRes.data && studentInfoRes.data.id) {
          sId = studentInfoRes.data.id;
        }
      } catch (meError) {
        console.warn("Could not fetch /me/student, trying userId as studentId.", meError);
      }

      const res = await api.get(`/api/grades/student/${sId}`);
      setStudentGrades(res.data);
    } catch (err: any) {
      onNotify("Unable to retrieve grades transcripts.", "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchCoursesAndAudits = async () => {
    setLoading(true);
    try {
      // Fetch available courses
      const courseRes = await api.get("/courses?limit=100");
      setCourses(courseRes.data.results || courseRes.data.courses || (Array.isArray(courseRes.data) ? courseRes.data : []));

      // Fetch audit logs
      const auditRes = await api.get("/grades/audit");
      setAuditLogs(auditRes.data.auditLogs || []);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAuditLogs = async () => {
    try {
      const auditRes = await api.get("/grades/audit");
      setAuditLogs(auditRes.data.auditLogs || []);
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleFetchAnalyticRoster = async (courseId: string) => {
    if (!courseId) {
      setAnalyticRoster([]);
      setAnalyticCourseInfo(null);
      return;
    }
    try {
      const res = await api.get(`/api/grades/course/${courseId}`);
      setAnalyticRoster(res.data.students || []);
      setAnalyticCourseInfo(res.data);
    } catch (err) {
      onNotify("Failed to fetch analytics roster.", "error");
    }
  };

  useEffect(() => {
    if (activeSubTab === "analytics" && courses.length > 0 && !analyticCourseId) {
      setAnalyticCourseId(courses[0].id.toString());
      handleFetchAnalyticRoster(courses[0].id.toString());
    }
  }, [activeSubTab, courses]);

  // Filters transcripts
  const filteredGrades = studentGrades?.grades?.filter((g: any) => {
    return semesterFilter === "all" || g.semester === semesterFilter;
  }) || [];

  return (
    <div className={`p-8 space-y-8 flex-1 overflow-y-auto leading-normal transition-colors duration-500 h-full ${
      darkMode ? "bg-black text-white" : "bg-[#F5F5F7] text-black"
    }`}>
      {/* 1. Header Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight flex items-center gap-2.5">
            <GraduationCap className="text-[#0071E3]" size={32} />
            Academic Grades & GPA Console
          </h2>
          <p className="text-sm text-[#86868B] mt-1">Real-time transcripts, grading worksheets, batch analytics, and auditing trails.</p>
        </div>

        {/* Audit Button (Faculty/Admin only) */}
        {user.role !== "student" && (
          <button
            type="button"
            onClick={() => setIsAuditModalOpen(true)}
            className={`px-5 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-transform hover:scale-[1.02] border ${
              darkMode ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-emerald-50 border-emerald-100 text-emerald-600 shadow-sm"
            }`}
          >
            <History size={15} />
            Revision Audits ({auditLogs.length})
          </button>
        )}
      </div>

      {/* 2. Sub Navigation Tabs (Dynamic per Role) */}
      <div className="flex border-b border-black/[0.05] dark:border-white/10 select-none overflow-x-auto gap-4 pt-1">
        {user.role === "student" ? (
          <>
            <button
              onClick={() => setActiveSubTab("transcripts")}
              className={`pb-4 px-2 text-xs font-black uppercase tracking-wider border-b-2 transition-all ${
                activeSubTab === "transcripts"
                  ? "border-[#0071E3] text-[#0071E3]"
                  : "border-transparent text-[#86868B] hover:text-black dark:hover:text-white"
              }`}
            >
              Academic Transcripts
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => setActiveSubTab("worksheet")}
              className={`pb-4 px-2 text-xs font-black uppercase tracking-wider border-b-2 transition-all flex items-center gap-1.5 ${
                activeSubTab === "worksheet"
                  ? "border-[#0071E3] text-[#0071E3]"
                  : "border-transparent text-[#86868B] hover:text-black dark:hover:text-white"
              }`}
            >
              <FileText size={14} />
              Grading Worksheets
            </button>
            <button
              onClick={() => setActiveSubTab("analytics")}
              className={`pb-4 px-2 text-xs font-black uppercase tracking-wider border-b-2 transition-all flex items-center gap-1.5 ${
                activeSubTab === "analytics"
                  ? "border-[#0071E3] text-[#0071E3]"
                  : "border-transparent text-[#86868B] hover:text-black dark:hover:text-white"
              }`}
            >
              <BarChart2 size={14} />
              Batch Analytics
            </button>
          </>
        )}
      </div>

      {/* 3. Core View Port */}
      {loading ? (
        <div className="py-32 flex flex-col items-center justify-center gap-3">
          <Loader2 className="animate-spin text-[#0071E3]" size={42} />
          <span className="text-xs font-bold uppercase tracking-wider text-[#86868B]">Querying academic registry logs...</span>
        </div>
      ) : (
        <div className="space-y-8">
          {/* A. Student-Specific Dashboard */}
          {user.role === "student" && studentGrades && (
            <AnimatePresence mode="wait">
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.4 }}
                className="space-y-8"
              >
                {/* Widgets */}
                <GPAWidget
                  gpa={studentGrades.gpa}
                  cgpa={studentGrades.cgpa}
                  totalCredits={studentGrades.semesters?.reduce((acc: number, item: any) => acc + item.totalCredits, 0) || 0}
                  earnedCredits={studentGrades.semesters?.reduce((acc: number, item: any) => acc + item.earnedCredits, 0) || 0}
                  darkMode={darkMode}
                />

                {/* Left Trajectory Chart, Right Semesters lists */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Performance chart */}
                  <div className="lg:col-span-2">
                    <PerformanceChart 
                      data={studentGrades.gradeTrends || []} 
                      darkMode={darkMode} 
                    />
                  </div>

                  {/* Semesters list summarizer cards */}
                  <div className={`p-6 rounded-[32px] border transition-colors duration-500 flex flex-col justify-between ${
                    darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05] shadow-sm"
                  }`}>
                    <div className="space-y-4">
                      <h3 className="font-bold text-lg tracking-tight flex items-center gap-2">
                        <BookCheck className="text-[#0071E3]" size={18} />
                        Sessional Standings
                      </h3>
                      <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                        {studentGrades.semesters?.map((sem: any) => (
                          <div 
                            key={sem.semester}
                            className={`p-3 rounded-xl border flex items-center justify-between text-xs font-bold ${
                              darkMode ? "bg-white/5 border-white/5 hover:bg-white/10" : "bg-[#F5F5F7] border-black/[0.03] hover:bg-black/5"
                            }`}
                          >
                            <span>Semester {sem.semester}</span>
                            <span className="text-[#86868B]">{sem.earnedCredits} hrs • GPA {sem.gpa.toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Final Transcripts Detailed Table */}
                <div className={`border rounded-[32px] overflow-hidden leading-normal transition-colors duration-500 ${
                  darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05] shadow-sm"
                }`}>
                  <div className="px-8 py-5 border-b border-black/[0.03] dark:border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-black/[0.01]">
                    <div>
                      <h4 className="font-bold text-lg tracking-tight">Official Academic Transcript Sheets.</h4>
                      <p className="text-xs text-[#86868B] mt-0.5">Enrolled modules matched with verified letters and credit weights.</p>
                    </div>

                    {/* Semester filtering */}
                    <div className="flex gap-2.5 overflow-x-auto select-none">
                      <button
                        onClick={() => setSemesterFilter("all")}
                        className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-wider transition-all ${
                          semesterFilter === "all"
                            ? "bg-[#0071E3] text-white"
                            : (darkMode ? "bg-white/5 text-[#86868B]" : "bg-black/5 text-[#86868B]")
                        }`}
                      >
                        All Sems
                      </button>
                      {studentGrades.semesters?.map((sm: any) => (
                        <button
                          key={sm.semester}
                          onClick={() => setSemesterFilter(sm.semester)}
                          className={`px-3.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider transition-all whitespace-nowrap ${
                            semesterFilter === sm.semester
                              ? "bg-[#0071E3] text-white"
                              : (darkMode ? "bg-white/5 text-[#86868B]" : "bg-black/5 text-[#86868B]")
                          }`}
                        >
                          Sem {sm.semester}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="overflow-x-auto select-none">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className={`text-[10px] font-black uppercase tracking-widest ${
                          darkMode ? "text-white/40 bg-white/[0.01]" : "text-[#86868B] bg-[#F5F5F7]/30"
                        }`}>
                          <th className="px-8 py-4 border-b border-black/[0.03] dark:border-white/5">Module Code</th>
                          <th className="px-6 py-4 border-b border-black/[0.03] dark:border-white/5">Course Name</th>
                          <th className="px-6 py-4 border-b border-black/[0.03] dark:border-white/5 text-center">Semester</th>
                          <th className="px-6 py-4 border-b border-black/[0.03] dark:border-white/5 text-center">Credits weight</th>
                          <th className="px-6 py-4 border-b border-black/[0.03] dark:border-white/5 text-center">Assigned Grade</th>
                          <th className="px-8 py-4 border-b border-black/[0.03] dark:border-white/5 text-center">Grade Points</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredGrades.length > 0 ? (
                          filteredGrades.map((grade: any, idx: number) => (
                            <tr 
                              key={grade.enrollmentId} 
                              className={`transition-colors border-b border-black/[0.02] dark:border-white/5 ${
                                idx % 2 !== 0 ? (darkMode ? "bg-white/[0.01]" : "bg-[#FBFBFD]") : "hover:bg-black/[0.01]"
                              }`}
                            >
                              <td className="px-8 py-4.5 font-mono text-xs text-[#0071E3] font-bold uppercase">{grade.courseCode}</td>
                              <td className="px-6 py-4.5 font-bold">{grade.courseName}</td>
                              <td className="px-6 py-4.5 text-center text-xs font-bold">{grade.semester}</td>
                              <td className="px-6 py-4.5 text-center text-xs font-mono">{grade.credits} hrs</td>
                              <td className="px-6 py-4.5">
                                <div className="flex justify-center items-center gap-1.5">
                                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider leading-none ${
                                    grade.gradeStatus === "approved"
                                      ? "bg-emerald-500/10 text-emerald-500"
                                      : grade.gradeStatus === "submitted"
                                      ? "bg-blue-500/10 text-blue-500"
                                      : "bg-black/[0.05] dark:bg-white/10 text-[#86868B]"
                                  }`}>
                                    {grade.grade || "-"}
                                  </span>
                                </div>
                              </td>
                              <td className="px-8 py-4.5 text-center font-mono text-xs font-bold">
                                {grade.gradePoints !== null && grade.gradePoints !== undefined ? grade.gradePoints.toFixed(1) : "-"}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={6} className="py-24 text-center font-bold text-[#86868B] text-sm uppercase">
                              No marks registered for this semester scopes.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          )}

          {/* B. Faculty & Admin Worksheet Tool */}
          {user.role !== "student" && activeSubTab === "worksheet" && (
            <AnimatePresence mode="wait">
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.4 }}
              >
                <GradeEntryTable
                  userRole={user.role}
                  darkMode={darkMode}
                  courses={courses}
                  onNotify={onNotify}
                  onRefreshAuditLogs={fetchAuditLogs}
                />
              </motion.div>
            </AnimatePresence>
          )}

          {/* C. Batch Performance Analytics tab (Faculty / Admin only) */}
          {user.role !== "student" && activeSubTab === "analytics" && (
            <AnimatePresence mode="wait">
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.4 }}
                className="space-y-6"
              >
                {/* Course selector inside Analytics tab directly */}
                <div className={`p-6 rounded-[32px] border transition-colors duration-500 flex flex-col sm:flex-row gap-4 items-center justify-between ${
                  darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05] shadow-sm"
                }`}>
                  <div className="space-y-1">
                    <h3 className="font-bold text-lg tracking-tight">Performance Analytics Roster</h3>
                    <p className="text-xs text-[#86868B]">Choose cataloged courses to audit grade dispersions and risk scores.</p>
                  </div>

                  <select
                    value={analyticCourseId}
                    onChange={(e) => {
                      setAnalyticCourseId(e.target.value);
                      handleFetchAnalyticRoster(e.target.value);
                    }}
                    className={`px-4 py-2.5 rounded-2xl border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#0071E3] transition-all min-w-[220px] ${
                      darkMode ? "bg-[#2C2C2E] border-white/10 text-white" : "bg-[#F5F5F7] border-black/[0.05]"
                    }`}
                  >
                    <option value="">-- Choose Course --</option>
                    {courses.map(crs => (
                      <option key={crs.id} value={crs.id}>
                        {crs.code} - {crs.name}
                      </option>
                    ))}
                  </select>
                </div>

                {analyticCourseId ? (
                  <GradeAnalytics
                    students={analyticRoster}
                    courseName={analyticCourseInfo?.courseName || ""}
                    courseCode={analyticCourseInfo?.courseCode || ""}
                    darkMode={darkMode}
                  />
                ) : (
                  <div className={`py-24 text-center rounded-[32px] border transition-colors duration-500 ${
                    darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05]"
                  }`}>
                    <BarChart2 className="mx-auto text-gray-400 opacity-20 mb-4" size={48} />
                    <p className="text-sm font-semibold text-[#86868B] uppercase tracking-wide leading-relaxed">
                      Choose Course Selection <br /> to Access Dynamic Batch Analytics.
                    </p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      )}

      {/* 4. Revision audits Modal */}
      <GradeHistoryModal
        logs={auditLogs}
        isOpen={isAuditModalOpen}
        onClose={() => setIsAuditModalOpen(false)}
        darkMode={darkMode}
      />
    </div>
  );
};
