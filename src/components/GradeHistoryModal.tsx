import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Search, ListFilter, ClipboardList, Clock, ShieldAlert } from "lucide-react";

interface AuditLog {
  id: number;
  action: string;
  details: string;
  createdAt: string;
  userFullName: string;
  userEmail: string;
  userRole: string;
}

interface GradeHistoryModalProps {
  logs: AuditLog[];
  isOpen: boolean;
  onClose: () => void;
  darkMode: boolean;
}

export const GradeHistoryModal: React.FC<GradeHistoryModalProps> = ({
  logs,
  isOpen,
  onClose,
  darkMode
}) => {
  const [search, setSearch] = useState("");
  const [filterAction, setFilterAction] = useState("all");

  const actions = Array.from(new Set(logs.map(l => l.action)));

  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      log.details.toLowerCase().includes(search.toLowerCase()) ||
      log.userFullName.toLowerCase().includes(search.toLowerCase()) ||
      log.action.toLowerCase().includes(search.toLowerCase());
    
    const matchesFilter = filterAction === "all" || log.action === filterAction;
    return matchesSearch && matchesFilter;
  });

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          {/* Modal box */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className={`w-full max-w-4xl max-h-[85vh] rounded-[32px] border relative overflow-hidden flex flex-col shadow-2xl transition-colors duration-500 ${
              darkMode ? "bg-[#1D1D1F] border-white/10 text-white" : "bg-white border-black/[0.05] text-black"
            }`}
          >
            {/* Header */}
            <div className={`p-6 border-b flex items-center justify-between ${
              darkMode ? "border-white/10" : "border-black/[0.05]"
            }`}>
              <div>
                <h3 className="text-xl font-bold tracking-tight flex items-center gap-2">
                  <ClipboardList className="text-[#0071E3]" size={22} />
                  Institutional Revision & Grade Audit Log
                </h3>
                <p className="text-xs text-[#86868B] mt-0.5">Comprehensive audit trails logging student status overrides and approval events.</p>
              </div>
              <button 
                onClick={onClose}
                className={`p-2 rounded-full transition-colors ${
                  darkMode ? "bg-white/5 hover:bg-white/10 text-white" : "bg-black/5 hover:bg-black/10 text-black"
                }`}
              >
                <X size={18} />
              </button>
            </div>

            {/* Subheader controls */}
            <div className={`p-6 border-b flex flex-col sm:flex-row gap-4 items-center justify-between ${
              darkMode ? "border-white/10 bg-white/[0.01]" : "border-black/[0.05] bg-[#F5F5F7]/40"
            }`}>
              {/* Search */}
              <div className="relative w-full sm:max-w-xs">
                <Search className="absolute left-3.5 top-1/2 -convert-y -translate-y-1/2 text-gray-400" size={16} />
                <input
                  type="text"
                  placeholder="Query audit details..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className={`w-full pl-10 pr-4 py-2.5 rounded-2xl border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#0071E3] transition-all ${
                    darkMode ? "bg-[#2C2C2E] border-white/10 text-white" : "bg-[#F5F5F7] border-black/[0.05]"
                  }`}
                />
              </div>

              {/* Action Filter */}
              <div className="flex gap-2 w-full sm:w-auto overflow-x-auto select-none pb-1 sm:pb-0">
                <button
                  type="button"
                  onClick={() => setFilterAction("all")}
                  className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-wider transition-all whitespace-nowrap ${
                    filterAction === "all" 
                      ? "bg-[#0071E3] text-white shadow-sm"
                      : (darkMode ? "bg-white/5 text-[#86868B] hover:text-white" : "bg-black/5 text-[#86868B] hover:text-black")
                  }`}
                >
                  All Actions
                </button>
                {actions.map(act => (
                  <button
                    key={act}
                    type="button"
                    onClick={() => setFilterAction(act)}
                    className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-wider transition-all whitespace-nowrap ${
                      filterAction === act 
                        ? "bg-[#0071E3] text-white shadow-sm"
                        : (darkMode ? "bg-white/5 text-[#86868B] hover:text-white" : "bg-black/5 text-[#86868B] hover:text-black")
                    }`}
                  >
                    {act.replace(/_/g, " ")}
                  </button>
                ))}
              </div>
            </div>

            {/* List / Table Area */}
            <div className="flex-1 overflow-y-auto p-6">
              {filteredLogs.length > 0 ? (
                <div className="space-y-4">
                  {filteredLogs.map(log => (
                    <motion.div
                      layout
                      key={log.id}
                      className={`p-4 rounded-2xl border flex flex-col md:flex-row gap-4 items-start md:items-center justify-between transition-colors duration-300 ${
                        darkMode ? "bg-[#2C2C2E]/50 border-white/5" : "bg-[#FBFBFD] border-black/[0.03]"
                      }`}
                    >
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                            log.action.includes("approve")
                              ? "bg-emerald-500/10 text-emerald-500"
                              : log.action.includes("bulk")
                              ? "bg-[#0071E3]/10 text-[#0071E3]"
                              : "bg-amber-500/10 text-amber-500"
                          }`}>
                            {log.action.replace("grade_", "").replaceAll("_", " ")}
                          </span>
                          <span className="text-[10px] text-[#86868B] font-mono leading-none">
                            Log #{log.id}
                          </span>
                        </div>
                        <p className={`text-xs font-bold leading-relaxed pr-4 ${
                          darkMode ? "text-white/90" : "text-black/80"
                        }`}>
                          {log.details}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-bold text-[#86868B]">
                          <span>By: {log.userFullName} ({log.userRole.toUpperCase()})</span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Clock size={12} />
                            {new Date(log.createdAt).toLocaleString()}
                          </span>
                        </div>
                      </div>

                      <div className={`text-[10px] text-[#86868B] font-mono p-2 rounded-xl flex-shrink-0 self-stretch flex items-center justify-center border ${
                        darkMode ? "bg-black/20 border-white/5" : "bg-black/5 border-black/5"
                      }`}>
                        {log.userEmail}
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="py-24 text-center">
                  <ShieldAlert className="mx-auto text-gray-400 opacity-20 mb-3" size={48} />
                  <p className="text-sm font-semibold text-[#86868B]">No audit trials logs found.</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className={`p-4 bg-black/[0.01] border-t dark:bg-white/[0.01] flex justify-end ${
              darkMode ? "border-white/10" : "border-black/[0.05]"
            }`}>
              <button
                type="button"
                onClick={onClose}
                className={`py-2 px-5 rounded-2xl text-xs font-bold transition-transform hover:scale-[1.02] ${
                  darkMode ? "bg-white text-black" : "bg-black text-white"
                }`}
              >
                Close Logs
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
