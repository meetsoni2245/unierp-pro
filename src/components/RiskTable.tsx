import React, { useState } from "react";
import { RiskBadge } from "./RiskBadge";
import { Search, ArrowUpDown, ExternalLink } from "lucide-react";

export interface StudentRiskItem {
  studentId: number;
  userId: number;
  rollNumber: string;
  fullName: string;
  attendance: number;
  cgpa: number;
  pendingFees: number;
  factors: string[];
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  score: number;
  departmentCode: string;
  departmentName: string;
  batchName: string;
  currentSemester: number;
}

interface RiskTableProps {
  data: StudentRiskItem[];
  onSelectStudent: (id: number) => void;
  darkMode?: boolean;
}

export const RiskTable: React.FC<RiskTableProps> = ({ data, onSelectStudent, darkMode }) => {
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<"name" | "score" | "cgpa" | "attendance">("score");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const filtered = data
    .filter((s) => {
      const matchSearch = s.fullName.toLowerCase().includes(search.toLowerCase()) ||
        s.rollNumber.toLowerCase().includes(search.toLowerCase());
      const matchLevel = levelFilter === "ALL" || s.riskLevel === levelFilter;
      return matchSearch && matchLevel;
    })
    .sort((a, b) => {
      let valA: any = a[sortBy];
      let valB: any = b[sortBy];
      if (sortBy === "name") {
        valA = a.fullName.toLowerCase();
        valB = b.fullName.toLowerCase();
      }
      if (valA < valB) return sortOrder === "asc" ? -1 : 1;
      if (valA > valB) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });

  const toggleSort = (field: "name" | "score" | "cgpa" | "attendance") => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
  };

  return (
    <div className={`border ${darkMode ? "border-white/10 bg-neutral-900" : "border-black/[0.05] bg-white"} rounded-2xl overflow-hidden`}>
      <div className="p-6 border-b border-black/[0.05] dark:border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold tracking-tight">Active Core Risk Ledger</h3>
          <p className="text-xs text-gray-500 mt-0.5">Automated detection score computed across cumulative course analytics pipelines.</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search user or roll..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2 text-xs border rounded-xl focus:outline-none focus:ring-1 focus:ring-black w-52 dark:border-white/10 dark:bg-white/5 dark:text-gray-100"
            />
          </div>

          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="border p-2 rounded-xl text-xs focus:outline-none dark:border-white/10 dark:bg-neutral-800 dark:text-gray-100"
          >
            <option value="ALL">All Levels</option>
            <option value="LOW">Low Risk</option>
            <option value="MEDIUM">Medium Risk</option>
            <option value="HIGH">High Risk</option>
            <option value="CRITICAL">Critical Risk</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 dark:bg-white/[0.02] text-gray-500 text-[10px] font-semibold uppercase tracking-wider font-mono border-b border-black/[0.05] dark:border-white/10">
              <th className="px-6 py-4 cursor-pointer" onClick={() => toggleSort("name")}>
                <div className="flex items-center space-x-1 hover:text-black dark:hover:text-white select-none">
                  <span>Student</span>
                  <ArrowUpDown size={12} />
                </div>
              </th>
              <th className="px-6 py-4">Depart / Cohort</th>
              <th className="px-6 py-4 cursor-pointer" onClick={() => toggleSort("score")}>
                <div className="flex items-center space-x-1 hover:text-black dark:hover:text-white select-none">
                  <span>Risk Metric</span>
                  <ArrowUpDown size={12} />
                </div>
              </th>
              <th className="px-6 py-4 cursor-pointer" onClick={() => toggleSort("attendance")}>
                <div className="flex items-center space-x-1 hover:text-black dark:hover:text-white select-none">
                  <span>Attendance</span>
                  <ArrowUpDown size={12} />
                </div>
              </th>
              <th className="px-6 py-4 cursor-pointer" onClick={() => toggleSort("cgpa")}>
                <div className="flex items-center space-x-1 hover:text-black dark:hover:text-white select-none">
                  <span>CGPA</span>
                  <ArrowUpDown size={12} />
                </div>
              </th>
              <th className="px-6 py-4">Outstanding Fees</th>
              <th className="px-6 py-4">Incident Flags</th>
              <th className="px-6 py-4 text-right">Intervention</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.05] dark:divide-white/10">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-10 text-gray-500 dark:text-gray-400 text-xs font-mono">
                  No registered cohort scores match current query.
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.studentId} className="hover:bg-gray-50/50 dark:hover:bg-white/[0.01] transition-colors">
                  <td className="px-6 py-4">
                    <p className="font-semibold text-xs text-gray-900 dark:text-gray-100">{item.fullName}</p>
                    <p className="text-[10px] text-gray-400 font-mono mt-0.5">{item.rollNumber}</p>
                  </td>
                  <td className="px-6 py-4 text-xs font-mono">
                    <p className="text-gray-800 dark:text-gray-200">{item.departmentCode}</p>
                    <p className="text-[10px] text-gray-400">{item.batchName}</p>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono font-bold text-xs text-gray-900 dark:text-gray-50">{item.score}/100</span>
                      <RiskBadge level={item.riskLevel} />
                    </div>
                  </td>
                  <td className="px-6 py-4 font-mono text-xs">
                    <span className={item.attendance < 75 ? "text-red-500 font-bold" : "text-gray-700 dark:text-gray-300"}>{item.attendance}%</span>
                  </td>
                  <td className="px-6 py-4 font-mono text-xs">
                    <span className={item.cgpa < 6.0 ? "text-red-500 font-bold" : "text-gray-700 dark:text-gray-300"}>{item.cgpa}</span>
                  </td>
                  <td className="px-6 py-4 font-mono text-xs">
                    <span className={item.pendingFees > 15000 ? "text-red-500 font-bold" : "text-gray-700 dark:text-gray-300"}>
                      ₹{item.pendingFees.toLocaleString()}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1 max-w-xxs">
                      {item.factors.length === 0 ? (
                        <span className="text-[9px] font-mono font-medium text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 px-1.5 py-0.5 rounded">CLEARED</span>
                      ) : (
                        item.factors.map((f) => (
                          <span key={f + item.studentId} className="text-[9px] font-mono font-semibold text-red-600 bg-red-50 dark:bg-red-500/10 px-1.5 py-0.5 rounded truncate" title={f}>
                            {f.replace(/\(.*?\)/, "").trim()}
                          </span>
                        ))
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => onSelectStudent(item.studentId)}
                      type="button"
                      className="inline-flex items-center space-x-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-neutral-900 text-white hover:bg-black dark:bg-white dark:text-black dark:hover:bg-neutral-100 transition-colors"
                    >
                      <span>Counsel</span>
                      <ExternalLink size={10} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
