import React, { useState } from "react";
import { Search, ArrowUpDown, Bell, AlertTriangle, MessageSquare, Check, Mail } from "lucide-react";
import api from "../lib/api.ts";

export interface DefaulterStudent {
  studentId: number;
  rollNumber: string;
  fullName: string;
  email: string;
  phone: string;
  departmentCode: string;
  batchName: string;
  outstandingBalance: number;
  daysOverdue: number;
}

interface FeeDefaulterTableProps {
  data: DefaulterStudent[];
  darkMode?: boolean;
  onRefresh?: () => void;
  onSelectStudent?: (id: number) => void;
}

export const FeeDefaulterTable: React.FC<FeeDefaulterTableProps> = ({
  data,
  darkMode,
  onRefresh,
  onSelectStudent
}) => {
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<"daysOverdue" | "outstandingBalance">("daysOverdue");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [notifyingIds, setNotifyingIds] = useState<Record<number, string>>({});

  const handleSendReminder = async (studentId: number, type: "HOLD" | "OVERDUE" | "SEVENDAYS") => {
    setNotifyingIds((prev) => ({ ...prev, [studentId]: type }));
    try {
      const studentItem = data.find((d) => d.studentId === studentId);
      if (!studentItem) return;

      let title = "";
      let message = "";
      let notificationType = "BILLING";

      if (type === "HOLD") {
        title = "[Account Hold Warning] Outstanding Fees Pending Restriction";
        message = `Dear ${studentItem.fullName}, you have an overdue balance of ₹${studentItem.outstandingBalance.toLocaleString()} which is ${studentItem.daysOverdue} days late. Failure to clear your dues immediately will result in an administrative account hold, preventing exam registrations.`;
        notificationType = "SECURITY";
      } else if (type === "OVERDUE") {
        title = "[Overdue Payment Notice] Academic Fees Notice";
        message = `Dear ${studentItem.fullName}, your fee payment of ₹${studentItem.outstandingBalance.toLocaleString()} is currently overdue by ${studentItem.daysOverdue} days. Please clear your balance at the campus portal online.`;
      } else {
        title = "[Notice] Academic Dues Installment in 7 Days";
        message = `Dear ${studentItem.fullName}, this is a friendly reminder that your next modular academic fee installment of ₹${studentItem.outstandingBalance.toLocaleString()} is scheduled to fall due in exactly 7 days.`;
      }

      await api.post(
        "/notifications/create",
        {
          recipientId: studentId,
          title,
          message,
          type: notificationType
        }
      );

      setNotifyingIds((prev) => ({ ...prev, [studentId]: "success" }));
      setTimeout(() => {
        setNotifyingIds((prev) => {
          const next = { ...prev };
          delete next[studentId];
          return next;
        });
      }, 3000);
    } catch (err) {
      console.error("Failed to post custom warning notification:", err);
      setNotifyingIds((prev) => ({ ...prev, [studentId]: "error" }));
    }
  };

  const departments = Array.from(new Set(data.map((d) => d.departmentCode)));

  const sortedDefaulters = data
    .filter((d) => {
      const matchSearch =
        d.fullName.toLowerCase().includes(search.toLowerCase()) ||
        d.rollNumber.toLowerCase().includes(search.toLowerCase());
      const matchDept = deptFilter === "ALL" || d.departmentCode === deptFilter;
      return matchSearch && matchDept;
    })
    .sort((a, b) => {
      const valA = a[sortBy];
      const valB = b[sortBy];
      return sortOrder === "asc" ? valA - valB : valB - valA;
    });

  const toggleSort = (field: "daysOverdue" | "outstandingBalance") => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
  };

  return (
    <div
      id="fee-defaulter-ledger-table"
      className={`border rounded-2xl overflow-hidden ${darkMode ? "border-white/10 bg-neutral-900" : "border-black/[0.05] bg-white"
        }`}
    >
      <div className="p-6 border-b border-black/[0.05] dark:border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h4 className="text-base font-semibold tracking-tight text-red-600 dark:text-red-400 flex items-center space-x-1.5 animate-pulse">
            <AlertTriangle size={16} />
            <span>Active Dues Defaulters</span>
          </h4>
          <p className="text-xs text-gray-500 font-mono mt-0.5">
            Student ledger balances overdue by 30+ days from enrollment deadlines.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by student or roll..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2 text-xs border rounded-xl focus:outline-none focus:ring-1 focus:ring-black w-48 dark:border-white/10 dark:bg-neutral-800 dark:text-gray-100"
            />
          </div>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="border p-2 rounded-xl text-xs focus:outline-none dark:border-white/10 dark:bg-neutral-800 dark:text-gray-100"
          >
            <option value="ALL">All Depts</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 dark:bg-white/[0.02] text-gray-500 text-[10px] font-semibold uppercase tracking-wider font-mono border-b border-black/[0.05] dark:border-white/10">
              <th className="px-6 py-4">Student</th>
              <th className="px-6 py-4">Department & Batch</th>
              <th
                className="px-6 py-4 cursor-pointer select-none text-gray-700 hover:text-black dark:text-gray-450 dark:hover:text-white"
                onClick={() => toggleSort("outstandingBalance")}
              >
                <div className="flex items-center space-x-1">
                  <span>Balance Due</span>
                  <ArrowUpDown size={12} />
                </div>
              </th>
              <th
                className="px-6 py-4 cursor-pointer select-none text-gray-700 hover:text-black dark:text-gray-450 dark:hover:text-white"
                onClick={() => toggleSort("daysOverdue")}
              >
                <div className="flex items-center space-x-1">
                  <span>Days Overdue</span>
                  <ArrowUpDown size={12} />
                </div>
              </th>
              <th className="px-6 py-4 text-right">Administrative Interventions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.05] dark:divide-white/10">
            {sortedDefaulters.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-10 text-xs font-mono text-gray-500">
                  No active fee balances require compliance intervention.
                </td>
              </tr>
            ) : (
              sortedDefaulters.map((item) => (
                <tr
                  key={item.studentId}
                  className="hover:bg-gray-50/50 dark:hover:bg-white/[0.01] transition-colors"
                >
                  <td className="px-6 py-4">
                    <p className="font-semibold text-xs text-gray-900 dark:text-gray-100">
                      {item.fullName}
                    </p>
                    <p className="text-[10px] text-gray-400 font-mono mt-0.5">{item.rollNumber}</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                      {item.departmentCode}
                    </p>
                    <p className="text-[10px] text-gray-400 font-mono">{item.batchName}</p>
                  </td>
                  <td className="px-6 py-4 font-mono text-sm font-bold text-red-600 dark:text-red-400">
                    ₹{item.outstandingBalance.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 font-mono text-xs">
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold font-mono text-[10px] ${item.daysOverdue > 15
                          ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400"
                          : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
                        }`}
                    >
                      {item.daysOverdue} Days
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-1.5">
                      <button
                        onClick={() => handleSendReminder(item.studentId, "SEVENDAYS")}
                        type="button"
                        disabled={!!notifyingIds[item.studentId]}
                        className="p-1 px-2.5 rounded-lg border text-[10px] font-mono font-bold border-gray-200 hover:bg-gray-50 dark:border-white/10 dark:hover:bg-neutral-800 transition-colors"
                        title="Dues in 7 Days reminder trigger"
                      >
                        {notifyingIds[item.studentId] === "SEVENDAYS" ? "Sending..." : "7 Days Notice"}
                      </button>

                      <button
                        onClick={() => handleSendReminder(item.studentId, "OVERDUE")}
                        type="button"
                        disabled={!!notifyingIds[item.studentId]}
                        className="p-1 px-2.5 rounded-lg bg-orange-50 text-orange-700 border border-orange-200 text-[10px] font-mono font-bold hover:bg-orange-100 dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/20 dark:hover:bg-orange-500/20 transition-colors"
                        title="Send Overdue payment alert"
                      >
                        {notifyingIds[item.studentId] === "OVERDUE" ? "Sending..." : "Overdue Dues"}
                      </button>

                      <button
                        onClick={() => handleSendReminder(item.studentId, "HOLD")}
                        type="button"
                        disabled={!!notifyingIds[item.studentId]}
                        className="p-1 px-2.5 rounded-lg bg-red-600 text-white text-[10px] font-mono font-bold hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600 transition-colors flex items-center space-x-1"
                        title="Trigger Account hold warning hold notice"
                      >
                        {notifyingIds[item.studentId] === "HOLD" ? (
                          <span>Sending...</span>
                        ) : notifyingIds[item.studentId] === "success" ? (
                          <Check size={12} />
                        ) : (
                          <>
                            <Bell size={10} />
                            <span>Hold Warn</span>
                          </>
                        )}
                      </button>
                    </div>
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
