import React, { useState } from "react";
import { ChevronDown, ChevronUp, Terminal, Shield, FileText, Calendar, DollarSign, Key, AlertTriangle, BadgePlus } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";

export interface AuditLog {
  id: number;
  userId: number;
  userRole?: string | null;
  action: string;
  details: string;
  entityType?: string | null;
  entityId?: string | null;
  previousValue?: string | null;
  newValue?: string | null;
  ipAddress?: string | null;
  createdAt: string | Date;
  userFullName: string;
  userEmail: string;
}

interface AuditTableProps {
  logs: AuditLog[];
}

export const AuditTable: React.FC<AuditTableProps> = ({ logs }) => {
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const toggleExpand = (id: number) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const getActionTheme = (action: string) => {
    const actLower = action.toLowerCase();
    if (actLower.includes("failure") || actLower.includes("lockout") || actLower.includes("unauthorized") || actLower.includes("risk")) {
      return {
        bg: "bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 border border-red-200/50 dark:border-red-800/30",
        label: "Security Event",
        icon: <AlertTriangle className="h-3 w-3 inline mr-1" />
      };
    }
    if (actLower.includes("payment") || actLower.includes("fee") || actLower.includes("finance")) {
      return {
        bg: "bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800/30",
        label: "Treasury Operation",
        icon: <DollarSign className="h-3 w-3 inline mr-1" />
      };
    }
    if (actLower.includes("grade") || actLower.includes("transcript")) {
      return {
        bg: "bg-blue-50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-400 border border-blue-200/50 dark:border-blue-800/30",
        label: "Academic Records",
        icon: <FileText className="h-3 w-3 inline mr-1" />
      };
    }
    if (actLower.includes("login") || actLower.includes("session")) {
      return {
        bg: "bg-indigo-50 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-400 border border-indigo-200/50 dark:border-indigo-800/20",
        label: "Access Log",
        icon: <Key className="h-3 w-3 inline mr-1" />
      };
    }
    return {
      bg: "bg-gray-50 dark:bg-neutral-800 text-gray-700 dark:text-gray-300 border border-black/[0.04] dark:border-white/10",
      label: "System Event",
      icon: <Terminal className="h-3 w-3 inline mr-1" />
    };
  };

  const formatTime = (time: string | Date) => {
    try {
      const d = new Date(time);
      return format(d, "MMM dd, yyyy HH:mm:ss");
    } catch {
      return String(time);
    }
  };

  const getRoleColor = (role?: string | null) => {
    switch (role?.toLowerCase()) {
      case "admin":
        return "bg-rose-100/80 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400";
      case "faculty":
        return "bg-teal-100/80 dark:bg-teal-950/30 text-teal-700 dark:text-teal-400";
      case "student":
        return "bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400";
      default:
        return "bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-gray-400";
    }
  };

  if (logs.length === 0) {
    return (
      <div className="text-center py-12 rounded-2xl border border-dashed border-black/[0.06] dark:border-white/10 p-8 space-y-4">
        <Terminal className="h-10 w-10 text-gray-300 mx-auto dark:text-neutral-600" />
        <div className="space-y-1">
          <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">No matching audit logs</p>
          <p className="text-xs text-gray-500 dark:text-gray-450">Adjust your operators search parameters or verify system integrations.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-black/[0.05] dark:border-white/10">
      <table className="w-full text-left border-collapse text-xs" aria-label="System Audit Logs">
        <thead>
          <tr className="bg-gray-50 dark:bg-neutral-900 border-b border-black/[0.05] dark:border-white/10 text-gray-600 dark:text-gray-400 font-sans font-bold">
            <th scope="col" className="py-3 px-4">Operator</th>
            <th scope="col" className="py-3 px-4">Action Event</th>
            <th scope="col" className="py-3 px-4">Details</th>
            <th scope="col" className="py-3 px-4">Entity Track</th>
            <th scope="col" className="py-3 px-4">Timestamp</th>
            <th scope="col" className="py-3 px-4 text-right">Expansion</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-black/[0.04] dark:divide-white/5 bg-white dark:bg-[#12141C] font-sans">
          {logs.map((log) => {
            const theme = getActionTheme(log.action);
            const isExpanded = expandedId === log.id;
            return (
              <React.Fragment key={log.id}>
                <tr className="hover:bg-gray-50/50 dark:hover:bg-neutral-800/30 transition-colors">
                  {/* Operator */}
                  <td className="py-3.5 px-4">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-gray-900 dark:text-gray-100">
                          {log.userFullName}
                        </span>
                        <span className={`text-[9px] px-1.5 py-0.2 rounded-full uppercase font-mono font-bold tracking-tight ${getRoleColor(log.userRole)}`}>
                          {log.userRole || "Admin"}
                        </span>
                      </div>
                      <span className="text-[10px] text-gray-500 dark:text-gray-450 font-mono">
                        {log.userEmail}
                      </span>
                    </div>
                  </td>

                  {/* Action Event Badge */}
                  <td className="py-3.5 px-4/5">
                    <div className="space-y-1">
                      <span className={`inline-flex items-center text-[10px] px-2 py-0.5 rounded-lg font-mono font-bold uppercase ${theme.bg}`}>
                        {theme.icon}
                        {log.action.replace(/_/g, " ")}
                      </span>
                      <div className="text-[9px] text-gray-400 italic">
                        {theme.label}
                      </div>
                    </div>
                  </td>

                  {/* Details Quick View */}
                  <td className="py-3.5 px-4 max-w-xs truncate">
                    <span className="text-gray-700 dark:text-gray-300 font-sans block truncate" title={log.details}>
                      {log.details}
                    </span>
                  </td>

                  {/* Entity Tracker */}
                  <td className="py-3.5 px-4">
                    {log.entityType ? (
                      <div className="space-y-0.5">
                        <span className="font-mono text-gray-800 dark:text-gray-200">
                          {log.entityType.toUpperCase()}
                        </span>
                        {log.entityId && (
                          <span className="bg-gray-100 dark:bg-neutral-800 text-[10px] px-1.5 py-0.2 rounded font-mono text-gray-500 block w-max">
                            ID: #{log.entityId}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-gray-400 font-mono">N/A</span>
                    )}
                  </td>

                  {/* Timestamp */}
                  <td className="py-3.5 px-4 font-mono text-gray-600 dark:text-gray-400">
                    <div className="space-y-0.5">
                      <span className="block text-gray-900 dark:text-gray-100 text-[11px] font-sans">
                        {formatTime(log.createdAt)}
                      </span>
                      <span className="text-[9px] text-gray-400">
                        {(() => {
                          try {
                            return formatDistanceToNow(new Date(log.createdAt), { addSuffix: true });
                          } catch {
                            return "";
                          }
                        })()}
                      </span>
                    </div>
                  </td>

                  {/* Expansion Arrow */}
                  <td className="py-3.5 px-4 text-right">
                    <button type="button"
                      onClick={() => toggleExpand(log.id)}
                      className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-neutral-800 text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 transition-colors cursor-pointer"
                    >
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                  </td>
                </tr>

                {/* Expanded Traceability Panel */}
                {isExpanded && (
                  <tr className="bg-gray-50/70 dark:bg-neutral-900/40">
                    <td colSpan={6} className="p-4 border-l-2 border-emerald-500 dark:border-emerald-600">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-gray-700 dark:text-gray-300">
                        {/* Audit Details */}
                        <div className="space-y-1.5 md:col-span-2">
                          <h4 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider font-sans">Full Audit Details:</h4>
                          <p className="bg-white dark:bg-neutral-800 p-3 rounded-lg border border-black/[0.04] dark:border-white/5 text-gray-850 dark:text-gray-150 leading-relaxed font-sans">
                            {log.details}
                          </p>
                        </div>

                        {/* Comparative Schema Changes */}
                        <div className="space-y-3">
                          {/* Value differences */}
                          {(log.previousValue !== null || log.newValue !== null) && (
                            <div className="space-y-1.5">
                              <h4 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider font-sans">Schema Field Modification:</h4>
                              <div className="grid grid-cols-2 gap-2 bg-white dark:bg-neutral-800 p-2.5 rounded-lg border border-black/[0.04] dark:border-white/5">
                                <div>
                                  <span className="text-[9px] text-gray-400 block uppercase font-mono">Original State</span>
                                  <span className="font-mono text-xs text-red-600 bg-red-50 dark:bg-red-950/20 dark:text-red-400 px-1 py-0.5 rounded block break-all font-bold">
                                    {log.previousValue || "NULL"}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-[9px] text-gray-400 block uppercase font-mono">Updated State</span>
                                  <span className="font-mono text-xs text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 dark:text-emerald-400 px-1 py-0.5 rounded block break-all font-bold">
                                    {log.newValue || "NULL"}
                                  </span>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Machine / Client Metadata */}
                          <div className="space-y-1">
                            <h4 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider font-sans">Remote Machine Client Parameters:</h4>
                            <div className="bg-white dark:bg-neutral-800 p-2.5 rounded-lg border border-black/[0.04] dark:border-white/5 space-y-1">
                              <div className="flex items-center justify-between font-mono text-[10px]">
                                <span className="text-gray-400">IP ADDRESS:</span>
                                <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                                  {log.ipAddress || "127.0.0.1 (Internal)"}
                                </span>
                              </div>
                              <div className="flex items-center justify-between font-mono text-[10px]">
                                <span className="text-gray-400">RECORD ID:</span>
                                <span className="text-gray-500 select-all font-bold">
                                  REG#{log.id.toString().padStart(6, '0')}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
