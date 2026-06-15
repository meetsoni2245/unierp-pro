import React from "react";
import { RiskBadge } from "./RiskBadge";
import { AlertTriangle, Clock, GraduationCap, Coins } from "lucide-react";

interface RiskCardProps {
  attendance: number;
  cgpa: number;
  pendingFees: number;
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  score: number;
  factors: string[];
  darkMode?: boolean;
}

export const RiskCard: React.FC<RiskCardProps> = ({
  attendance,
  cgpa,
  pendingFees,
  riskLevel,
  score,
  factors,
  darkMode
}) => {
  const levelColors = {
    LOW: "border-emerald-100 dark:border-emerald-950/50 bg-emerald-50/[0.08] dark:bg-emerald-500/[0.02]",
    MEDIUM: "border-amber-100 dark:border-amber-950/50 bg-amber-50/[0.08] dark:bg-amber-500/[0.02]",
    HIGH: "border-orange-100 dark:border-orange-950/50 bg-orange-50/[0.08] dark:bg-orange-500/[0.02]",
    CRITICAL: "border-red-100 dark:border-red-950/50 bg-red-50/[0.08] dark:bg-red-500/[0.02]"
  };

  return (
    <div className={`p-6 rounded-2xl border ${darkMode ? "border-white/10" : "border-black/[0.05]"} ${levelColors[riskLevel] || levelColors.LOW} transition-all duration-300`}>
      <div className="flex justify-between items-start mb-6">
        <div>
          <h4 className="font-semibold text-lg tracking-tight">System Risk Analysis</h4>
          <p className="text-xs text-gray-500 font-mono mt-0.5">SCORE: {score}/100 POINTS</p>
        </div>
        <RiskBadge level={riskLevel} />
      </div>

      <div className="grid grid-cols-3 gap-4 my-6">
        <div className="p-4 rounded-xl bg-gray-50 dark:bg-white/[0.03] border border-black/[0.03] dark:border-white/5">
          <div className="flex items-center space-x-1 mb-1 text-gray-500 dark:text-gray-400">
            <Clock size={14} className="text-gray-400" />
            <span className="text-xs font-semibold">Attendance</span>
          </div>
          <p className={`font-mono text-xl font-bold ${attendance < 75 ? "text-red-500" : "text-gray-950 dark:text-gray-50"}`}>
            {attendance}%
          </p>
          <span className="text-[10px] text-gray-400 font-mono">Limit: 75%</span>
        </div>

        <div className="p-4 rounded-xl bg-gray-50 dark:bg-white/[0.03] border border-black/[0.03] dark:border-white/5">
          <div className="flex items-center space-x-1 mb-1 text-gray-500 dark:text-gray-400">
            <GraduationCap size={14} className="text-gray-400" />
            <span className="text-xs font-semibold">CGPA</span>
          </div>
          <p className={`font-mono text-xl font-bold ${cgpa < 6.0 ? "text-red-500" : "text-gray-950 dark:text-gray-50"}`}>
            {cgpa}
          </p>
          <span className="text-[10px] text-gray-400 font-mono">Limit: 6.0</span>
        </div>

        <div className="p-4 rounded-xl bg-gray-50 dark:bg-white/[0.03] border border-black/[0.03] dark:border-white/5">
          <div className="flex items-center space-x-1 mb-1 text-gray-500 dark:text-gray-400">
            <Coins size={14} className="text-gray-400" />
            <span className="text-xs font-semibold">Pending Fees</span>
          </div>
          <p className={`font-mono text-xl font-bold ${pendingFees > 0 ? "text-amber-500" : "text-emerald-500"}`}>
            ₹{pendingFees.toLocaleString()}
          </p>
          <span className="text-[10px] text-gray-400 font-mono">Clear: ₹0</span>
        </div>
      </div>

      <div className="pt-4 border-t border-black/[0.05] dark:border-white/5">
        <h5 className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-505 tracking-wider mb-2 flex items-center space-x-1.5">
          <AlertTriangle size={12} className="text-red-400" />
          <span>Active Flag Factors ({factors.length})</span>
        </h5>
        {factors.length === 0 ? (
          <p className="text-sm text-emerald-600 dark:text-emerald-400 font-medium font-sans">
            ✓ Your student ledger and grades confirm flawless standings.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {factors.map((f, i) => (
              <li key={i} className="flex items-center space-x-2 text-xs text-red-600 dark:text-red-400">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
                <span className="font-mono">{f}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
