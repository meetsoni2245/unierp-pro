import React, { useState, useMemo } from "react";
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ReferenceLine,
  Legend
} from "recharts";
import { motion } from "motion/react";
import { 
  Sparkles, 
  TrendingUp, 
  Info, 
  GraduationCap, 
  BookOpen, 
  Check, 
  Plus, 
  Trash2,
  Sliders,
  Award,
  HelpCircle
} from "lucide-react";
import { cn } from "../lib/utils.ts";

// Grade mappings to GPA points
const GRADE_POINTS: Record<string, number> = {
  "A+": 4.0, "A": 4.0, "A-": 3.7,
  "B+": 3.3, "B": 3.0, "B-": 2.7,
  "C+": 2.3, "C": 2.0, "C-": 1.7,
  "D+": 1.3, "D": 1.0, "F": 0.0
};

interface GpaProjectionModuleProps {
  darkMode: boolean;
  coursesData?: any[];
  currentGpa?: number;
}

export function GpaProjectionModule({ darkMode, coursesData = [], currentGpa = 3.64 }: GpaProjectionModuleProps) {
  // --- Define Default/Synthetic Course Data for Robust Experience ---
  const defaultCurrentCourses = [
    { id: "c1", code: "CS-401", name: "Computational Theory", creditHours: 3, grade: "A-", isCustom: false },
    { id: "c2", code: "DS-310", name: "UX Design Principles", creditHours: 3, grade: "B+", isCustom: false },
    { id: "c3", code: "PH-204", name: "Physics Foundations", creditHours: 4, grade: "A", isCustom: false },
  ];

  const defaultHistory = [
    { semesterName: "Sem 1", gpa: 3.42, type: "historical" },
    { semesterName: "Sem 2", gpa: 3.51, type: "historical" },
    { semesterName: "Sem 3", gpa: 3.60, type: "historical" },
  ];

  // --- States ---
  const [currentCourses, setCurrentCourses] = useState(() => {
    // Attempt to extract in-progress or term courses from actual data
    if (coursesData && coursesData.length > 0) {
      const studentCourses = coursesData.filter(c => c.status !== "completed" || !c.grade);
      if (studentCourses.length > 0) {
        return studentCourses.map((c, idx) => ({
          id: `c_${c.id || idx}`,
          code: c.courseCode || c.code || `CS-${100 + idx}`,
          name: c.courseName || c.name,
          creditHours: 3,
          grade: c.grade || "B+",
          isCustom: false
        }));
      }
    }
    return defaultCurrentCourses;
  });

  // Calculate actual history if available in coursesData
  const historyData = useMemo(() => {
    if (coursesData && coursesData.length > 0) {
      // Group completed courses by semester
      const completed = coursesData.filter(c => c.status === "completed" && c.grade && GRADE_POINTS[c.grade] !== undefined);
      if (completed.length > 0) {
        const semesterGroups: Record<number, { totalPoints: number; totalCredits: number }> = {};
        completed.forEach(c => {
          const semNum = c.semester || 1;
          const points = GRADE_POINTS[c.grade];
          const credits = 3; // default assumption for credits if not present
          if (!semesterGroups[semNum]) {
            semesterGroups[semNum] = { totalPoints: 0, totalCredits: 0 };
          }
          semesterGroups[semNum].totalPoints += points * credits;
          semesterGroups[semNum].totalCredits += credits;
        });

        // Convert to array sorted by semester
        const resolvedHistory = Object.keys(semesterGroups)
          .map(sem => Number(sem))
          .sort((a, b) => a - b)
          .map(semNum => ({
            semesterName: `Sem ${semNum}`,
            gpa: parseFloat((semesterGroups[semNum].totalPoints / semesterGroups[semNum].totalCredits).toFixed(2)),
            type: "historical"
          }));

        if (resolvedHistory.length > 0) {
          return resolvedHistory;
        }
      }
    }
    return defaultHistory;
  }, [coursesData]);

  // Track user-adjustable target GPA
  const [targetGpa, setTargetGpa] = useState<number>(3.70);
  
  // Custom course creation details
  const [newCourseName, setNewCourseName] = useState("");
  const [newCourseCode, setNewCourseCode] = useState("");
  const [newCourseGrade, setNewCourseGrade] = useState("A");

  // --- Grade modification ---
  const handleGradeChange = (id: string, newGrade: string) => {
    setCurrentCourses(prev => prev.map(c => c.id === id ? { ...c, grade: newGrade } : c));
  };

  // --- Add virtual course for custom scenarios ---
  const handleAddCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourseName.trim()) return;

    const newId = `custom_${Date.now()}`;
    const code = newCourseCode.trim() || `ELEC-${Math.floor(100 + Math.random() * 800)}`;
    
    setCurrentCourses(prev => [
      ...prev,
      {
        id: newId,
        code: code.toUpperCase(),
        name: newCourseName,
        creditHours: 3,
        grade: newCourseGrade,
        isCustom: true
      }
    ]);
    
    setNewCourseName("");
    setNewCourseCode("");
  };

  // --- Delete custom course ---
  const handleDeleteCourse = (id: string) => {
    setCurrentCourses(prev => prev.filter(c => c.id !== id));
  };

  // --- Projection Computations ---
  const totalHistoricalSemesters = historyData.length;
  const currentCumulativeGpa = useMemo(() => {
    if (totalHistoricalSemesters === 0) return currentGpa;
    const sum = historyData.reduce((acc, sem) => acc + sem.gpa, 0);
    return parseFloat((sum / totalHistoricalSemesters).toFixed(2));
  }, [historyData, totalHistoricalSemesters, currentGpa]);

  const currentSemesterGpa = useMemo(() => {
    if (currentCourses.length === 0) return 0;
    let weightedPoints = 0;
    let totalCredits = 0;
    
    currentCourses.forEach(c => {
      const gp = GRADE_POINTS[c.grade] ?? 3.0; // default to B
      weightedPoints += gp * c.creditHours;
      totalCredits += c.creditHours;
    });
    
    return totalCredits > 0 ? parseFloat((weightedPoints / totalCredits).toFixed(2)) : 0;
  }, [currentCourses]);

  const projectedFinalCumulativeGpa = useMemo(() => {
    const historicalTotalPoints = currentCumulativeGpa * totalHistoricalSemesters;
    const totalSemesters = totalHistoricalSemesters + 1;
    return parseFloat(((historicalTotalPoints + currentSemesterGpa) / totalSemesters).toFixed(2));
  }, [currentCumulativeGpa, totalHistoricalSemesters, currentSemesterGpa]);

  // Create list of chart data points
  const chartData = useMemo(() => {
    const data = historyData.map(item => ({
      name: item.semesterName,
      historicalGpa: item.gpa,
      projectedGpa: null as number | null,
    }));

    // Add current semester projection
    const nextSemIndex = totalHistoricalSemesters + 1;
    
    // Connect the line smoothly by putting the last historical value as the start point for projections
    if (data.length > 0) {
      data[data.length - 1].projectedGpa = data[data.length - 1].historicalGpa;
    }

    data.push({
      name: `Sem ${nextSemIndex} (Projected)`,
      historicalGpa: null as number | null,
      projectedGpa: projectedFinalCumulativeGpa
    });

    return data;
  }, [historyData, totalHistoricalSemesters, projectedFinalCumulativeGpa]);

  // Academic status based on projected cumulative GPA
  const academicHonor = useMemo(() => {
    if (projectedFinalCumulativeGpa >= 3.85) return { text: "Summa Cum Laude", color: "text-[#FFD700] bg-yellow-500/10 border-yellow-500/20" };
    if (projectedFinalCumulativeGpa >= 3.70) return { text: "Magna Cum Laude", color: "text-[#C0C0C0] bg-slate-300/10 border-slate-300/20" };
    if (projectedFinalCumulativeGpa >= 3.50) return { text: "Cum Laude / Dean's List", color: "text-[#CD7F32] bg-amber-600/10 border-amber-600/20" };
    if (projectedFinalCumulativeGpa >= 2.00) return { text: "Good Academic Standing", color: "text-[#34C759] bg-[#34C759]/10 border-[#34C759]/20" };
    return { text: "Academic Advisory Notice", color: "text-[#FF3B30] bg-[#FF3B30]/10 border-[#FF3B30]/20" };
  }, [projectedFinalCumulativeGpa]);

  // What-if average required grade logic
  const requiredGradeAnalysis = useMemo(() => {
    const historicalTotalPoints = currentCumulativeGpa * totalHistoricalSemesters;
    const totalSemesters = totalHistoricalSemesters + 1;
    // targetPointNeeded = targetGpa * totalSemesters
    const neededpoints = (targetGpa * totalSemesters) - historicalTotalPoints;
    
    if (neededpoints <= 0) {
      return { possible: true, text: "Your target is already met based on historical performance! Keep it up." };
    }
    
    if (neededpoints > 4.0) {
      return { possible: false, text: `A target of ${targetGpa.toFixed(2)} cumulative GPA is mathematically out of reach this term (requires a ${neededpoints.toFixed(2)} term average).` };
    }

    // Map GPA back to approximate letter grades
    let closestGrade = "A+";
    let minDiff = 4.0;
    
    Object.entries(GRADE_POINTS).forEach(([grade, gpaVal]) => {
      const diff = Math.abs(gpaVal - neededpoints);
      if (diff < minDiff) {
        minDiff = diff;
        closestGrade = grade;
      }
    });

    return { 
      possible: true, 
      text: `To secure a cumulative GPA of ${targetGpa.toFixed(2)}, you must achieve an average of at least ${neededpoints.toFixed(2)} (${closestGrade === 'A+' ? 'A' : closestGrade}) in this term's courses.` 
    };
  }, [currentCumulativeGpa, totalHistoricalSemesters, targetGpa]);

  return (
    <div className="space-y-8">
      {/* Dynamic Header Block with Strategic Visual Impact */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 mb-1.5Packed">
            <span className="p-1 px-2.5 bg-blue-500/10 text-blue-500 rounded-full font-bold text-xs uppercase tracking-wider">
              Dynamic Simulator
            </span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight">Academic Performance Projections.</h2>
          <p className={cn("text-xs transition-colors", darkMode ? "text-[#86868B]" : "text-gray-500")}>
            Interactively simulate term outcomes to map your future GPA trajectory and plan semesters ahead.
          </p>
        </div>

        {/* Real-time projection badge */}
        <div className={cn(
          "p-4 rounded-2xl border flex items-center space-x-4 transition-all duration-300",
          darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03] shadow-sm"
        )}>
          <div className="p-2.5 bg-blue-500/10 text-blue-500 rounded-xl">
            <TrendingUp size={20} />
          </div>
          <div>
            <p className={cn("text-[10px] font-bold uppercase tracking-wider", darkMode ? "text-white/40" : "text-[#86868B]")}>Projected Cumulative GPA</p>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-black text-blue-500">{projectedFinalCumulativeGpa.toFixed(2)}</span>
              <span className={cn("text-xs font-semibold", darkMode ? "text-white/40" : "text-gray-400")}>
                (was {currentCumulativeGpa.toFixed(2)})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Chart and What-IF simulator */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        
        {/* GPA Projections Line Chart Block - col-span-7 */}
        <div className={cn(
          "xl:col-span-7 bento-card flex flex-col justify-between h-[450px] overflow-hidden",
          darkMode ? "bg-[#1D1D1F] border-white/5 shadow-none" : "bg-white border-black/[0.04] shadow-sm"
        )}>
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="font-semibold text-lg">GPA Progression Curve</h3>
              <p className="text-xs text-[#86868B] mt-0.5">Solid curve shows history; dashed curve reflects your interactive simulation.</p>
            </div>
            {/* Status indicator pill */}
            <div className={cn(
              "px-3 py-1 rounded-full border text-[11px] font-bold transition-all duration-300",
              academicHonor.color
            )}>
              {academicHonor.text}
            </div>
          </div>

          {/* Line Chart Component container */}
          <div className="flex-1 w-full min-h-[250px] relative">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart 
                data={chartData} 
                margin={{ top: 20, right: 30, left: -10, bottom: 10 }}
              >
                <CartesianGrid 
                  strokeDasharray="3 3" 
                  vertical={false} 
                  stroke={darkMode ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)"} 
                />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#86868B', fontSize: 11, fontWeight: 500 }} 
                />
                <YAxis 
                  domain={[2.0, 4.0]} 
                  allowDecimals={true}
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#86868B', fontSize: 11, fontWeight: 500 }} 
                />
                <Tooltip 
                  contentStyle={{ 
                    borderRadius: '20px', 
                    border: 'none', 
                    boxShadow: '0 15px 30px rgba(0,0,0,0.15)', 
                    background: darkMode ? '#2C2C2E' : '#FFFFFF', 
                    color: darkMode ? '#FFFFFF' : '#1D1D1F',
                    fontSize: '12px',
                    padding: '12px 16px'
                  }}
                  itemStyle={{ margin: 2 }}
                />
                
                {/* Horizontal target guide line */}
                <ReferenceLine 
                  y={targetGpa} 
                  stroke="#FF9500" 
                  strokeDasharray="4 4" 
                  strokeWidth={2}
                  label={{ 
                    value: `Target (${targetGpa.toFixed(2)})`, 
                    fill: '#FF9500', 
                    fontSize: 10, 
                    fontWeight: 700, 
                    position: 'top' 
                  }} 
                />

                {/* Historical data spline curve */}
                <Line 
                  type="monotone" 
                  dataKey="historicalGpa" 
                  stroke="#0071E3" 
                  strokeWidth={3} 
                  dot={{ r: 5, strokeWidth: 2, fill: darkMode ? '#1D1D1F' : '#FFFFFF' }} 
                  activeDot={{ r: 7 }}
                  name="Verified Term GPA"
                  connectNulls={true}
                />

                {/* Projected data spline curve */}
                <Line 
                  type="monotone" 
                  dataKey="projectedGpa" 
                  stroke="#0071E3" 
                  strokeWidth={3} 
                  strokeDasharray="6 6"
                  dot={{ r: 5, stroke: '#0071E3', fill: '#0071E3', strokeWidth: 2 }} 
                  activeDot={{ r: 7 }}
                  name="Projected Term GPA"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Quick analysis stat blocks in chart footer */}
          <div className="grid grid-cols-3 border-t border-black/[0.05] dark:border-white/5 pt-4 mt-2">
            <div className="text-center">
              <span className={cn("text-[10px] font-semibold uppercase tracking-wider", darkMode ? "text-white/40" : "text-[#86868B]")}>Historical Average</span>
              <p className={cn("text-lg font-bold mt-0.5", darkMode ? "text-white" : "text-black")}>{currentCumulativeGpa.toFixed(2)}</p>
            </div>
            <div className="text-center border-x border-black/[0.05] dark:border-white/5">
              <span className={cn("text-[10px] font-semibold uppercase tracking-wider", darkMode ? "text-white/40" : "text-[#86868B]")}>Term Forecast</span>
              <p className="text-lg font-bold text-blue-500 mt-0.5">{currentSemesterGpa.toFixed(2)}</p>
            </div>
            <div className="text-center">
              <span className={cn("text-[10px] font-semibold uppercase tracking-wider", darkMode ? "text-white/40" : "text-[#86868B]")}>Graduation Projection</span>
              <p className="text-lg font-bold mt-0.5 text-emerald-500">{projectedFinalCumulativeGpa.toFixed(2)}</p>
            </div>
          </div>
        </div>

        {/* Interactive Grade simulator / course builder - col-span-5 */}
        <div className="xl:col-span-5 space-y-6 flex flex-col justify-between">
          
          {/* Target GPA Selector */}
          <div className={cn(
            "p-6 rounded-[32px] border",
            darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.04] shadow-sm"
          )}>
            <div className="flex items-center space-x-2.5 mb-4">
              <Sliders size={18} className="text-amber-500" />
              <h3 className="font-semibold text-sm">Target GPA Benchmarking</h3>
            </div>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className={cn("text-xs tracking-tight", darkMode ? "text-white/70" : "text-gray-600")}>Your Cumulative Goal:</span>
                <span className="font-black text-amber-500 text-lg">{targetGpa.toFixed(2)} GPA</span>
              </div>
              <input 
                type="range" 
                min="3.0" 
                max="4.0" 
                step="0.05"
                value={targetGpa}
                onChange={(e) => setTargetGpa(parseFloat(e.target.value))}
                className="w-full h-1.5 rounded-lg appearance-none cursor-pointer bg-blue-500/10 accent-blue-500"
              />
              <div className={cn(
                "p-3 rounded-2xl text-[11px] leading-relaxed flex items-start space-x-2.5 border transition-colors",
                requiredGradeAnalysis.possible 
                  ? (darkMode ? "bg-amber-500/5 text-amber-400 border-amber-500/10" : "bg-amber-500/[0.03] text-amber-800 border-amber-500/10") 
                  : (darkMode ? "bg-red-500/5 text-red-400 border-red-500/10" : "bg-red-500/[0.03] text-red-800 border-red-500/10")
              )}>
                <Info size={14} className="shrink-0 mt-0.5 text-amber-500" />
                <p>{requiredGradeAnalysis.text}</p>
              </div>
            </div>
          </div>

          {/* Interactive Term Courses Grid */}
          <div className={cn(
            "p-6 rounded-[32px] border flex-1",
            darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.04] shadow-sm"
          )}>
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center space-x-2.5">
                <BookOpen size={18} className="text-[#0071E3]" />
                <h3 className="font-semibold text-sm">Simulated Term Modules</h3>
              </div>
              <span className="text-[10px] font-bold text-[#86868B] tracking-tight uppercase">
                {currentCourses.length} Courses
              </span>
            </div>

            <div className="space-y-3.5 max-h-[190px] overflow-y-auto pr-1">
              {currentCourses.map((c) => (
                <div 
                  key={c.id} 
                  className={cn(
                    "p-3 rounded-2xl flex items-center justify-between border group transition-all duration-300",
                    darkMode ? "bg-white/[0.01] border-white/5 hover:bg-white/[0.03]" : "bg-[#FBFBFD] border-black/[0.02] hover:bg-gray-50"
                  )}
                >
                  <div className="min-w-0 flex-1 pr-2">
                    <div className="flex items-center space-x-1.5">
                      <p className={cn("text-xs font-bold font-mono uppercase tracking-tight", darkMode ? "text-white/40" : "text-[#86868B]")}>
                        {c.code}
                      </p>
                      {c.isCustom && (
                        <span className="text-[9px] font-bold uppercase tracking-widest px-1 bg-blue-500/[0.1] text-blue-500 rounded">Virtual</span>
                      )}
                    </div>
                    <p className={cn("text-xs font-semibold leading-relaxed truncate mt-0.5", darkMode ? "text-white" : "text-black")}>
                      {c.name}
                    </p>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    {/* Grade modifier dropdown select */}
                    <select
                      value={c.grade}
                      onChange={(e) => handleGradeChange(c.id, e.target.value)}
                      className={cn(
                        "p-1.5 px-3 text-xs font-bold rounded-xl transition-all border outline-none cursor-pointer",
                        darkMode 
                          ? "bg-[#2C2C2E] text-white border-white/10 hover:border-white/30" 
                          : "bg-white text-black border-black/[0.08] hover:border-black/[0.15]"
                      )}
                    >
                      {Object.keys(GRADE_POINTS).map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>

                    {/* Delete for virtual course scenario */}
                    {c.isCustom && (
                      <button 
                        onClick={() => handleDeleteCourse(c.id)}
                        className={cn(
                          "w-8 h-8 rounded-xl flex items-center justify-center transition-colors border",
                          darkMode 
                            ? "bg-red-500/10 hover:bg-red-500/20 text-red-400 border-red-500/20" 
                            : "bg-red-500/5 hover:bg-red-500/10 text-red-600 border-red-500/10"
                        )}
                        title="Remove custom virtual module"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Virtual courses quick form */}
            <form onSubmit={handleAddCourse} className="mt-5 pt-4 border-t border-black/[0.05] dark:border-white/5 flex gap-2">
              <input 
                type="text"
                placeholder="Course code (e.g. CS-452)"
                value={newCourseCode}
                onChange={(e) => setNewCourseCode(e.target.value)}
                className={cn(
                  "flex-1 p-2 px-3 text-xs rounded-xl border outline-none",
                  darkMode 
                    ? "bg-[#2B2B2C]/50 text-white border-white/10 focus:border-blue-500 focus:bg-[#2B2B2C]" 
                    : "bg-gray-50 text-black border-black/[0.08] focus:border-blue-500 focus:bg-white"
                )}
              />
              <input 
                type="text"
                placeholder="Course name"
                value={newCourseName}
                onChange={(e) => setNewCourseName(e.target.value)}
                className={cn(
                  "flex-[2_2_0%] p-2 px-3 text-xs rounded-xl border outline-none",
                  darkMode 
                    ? "bg-[#2B2B2C]/50 text-white border-white/10 focus:border-blue-500 focus:bg-[#2B2B2C]" 
                    : "bg-gray-50 text-black border-black/[0.08] focus:border-blue-500 focus:bg-white"
                )}
              />
              <button 
                type="submit"
                className="p-2 px-3 bg-blue-500 text-white text-xs font-bold rounded-xl hover:bg-blue-600 transition-colors shrink-0 flex items-center space-x-1"
              >
                <Plus size={14} />
                <span className="hidden sm:inline">Add</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
