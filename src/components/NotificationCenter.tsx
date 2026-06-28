import React, { useState, useEffect, useRef, useCallback, useEffectEvent } from "react";
import { useToast } from "../context/ToastContext.tsx";
import {
  Bell,
  Check,
  Clock,
  BookOpen,
  AlertTriangle,
  Megaphone,
  CheckCircle2,
  Trash2,
  X,
  Play,
  RotateCcw,
  Settings,
  Send,
  Volume2,
  VolumeX,
  SlidersHorizontal,
  ChevronRight,
  Sparkles,
  Info,
  ShieldAlert,
  Wallet
} from "lucide-react";
import { cn } from "../lib/utils.ts";
import { motion, AnimatePresence } from "motion/react";
import api from "../lib/api.ts";

export interface DatabaseNotification {
  id: number;
  title: string;
  message: string;
  type: "ACADEMIC" | "FINANCE" | "ATTENDANCE" | "GRADE" | "SYSTEM" | "SECURITY";
  recipientId: number | null;
  recipientRole: string | null;
  isRead: boolean;
  severity?: "CRITICAL" | "WARNING" | "INFORMATIONAL";
  createdAt: number; // SQLite integer epoch timestamp
  createdBy: number | null;
}

interface NotificationCenterProps {
  darkMode: boolean;
  isOpen: boolean;
  onClose: () => void;
  userRole: string;
}

