import React from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { BarChart3, AlertCircle, Award, Percent, Users, Landmark } from "lucide-react";

interface StudentRow {
  studentId: number;
  fullName: string;
  rollNumber: string;
  grade: string | null;
  gradePoints: number | null;
  gradeStatus: string;
}

interface GradeAnalyticsProps {
  students: StudentRow[];
  courseName: string;
  courseCode: string;
  darkMode: boolean;
}

export const GradeAnalytics: React.FC<GradeAnalyticsProps> = ({
  students,
  courseName,
  courseCode,
  darkMode
}) => {
  // Aggregate Calculations
  const total = students.length;
  let graded = 0;
  let passes = 0;
  let pointsTotal = 0;

  // Grade Counts for Bar Chart
  const gradeCounts: Record<string, number> = {
    "A": 0, "B": 0, "C": 0, "D": 0, "F": 0
  };

  const topPerformersList: StudentRow[] = [];
  const atRiskList: StudentRow[] = [];

  students.forEach((s) => {
    if (s.grade) {
      graded++;
      const topGrade = s.grade.toUpperCase();
      const firstChar = topGrade.charAt(0);

      // Increment counts (Map A+, A- to A)
      if (["A", "B", "C", "D", "F"].includes(firstChar)) {
        gradeCounts[firstChar]++;
      }

      const pts = s.gradePoints !== null && s.gradePoints !== undefined ? s.gradePoints : 0;
      pointsTotal += pts;

      if (firstChar !== "F") {
        passes++;
      }

      // Catalog top performers vs at risk
      if (pts >= 3.7) {
        topPerformersList.push(s);
      } else if (pts < 2.0 || firstChar === "F") {
        atRiskList.push(s);
      }
    }
  });

  const averageGPA = graded > 0 ? parseFloat((pointsTotal / graded).toFixed(2)) : 0.0;
  const passRate = graded > 0 ? parseFloat(((passes / graded) * 100).toFixed(0)) : 0;

  // Prepare chart data
  const chartData = [
    { name: "A Grades", value: gradeCounts["A"], color: "#0071E3" },
    { name: "B Grades", value: gradeCounts["B"], color: "#34C759" },
    { name: "C Grades", value: gradeCounts["C"], color: "#FF9500" },
    { name: "D Grades", value: gradeCounts["D"], color: "#FFCC00" },
    { name: "F Grades", value: gradeCounts["F"], color: "#FF3B30" }
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* 1. Bar Chart: Grade Distribution */}
      <div className={`p-6 rounded-[32px] border flex flex-col justify-between transition-colors duration-500 lg:col-span-2 ${
        darkMode ? "bg-[#1D1D1F] border-white/10 text-white" : "bg-white border-black/[0.05] shadow-sm text-black"
      }`}>
        <div className="mb-4">
          <h3 className="font-bold text-lg tracking-tight flex items-center gap-2">
            <BarChart3 className="text-[#0071E3]" size={18} />
            Grade Distribution Spectrum
          </h3>
          <p className="text-xs text-[#86868B] mt-0.5">Aggregate spreads of letters allotted to this course pathway.</p>
        </div>

        <div className="h-64 w-full flex-1 min-h-[220px]">
          {graded > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={darkMode ? 0.04 : 0.08} vertical={false} />
                <XAxis 
                  dataKey="name" 
                  tickLine={false} 
                  axisLine={false} 
                  style={{ fontSize: 10, fill: '#86868B', fontWeight: 'bold' }} 
                />
                <YAxis 
                  tickLine={false} 
                  axisLine={false} 
                  allowDecimals={false} 
                  style={{ fontSize: 10, fill: '#86868B', fontWeight: 'bold' }} 
                />
                <Tooltip 
                  cursor={{ fill: "rgba(0,0,0,0.02)" }}
                  contentStyle={{ 
                    borderRadius: 16, 
                    backgroundColor: darkMode ? '#2C2C2E' : '#FFF', 
                    borderColor: darkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                    fontSize: 11, 
                    fontWeight: "bold",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.08)"
                  }} 
                />
                <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 gap-1 mt-6">
              <BarChart3 className="opacity-10 mb-2" size={44} />
              <p className="text-xs font-bold uppercase tracking-wider text-[#86868B]/60">Grade spreads will render once marks are compiled.</p>
            </div>
          )}
        </div>
      </div>

      {/* 2. Side Panel Cards: Statistics Overview */}
      <div className="flex flex-col gap-6">
        {/* Pass Rate Indicator */}
        <div className={`p-5 rounded-[24px] border flex items-center justify-between transition-colors duration-500 ${
          darkMode ? "bg-[#1D1D1F] border-white/10 text-white" : "bg-white border-black/[0.05] shadow-sm text-black"
        }`}>
          <div>
            <span className="text-[9px] font-black text-[#86868B] uppercase tracking-widest flex items-center gap-1.5">
              <Percent size={12} className="text-[#0071E3]" />
              Worksheet Pass Rate
            </span>
            <h4 className="text-2xl font-black tracking-tight mt-1">{graded > 0 ? `${passRate}%` : "No Data"}</h4>
          </div>
          <div className="relative w-14 h-14 flex items-center justify-center">
            {/* Simple mini percentage ring visualization */}
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="28" cy="28" r="22" strokeWidth="4" className={darkMode ? "stroke-white/5" : "stroke-black/[0.04]"} fill="transparent" />
              <circle cx="28" cy="28" r="22" strokeWidth="4" strokeDasharray={2 * Math.PI * 22} strokeDashoffset={2 * Math.PI * 22 - (passRate / 100) * (2 * Math.PI * 22)} className={passRate >= 75 ? "stroke-emerald-500" : "stroke-amber-500"} fill="transparent" strokeLinecap="round" />
            </svg>
            <span className="absolute text-[10px] font-black">{passRate}%</span>
          </div>
        </div>

        {/* Top Performers Lists */}
        <div className={`p-5 rounded-[24px] border flex-1 flex flex-col justify-between transition-colors duration-500 ${
          darkMode ? "bg-[#1D1D1F] border-white/10 text-white" : "bg-white border-black/[0.05] shadow-sm text-black"
        }`}>
          <div>
            <span className="text-[10px] font-black text-[#86868B] uppercase tracking-widest flex items-center gap-1.5 border-b pb-2 mb-3 border-black/[0.04] dark:border-white/5">
              <Award size={14} className="text-emerald-500" />
              Top Sessional Performers
            </span>
            
            {topPerformersList.length > 0 ? (
              <div className="space-y-2.5 max-h-[120px] overflow-y-auto pr-1">
                {topPerformersList.slice(0, 3).map(top => (
                  <div key={top.studentId} className="flex justify-between items-center text-xs">
                    <span className="font-bold truncate max-w-[140px]">{top.fullName}</span>
                    <span className="px-2 py-0.5 rounded-lg text-[9px] font-black bg-emerald-500/15 text-emerald-500 font-mono">
                      {top.grade} ({top.gradePoints?.toFixed(1)} pts)
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[10px] text-[#86868B] font-bold uppercase py-4">No top-performers compiled yet.</p>
            )}
          </div>
        </div>

        {/* At-Risk Alert Widgets */}
        <div className={`p-5 rounded-[24px] border transition-colors duration-500 ${
          darkMode ? "bg-[#1D1D1F] border-white/10 text-white" : "bg-white border-black/[0.05] shadow-sm text-black"
        }`}>
          <span className="text-[10px] font-black text-[#86868B] uppercase tracking-widest flex items-center gap-1.5 border-b pb-2 mb-3 border-black/[0.04] dark:border-white/5">
            <AlertCircle size={14} className="text-red-500" />
            Academic Warning Standing (At Risk)
          </span>

          {atRiskList.length > 0 ? (
            <div className="space-y-2 max-h-[100px] overflow-y-auto pr-1">
              {atRiskList.map(risk => (
                <div key={risk.studentId} className="flex justify-between items-center text-xs">
                  <span className="font-bold truncate max-w-[130px]">{risk.fullName}</span>
                  <span className="px-2 py-0.5 rounded-lg text-[9px] font-black bg-red-500/15 text-red-500 font-mono">
                    {risk.grade} (Low Stand)
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[10px] text-[#86868B] font-bold uppercase">All enrolled candidates passing.</p>
          )}
        </div>
      </div>
    </div>
  );
};
