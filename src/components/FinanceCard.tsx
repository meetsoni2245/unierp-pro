import React from "react";
import { LucideIcon } from "lucide-react";

interface FinanceCardProps {
  title: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  accentClass?: string;
  darkMode?: boolean;
  id?: string;
}

export const FinanceCard: React.FC<FinanceCardProps> = ({
  title,
  value,
  subtext,
  icon,
  accentClass = "text-indigo-600 dark:text-indigo-405",
  darkMode,
  id
}) => {
  return (
    <div
      id={id}
      className={`p-6 rounded-2xl border transition-all duration-300 hover:shadow-md ${
        darkMode
          ? "border-white/10 bg-neutral-900 text-white"
          : "border-black/[0.05] bg-white text-gray-950"
      }`}
    >
      <div className="flex justify-between items-start">
        <div className="space-y-1.5">
          <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-gray-400">
            {title}
          </p>
          <h3 className="text-3xl font-bold font-mono tracking-tight">{value}</h3>
          {subtext && (
            <p className="text-xs text-gray-500 font-sans mt-0.5">{subtext}</p>
          )}
        </div>
        <div className={`p-3 rounded-xl bg-gray-50 dark:bg-white/[0.03] border border-black/[0.02] dark:border-white/5 ${accentClass}`}>
          {icon}
        </div>
      </div>
    </div>
  );
};
