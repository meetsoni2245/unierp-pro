import React, { useState, useEffect } from "react";
import { 
  ShieldAlert, 
  Terminal, 
  UserCheck, 
  Search, 
  RotateCw, 
  FileSignature, 
  Trash2, 
  Lock, 
  DollarSign, 
  Zap, 
  Clock, 
  BookOpen, 
  HelpCircle,
  FileCheck2,
  LockKeyhole
} from "lucide-react";
import { AuditFilters } from "./AuditFilters";
import { AuditTable, AuditLog } from "./AuditTable";
import { ActivityTimeline } from "./ActivityTimeline";

export const AuditDashboard: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // States for local filter logic
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [entityFilter, setEntityFilter] = useState("ALL");

  // Fetch all database audit logs on mount
  const fetchLogs = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem("token");
      const headers: Record<string, string> = {};
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const res = await fetch("/api/audit", { headers });
      if (!res.ok) {
        throw new Error(`Audit records could not be read: ${res.statusText}`);
      }
      const data = await res.json();
      setLogs(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Unknown error loading audits.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  // Compute stats lists on the fly
  const actionsList = Array.from(new Set(logs.map((l) => l.action).filter(Boolean)));
  const entitiesList = Array.from(new Set(logs.map((l) => l.entityType).filter(Boolean))) as string[];

  // Local filtering calculation
  const filteredLogs = logs.filter((log) => {
    // 1. Search Query on Operator name/email or details
    if (search) {
      const q = search.toLowerCase();
      const nameMatch = log.userFullName?.toLowerCase().includes(q);
      const emailMatch = log.userEmail?.toLowerCase().includes(q);
      const detailsMatch = log.details?.toLowerCase().includes(q);
      if (!nameMatch && !emailMatch && !detailsMatch) return false;
    }
    // 2. Action filter
    if (actionFilter !== "ALL" && log.action !== actionFilter) {
      return false;
    }
    // 3. Operator role filter
    if (roleFilter !== "ALL" && log.userRole !== roleFilter) {
      return false;
    }
    // 4. Entity category filter
    if (entityFilter !== "ALL" && log.entityType !== entityFilter) {
      return false;
    }
    return true;
  });

  const clearFilters = () => {
    setSearch("");
    setActionFilter("ALL");
    setRoleFilter("ALL");
    setEntityFilter("ALL");
  };

  // Compute statistical boxes
  const totalAuditEntries = logs.length;
  
  const gradeModifications = logs.filter(
    (l) => l.action?.toLowerCase().includes("grade_single_update") || l.action?.toLowerCase().includes("grade_bulk_submission")
  ).length;

  const securityIncidents = logs.filter(
    (l) => l.action?.toLowerCase().includes("lockout") || l.action?.toLowerCase().includes("failure")
  ).length;

  const feeTransactionsProcessed = logs.filter(
    (l) => l.action?.toLowerCase().includes("payment") || l.action?.toLowerCase().includes("fee")
  ).length;

  // Render loading state
  if (loading && logs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 min-h-[400px] space-y-4">
        <RotateCw className="h-8 w-8 text-emerald-500 animate-spin" />
        <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">Synchronizing activity trail records...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header and Sync Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-black/[0.05] dark:border-white/5 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Terminal className="h-5 w-5 text-emerald-500" />
            <h1 className="text-lg font-bold font-sans tracking-tight text-gray-900 dark:text-white">
              System Audit &amp; Activity Registry
            </h1>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Real-time compliance ledger tracking user actions, grade revisions, financial transactions, and credential security.
          </p>
        </div>
        <button
          onClick={fetchLogs}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold bg-gray-50 dark:bg-neutral-850 hover:bg-gray-100 dark:hover:bg-neutral-850 rounded-xl border border-black/[0.06] dark:border-white/10 text-gray-700 dark:text-gray-300 disabled:opacity-50 transition-all cursor-pointer shadow-sm"
        >
          <RotateCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
          RELOAD LEDGER
        </button>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 p-3 rounded-xl border border-red-200/50 dark:border-red-800/30 text-xs font-mono">
          Error sync: {error}
        </div>
      )}

      {/* Analytical Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total volume */}
        <div className="bg-white dark:bg-neutral-850 p-4.5 rounded-2xl border border-black/[0.05] dark:border-white/10 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-gray-400 dark:text-gray-400 font-bold font-sans uppercase tracking-wider block">
              Total Recorded Lines
            </span>
            <span className="text-2xl font-bold font-sans tracking-tight block text-gray-900 dark:text-gray-100">
              {totalAuditEntries.toLocaleString()}
            </span>
            <p className="text-[9px] text-gray-400 font-mono">Overall database records count</p>
          </div>
          <div className="bg-emerald-50 dark:bg-emerald-950/30 p-2.5 rounded-xl">
            <Terminal className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          </div>
        </div>

        {/* Card 2: Sensitive Grade modifications */}
        <div className="bg-white dark:bg-neutral-850 p-4.5 rounded-2xl border border-black/[0.05] dark:border-white/10 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-gray-400 dark:text-gray-400 font-bold font-sans uppercase tracking-wider block">
              Grade Revisions Checked
            </span>
            <span className="text-2xl font-bold font-sans tracking-tight block text-blue-600 dark:text-blue-400">
              {gradeModifications}
            </span>
            <p className="text-[9px] text-gray-400 font-mono">Audited marks alterations</p>
          </div>
          <div className="bg-blue-50 dark:bg-blue-950/30 p-2.5 rounded-xl">
            <FileCheck2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          </div>
        </div>

        {/* Card 3: Security Lockouts / Failures */}
        <div className="bg-white dark:bg-neutral-850 p-4.5 rounded-2xl border border-black/[0.05] dark:border-white/10 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-red-500 font-bold font-sans uppercase tracking-wider block">
              Access/Security Events
            </span>
            <span className={`text-2xl font-bold font-sans tracking-tight block ${securityIncidents > 0 ? 'text-red-600 dark:text-red-400' : 'text-gray-900 dark:text-gray-100'}`}>
              {securityIncidents}
            </span>
            <p className="text-[9px] text-gray-400 font-mono">Failed logins &amp; lockouts</p>
          </div>
          <div className="bg-red-50 dark:bg-red-950/30 p-2.5 rounded-xl">
            <LockKeyhole className="h-5 w-5 text-red-600 dark:text-red-400" />
          </div>
        </div>

        {/* Card 4: Ledger Payments posted */}
        <div className="bg-white dark:bg-neutral-850 p-4.5 rounded-2xl border border-black/[0.05] dark:border-white/10 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-gray-400 dark:text-gray-400 font-bold font-sans uppercase tracking-wider block">
              Fee Postings Logged
            </span>
            <span className="text-2xl font-bold font-sans tracking-tight block text-emerald-600 dark:text-emerald-400">
              {feeTransactionsProcessed}
            </span>
            <p className="text-[9px] text-gray-400 font-mono">Treasury cashier checks</p>
          </div>
          <div className="bg-emerald-50 dark:bg-emerald-950/30 p-2.5 rounded-xl">
            <DollarSign className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          </div>
        </div>
      </div>

      {/* Split Interactive Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left pane: Registry Table and filters */}
        <div className="xl:col-span-2 space-y-4">
          <div className="bg-white dark:bg-neutral-850 p-4.5 rounded-2xl border border-black/[0.05] dark:border-white/10 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold font-sans text-gray-800 dark:text-gray-200 uppercase tracking-wide">
                Ledger Operations Explorer
              </h2>
              <span className="bg-gray-100 dark:bg-neutral-800 font-mono text-[10px] select-all px-2 py-0.5 rounded text-gray-500 font-bold">
                Matches: {filteredLogs.length}
              </span>
            </div>

            {/* Embed Filters Panel */}
            <AuditFilters
              search={search}
              setSearch={setSearch}
              actionFilter={actionFilter}
              setActionFilter={setActionFilter}
              roleFilter={roleFilter}
              setRoleFilter={setRoleFilter}
              entityFilter={entityFilter}
              setEntityFilter={setEntityFilter}
              actionsList={actionsList}
              entitiesList={entitiesList}
              onClearFilters={clearFilters}
            />

            {/* Embed Tabular logs list */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-16 space-y-2">
                <RotateCw className="h-6 w-6 text-emerald-500 animate-spin" />
                <span className="text-[10px] text-gray-450 dark:text-gray-500 font-mono">Refreshing log indices...</span>
              </div>
            ) : (
              <AuditTable logs={filteredLogs} />
            )}
          </div>
        </div>

        {/* Right pane: Chronological System Activity Feed */}
        <div className="space-y-4">
          <div className="bg-white dark:bg-neutral-850 p-4.5 rounded-2xl border border-black/[0.05] dark:border-white/10 shadow-sm space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm font-bold font-sans text-gray-800 dark:text-gray-200 uppercase tracking-wide">
                Live Chronology Feed
              </h2>
              <p className="text-[10px] text-gray-450 dark:text-gray-500">
                A historical, user-annotated stream linking system notifications and operations sequential threads.
              </p>
            </div>

            {/* Embed Chronology Component */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-16 space-y-2">
                <RotateCw className="h-6 w-6 text-emerald-500 animate-spin" />
                <span className="text-[10px] text-gray-450 dark:text-gray-500 font-mono">Assembling threads...</span>
              </div>
            ) : (
              <ActivityTimeline logs={logs.slice(0, 30)} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
