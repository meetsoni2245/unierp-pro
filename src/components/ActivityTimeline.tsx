import React from "react";
import { DollarSign, ShieldAlert, FileSignature, Key, UserPlus, FileEdit, HelpCircle, Bell, Shuffle } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { AuditLog } from "./AuditTable";

interface ActivityTimelineProps {
  logs: AuditLog[];
}

export const ActivityTimeline: React.FC<ActivityTimelineProps> = ({ logs }) => {
  const getTimelineIcon = (action: string) => {
    const actLower = action.toLowerCase();
    if (actLower.includes("lockout") || actLower.includes("failure") || actLower.includes("unauthorized") || actLower.includes("security")) {
      return {
        icon: <ShieldAlert className="h-4 w-4" />,
        color: "bg-rose-500 text-white shadow-sm ring-4 ring-rose-100 dark:ring-rose-950/20"
      };
    }
    if (actLower.includes("payment") || actLower.includes("fee") || actLower.includes("transaction")) {
      return {
        icon: <DollarSign className="h-4 w-4" />,
        color: "bg-emerald-500 text-white shadow-sm ring-4 ring-emerald-100 dark:ring-emerald-950/20"
      };
    }
    if (actLower.includes("approve") || actLower.includes("submission") || actLower.includes("grades")) {
      return {
        icon: <FileSignature className="h-4 w-4" />,
        color: "bg-blue-500 text-white shadow-sm ring-4 ring-blue-100 dark:ring-blue-950/20"
      };
    }
    if (actLower.includes("grade") || actLower.includes("update") || actLower.includes("edit")) {
      return {
        icon: <FileEdit className="h-4 w-4" />,
        color: "bg-amber-500 text-white shadow-sm ring-4 ring-amber-100 dark:ring-amber-950/20"
      };
    }
    if (actLower.includes("login") || actLower.includes("session")) {
      return {
        icon: <Key className="h-4 w-4" />,
        color: "bg-indigo-500 text-white shadow-sm ring-4 ring-indigo-100 dark:ring-indigo-950/20"
      };
    }
    if (actLower.includes("student") && (actLower.includes("create") || actLower.includes("register"))) {
      return {
        icon: <UserPlus className="h-4 w-4" />,
        color: "bg-purple-500 text-white shadow-sm ring-4 ring-purple-100 dark:ring-purple-950/20"
      };
    }
    if (actLower.includes("notification") || actLower.includes("broadcast")) {
      return {
        icon: <Bell className="h-4 w-4" />,
        color: "bg-sky-500 text-white shadow-sm ring-4 ring-sky-100 dark:ring-sky-950/20"
      };
    }
    return {
      icon: <Shuffle className="h-4 w-4" />,
      color: "bg-gray-500 text-white shadow-sm ring-4 ring-gray-100 dark:ring-gray-900/20"
    };
  };

  const formatItemTime = (time: string | Date) => {
    try {
      return format(new Date(time), "HH:mm aaa");
    } catch {
      return "";
    }
  };

  const getDayLabel = (time: string | Date) => {
    try {
      return format(new Date(time), "eeee, MMMM dd");
    } catch {
      return "";
    }
  };

  // Group logs by calendar day
  const groupedLogs: Record<string, AuditLog[]> = {};
  logs.forEach((log) => {
    const day = getDayLabel(log.createdAt);
    if (!groupedLogs[day]) {
      groupedLogs[day] = [];
    }
    groupedLogs[day].push(log);
  });

  if (logs.length === 0) {
    return (
      <div className="text-center py-12 p-8 border border-dashed border-black/[0.05] dark:border-white/10 rounded-2xl">
        <p className="text-xs text-gray-500 dark:text-gray-450 font-sans">No recent timeline events discovered.</p>
      </div>
    );
  }

  return (
    <div className="flow-root py-4 max-h-[640px] overflow-y-auto pr-2">
      <ul role="list" className="-mb-8">
        {Object.entries(groupedLogs).map(([day, dayLogs], groupIdx) => (
          <li key={day} className="mb-8">
            <div className="relative pl-12 pb-3 mb-4">
              <h3 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest font-mono">
                {day}
              </h3>
              <div className="absolute left-4 top-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500/80"></div>
            </div>

            <div className="space-y-6">
              {dayLogs.map((log, logIdx) => {
                const style = getTimelineIcon(log.action);
                const isLastInGroup = logIdx === dayLogs.length - 1;
                return (
                  <div key={log.id} className="relative pb-5">
                    {/* Vertical line connector */}
                    {(!isLastInGroup || groupIdx < Object.keys(groupedLogs).length - 1) && (
                      <span className="absolute left-6 top-6 -ml-px h-full w-0.5 bg-gray-200 dark:bg-neutral-800" aria-hidden="true" />
                    )}

                    <div className="relative flex space-x-4">
                      <div>
                        <span className={`h-8 w-8 rounded-full flex items-center justify-center transition-transform hover:scale-[1.08] ${style.color}`}>
                          {style.icon}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs text-gray-500 dark:text-gray-450 font-sans">
                          <span className="font-bold text-gray-900 dark:text-gray-100">
                            {log.userFullName}
                          </span>{" "}
                          <span className="font-semibold text-gray-700 dark:text-gray-300">
                            ({log.userRole || "Admin"})
                          </span>{" "}
                          performed <span className="font-mono font-bold text-emerald-600 dark:text-emerald-450 bg-emerald-50 dark:bg-emerald-900/10 px-1 py-0.2 rounded">{log.action}</span>
                          <span className="whitespace-nowrap ml-2 text-[10px] text-gray-400 font-mono">
                            {formatItemTime(log.createdAt)} (
                            {(() => {
                              try {
                                return formatDistanceToNow(new Date(log.createdAt), { addSuffix: true });
                              } catch {
                                return "";
                              }
                            })()}
                            )
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-neutral-800/40 p-2.5 rounded-lg border border-black/[0.03] dark:border-white/5 font-sans leading-relaxed">
                          {log.details}
                        </div>
                        {log.ipAddress && (
                          <div className="mt-1 text-[9px] text-gray-400 font-mono flex items-center gap-1">
                            <span>Client Terminating IP Address:</span>
                            <span className="text-gray-500 select-all font-bold">{log.ipAddress}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};
