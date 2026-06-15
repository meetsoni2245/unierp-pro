import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Check, ClipboardList, ChevronDown, Lock, Unlock, Upload, FileSpreadsheet, Plus, AlertTriangle, RefreshCw, Eye, EyeOff } from "lucide-react";
import api from "../lib/api.ts";

interface StudentRow {
  enrollmentId: number;
  studentId: number;
  fullName: string;
  rollNumber: string;
  grade: string | null;
  gradePoints: number | null;
  gradeStatus: string;
}

interface CourseOption {
  id: number;
  name: string;
  code: string;
  credits: number;
}

interface GradeEntryTableProps {
  userRole: string;
  darkMode: boolean;
  courses: CourseOption[];
  onNotify: (msg: string, type: "success" | "error") => void;
  onRefreshAuditLogs?: () => void;
}

const GRADES_LIST = ["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "F"];

export const GradeEntryTable: React.FC<GradeEntryTableProps> = ({
  userRole,
  darkMode,
  courses,
  onNotify,
  onRefreshAuditLogs
}) => {
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
  const [roster, setRoster] = useState<StudentRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [courseStats, setCourseStats] = useState<any>(null);

  // Buffer state to track unsaved edits locally
  const [edits, setEdits] = useState<Record<number, { grade: string; gradePoints: number | null }>>({});
  
  // CSV Import States
  const [isDragging, setIsDragging] = useState(false);
  const [csvPreview, setCsvPreview] = useState<{ rollNumber: string; grade: string }[] | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch course roster on select
  const fetchRoster = async (courseId: string) => {
    if (!courseId) {
      setRoster([]);
      setCourseStats(null);
      return;
    }
    setLoading(true);
    try {
      const res = await api.get(`/api/grades/course/${courseId}`);
      setRoster(res.data.students || []);
      setCourseStats({
        courseName: res.data.courseName,
        courseCode: res.data.courseCode,
        credits: res.data.credits,
        averageGradePoints: res.data.averageGradePoints,
        passRate: res.data.passRate,
        gradedCount: res.data.gradedCount,
        totalStudents: res.data.totalStudents,
        status: res.data.students?.[0]?.gradeStatus || "draft"
      });
      // Reset local edits
      setEdits({});
    } catch (err: any) {
      onNotify("Failed to fetch student roster for this course.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoster(selectedCourseId);
  }, [selectedCourseId]);

  // Is whole course locked (approved)?
  const isCourseApproved = roster.some(r => r.gradeStatus === "approved");

  // Handle local cell edit
  const handleGradeChange = (studentId: number, grade: string) => {
    const defaultPts: Record<string, number> = {
      "A+": 4.0, "A": 4.0, "A-": 3.7, "B+": 3.3, "B": 3.0, "B-": 2.7,
      "C+": 2.3, "C": 2.0, "C-": 1.7, "D+": 1.3, "D": 1.0, "F": 0.0
    };
    const pts = defaultPts[grade.toUpperCase()] || 0.0;

    setEdits(prev => ({
      ...prev,
      [studentId]: { grade, gradePoints: pts }
    }));
  };

  const handlePointsChange = (studentId: number, pointsStr: string) => {
    const pts = pointsStr === "" ? null : parseFloat(pointsStr);
    const existingEdit = edits[studentId];
    if (existingEdit) {
      setEdits(prev => ({
        ...prev,
        [studentId]: { ...existingEdit, gradePoints: pts }
      }));
    }
  };

  // Submit edits
  const handleSaveGrades = async () => {
    if (!selectedCourseId) return;

    if (Object.keys(edits).length === 0) {
      onNotify("No unsaved grade alterations to submit.", "error");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        courseId: selectedCourseId,
        grades: Object.entries(edits).map(([sId, data]) => ({
          studentId: parseInt(sId),
          grade: data.grade,
          gradePoints: data.gradePoints
        }))
      };

      await api.post("/grades/submit", payload);
      onNotify("Draft grades saved as submitted. Awaiting admin countersign.", "success");
      onRefreshAuditLogs?.();
      fetchRoster(selectedCourseId);
    } catch (err: any) {
      onNotify(err.response?.data?.message || "Failed to commit grades.", "error");
    } finally {
      setLoading(false);
    }
  };

  // Approve course wide grades (Admin only)
  const handleApproveGrades = async () => {
    if (!selectedCourseId) return;
    if (userRole !== "admin") {
      onNotify("Administrative rights required to countersign results.", "error");
      return;
    }

    setLoading(true);
    try {
      await api.post("/grades/approve", { courseId: selectedCourseId });
      onNotify("Grades verified and permanently approved in academic records.", "success");
      onRefreshAuditLogs?.();
      fetchRoster(selectedCourseId);
    } catch (err: any) {
      onNotify(err.response?.data?.message || "Failed to approve grades.", "error");
    } finally {
      setLoading(false);
    }
  };

  // Drag & Drop CSV handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) parseCSV(file);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) parseCSV(file);
  };

  const parseCSV = (file: File) => {
    if (!file.name.endsWith(".csv")) {
      onNotify("Only valid .csv files are supported for bulk grade imports.", "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const lines = text.split("\n");
      const parsed: { rollNumber: string; grade: string }[] = [];

      lines.forEach((line) => {
        const parts = line.split(",").map(p => p.trim());
        if (parts.length >= 2) {
          const roll = parts[0];
          const grd = parts[1].toUpperCase();
          if (roll && GRADES_LIST.includes(grd)) {
            parsed.push({ rollNumber: roll, grade: grd });
          }
        }
      });

      if (parsed.length === 0) {
        onNotify("No valid records found. Ensure format is 'rollNumber,grade'.", "error");
      } else {
        setCsvPreview(parsed);
        onNotify(`Successfully loaded ${parsed.length} records. Review and apply below.`, "success");
      }
    };
    reader.readAsText(file);
  };

  // Match and apply preview CSV to list
  const applyCSVToEdits = () => {
    if (!csvPreview) return;

    let matchedCount = 0;
    const defaultPts: Record<string, number> = {
      "A+": 4.0, "A": 4.0, "A-": 3.7, "B+": 3.3, "B": 3.0, "B-": 2.7,
      "C+": 2.3, "C": 2.0, "C-": 1.7, "D+": 1.3, "D": 1.0, "F": 0.0
    };

    const newEdits = { ...edits };
    csvPreview.forEach((preview) => {
      const matchedStudent = roster.find(s => s.rollNumber.toLowerCase() === preview.rollNumber.toLowerCase());
      if (matchedStudent) {
        newEdits[matchedStudent.studentId] = {
          grade: preview.grade,
          gradePoints: defaultPts[preview.grade] || 0.0
        };
        matchedCount++;
      }
    });

    setEdits(newEdits);
    setCsvPreview(null);
    onNotify(`Applied bulk grades to ${matchedCount} matched enrolled student records. Unsaved changes have been staged.`, "success");
  };

  // Clear CSV preview
  const clearCSVPreview = () => {
    setCsvPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="space-y-6">
      {/* 1. Header selectors / stats */}
      <div className={`p-6 rounded-[32px] border flex flex-col md:flex-row gap-6 items-stretch justify-between transition-colors duration-500 ${
        darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05] shadow-sm"
      }`}>
        <div className="flex-1 space-y-4 max-w-sm">
          <div className="space-y-1.5">
            <span className="text-[10px] uppercase font-black text-[#86868B] tracking-widest block">Active Course</span>
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              disabled={loading}
              className={`w-full px-4 py-3 rounded-2xl border text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#0071E3] transition-all ${
                darkMode ? "bg-[#2C2C2E] border-white/10 text-white" : "bg-[#F5F5F7] border-black/[0.05]"
              }`}
            >
              <option value="">-- Choose Course to Grade --</option>
              {courses.map(crs => (
                <option key={crs.id} value={crs.id}>
                  {crs.code} - {crs.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2">
            {isCourseApproved ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-500">
                <Lock size={12} />
                Permanently Locked (Approved)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/10 text-amber-500">
                <Unlock size={12} />
                Draft Worksheet Editable
              </span>
            )}
          </div>
        </div>

        {/* Course Statistics indicators */}
        {courseStats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 flex-1">
            <div className={`p-4 rounded-2xl border flex flex-col justify-between ${
              darkMode ? "bg-white/[0.02] border-white/5" : "bg-black/[0.01] border-black/5"
            }`}>
              <span className="text-[9px] font-black text-[#86868B] uppercase tracking-widest">Enrolled Candidates</span>
              <h4 className="text-xl font-extrabold tracking-tight mt-1">{courseStats.totalStudents} Students</h4>
            </div>

            <div className={`p-4 rounded-2xl border flex flex-col justify-between ${
              darkMode ? "bg-white/[0.02] border-white/5" : "bg-black/[0.01] border-black/5"
            }`}>
              <span className="text-[9px] font-black text-[#86868B] uppercase tracking-widest">Graded Worksheet Ratio</span>
              <h4 className="text-xl font-extrabold tracking-tight mt-1">
                {courseStats.gradedCount} <span className="text-xs text-[#86868B] font-medium">/ {courseStats.totalStudents}</span>
              </h4>
            </div>

            <div className={`p-4 rounded-2xl border flex flex-col justify-between ${
              darkMode ? "bg-white/[0.02] border-white/5" : "bg-black/[0.01] border-black/5"
            }`}>
              <span className="text-[9px] font-black text-[#86868B] uppercase tracking-widest">Work Group Pass Rate</span>
              <h4 className="text-xl font-extrabold tracking-tight text-emerald-500 mt-1">{courseStats.passRate}% Pass</h4>
            </div>

            <div className={`p-4 rounded-2xl border flex flex-col justify-between ${
              darkMode ? "bg-white/[0.02] border-white/5" : "bg-black/[0.01] border-black/5"
            }`}>
              <span className="text-[9px] font-black text-[#86868B] uppercase tracking-widest">Course GPA Average</span>
              <h4 className="text-xl font-extrabold tracking-tight mt-1">{courseStats.averageGradePoints.toFixed(2)}</h4>
            </div>
          </div>
        )}
      </div>

      {/* 2. CSV Bulk upload dragging container */}
      {selectedCourseId && !isCourseApproved && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`p-6 rounded-[24px] border-2 border-dashed flex flex-col sm:flex-row items-center justify-between gap-4 transition-all duration-350 cursor-pointer ${
            isDragging 
              ? "border-[#0071E3] bg-[#0071E3]/5"
              : (darkMode ? "border-white/10 hover:border-white/20 bg-white/[0.01]" : "border-black/10 hover:border-black/20 bg-black/[0.01]")
          }`}
          onClick={() => {
            if (!csvPreview && fileInputRef.current) fileInputRef.current.click();
          }}
        >
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-full ${
              darkMode ? "bg-white/5 text-white" : "bg-black/5 text-black"
            }`}>
              <FileSpreadsheet size={20} className="text-[#0071E3]" />
            </div>
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider">Bulk GPA File Import</h4>
              <p className="text-[11px] text-[#86868B]">Drag and drop spreadsheet (.csv) formatted with RollNumber,Grade</p>
            </div>
          </div>
          
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            accept=".csv"
            className="hidden"
          />

          <button
            type="button"
            className={`px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-transform hover:scale-[1.02] ${
              darkMode ? "bg-white text-black" : "bg-black text-white"
            }`}
          >
            <Upload size={12} />
            Fetch CSV File
          </button>
        </div>
      )}

      {/* CSV Preview banner */}
      <AnimatePresence>
        {csvPreview && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className={`p-5 rounded-[24px] border bg-[#0071E3]/5 border-[#0071E3]/20 flex flex-col sm:flex-row justify-between items-center gap-4 ${
              darkMode ? "text-white" : "text-black"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="text-[#0071E3]" size={18} />
              <div>
                <h5 className="text-xs font-black uppercase tracking-wider">Unsaved Bulk Preview Loaded</h5>
                <p className="text-[10px] text-[#86868B]">{csvPreview.length} grade sheets parsed and indexed successfully.</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={clearCSVPreview}
                className="px-3.5 py-1.5 rounded-xl border border-black/10 dark:border-white/10 text-[10px] font-black uppercase tracking-wider hover:bg-black/5"
              >
                Cancel / Wipe
              </button>
              <button
                type="button"
                onClick={applyCSVToEdits}
                className="px-4 py-1.5 rounded-xl bg-[#0071E3] text-white text-[10px] font-black uppercase tracking-wider border border-[#0071E3] hover:opacity-90"
              >
                Apply Marks Checklist
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. Students Roster Table */}
      {selectedCourseId ? (
        <div className={`border rounded-[32px] overflow-hidden leading-normal transition-colors duration-500 ${
          darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05]"
        }`}>
          <div className="px-8 py-5 border-b border-black/[0.05] dark:border-white/5 flex items-center justify-between bg-black/[0.01]">
            <h4 className="font-bold text-lg tracking-tight">Academic Grade Ledger.</h4>
            {Object.keys(edits).length > 0 && (
              <span className="px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider bg-amber-500/10 text-amber-500 animate-pulse">
                {Object.keys(edits).length} staged offline updates
              </span>
            )}
          </div>

          <div className="overflow-x-auto select-none">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={`text-[10px] font-black uppercase tracking-widest ${
                  darkMode ? "text-white/40 bg-white/[0.01]" : "text-[#86868B] bg-[#F5F5F7]/30"
                }`}>
                  <th className="px-8 py-4 border-b border-black/[0.03] dark:border-white/5">Candidate Name</th>
                  <th className="px-6 py-4 border-b border-black/[0.03] dark:border-white/5">Institutional Roll</th>
                  <th className="px-6 py-4 border-b border-black/[0.03] dark:border-white/5 text-center">Worksheet status</th>
                  <th className="px-6 py-4 border-b border-black/[0.03] dark:border-white/5 text-center w-[160px]">Assigned Grade</th>
                  <th className="px-8 py-4 border-b border-black/[0.03] dark:border-white/5 text-center w-[120px]">Points Value</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-24 text-center">
                      <RefreshCw className="mx-auto text-gray-400 animate-spin mb-2" size={32} />
                      <p className="text-xs font-bold text-[#86868B] uppercase tracking-widest">Querying database roster...</p>
                    </td>
                  </tr>
                ) : roster.length > 0 ? (
                  roster.map((student, idx) => {
                    const localEdit = edits[student.studentId];
                    const rawGrade = localEdit ? localEdit.grade : (student.grade || "");
                    const ptsVal = localEdit ? localEdit.gradePoints : student.gradePoints;
                    const isStaged = !!localEdit;

                    return (
                      <tr 
                        key={student.studentId} 
                        className={`transition-colors border-b border-black/[0.02] dark:border-white/5 ${
                          isStaged 
                            ? (darkMode ? "bg-amber-500/5 hover:bg-amber-500/10" : "bg-amber-50/50 hover:bg-amber-100/40")
                            : (idx % 2 !== 0 ? (darkMode ? "bg-white/[0.01]" : "bg-[#FBFBFD]") : "hover:bg-black/[0.01]")
                        }`}
                      >
                        <td className="px-8 py-4.5 font-bold">{student.fullName}</td>
                        <td className="px-6 py-4.5 font-mono text-xs text-[#86868B] font-bold uppercase">{student.rollNumber}</td>
                        <td className="px-6 py-4.5">
                          <div className="flex justify-center">
                            {isStaged ? (
                              <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-500/10 text-amber-600">
                                Unsaved Edit
                              </span>
                            ) : (
                              <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                                student.gradeStatus === "approved"
                                  ? "bg-emerald-500/10 text-emerald-500"
                                  : student.gradeStatus === "submitted"
                                  ? "bg-blue-500/10 text-blue-500"
                                  : "bg-black/[0.05] dark:bg-white/10 text-[#86868B]"
                              }`}>
                                {student.gradeStatus || "Draft"}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4.5">
                          <div className="flex justify-center">
                            <select
                              value={rawGrade}
                              disabled={isCourseApproved || loading}
                              onChange={(e) => handleGradeChange(student.studentId, e.target.value)}
                              className={`px-3 py-1.5 rounded-xl text-center text-xs font-bold border focus:outline-none focus:ring-1 focus:ring-[#0071E3] transition-all w-24 ${
                                isCourseApproved 
                                  ? (darkMode ? "bg-black/20 border-transparent text-[#86868B]" : "bg-black/5 border-transparent text-[#86868B] cursor-not-allowed")
                                  : (darkMode ? "bg-[#2C2C2E] border-white/10 text-white" : "bg-[#F5F5F7] border-black/[0.05]")
                              }`}
                            >
                              <option value="">--</option>
                              {GRADES_LIST.map(g => (
                                <option key={g} value={g}>{g}</option>
                              ))}
                            </select>
                          </div>
                        </td>
                        <td className="px-8 py-4.5 text-center">
                          <div className="flex justify-center">
                            <input
                              type="number"
                              disabled={isCourseApproved || !rawGrade || loading}
                              value={ptsVal === null || ptsVal === undefined ? "" : ptsVal}
                              onChange={(e) => handlePointsChange(student.studentId, e.target.value)}
                              step="0.1"
                              min="0"
                              max="4.0"
                              placeholder="0.0"
                              className={`w-20 px-2 py-1.5 rounded-xl border text-center text-xs font-bold focus:outline-none focus:ring-1 focus:ring-[#0071E3] transition-all ${
                                isCourseApproved || !rawGrade
                                  ? (darkMode ? "bg-black/10 text-[#86868B] border-transparent" : "bg-black/[0.03] text-[#86868B] border-transparent cursor-not-allowed")
                                  : (darkMode ? "bg-[#2C2C2E] border-white/10 text-white" : "bg-[#F5F5F7] border-black/[0.05]")
                              }`}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="py-24 text-center font-bold text-[#86868B] text-sm uppercase">
                      No student enrollment rosters registered to this course path.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Table actions bar */}
          {selectedCourseId && roster.length > 0 && (
            <div className={`p-6 border-t flex flex-col sm:flex-row gap-4 items-center justify-between ${
              darkMode ? "border-white/10 bg-white/[0.01]" : "border-black/[0.05] bg-[#F5F5F7]/30"
            }`}>
              <div className="text-xs text-[#86868B] font-bold uppercase tracking-wide">
                Course: {roster.length} rows staged
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                {!isCourseApproved && (
                  <button
                    type="button"
                    onClick={handleSaveGrades}
                    disabled={loading || Object.keys(edits).length === 0}
                    className={`flex-1 sm:flex-none py-2.5 px-5 rounded-2xl text-xs font-black uppercase tracking-wider transition-all hover:scale-[1.02] flex items-center justify-center gap-1.5 ${
                      Object.keys(edits).length === 0
                        ? "bg-black/[0.05] dark:bg-white/5 text-[#86868B] cursor-not-allowed"
                        : "bg-[#0071E3] text-white hover:opacity-90"
                    }`}
                  >
                    <Check size={14} />
                    Commit Grades as Draft
                  </button>
                )}

                {userRole === "admin" && !isCourseApproved && (
                  <button
                    type="button"
                    onClick={handleApproveGrades}
                    disabled={loading}
                    className="flex-1 sm:flex-none py-2.5 px-5 rounded-2xl text-xs font-black uppercase tracking-wider bg-emerald-500 hover:bg-emerald-600 text-white transition-all hover:scale-[1.02] flex items-center justify-center gap-1.5"
                  >
                    <Lock size={14} />
                    Approve & Lock Grades
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className={`py-24 text-center rounded-[32px] border transition-colors duration-500 ${
          darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05]"
        }`}>
          <ClipboardList className="mx-auto text-gray-400 opacity-20 mb-4" size={48} />
          <p className="text-sm font-semibold text-[#86868B] uppercase tracking-wide leading-relaxed">
            Choose Course Selection Dropdown <br /> to Access Gradesheets and Academic Ledgers.
          </p>
        </div>
      )}
    </div>
  );
};
