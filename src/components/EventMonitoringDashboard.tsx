import React, { useState, useEffect, useCallback } from "react";
import {
  Activity,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  Database,
  ChevronRight,
  ChevronDown,
  Info,
  Layers,
  Shield,
  Zap,
  Flame,
  AlertTriangle,
  RotateCcw,
  ArrowRight
} from "lucide-react";
import api from "../lib/api.ts";
import { motion, AnimatePresence } from "motion/react";
import { useToast } from "../context/ToastContext.tsx";

interface EventRecord {
  id: string;
  eventName: string;
  timestamp: string | Date;
  subscriberCount: number;
  successCount: number;
  failureCount: number;
  payload: any;
  status: "success" | "failed" | "loop_prevented";
  failures: string[];
  traceId: string;
  depth: number;
  eventsChain: string[];
  averageRuntime?: number;
}

interface EventBusMetrics {
  totalEventsPublished: number;
  totalSubscribersExecuted: number;
  totalFailures: number;
  loopDetectionCount: number;
  idempotencyBlocks: number;
  averageSubscriberRuntime: number;
  cacheSize: number;
}

export default function EventMonitoringDashboard({ darkMode }: { darkMode: boolean }) {
  const [history, setHistory] = useState<EventRecord[]>([]);
  const [metrics, setMetrics] = useState<EventBusMetrics>({
    totalEventsPublished: 0,
    totalSubscribersExecuted: 0,
    totalFailures: 0,
    loopDetectionCount: 0,
    idempotencyBlocks: 0,
    averageSubscriberRuntime: 0,
    cacheSize: 0
  });

  const [loading, setLoading] = useState(false);
  const [simulating, setSimulating] = useState<string | null>(null);
  const [autoPoll, setAutoPoll] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string>("ALL");
  const toast = useToast();

  const fetchTelemetry = useCallback(async (showToast = false) => {
    setLoading(true);
    try {
      // 1. Fetch Event History
      const histRes = await api.get("/admin/event-bus/history");
      const sorted = (histRes.data || []).sort(
        (a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
      setHistory(sorted);

      // 2. Fetch Operational Telemetry Metrics
      const metRes = await api.get("/admin/event-bus/metrics");
      if (metRes.data) {
        setMetrics(metRes.data);
      }

      if (showToast) {
        toast.success("Event telemetry registers refreshed.");
      }
    } catch (err: any) {
      console.error(err);
      toast.error("Failed to load Event Bus telemetry.");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchTelemetry();
    let timer: any;
    if (autoPoll) {
      timer = setInterval(() => {
        fetchTelemetry(false);
      }, 3000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [autoPoll, fetchTelemetry]);

  const handleClear = async () => {
    if (!window.confirm("Are you sure you want to flush all in-memory telemetry, metrics aggregations, and active history registry?")) {
      return;
    }
    try {
      await api.post("/admin/event-bus/clear");
      toast.success("Memory metrics and event registers cleared.");
      fetchTelemetry();
    } catch (err: any) {
      toast.error(err.message || "Failed to clear registers");
    }
  };

  const handleSimulate = async (scenario: string) => {
    setSimulating(scenario);
    try {
      const res = await api.post("/admin/event-bus/simulate", { scenario });
      toast.success(res.data?.message || "Simulation executed completed.");
      fetchTelemetry();
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || "Simulation failed to process.");
    } finally {
      setSimulating(null);
    }
  };

  const uniqueEventNames = Array.from(new Set(history.map(h => h.eventName)));

  const filteredHistory = history.filter(item => {
    if (filterType === "ALL") return true;
    if (filterType === "ERRORS") return item.status === "failed" || item.failureCount > 0;
    if (filterType === "LOOPS") return item.status === "loop_prevented";
    return item.eventName === filterType;
  });

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className={`p-6 rounded-3xl ${darkMode ? "bg-[#1D1D1F] border border-white/10" : "bg-white shadow-sm"} flex flex-col md:flex-row md:items-center justify-between gap-6`}>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 bg-[#FF453A]/10 text-[#FF3B30] rounded-xl">
              <Activity className="w-5 h-5 animate-pulse" />
            </span>
            <h2 className="text-xl font-bold tracking-tight">Hardened Pub/Sub Event Monitoring</h2>
          </div>
          <p className="text-sm text-[#86868B]">
            Real-time loop protection, idempotent verification, fault isolation logs, and transaction audit trails.
          </p>
        </div>

        <div className="flex items-center gap-3 self-end md:self-center">
          <button
            onClick={() => setAutoPoll(!autoPoll)}
            type="button"
            className={`text-xs px-3 py-1.5 rounded-full font-medium transition-all cursor-pointer ${autoPoll
              ? "bg-green-500/10 text-green-500 border border-green-500/20"
              : "bg-gray-500/10 text-gray-400 border border-gray-500/20"
              }`}
          >
            {autoPoll ? "● Live Stream Active" : "○ Paused"}
          </button>

          <button
            onClick={handleClear}
            type="button"
            className={`p-2.5 rounded-2xl cursor-pointer hover:bg-red-500/10 hover:text-[#FF453A] transition-colors ${darkMode ? "bg-white/5 text-white" : "bg-gray-100 text-black"
              }`}
            title="Flush Telemetry Registers"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={() => fetchTelemetry(true)}
            disabled={loading}
            type="button"
            className={`p-2.5 rounded-2xl cursor-pointer transition-colors ${darkMode ? "bg-white/5 hover:bg-white/10 text-white" : "bg-gray-100 hover:bg-gray-200 text-black"
              }`}
          >
            <RefreshCw className={`w-4 h-4 ${loading && !simulating ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Aggregate Stats Tiles (6 columns) */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        <div className={`p-4 rounded-2xl ${darkMode ? "bg-[#1D1D1F] border border-white/10 text-white" : "bg-white text-black shadow-sm"}`}>
          <p className="text-[10px] text-[#86868B] font-bold tracking-wider uppercase mb-1">Total Published</p>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-bold font-mono">{metrics.totalEventsPublished}</span>
            <span className="text-[10px] text-[#86868B]">events</span>
          </div>
        </div>

        <div className={`p-4 rounded-2xl ${darkMode ? "bg-[#1D1D1F] border border-white/10 text-white" : "bg-white text-black shadow-sm"}`}>
          <p className="text-[10px] text-[#86868B] font-bold tracking-wider uppercase mb-1">Dispatched Tasks</p>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-bold font-mono">{metrics.totalSubscribersExecuted}</span>
            <span className="text-[10px] text-[#86868B]">runs</span>
          </div>
        </div>

        <div className={`p-4 rounded-2xl ${darkMode ? "bg-[#1D1D1F] border border-white/10 text-white" : "bg-white text-black shadow-sm"}`}>
          <p className="text-[10px] text-[#86868B] font-bold tracking-wider uppercase mb-1">System Failures</p>
          <div className="flex items-baseline gap-1.5">
            <span className={`text-xl font-bold font-mono ${metrics.totalFailures > 0 ? "text-[#FF453A]" : "text-green-500"}`}>{metrics.totalFailures}</span>
            <span className="text-[10px] text-[#86868B]">errors</span>
          </div>
        </div>

        <div className={`p-4 rounded-2xl ${darkMode ? "bg-[#1D1D1F] border border-white/10 text-white" : "bg-white text-black shadow-sm"}`}>
          <p className="text-[10px] text-[#86868B] font-bold tracking-wider uppercase mb-1">Loop Intercepts</p>
          <div className="flex items-baseline gap-1.5">
            <span className={`text-xl font-bold font-mono ${metrics.loopDetectionCount > 0 ? "text-amber-500 animate-pulse" : "text-green-500"}`}>{metrics.loopDetectionCount}</span>
            <span className="text-[10px] text-[#86868B]">aborted</span>
          </div>
        </div>

        <div className={`p-4 rounded-2xl ${darkMode ? "bg-[#1D1D1F] border border-white/10 text-white" : "bg-white text-black shadow-sm"}`}>
          <p className="text-[10px] text-[#86868B] font-bold tracking-wider uppercase mb-1">Idempotent Blocks</p>
          <div className="flex items-baseline gap-1.5">
            <span className={`text-xl font-bold font-mono ${metrics.idempotencyBlocks > 0 ? "text-[#0071E3]" : "text-green-500"}`}>{metrics.idempotencyBlocks}</span>
            <span className="text-[10px] text-[#86868B]">blocked</span>
          </div>
        </div>

        <div className={`p-4 rounded-2xl ${darkMode ? "bg-[#1D1D1F] border border-white/10 text-white" : "bg-white text-black shadow-sm"}`}>
          <p className="text-[10px] text-[#86868B] font-bold tracking-wider uppercase mb-1">Avg Subscriber</p>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-bold font-mono text-[#30D158]">{metrics.averageSubscriberRuntime}</span>
            <span className="text-[10px] text-[#86868B]">ms</span>
          </div>
        </div>
      </div>

      {/* HARDENING VERIFICATION & CRISIS SIMULATION PANEL */}
      <div className={`p-6 rounded-3xl ${darkMode ? "bg-[#1D1D1F] border border-white/10 text-white" : "bg-white text-black shadow-sm"}`}>
        <div className="flex items-center gap-2 mb-4">
          <Shield className="w-5 h-5 text-[#0071E3]" />
          <h3 className="text-base font-bold">Hardening Verification & Stress Simulations</h3>
        </div>

        <p className="text-xs text-[#86868B] mb-6">
          Trigger real back-end workloads to simulate failure events, double publishes, and recursive loops. In-process monitors isolate errors, dedup duplicate records automatically, and protect the system stack.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Card 1: Idempotency */}
          <div className={`p-4 rounded-2xl flex flex-col justify-between ${darkMode ? "bg-white/5" : "bg-gray-50"} space-y-3`}>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <span className="p-1 bg-[#0071E3]/20 text-[#0071E3] rounded-lg">
                  <Shield className="w-3.5 h-3.5" />
                </span>
                <span className="text-xs font-bold font-mono">Test 1: Idempotency Block</span>
              </div>
              <p className="text-[11px] text-[#86868B] leading-relaxed">
                Dispatches a <code className="font-semibold text-color">STUDENT_APPROVED</code> packet twice concurrently. Verifies second duplicate triggers zero notifications or double ledger invoices, capturing an in-memory block.
              </p>
            </div>
            <button
              onClick={() => handleSimulate("idempotency")}
              type="button"
              disabled={!!simulating}
              className="w-full text-xs py-2 bg-[#0071E3] hover:bg-[#0071E3]/80 text-white font-semibold rounded-xl transition-all cursor-pointer disabled:opacity-50"
            >
              {simulating === "idempotency" ? "Simulating..." : "Trigger Duplicate Post"}
            </button>
          </div>

          {/* Card 2: Fault Isolation */}
          <div className={`p-4 rounded-2xl flex flex-col justify-between ${darkMode ? "bg-white/5" : "bg-gray-50"} space-y-3`}>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <span className="p-1 bg-red-500/20 text-[#FF453A] rounded-lg">
                  <AlertTriangle className="w-3.5 h-3.5" />
                </span>
                <span className="text-xs font-bold font-mono">Test 2: Fault Isolation</span>
              </div>
              <p className="text-[11px] text-[#86868B] leading-relaxed">
                Registers a temporary failing handler alongside a healthy worker. Proves failing worker does not affect sibling tasks, the parent request succeeds, and catalog errors write to database logs.
              </p>
            </div>
            <button
              onClick={() => handleSimulate("failures")}
              type="button"
              disabled={!!simulating}
              className="w-full text-xs py-2 bg-[#FF453A] hover:bg-[#FF453A]/85 text-white font-semibold rounded-xl transition-all cursor-pointer disabled:opacity-50"
            >
              {simulating === "failures" ? "Simulating..." : "Inject Error Fault"}
            </button>
          </div>

          {/* Card 3: Recursion */}
          <div className={`p-4 rounded-2xl flex flex-col justify-between ${darkMode ? "bg-white/5" : "bg-gray-50"} space-y-3`}>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <span className="p-1 bg-amber-500/10 text-amber-500 rounded-lg">
                  <Flame className="w-3.5 h-3.5" />
                </span>
                <span className="text-xs font-bold font-mono">Test 3: Infinite Case Halted</span>
              </div>
              <p className="text-[11px] text-[#86868B] leading-relaxed">
                Launches a two-way recursive cascade. Verifies depth intercepts at threshold &lt;= 5. Shuts down stack execution completely without lockups, recording loop histories dynamically in real-time.
              </p>
            </div>
            <button
              onClick={() => handleSimulate("loop")}
              disabled={!!simulating}
              type="button"
              className="w-full text-xs py-2 bg-amber-500 hover:bg-amber-500/85 text-black font-bold rounded-xl transition-all cursor-pointer disabled:opacity-50"
            >
              {simulating === "loop" ? "Simulating..." : "Fire Cascade Loop"}
            </button>
          </div>

          {/* Card 4: Pressure Stress */}
          <div className={`p-4 rounded-2xl flex flex-col justify-between ${darkMode ? "bg-white/5" : "bg-gray-50"} space-y-3`}>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <span className="p-1 bg-[#30D158]/10 text-[#30D158] rounded-lg">
                  <Zap className="w-3.5 h-3.5" />
                </span>
                <span className="text-xs font-bold font-mono">Test 4: Pressure Stress</span>
              </div>
              <p className="text-[11px] text-[#86868B] leading-relaxed">
                Fires 1,000 domain packets rapidly within a single microtask loop. Demonstrates stable CPU/RAM throughput profile under high publish pressure, showing zero memory leaks.
              </p>
            </div>
            <button
              onClick={() => handleSimulate("stress")}
              disabled={!!simulating}
              type="button"
              className="w-full text-xs py-2 bg-[#30D158] hover:bg-[#30D158]/85 text-black font-bold rounded-xl transition-all cursor-pointer disabled:opacity-50"
            >
              {simulating === "stress" ? "Simulating..." : "Dispatch 1k Events"}
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Control Toolbar & Events Ledger List */}
      <div className={`rounded-3xl overflow-hidden ${darkMode ? "bg-[#1D1D1F] border border-white/10" : "bg-white shadow-sm"}`}>
        {/* Controls Toolbar */}
        <div className="p-5 border-b border-gray-100 dark:border-white/5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#0071E3]" />
            <h3 className="text-sm font-bold">Domain Events Audit Stream</h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setFilterType("ALL")}
              type="button"
              className={`text-[11px] px-3 py-1.5 rounded-full transition-colors cursor-pointer ${filterType === "ALL"
                ? "bg-[#0071E3] text-white font-medium"
                : (darkMode ? "bg-white/5 text-[#86868B] hover:bg-white/10" : "bg-gray-100 text-gray-600 hover:bg-gray-200")
                }`}
            >
              All Runs ({history.length})
            </button>

            <button
              onClick={() => setFilterType("ERRORS")}
              type="button"
              className={`text-[11px] px-3 py-1.5 rounded-full transition-colors cursor-pointer ${filterType === "ERRORS"
                ? "bg-[#FF453A] text-white font-medium"
                : (darkMode ? "bg-white/5 text-[#86868B] hover:bg-white/10" : "bg-gray-100 text-gray-600 hover:bg-gray-200")
                }`}
            >
              Failures ({history.filter(h => h.status === "failed" || h.failureCount > 0).length})
            </button>

            <button
              onClick={() => setFilterType("LOOPS")}
              type="button"
              className={`text-[11px] px-3 py-1.5 rounded-full transition-colors cursor-pointer ${filterType === "LOOPS"
                ? "bg-amber-500 text-black font-semibold"
                : (darkMode ? "bg-white/5 text-[#86868B] hover:bg-white/10" : "bg-gray-100 text-gray-600 hover:bg-gray-200")
                }`}
            >
              Loops Intercepted ({history.filter(h => h.status === "loop_prevented").length})
            </button>

            {uniqueEventNames.map(name => (
              <button
                key={name}
                onClick={() => setFilterType(name)}
                type="button"
                className={`text-[11px] px-3 py-1.5 rounded-full transition-colors cursor-pointer ${filterType === name
                  ? "bg-[#30D158] text-black font-semibold"
                  : (darkMode ? "bg-white/5 text-[#86868B] hover:bg-white/10" : "bg-gray-100 text-gray-600 hover:bg-gray-200")
                  }`}
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        {/* Ledger Event List container */}
        <div className="divide-y divide-gray-100 dark:divide-white/5">
          {filteredHistory.length === 0 ? (
            <div className="p-10 text-center text-[#86868B] space-y-2">
              <Database className="w-8 h-8 text-gray-400 mx-auto opacity-50" />
              <p className="text-sm font-medium">No domain event logs available.</p>
              <p className="text-xs">Click any of the simulation triggers above to populate the ledger live.</p>
            </div>
          ) : (
            filteredHistory.map((item, idx) => {
              const isExpanded = expandedId === item.id;
              const timestampStr = new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
              const dateStr = new Date(item.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' });

              const isLoopPrevented = item.status === "loop_prevented";
              const hasFailure = item.status === "failed" || item.failureCount > 0;

              return (
                <div key={item.id || idx} className="transition-colors hover:bg-gray-50/50 dark:hover:bg-white/[0.01]">
                  {/* Row Summary Header */}
                  <div
                    onClick={() => setExpandedId(isExpanded ? null : item.id)}
                    className="p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 cursor-pointer select-none"
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${darkMode ? "bg-white/5" : "bg-gray-100"} text-[#86868B]`}>
                        {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold tracking-tight font-mono text-[#0071E3] dark:text-[#3899f8]">{item.eventName}</span>

                          {isLoopPrevented ? (
                            <span className="text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/20 animate-pulse">
                              Infinite Loop Halted
                            </span>
                          ) : hasFailure ? (
                            <span className="text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-red-500/10 text-red-500">
                              Failure Contained
                            </span>
                          ) : (
                            <span className="text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-green-500/10 text-green-500">
                              Successful Run
                            </span>
                          )}

                          {item.averageRuntime !== undefined && item.averageRuntime > 0 && (
                            <span className="text-[9px] font-mono font-medium px-1.5 py-0.5 rounded bg-gray-500/10 text-[#86868B]">
                              {item.averageRuntime}ms
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#86868B]">
                          <span>{dateStr} {timestampStr}</span>
                          <span>•</span>
                          <span className="font-mono text-[10px]">Trace: {item.traceId || "Inherited"}</span>
                          <span>•</span>
                          <span>Depth: {item.depth || 1}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-6 self-end md:self-center">
                      {/* Subscriber Delivery details */}
                      <div className="text-right space-y-0.5 hidden sm:block">
                        <div className="text-[10px] font-bold text-[#86868B] uppercase">Subscribers</div>
                        <div className="flex items-center gap-1.5 justify-end">
                          <span className="text-xs font-mono font-bold">{item.subscriberCount} mapped</span>
                          {!isLoopPrevented && (
                            <span className="text-xs text-[#86868B] font-mono">
                              ({item.successCount} ok {item.failureCount > 0 && <span className="text-red-500">/ {item.failureCount} fail</span>})
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Pill indicating status */}
                      <div className="p-1 rounded-full shrink-0">
                        {isLoopPrevented ? (
                          <AlertTriangle className="w-6 h-6 text-amber-500" />
                        ) : hasFailure ? (
                          <XCircle className="w-6 h-6 text-[#FF453A]" />
                        ) : (
                          <CheckCircle className="w-6 h-6 text-[#30D158]" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Collapsible Nested details */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        layout
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="overflow-hidden bg-gray-50/50 dark:bg-black/20"
                      >
                        <div className="p-5 border-t border-gray-100 dark:border-white/5 space-y-4">
                          {/* Loop prevention sequence chain visualization */}
                          {isLoopPrevented && item.eventsChain && item.eventsChain.length > 0 && (
                            <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl space-y-2">
                              <div className="flex items-center gap-2 text-amber-500 font-bold text-xs">
                                <AlertTriangle className="w-4 h-4 animate-bounce" />
                                <span>Recursion Trigger Cascade Blocked</span>
                              </div>
                              <p className="text-[11px] text-[#86868B]">
                                An infinite event loop was detected programmatically because the propagation tree triggered the same event pattern recursively. The bus halted propagation downstream to guard system memory.
                              </p>

                              <div className="flex flex-wrap items-center gap-2 p-3 bg-black/40 rounded-lg font-mono text-[10px] text-amber-400">
                                {item.eventsChain.map((evName, evIdx) => (
                                  <React.Fragment key={evIdx}>
                                    {evIdx > 0 && <ArrowRight className="w-3.5 h-3.5 text-gray-500" />}
                                    <span className={evIdx === item.eventsChain.length - 1 ? "bg-red-500/20 text-red-400 font-bold px-1 rounded border border-red-500/30" : ""}>
                                      {evName}
                                    </span>
                                  </React.Fragment>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Failure reports if any */}
                          {hasFailure && item.failures && item.failures.length > 0 && (
                            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl space-y-2">
                              <div className="flex items-center gap-2 text-red-500 font-bold text-xs">
                                <XCircle className="w-4 h-4" />
                                <span>Fault-Isolated Subscriber Failures</span>
                              </div>
                              <ul className="list-disc pl-5 text-xs text-red-400 font-mono space-y-1">
                                {item.failures.map((f, fIdx) => (
                                  <li key={fIdx}>{f}</li>
                                ))}
                              </ul>
                              <p className="text-[10px] text-gray-500 leading-normal">
                                Although this pipeline threw an exception, it did not freeze the main request because subscribers execute within individual try-catch boundary runners. This error has been recorded in the system audit logs table.
                              </p>
                            </div>
                          )}

                          {/* Payload Explorer */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold uppercase tracking-wider text-[#86868B]">Captured Domain Payload</span>
                              <span className="text-[10px] font-mono text-gray-500">application/json</span>
                            </div>
                            <pre className={`p-4 rounded-xl text-xs overflow-x-auto font-mono max-h-72 ${darkMode ? "bg-black/50 text-emerald-400 border border-white/5" : "bg-gray-50 text-blue-700 border border-gray-150"
                              }`}>
                              {JSON.stringify(item.payload, (key, value) => {
                                if (key === "profilePicture" && value && value.length > 100) return "[BASE64_IMAGE_STRING_REDACTED]";
                                if (key === "tempPassword" || key === "password") return "[SECURITY_CREDENTIALS_REDACTED]";
                                return value;
                              }, 2)}
                            </pre>
                          </div>

                          {/* Architecture Note */}
                          <div className="flex items-start gap-2 text-xs text-[#86868B] bg-white/5 dark:bg-white/[0.02] p-3 rounded-lg">
                            <Info className="w-4 h-4 text-[#0071E3] shrink-0 mt-0.5" />
                            <p>
                              Tracked trace transaction under key <code className="font-mono bg-gray-500/10 px-1 rounded">{item.traceId || "trace-local"}</code>.
                              Subscribers run in sandboxed AsyncLocalStores, enabling tracing across recursive dispatches.
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