export function NotificationCenter({ darkMode, isOpen, onClose, userRole }: NotificationCenterProps) {
  const toast = useToast();
  const menuRef = useRef<HTMLDivElement>(null);

  // State
  const [activeTab, setActiveTab] = useState<"alerts" | "broadcast" | "settings">("alerts");
  const [filterType, setFilterType] = useState<string>("ALL");
  const [severityFilter, setSeverityFilter] = useState<"ALL" | "CRITICAL" | "WARNING" | "INFORMATIONAL">("ALL");
  const [notifications, setNotifications] = useState<DatabaseNotification[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const handleClose = useEffectEvent(() => { onClose(); });

  // Broadcast fields
  const [bcTitle, setBcTitle] = useState("");
  const [bcMessage, setBcMessage] = useState("");
  const [bcType, setBcType] = useState<string>("SYSTEM");
  const [bcTargetRole, setBcTargetRole] = useState<string>("all");
  const [bcTargetId, setBcTargetId] = useState("");
  const [bcSubmitting, setBcSubmitting] = useState(false);

  // Settings preferences (stored in localStorage)
  const [silencedCategories, setSilencedCategories] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem("uni_notification_settings_silenced:v1");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Save settings preferences
  useEffect(() => {
    localStorage.setItem(
      "uni_notification_settings_silenced:v1",
      JSON.stringify(silencedCategories)
    );
  }, [silencedCategories]);

  // Click outside detection to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        handleClose();
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };

  }, [isOpen]);

  // Load notifications from SQLite DB via API
  const fetchNotifications = useCallback(async () => {
    if (!isOpen) return;
    try {
      setLoading(true);
      const res = await api.get("/notifications");
      if (res.data && Array.isArray(res.data.notifications)) {
        setNotifications(res.data.notifications);
      }
    } catch (err: any) {
      console.error("Failed to load notifications:", err);
    } finally {
      setLoading(false);
    }
  }, [isOpen]);

  // Re-fetch on opening or active tab switches
  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Read action for single item
  const handleMarkAsRead = async (id: number) => {
    const origNotifications = [...notifications];
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    try {
      await api.put(`/notifications/read/${id}`);
    } catch (err) {
      toast.error("Failed to update notification state on database.");
      setNotifications(origNotifications);
    }
  };

  // Mark all read action with prioritizations support to mitigate alert fatigue
  const handleMarkAllRead = async () => {
    const origNotifications = [...notifications];
    const itemsToMark = notifications.filter(n => {
      if (n.isRead) return false;
      if (silencedCategories[n.type]) return false;
      if (filterType !== "ALL" && n.type !== filterType) return false;
      if (severityFilter !== "ALL" && (n.severity || "INFORMATIONAL") !== severityFilter) return false;
      return true;
    });

    if (itemsToMark.length === 0) return;

    // Optimistically update local active state
    setNotifications(prev => prev.map(n => {
      const isTarget = itemsToMark.some(item => item.id === n.id);
      return isTarget ? { ...n, isRead: true } : n;
    }));

    try {
      if (severityFilter === "ALL" && filterType === "ALL") {
        await api.put("/notifications/read-all");
        toast.success("All active alerts countersigned read.");
      } else {
        await Promise.all(itemsToMark.map(item => api.put(`/notifications/read/${item.id}`)));
        toast.success(`Cleared ${itemsToMark.length} prioritized entries from pipeline.`);
      }
    } catch (err) {
      console.error("Failed multi-dimensional clear:", err);
      toast.error("Issue updating database. Reverting state.");
      setNotifications(origNotifications);
    }
  };

  // Delete notification
  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const origNotifications = [...notifications];
    setNotifications(prev => prev.filter(n => n.id !== id));
    try {
      await api.delete(`/notifications/${id}`);
      toast.info("Notice permanently discarded.");
    } catch (err) {
      toast.error("Delete operation failed.");
      setNotifications(origNotifications);
    }
  };

  // Handle Manual Broadcast Submit
  const handleBroadcastSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bcTitle.trim() || !bcMessage.trim()) {
      toast.error("Title and message content cannot be unfilled.");
      return;
    }
    try {
      setBcSubmitting(true);
      await api.post("/notifications/create", {
        title: bcTitle.trim(),
        message: bcMessage.trim(),
        type: bcType,
        recipientRole: bcTargetRole === "all" ? null : bcTargetRole,
        recipientId: bcTargetId ? parseInt(bcTargetId) : null
      });

      toast.success("Broadcast dispatched successfully!");
      setBcTitle("");
      setBcMessage("");
      setBcTargetId("");
      setActiveTab("alerts");
      fetchNotifications();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to issue alert broadcast.");
    } finally {
      setBcSubmitting(false);
    }
  };

  // Toggle category silencing settings
  const toggleCategorySilence = (cat: string) => {
    setSilencedCategories(prev => {
      const updated = { ...prev, [cat]: !prev[cat] };
      toast.info(`${cat} alerts dynamically ${updated[cat] ? "Silenced" : "Activated"}.`);
      return updated;
    });
  };

  // Format SQLite epoch timestamp
  const formatTimestamp = (epochSeconds: number) => {
    if (!epochSeconds) return "Just Now";
    const date = new Date(epochSeconds * 1000);
    const diffMs = Date.now() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return "Just Now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return "Yesterday";
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  // Calculate severity metrics across all active notification items
  const baseActiveNotifications = notifications.filter(notif => !silencedCategories[notif.type]);
  const severityStats = {
    CRITICAL: baseActiveNotifications.filter(n => (n.severity || "INFORMATIONAL") === "CRITICAL" && !n.isRead).length,
    WARNING: baseActiveNotifications.filter(n => (n.severity || "INFORMATIONAL") === "WARNING" && !n.isRead).length,
    INFORMATIONAL: baseActiveNotifications.filter(n => (n.severity || "INFORMATIONAL") === "INFORMATIONAL" && !n.isRead).length,
  };

  // Filter & exclusion list based on client settings and active filter tags
  const filteredNotifications = notifications.filter(notif => {
    // 1. Settings silenced categories filter
    if (silencedCategories[notif.type]) return false;

    // 2. Tab filtering logic
    if (filterType !== "ALL" && notif.type !== filterType) return false;

    // 3. Severity filter logic
    if (severityFilter !== "ALL") {
      const notifSeverity = notif.severity || "INFORMATIONAL";
      if (notifSeverity !== severityFilter) return false;
    }

    return true;
  });

  // Sort: prioritize Critical and Warning items cleanly to prevent Alert Fatigue
  const sortedNotifications = [...filteredNotifications].sort((a, b) => {
    const aW = (a.severity === "CRITICAL") ? 3 : (a.severity === "WARNING" ? 2 : 1);
    const bW = (b.severity === "CRITICAL") ? 3 : (b.severity === "WARNING" ? 2 : 1);

    // Unread items within high weight come first
    const aUr = !a.isRead ? 1 : 0;
    const bUr = !b.isRead ? 1 : 0;

    if (aUr !== bUr) return bUr - aUr;
    if (aW !== bW) return bW - aW;
    return (b.createdAt || 0) - (a.createdAt || 0);
  });

  const unreadCount = filteredNotifications.filter(n => !n.isRead).length;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={menuRef}
          initial={{ opacity: 0, y: 15, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 15, scale: 0.95 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className={cn(
            "absolute right-0 mt-3 w-[400px] rounded-[28px] border overflow-hidden z-50 shadow-[0_20px_50px_rgba(0,0,0,0.15)] flex flex-col",
            darkMode ? "bg-[#1E1E1F] border-white/10 text-white" : "bg-white border-black/[0.08] text-[#1D1D1F]"
          )}
          style={{ top: "100%" }}
        >
          {/* Header section with Dynamic Tabs */}
          <div className="p-5 pb-3 border-b border-black/[0.05] dark:border-white/5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="flex items-center space-x-2">
                  <h4 className="font-bold text-sm tracking-tight flex items-center gap-1.5">
                    <Bell size={14} className="text-blue-500 fill-blue-500/10" />
                    University Workspace Logs
                  </h4>
                  {unreadCount > 0 && (
                    <span className="p-0.5 px-2 bg-[#FF3B30] text-white rounded-full text-[10px] font-bold">
                      {unreadCount} Dynamic
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-[#86868B] mt-0.5">Real-time persistence terminal</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className={cn("p-1.5 rounded-full transition-colors", darkMode ? "hover:bg-white/5 text-gray-400 hover:text-white" : "hover:bg-black/5 text-[#86868B] hover:text-black")}
              >
                <X size={14} />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="flex bg-black/[0.02] dark:bg-white/[0.02] p-1 rounded-xl gap-1 border border-black/[0.03] dark:border-white/[0.03]">
              <button
                type="button"
                onClick={() => setActiveTab("alerts")}
                className={cn(
                  "flex-1 text-center py-1.5 text-xs font-semibold rounded-lg transition-all",
                  activeTab === "alerts"
                    ? (darkMode ? "bg-white/10 text-white shadow" : "bg-white text-black shadow-sm border border-black/[0.02]")
                    : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                )}
              >
                Feeds
              </button>
              {(userRole === "admin" || userRole === "faculty") && (
                <button
                  type="button"
                  onClick={() => setActiveTab("broadcast")}
                  className={cn(
                    "flex-1 text-center py-1.5 text-xs font-semibold rounded-lg transition-all",
                    activeTab === "broadcast"
                      ? (darkMode ? "bg-white/10 text-white shadow" : "bg-white text-black shadow-sm border border-black/[0.02]")
                      : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                  )}
                >
                  Broadcast
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveTab("settings")}
                className={cn(
                  "flex-1 text-center py-1.5 text-xs font-semibold rounded-lg transition-all",
                  activeTab === "settings"
                    ? (darkMode ? "bg-white/10 text-white shadow" : "bg-white text-black shadow-sm border border-black/[0.02]")
                    : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                )}
              >
                Filters
              </button>
            </div>
          </div>

          {/* ACTIVE CONTENT RENDERING */}

          {/* Tab 1: Live Alerts Feed */}
          {activeTab === "alerts" && (
            <div className="flex flex-col min-h-0">

              {/* Prioritization Model Audits (Mitigates Alert Fatigue) */}
              <div className="p-3 px-5 border-b border-black/[0.04] dark:border-white/5 bg-[#F5F5F7] dark:bg-white/[0.02] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-extrabold text-[#86868B] uppercase tracking-wider">Prioritization Auditing</span>
                  <span className="text-[8px] font-bold text-red-500 bg-red-500/10 dark:bg-red-500/20 px-1.5 py-0.5 rounded-full select-none">
                    Anti-Fatigue Filter Enabled
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { id: "ALL", label: "All Items", count: baseActiveNotifications.filter(n => !n.isRead).length, activeBg: "bg-blue-600 text-white font-semibold shadow-sm border-blue-500", defaultBg: "bg-black/[0.03] dark:bg-white/5 text-[#86868B]" },
                    { id: "CRITICAL", label: "🔴 Critical", count: severityStats.CRITICAL, activeBg: "bg-red-600 text-white font-semibold shadow-sm border-red-500", defaultBg: "bg-red-500/10 text-red-500 hover:bg-red-500/15" },
                    { id: "WARNING", label: "🟡 Warnings", count: severityStats.WARNING, activeBg: "bg-amber-500 text-white font-semibold shadow-sm border-amber-500", defaultBg: "bg-amber-500/10 text-amber-500 hover:bg-amber-500/15" },
                    { id: "INFORMATIONAL", label: "🟢 Routine", count: severityStats.INFORMATIONAL, activeBg: "bg-emerald-600 text-white font-semibold shadow-sm border-emerald-500", defaultBg: "bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/15" }
                  ].map((tier) => (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setSeverityFilter(tier.id as any)}
                      className={cn(
                        "p-1 rounded-lg flex flex-col items-center justify-center transition-all cursor-pointer border border-transparent",
                        severityFilter === tier.id
                          ? tier.activeBg
                          : `${tier.defaultBg}`
                      )}
                    >
                      <span className="text-[8px] tracking-tight font-bold">{tier.label}</span>
                      <span className="text-[10px] font-mono font-black mt-0.5">{tier.count}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Category Slider filters */}
              <div className="p-3 px-5 flex flex-wrap gap-1.5 border-b border-black/[0.04] dark:border-white/5 bg-black/[0.01] dark:bg-white/[0.01]">
                {["ALL", "ACADEMIC", "ATTENDANCE", "GRADE", "FINANCE", "SECURITY", "SYSTEM"].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setFilterType(opt)}
                    className={cn(
                      "text-[9px] font-bold p-1 px-2.5 rounded-full transition-all tracking-tight",
                      filterType === opt
                        ? "bg-blue-500 text-white shadow-sm"
                        : (darkMode
                          ? "bg-white/5 text-gray-400 hover:text-white hover:bg-white/10"
                          : "bg-black/[0.03] text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.06]")
                    )}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              {/* Bulk operations row */}
              <div className="p-2.5 px-5 flex items-center justify-between border-b text-[10px] text-[#86868B] font-bold tracking-tight bg-black/[0.01] dark:bg-white/[0.01]">
                <button
                  type="button"
                  onClick={fetchNotifications}
                  className="hover:text-blue-500 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw size={10} />
                  <span>Synchronize</span>
                </button>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="text-blue-500 hover:text-blue-600 flex items-center gap-1 cursor-pointer"
                  >
                    <Check size={11} />
                    <span>Countersign Filtered {severityFilter !== "ALL" ? `${severityFilter}` : ""} Read</span>
                  </button>
                )}
              </div>

              {/* Scrollable list content */}
              <div className="max-h-[340px] overflow-y-auto divide-y divide-black/[0.04] dark:divide-white/5">
                {loading ? (
                  <div className="py-16 text-center text-[#86868B] flex flex-col items-center justify-center space-y-2">
                    <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-[11px]">Connecting ERP datastream...</p>
                  </div>
                ) : sortedNotifications.length === 0 ? (
                  <div className="py-16 text-center text-[#86868B]">
                    <Bell size={24} className="mx-auto mb-2 opacity-25" />
                    <p className="text-xs font-semibold">Workspace is clear</p>
                    <p className="text-[10px] mt-0.5">No recent alerts fit choice filters.</p>
                  </div>
                ) : (
                  sortedNotifications.map((notif) => {
                    // Set color themes based on category type
                    let theme = {
                      bg: "bg-blue-500/10 text-blue-500",
                      icon: <Info size={12} />
                    };

                    if (notif.type === "SECURITY") {
                      theme = {
                        bg: "bg-red-500/10 text-red-500",
                        icon: <ShieldAlert size={12} />
                      };
                    } else if (notif.type === "ATTENDANCE") {
                      theme = {
                        bg: "bg-amber-500/10 text-amber-500",
                        icon: <AlertTriangle size={12} />
                      };
                    } else if (notif.type === "FINANCE") {
                      theme = {
                        bg: "bg-emerald-500/10 text-emerald-500",
                        icon: <Wallet size={12} />
                      };
                    } else if (notif.type === "GRADE") {
                      theme = {
                        bg: "bg-[#AF52DE]/10 text-[#AF52DE]",
                        icon: <BookOpen size={12} />
                      };
                    } else if (notif.type === "SYSTEM") {
                      theme = {
                        bg: "bg-gray-500/10 text-gray-500",
                        icon: <Megaphone size={12} />
                      };
                    }

                    // Severity dynamic borders & high intensity visual flags
                    const notifSeverity = notif.severity || "INFORMATIONAL";
                    let severityBorderClass = "";
                    let severityIndicatorTag = null;

                    if (notifSeverity === "CRITICAL") {
                      severityBorderClass = "border-l-4 border-l-rose-500 bg-rose-500/[0.03] dark:bg-rose-500/[0.05]";
                      severityIndicatorTag = (
                        <span className="text-[8px] font-black tracking-tight px-1 py-0.5 rounded uppercase leading-none bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 animate-pulse">
                          Immediate Action Today
                        </span>
                      );
                    } else if (notifSeverity === "WARNING") {
                      severityBorderClass = "border-l-4 border-l-amber-500 bg-amber-500/[0.01] dark:bg-amber-500/[0.02]";
                      severityIndicatorTag = (
                        <span className="text-[8px] font-extrabold tracking-tight px-1 py-0.5 rounded uppercase leading-none bg-amber-500/10 text-amber-600 dark:text-amber-400">
                          Attention Advised
                        </span>
                      );
                    }

                    return (
                      <div
                        key={notif.id}
                        onClick={() => !notif.isRead && handleMarkAsRead(notif.id)}
                        className={cn(
                          "p-4 flex items-start gap-3 transition-all cursor-pointer relative group",
                          severityBorderClass,
                          notif.isRead
                            ? (darkMode ? "hover:bg-white/[0.01]" : "hover:bg-gray-50")
                            : (darkMode ? "bg-white/[0.02]" : "bg-blue-500/[0.01] hover:bg-blue-500/[0.02]")
                        )}
                      >
                        {/* Status dot */}
                        {!notif.isRead && (
                          <span className="absolute top-4 left-2 w-1.5 h-1.5 bg-blue-500 rounded-full" />
                        )}

                        <div className={cn("p-2 rounded-xl shrink-0 mt-0.5", theme.bg)}>
                          {theme.icon}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-[9px] uppercase font-bold tracking-tight text-[#86868B]">
                                {notif.type}
                              </span>
                              {severityIndicatorTag}
                            </div>
                            <span className="text-[9px] text-gray-400 font-medium shrink-0">
                              {formatTimestamp(notif.createdAt)}
                            </span>
                          </div>

                          <h5 className={cn(
                            "text-xs font-bold truncate mt-0.5",
                            notif.isRead ? "text-[#86868B]" : (darkMode ? "text-white" : "text-black")
                          )}>
                            {notif.title}
                          </h5>

                          <p className={cn(
                            "text-[11px] leading-relaxed mt-1 line-clamp-3",
                            darkMode ? "text-[#86868B]" : "text-gray-500"
                          )}>
                            {notif.message}
                          </p>
                        </div>

                        {/* Flush and delete icon */}
                        <button
                          type="button"
                          onClick={(e) => handleDelete(notif.id, e)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg shrink-0 text-[#86868B] hover:text-red-500 hover:bg-red-500/10 self-center"
                          title="Erase notification log"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Tab 2: Manual Broadcast Panel for Faculty / Administrators */}
          {activeTab === "broadcast" && (
            <form onSubmit={handleBroadcastSubmit} className="p-5 flex flex-col gap-4 max-h-[380px] overflow-y-auto">
              <div>
                <h5 className="font-bold text-xs mb-1">Issue Global Broadcast</h5>
                <p className="text-[10px] text-[#86868B]">Publish custom system banners to students or specific audiences.</p>
              </div>

              {/* Title */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#86868B] uppercase">Notification Title</label>
                <input
                  type="text"
                  value={bcTitle}
                  onChange={(e) => setBcTitle(e.target.value)}
                  placeholder="e.g. System Upgrades, Term Examination Notice"
                  className={cn(
                    "w-full text-xs font-semibold p-2.5 rounded-xl border focus:outline-none transition-all",
                    darkMode ? "bg-white/5 border-white/10 focus:border-blue-500" : "bg-gray-50 border-gray-200 focus:border-blue-500 focus:bg-white"
                  )}
                  required
                />
              </div>

              {/* Message */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#86868B] uppercase">Broadcast Message Body</label>
                <textarea
                  value={bcMessage}
                  onChange={(e) => setBcMessage(e.target.value)}
                  rows={3}
                  placeholder="Insert informative, professional announcement description copy..."
                  className={cn(
                    "w-full text-xs p-2.5 rounded-xl border focus:outline-none transition-all resize-none",
                    darkMode ? "bg-white/5 border-white/10 focus:border-blue-500" : "bg-gray-50 border-gray-200 focus:border-blue-500 focus:bg-white"
                  )}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Type Selection */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#86868B] uppercase">Notice Category</label>
                  <select
                    value={bcType}
                    onChange={(e) => setBcType(e.target.value)}
                    className={cn(
                      "w-full text-xs p-2 rounded-lg border focus:outline-none focus:border-blue-500 font-semibold",
                      darkMode ? "bg-zinc-800 border-white/10 text-white" : "bg-white border-gray-200 text-black"
                    )}
                  >
                    <option value="SYSTEM">📢 System Alert</option>
                    <option value="ACADEMIC">📚 Academic Event</option>
                    <option value="FINANCE">💳 Finance Issue</option>
                    <option value="SECURITY">🛡️ Security Event</option>
                  </select>
                </div>

                {/* Target Role selection */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#86868B] uppercase">Target Audience Role</label>
                  <select
                    value={bcTargetRole}
                    onChange={(e) => setBcTargetRole(e.target.value)}
                    className={cn(
                      "w-full text-xs p-2 rounded-lg border focus:outline-none focus:border-blue-500 font-semibold",
                      darkMode ? "bg-zinc-800 border-white/10 text-white" : "bg-white border-gray-200 text-black"
                    )}
                  >
                    <option value="all">🌐 Direct: Everyone</option>
                    <option value="student">🎓 Role: Students Only</option>
                    <option value="faculty">👨‍🏫 Role: Faculty Only</option>
                    <option value="admin">💻 Role: Admins Only</option>
                  </select>
                </div>
              </div>

              {/* Target Student ID override (Optional) */}
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-bold text-[#86868B] uppercase">Direct Recipient User ID (Optional)</label>
                  <span className="text-[9px] text-[#86868B]">Leave blank for wide role broadcast</span>
                </div>
                <input
                  type="number"
                  value={bcTargetId}
                  onChange={(e) => setBcTargetId(e.target.value)}
                  placeholder="e.g. 5 (Numeric raw User record ID)"
                  className={cn(
                    "w-full text-xs p-2.5 rounded-xl border focus:outline-none transition-all",
                    darkMode ? "bg-white/5 border-white/10 focus:border-blue-500" : "bg-gray-50 border-gray-200 focus:border-blue-500 focus:bg-white"
                  )}
                />
              </div>

              <button
                type="submit"
                disabled={bcSubmitting}
                className="w-full mt-2 py-2.5 bg-blue-500 hover:bg-blue-600 active:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl text-xs font-bold tracking-tight flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send size={12} />
                <span>{bcSubmitting ? "Dispatching Broadcast Alert..." : "Dispatch Broadcast Now"}</span>
              </button>
            </form>
          )}

          {/* Tab 3: NotificationSettings - Individual Opt-Out preferences */}
          {activeTab === "settings" && (
            <div className="p-5 flex flex-col gap-4 max-h-[380px] overflow-y-auto">
              <div>
                <h5 className="font-bold text-xs mb-1">Silence & Filter Alerts</h5>
                <p className="text-[10px] text-[#86868B]">Choose which feeds you want to subscribe to on your workstation.</p>
              </div>

              <div className="flex flex-col gap-2.5">
                {[
                  { key: "ACADEMIC", desc: "Course releases and registration notices." },
                  { key: "GRADE", desc: "Grade publications and transcription locks." },
                  { key: "ATTENDANCE", desc: "Attendance checks and low threshold warnings." },
                  { key: "FINANCE", desc: "Periodic invoice clearing lists and reminder sheets." },
                  { key: "SECURITY", desc: "Device authentication checks and log alerts." },
                  { key: "SYSTEM", desc: "Broad system-wide platform announcements." }
                ].map((item) => {
                  const isSilenced = silencedCategories[item.key] || false;
                  return (
                    <div
                      key={item.key}
                      onClick={() => toggleCategorySilence(item.key)}
                      className={cn(
                        "p-3 rounded-xl border transition-all flex items-center justify-between cursor-pointer",
                        darkMode
                          ? "bg-white/[0.01] border-white/5 hover:bg-white/[0.03]"
                          : "bg-[#FBFBFD] border-black/[0.03] hover:bg-gray-50"
                      )}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-extrabold uppercase tracking-tight">
                            {item.key} FEED
                          </span>
                          {isSilenced ? (
                            <span className="text-[8px] font-bold p-0.5 px-1.5 bg-red-400/10 text-red-400 rounded">Muted</span>
                          ) : (
                            <span className="text-[8px] font-bold p-0.5 px-1.5 bg-emerald-400/10 text-emerald-400 rounded">Subscribed</span>
                          )}
                        </div>
                        <p className="text-[10px] text-[#86868B] mt-1 leading-normal">{item.desc}</p>
                      </div>

                      <div className="shrink-0">
                        {isSilenced ? (
                          <VolumeX size={15} className="text-red-400" />
                        ) : (
                          <Volume2 size={15} className="text-gray-400 dark:text-gray-500 hover:text-blue-500" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className={cn(
                "p-3 rounded-xl text-[10px] leading-relaxed flex gap-2 items-start mt-2",
                darkMode ? "bg-blue-500/5 text-blue-300" : "bg-blue-50 text-blue-700"
              )}>
                <Info size={12} className="shrink-0 mt-0.5" />
                <span>Important security lockout and system warnings ignore custom category preference filters to protect your workstation integrity.</span>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// -------------------------------------------------------------
// Interactive Assignment & Critical Deadlines Sidebar Widget
// -------------------------------------------------------------
export function DeadlinesWidget({ darkMode }: { darkMode: boolean }) {
  const toast = useToast();

  // High fidelity default assignments list
  const [deadlines, setDeadlines] = useState([
    {
      id: "dl-1",
      course: "Computational Theory",
      code: "CS-401",
      title: "Homework 3: Turing Machines & Decidability",
      hoursLeft: 24,
      totalProgress: 45,
      color: "border-l-[#FF9500]",
      status: "action_needed"
    },
    {
      id: "dl-2",
      course: "Physics Foundations",
      code: "PH-204",
      title: "Mastering Lab Report: Waves & Refraction",
      hoursLeft: 72,
      totalProgress: 80,
      color: "border-l-[#0071E3]",
      status: "in_progress"
    },
    {
      id: "dl-3",
      course: "UX Design Principles",
      code: "DS-310",
      title: "User Journey Maps & Low-Fi Prototypes",
      hoursLeft: 120,
      totalProgress: 10,
      color: "border-l-[#AF52DE]",
      status: "brainstorming"
    }
  ]);

  const handleSimulateReminder = (id: string, title: string) => {
    toast.info(`⏰ Reminder Alarmed: "${title}" is due soon. Simulating alert notifications.`);
  };

  const handleSnooze = (id: string, title: string) => {
    setDeadlines(prev => prev.map(dl => {
      if (dl.id === id) {
        toast.success(`⏰ Snoozed alert reminders for "${dl.course}" assignment by 12 hours.`);
        return { ...dl, hoursLeft: dl.hoursLeft + 12 };
      }
      return dl;
    }));
  };

  return (
    <div className={cn(
      "bento-card overflow-hidden transition-all duration-500 p-6 rounded-[32px] border",
      darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03] shadow-sm"
    )}>
      <div className="flex justify-between items-center mb-5">
        <div>
          <h3 className="font-bold text-base tracking-tight">Assignment Due.</h3>
          <p className="text-[11px] text-[#86868B] mt-0.5">Time-critical student milestones</p>
        </div>
        <span className="p-1 px-2.5 bg-[#FF9500]/10 text-[#FF9500] rounded-full text-[10px] font-bold uppercase tracking-wider">
          {deadlines.length} Penalties Approaching
        </span>
      </div>

      <div className="space-y-4">
        {deadlines.map((dl) => (
          <div
            key={dl.id}
            className={cn(
              "p-4 rounded-2xl border-l-4 border transition-all duration-300 hover:scale-[1.01] hover:shadow-sm",
              dl.color,
              darkMode ? "bg-white/[0.01] border-white/5 hover:bg-white/[0.02]" : "bg-[#FBFBFD] border-black/[0.02] hover:bg-gray-50"
            )}
          >
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[9px] uppercase font-bold tracking-widest text-[#86868B] block mb-0.5">
                  {dl.code} • {dl.course}
                </span>
                <h4 className={cn("text-xs font-bold leading-tight", darkMode ? "text-white" : "text-black")}>
                  {dl.title}
                </h4>
              </div>

              <div className="text-right shrink-0">
                <span className={cn(
                  "p-1 px-2 text-[10px] font-bold rounded-lg shrink-0",
                  dl.hoursLeft <= 24
                    ? "bg-[#FF3B30]/10 text-[#FF3B30] animate-pulse"
                    : (darkMode ? "bg-white/5 text-[#86868B]" : "bg-black/5 text-[#1D1D1F]")
                )}>
                  {dl.hoursLeft}h Left
                </span>
              </div>
            </div>

            {/* Custom progress level */}
            <div className="mt-4 space-y-1.5">
              <div className="flex justify-between text-[10px] font-medium text-[#86868B]">
                <span>Progress</span>
                <span>{dl.totalProgress}%</span>
              </div>
              <div className={cn("h-1 w-full rounded-full overflow-hidden", darkMode ? "bg-white/5" : "bg-black/5")}>
                <div
                  className={cn(
                    "height-full h-1 rounded-full transition-all duration-700",
                    dl.hoursLeft <= 24 ? "bg-amber-500" : "bg-blue-500"
                  )}
                  style={{ width: `${dl.totalProgress}%` }}
                />
              </div>
            </div>

            {/* Quick interactive actions */}
            <div className="mt-4 pt-3 border-t border-black/[0.04] dark:border-white/5 flex justify-end gap-2 text-[10px] font-bold uppercase tracking-wider">
              <button
                type="button"
                onClick={() => handleSnooze(dl.id, dl.title)}
                className={cn(
                  "px-2.5 py-1.5 rounded-lg border cursor-pointer",
                  darkMode
                    ? "bg-white/[0.02] border-white/10 hover:bg-white/10 text-white/80"
                    : "bg-white border-black/[0.06] hover:bg-gray-50 text-gray-700"
                )}
              >
                Snooze 12h
              </button>

              <button
                type="button"
                onClick={() => handleSimulateReminder(dl.id, dl.title)}
                className="px-2.5 py-1.5 bg-[#0071E3] hover:bg-[#0071E3]/90 text-white rounded-lg cursor-pointer"
              >
                Alarm Alert
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
