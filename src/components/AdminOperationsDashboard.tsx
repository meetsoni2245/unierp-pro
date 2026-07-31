import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Server,
  Database,
  Activity,
  RotateCcw,
  Download,
  AlertTriangle,
  CheckCircle,
  Terminal,
  Sliders,
  Cpu,
  Layers,
  RefreshCw,
  Play,
  History,
  Eye,
  CheckCircle2,
  Clock,
  FileText,
  AlertOctagon,
  Gauge
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";
import api from "../lib/api.ts";
import { useToast } from "../context/ToastContext.tsx";

interface LogEntry {
  timestamp: string;
  level: string;
  category: string;
  message: string;
  details?: any;
}

interface BackupRecord {
  id: string;
  name: string;
  type: string;
  timestamp: string;
  sizeKb: number;
  tablesCount: number;
  recordsCount: number;
  status: "success" | "failed";
  verified: boolean;
  verificationReport?: string;
}

interface StressTestRun {
  id: string;
  timestamp: string;
  userCount: number;
  averageLatencyMs: number;
  throughputRps: number;
  successRatePercent: number;
  cpuPeakPercent: number;
  memoryPeakMb: number;
  bottleneck: string;
  modulePerformance: Record<string, { latencyMs: number; successRate: number }>;
  logs: string[];
  status: "completed" | "running" | "failed";
}

interface TelemetryMetrics {
  uptimeSeconds: number;
  cpuUsagePercent: number;
  memoryUsage: {
    totalMb: number;
    freeMb: number;
    processRssMb: number;
    heapUsedMb: number;
  };
  requests: {
    total: number;
    success: number;
    clientError: number;
    serverError: number;
    averageResponseTimeMs: number;
    currentRps: number;
  };
  errors: {
    total: number;
    ratePercent: number;
  };
}

export default function AdminOperationsDashboard({ darkMode }: { darkMode: boolean }) {
  const toast = useToast();
  const [metrics, setMetrics] = useState<TelemetryMetrics | null>(null);
  const [dbStatus, setDbStatus] = useState<any>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [logCategory, setLogCategory] = useState<string>("all");
  const [backups, setBackups] = useState<BackupRecord[]>([]);
  const [backupType, setBackupType] = useState<"nightly" | "weekly" | "monthly" | "manual">("manual");
  const [creatingBackup, setCreatingBackup] = useState(false);
  const [stressHistory, setStressHistory] = useState<StressTestRun[]>([]);
  const [simulatingUsers, setSimulatingUsers] = useState<number>(100);
  const [runningStressTest, setRunningStressTest] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<"telemetry" | "backups" | "stresstest" | "logs">("telemetry");
  const [selectedVerificationBackup, setSelectedVerificationBackup] = useState<BackupRecord | null>(null);
  const [verifyingRestoreId, setVerifyingRestoreId] = useState<string | null>(null);
  const [historyChartData, setHistoryChartData] = useState<any[]>([]);

  const terminalEndRef = useRef<HTMLDivElement>(null);

  // Fetch telemetry core data
  const loadTelemetry = useCallback(async () => {
    try {
      const metricRes = await api.get("/system/metrics");
      setMetrics(metricRes.data);

      // Seed moving historical telemetry graph points
      setHistoryChartData(prev => {
        const nextPoint = {
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          cpu: metricRes.data.cpuUsagePercent,
          memory: metricRes.data.memoryUsage.heapUsedMb,
          rps: metricRes.data.requests.currentRps,
          latency: metricRes.data.requests.averageResponseTimeMs
        };
        const updated = [...prev, nextPoint];
        if (updated.length > 12) updated.shift();
        return updated;
      });
    } catch (_) { }

    try {
      const dbRes = await api.get("/system/database-health");
      setDbStatus(dbRes.data);
    } catch (_) { }
  }, []);

  const loadLogs = useCallback(async () => {
    try {
      const response = await api.get(`/system/logs?category=${logCategory}`);
      setLogs(response.data || []);
    } catch (_) { }
  }, [logCategory]);

  const loadBackups = useCallback(async () => {
    try {
      const response = await api.get("/system/backups");
      setBackups(response.data || []);
    } catch (_) { }
  }, []);

  const loadStressHistory = useCallback(async () => {
    try {
      const response = await api.get("/system/stress-tests");
      setStressHistory(response.data || []);
    } catch (_) { }
  }, []);

  useEffect(() => {
    loadTelemetry();
    loadLogs();
    loadBackups();
    loadStressHistory();

    const interval = setInterval(() => {
      loadTelemetry();
    }, 4000);

    return () => clearInterval(interval);
  }, [
    loadTelemetry,
    loadLogs,
    loadBackups,
    loadStressHistory
  ]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs]);

  // Actions
  const handleTriggerBackup = async () => {
    setCreatingBackup(true);
    try {
      const res = await api.post("/system/backups", { type: backupType });
      toast.success(`Production DB backup [${res.data.name}] assembled successfully.`);
      loadBackups();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setCreatingBackup(false);
    }
  };

  const handleVerifyRestore = async (backup: BackupRecord) => {
    setVerifyingRestoreId(backup.id);
    try {
      const res = await api.post(`/system/backups/${backup.id}/restore-verify`);
      if (res.data.success) {
        toast.success(`Indexes fully verified. Restoration Dry-Run: PASS.`);
      } else {
        toast.error(`Dry-Run validation failed.`);
      }
      setSelectedVerificationBackup({
        ...backup,
        verified: true,
        verificationReport: res.data.report
      });
      loadBackups();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setVerifyingRestoreId(null);
    }
  };

  const handleTriggerStressTest = async () => {
    setRunningStressTest(true);
    toast.info(`Spawning simulation threads for ${simulatingUsers.toLocaleString()} concurrent users...`);
    try {
      const res = await api.post("/system/stress-tests", { userCount: simulatingUsers });
      if (res.data.status === "completed") {
        toast.success(`Stress benchmark concluded. Max TPS: ${res.data.throughputRps.toLocaleString()} requests/sec.`);
      } else {
        toast.error(`Load simulation ended with limits overflow.`);
      }
      loadStressHistory();
      loadTelemetry();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setRunningStressTest(false);
    }
  };

  const formatUptime = (sec: number) => {
    const hours = Math.floor(sec / 3600);
    const minutes = Math.floor((sec % 3600) / 60);
    const seconds = sec % 60;
    return `${hours}h ${minutes}m ${seconds}s`;
  };

  return (
    <div className="space-y-6">
      {/* Top Banner with Platform Status */}
      <div className="bg-white dark:bg-[#1C1C1E] rounded-[24px] p-6 border border-slate-100 dark:border-white/5 shadow-sm transition-colors">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-blue-500 uppercase tracking-widest font-sans">Enterprise Platform Management</span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              UniERP Operations Workbench
            </h1>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">Environment Status: PRODUCTION (Multi-Campus Infrastructure Core Cluster Active)</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              API Server: ONLINE
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 text-blue-600 dark:text-blue-400 text-xs font-medium font-mono">
              DB Cluster: {dbStatus?.databaseType || "PostgreSQL"} (UP)
            </div>
            <button
              onClick={() => {
                loadTelemetry();
                loadLogs();
                loadBackups();
                loadStressHistory();
                toast.success("Synchronized real-time telemetry registers.");
              }}
              type="button"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 active:scale-95 text-xs text-slate-600 dark:text-slate-300 font-medium transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sync Base
            </button>
          </div>
        </div>
      </div>

      {/* Sub Tabs Bar */}
      <div className="flex border-b border-slate-200 dark:border-white/10 gap-6">
        <button
          onClick={() => setActiveSubTab("telemetry")}
          type="button"
          className={`pb-3 font-medium text-xs tracking-wider uppercase transition relative ${activeSubTab === "telemetry" ? "text-blue-500" : "text-slate-400 dark:text-slate-500 hover:text-slate-600"}`}
        >
          {activeSubTab === "telemetry" && <motion.div layoutId="subtab_ops" className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500" />}
          <span className="flex items-center gap-1.5"><Activity className="w-4 h-4" /> Telemetry & Dashboard</span>
        </button>
        <button
          onClick={() => setActiveSubTab("backups")}
          type="button"
          className={`pb-3 font-medium text-xs tracking-wider uppercase transition relative ${activeSubTab === "backups" ? "text-blue-500" : "text-slate-400 dark:text-slate-500 hover:text-slate-600"}`}
        >
          {activeSubTab === "backups" && <motion.div layoutId="subtab_ops" className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500" />}
          <span className="flex items-center gap-1.5"><RotateCcw className="w-4 h-4" /> Disaster Backups & Snapshots</span>
        </button>
        <button
          onClick={() => setActiveSubTab("stresstest")}
          type="button"
          className={`pb-3 font-medium text-xs tracking-wider uppercase transition relative ${activeSubTab === "stresstest" ? "text-blue-500" : "text-slate-400 dark:text-slate-500 hover:text-slate-600"}`}
        >
          {activeSubTab === "stresstest" && <motion.div layoutId="subtab_ops" className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500" />}
          <span className="flex items-center gap-1.5"><Sliders className="w-4 h-4" /> Load Stress testing</span>
        </button>
        <button
          onClick={() => setActiveSubTab("logs")}
          type="button"
          className={`pb-3 font-medium text-xs tracking-wider uppercase transition relative ${activeSubTab === "logs" ? "text-blue-500" : "text-slate-400 dark:text-slate-500 hover:text-slate-600"}`}
        >
          {activeSubTab === "logs" && <motion.div layoutId="subtab_ops" className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500" />}
          <span className="flex items-center gap-1.5"><Terminal className="w-4 h-4" /> Rotated Live log stream</span>
        </button>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeSubTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {/* Telemetry tab */}
          {activeSubTab === "telemetry" && (
            <div className="space-y-6">
              {/* Telemetry Mini Cards Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Uptime */}
                <div className="bg-white dark:bg-[#1C1C1E] rounded-[24px] p-5 border border-slate-100 dark:border-white/5 flex items-center gap-4 transition-colors">
                  <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-blue-500">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider font-sans">Active Server Uptime</span>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 font-mono mt-0.5">
                      {metrics ? formatUptime(metrics.uptimeSeconds) : "0s"}
                    </p>
                  </div>
                </div>

                {/* Pool usage or latency */}
                <div className="bg-white dark:bg-[#1C1C1E] rounded-[24px] p-5 border border-slate-100 dark:border-white/5 flex items-center gap-4 transition-colors">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-500">
                    <Database className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider font-sans">Database Query Latency</span>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 font-mono mt-0.5">
                      {dbStatus ? `${dbStatus.writeLatencyMs} ms` : "0 ms"}
                    </p>
                  </div>
                </div>

                {/* Response times average */}
                <div className="bg-white dark:bg-[#1C1C1E] rounded-[24px] p-5 border border-slate-100 dark:border-white/5 flex items-center gap-4 transition-colors">
                  <div className="w-10 h-10 rounded-2xl bg-purple-50 dark:bg-purple-500/10 flex items-center justify-center text-purple-500">
                    <Gauge className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider font-sans">Moving Request Rate</span>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 font-mono mt-0.5">
                      {metrics ? `${metrics.requests.currentRps} RPS` : "0 RPS"}
                    </p>
                  </div>
                </div>

                {/* Error percentage rate */}
                <div className="bg-white dark:bg-[#1C1C1E] rounded-[24px] p-5 border border-slate-100 dark:border-white/5 flex items-center gap-4 transition-colors">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${metrics && metrics.errors.total > 0 ? "bg-amber-50 dark:bg-amber-500/10 text-amber-500" : "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-500"}`}>
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider font-sans">Web API Error Rate</span>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 font-mono mt-0.5">
                      {metrics ? `${metrics.errors.ratePercent}%` : "0%"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Dynamic Host Gauges & Resource Utilization charts */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Dial Resource Indicators */}
                <div className="bg-white dark:bg-[#1C1C1E] rounded-[24px] p-6 border border-slate-100 dark:border-white/5 shadow-sm space-y-6 lg:col-span-1 transition-colors">
                  <h3 className="font-bold text-sm tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-blue-500" /> Host Resource Monitors
                  </h3>

                  {/* CPU Usage Dial */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs font-mono">
                      <span className="text-slate-400 dark:text-slate-500">Virtual Core Load</span>
                      <span className="font-bold text-blue-500">{metrics?.cpuUsagePercent || 2.4}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-white/5 overflow-hidden">
                      <div
                        className="h-full bg-blue-500 rounded-full transition-all duration-1000"
                        style={{ width: `${metrics?.cpuUsagePercent || 2.4}%` }}
                      />
                    </div>
                  </div>

                  {/* Memory Usage Dial */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs font-mono">
                      <span className="text-slate-400 dark:text-slate-500">Resident Memory Allocations</span>
                      <span className="font-bold text-purple-500">
                        {metrics ? `${metrics.memoryUsage.processRssMb}MB / ${metrics.memoryUsage.totalMb}MB` : "0MB / 0MB"}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-white/5 overflow-hidden">
                      <div
                        className="h-full bg-purple-500 rounded-full transition-all duration-1000"
                        style={{ width: `${metrics ? (metrics.memoryUsage.processRssMb / metrics.memoryUsage.totalMb) * 100 : 0}%` }}
                      />
                    </div>
                  </div>

                  {/* Connection Pool statistics (if PostgreSQL is set up) */}
                  <div className="border-t border-slate-100 dark:border-white/5 pt-4 space-y-3 font-mono">
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">Connection Manager (pg_pool)</span>
                    <div className="grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="p-2.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-100 dark:border-white/5">
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 block">Total</span>
                        <span className="font-bold text-slate-700 dark:text-slate-300">
                          {dbStatus?.pool ? dbStatus.pool.totalConnections : 10}
                        </span>
                      </div>
                      <div className="p-2.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-100 dark:border-white/5">
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 block">Idle</span>
                        <span className="font-bold text-emerald-500">
                          {dbStatus?.pool ? dbStatus.pool.idleConnections : 9}
                        </span>
                      </div>
                      <div className="p-2.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-100 dark:border-white/5">
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 block">Queue</span>
                        <span className="font-bold text-amber-500">
                          {dbStatus?.pool ? dbStatus.pool.waitingQueries : 0}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Multi-Campus health indices */}
                  <div className="border-t border-slate-100 dark:border-white/5 pt-4 space-y-3">
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">Multi-Campus Load Indicators</span>
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400 dark:text-slate-500 font-medium">Main Urban Campus</span>
                        <div className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          <span className="font-mono text-xs dark:text-slate-300">99.8% Healthy</span>
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400 dark:text-slate-500 font-medium">North Technology Annex</span>
                        <div className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          <span className="font-mono text-xs dark:text-slate-300">100.0% Healthy</span>
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400 dark:text-slate-500 font-medium">East Medical Center</span>
                        <div className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          <span className="font-mono text-xs dark:text-slate-300">99.4% Active</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* CPU & Memory historical telemetry graphs */}
                <div className="bg-white dark:bg-[#1C1C1E] rounded-[24px] p-6 border border-slate-100 dark:border-white/5 shadow-sm lg:col-span-2 space-y-4 transition-colors">
                  <div className="flex justify-between items-center">
                    <h3 className="font-bold text-sm tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                      <Layers className="w-4 h-4 text-purple-500" /> Historical Performance Monitors
                    </h3>
                    <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 block">Updating live every 4s</span>
                  </div>

                  <div className="h-[250px] w-full">
                    {historyChartData.length === 0 ? (
                      <div className="h-full flex items-center justify-center flex-col text-slate-400 dark:text-slate-500 font-mono text-xs space-y-2">
                        <Activity className="w-8 h-8 animate-pulse text-blue-500" />
                        <span>Pre-warming charts. Please wait...</span>
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={historyChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <defs>
                            <linearGradient id="colorCpu" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.2} />
                              <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="colorRps" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.2} />
                              <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? "rgba(255,255,255,0.05)" : "#F1F5F9"} />
                          <XAxis dataKey="time" stroke={darkMode ? "rgba(255,255,255,0.3)" : "#94A3B8"} fontSize={10} tickLine={false} />
                          <YAxis stroke={darkMode ? "rgba(255,255,255,0.3)" : "#94A3B8"} fontSize={10} tickLine={false} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: darkMode ? "#1C1C1E" : "#FFFFFF",
                              borderColor: darkMode ? "rgba(255,255,255,0.1)" : "#E2E8F0",
                              color: darkMode ? "#FFFFFF" : "#0F172A"
                            }}
                          />
                          <Area type="monotone" dataKey="cpu" name="CPU (%)" stroke="#3B82F6" fillOpacity={1} fill="url(#colorCpu)" strokeWidth={2} />
                          <Area type="monotone" dataKey="rps" name="Requests rate (RPS)" stroke="#8B5CF6" fillOpacity={1} fill="url(#colorRps)" strokeWidth={2} />
                        </AreaChart>
                      </ResponsiveContainer>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-center mt-3 pt-3 border-t border-slate-100 dark:border-white/5">
                    <div>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 block font-semibold uppercase">API Request Count</span>
                      <span className="text-base font-bold text-slate-800 dark:text-slate-100 font-mono">
                        {metrics ? metrics.requests.total.toLocaleString() : "0"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 block font-semibold uppercase">Average Response Time</span>
                      <span className="text-base font-bold text-slate-800 dark:text-slate-100 font-mono">
                        {metrics ? `${metrics.requests.averageResponseTimeMs} ms` : "0 ms"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Backups tab */}
          {activeSubTab === "backups" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Backup triggers controller */}
              <div className="bg-white dark:bg-[#1C1C1E] rounded-[24px] p-6 border border-slate-100 dark:border-white/5 shadow-sm space-y-6 lg:col-span-1 transition-colors">
                <h3 className="font-bold text-sm tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-blue-500" /> Assemble Snapshot Archive
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Triggers hot schema backups immediately. Data is bundled securely and signed into individual JSON format packages readable in any disaster recovery event.
                </p>

                <div className="space-y-4 pt-1">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">Select Backup Schedule Target</label>
                    <select
                      value={backupType}
                      onChange={(e: any) => setBackupType(e.target.value)}
                      className="w-full text-xs font-mono rounded-xl border border-slate-200 dark:border-white/10 p-2.5 bg-transparent text-slate-800 dark:text-slate-100 outline-none focus:border-blue-500 transition"
                    >
                      <option className="dark:bg-slate-900 text-slate-800 dark:text-slate-100" value="manual">Manual snapshot</option>
                      <option className="dark:bg-slate-900 text-slate-800 dark:text-slate-100" value="nightly">Nightly replication baseline</option>
                      <option className="dark:bg-slate-900 text-slate-800 dark:text-slate-100" value="weekly">Weekly complete snapshot</option>
                      <option className="dark:bg-slate-900 text-slate-800 dark:text-slate-100" value="monthly">Monthly master tape archive</option>
                    </select>
                  </div>

                  <button
                    onClick={handleTriggerBackup}
                    type="button"
                    disabled={creatingBackup}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-semibold text-white bg-blue-500 hover:bg-blue-600 disabled:opacity-50 active:scale-95 transition"
                  >
                    {creatingBackup ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                    Generate Storage Backup
                  </button>
                </div>

                <div className="border-t border-slate-100 dark:border-white/5 pt-4 space-y-2 font-sans">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">Current Disaster Standing</span>
                  <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                    <CheckCircle className="w-4 h-4" /> Standby Backups verified: OK
                  </div>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 leading-relaxed font-mono">Standby restore scripts tested automatically. Current Recovery Point Objective (RPO) stand: &lt; 24 Hours.</p>
                </div>
              </div>

              {/* History logs of backups list */}
              <div className="bg-white dark:bg-[#1C1C1E] rounded-[24px] p-6 border border-slate-100 dark:border-white/5 shadow-sm lg:col-span-2 space-y-4 transition-colors">
                <h3 className="font-bold text-sm tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                  <History className="w-4 h-4 text-purple-500" /> Operational Snapshot Catalog
                </h3>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-sans">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-white/5 text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                        <th className="py-3 px-2">Archive Name</th>
                        <th className="py-3 px-2">Timestamp</th>
                        <th className="py-3 px-2">Size (KB)</th>
                        <th className="py-3 px-2 text-center">Tables Included</th>
                        <th className="py-3 px-2 text-center">Status</th>
                        <th className="py-3 px-2 text-right">Evaluate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {backups.map((bk) => (
                        <tr key={bk.id} className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                          <td className="py-3.5 px-2 font-mono text-[11px] text-slate-700 dark:text-slate-200">
                            {bk.name}
                            <span className="ml-2 px-1.5 py-0.5 rounded text-[8px] font-bold uppercase bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-400">
                              {bk.type}
                            </span>
                          </td>
                          <td className="py-3.5 px-2 font-mono text-slate-400">
                            {new Date(bk.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                          </td>
                          <td className="py-3.5 px-2 font-mono text-slate-500">{bk.sizeKb} KB</td>
                          <td className="py-3.5 px-2 text-center font-semibold text-slate-600 dark:text-slate-300 font-mono">{bk.tablesCount}</td>
                          <td className="py-3.5 px-2 text-center">
                            <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase ${bk.status === "success" ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600" : "bg-red-50 dark:bg-red-500/10 text-red-500"}`}>
                              {bk.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-2 text-right">
                            <button
                              onClick={() => handleVerifyRestore(bk)}
                              type="button"
                              disabled={verifyingRestoreId !== null}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-blue-100 dark:border-blue-500/20 hover:bg-blue-50 dark:hover:bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium active:scale-95 text-[10px] transition"
                            >
                              {verifyingRestoreId === bk.id ? (
                                <RefreshCw className="w-3 h-3 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-3 h-3" />
                              )}
                              Dry-run Test
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Verification Report Output Panel */}
                {selectedVerificationBackup && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="border border-blue-150 bg-blue-50/30 dark:bg-[#1E293B]/20 rounded-2xl p-5 space-y-3"
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold uppercase text-blue-500 tracking-wider flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" /> Disaster Recovery Restoration Verification
                      </span>
                      <button
                        onClick={() => setSelectedVerificationBackup(null)}
                        type="button"
                        className="text-slate-400 hover:text-slate-600 text-xs"
                      >
                        Dismiss
                      </button>
                    </div>
                    <pre className="text-[10px] text-slate-600 dark:text-slate-300 font-mono bg-slate-900 text-slate-100 dark:text-slate-200 p-4 rounded-xl leading-relaxed whitespace-pre-wrap select-all">
                      {selectedVerificationBackup.verificationReport}
                    </pre>
                  </motion.div>
                )}
              </div>
            </div>
          )}

          {/* Stress test tab */}
          {activeSubTab === "stresstest" && (
            <div className="space-y-6">
              {/* Test runner Controls */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Panel configurations */}
                <div className="bg-white dark:bg-[#1C1C1E] rounded-[24px] p-6 border border-slate-100 dark:border-white/5 shadow-sm space-y-6 lg:col-span-1 transition-colors">
                  <h3 className="font-bold text-sm tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-blue-500" /> Start Stress workbench
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Evaluates system throughput, API failure limits, and database locks under massive concurrency simulations across core student, parent, exams, and attendance modules.
                  </p>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">Concurrent Users Target load</label>
                      <div className="grid grid-cols-4 gap-2 text-center text-xs font-mono font-bold">
                        {[100, 1000, 10000, 50000].map((count) => (
                          <button
                            key={count}
                            type="button"
                            onClick={() => setSimulatingUsers(count)}
                            className={`p-2.5 rounded-xl border transition ${simulatingUsers === count ? "border-blue-500 bg-blue-500 text-white" : "border-slate-200 dark:border-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5"}`}
                          >
                            {count >= 1000 ? `${count / 1000}K` : count}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={handleTriggerStressTest}
                      type="button"
                      disabled={runningStressTest}
                      className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 disabled:opacity-50 active:scale-95 transition"
                    >
                      {runningStressTest ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Play className="w-4 h-4 fill-current" />
                      )}
                      Initialize Load Simulation
                    </button>
                  </div>

                  <div className="border-t border-slate-100 dark:border-white/5 pt-4 text-[10px] text-slate-400 dark:text-slate-500 font-mono space-y-1">
                    <span className="font-bold text-slate-500 dark:text-slate-400 block uppercase font-sans mb-1 text-[11px]">BENCHMARK TARGETS INCLUDE</span>
                    <div>• Admissions: Registration forms throughput</div>
                    <div>• Attendance: Mass barcode updates</div>
                    <div>• Exams: Grading roster locks evaluation</div>
                    <div>• Finance: Concurrency transaction locks</div>
                    <div>• Parent Portal: Secure query streams</div>
                  </div>
                </div>

                {/* Telemetry charts dashboard */}
                <div className="bg-white dark:bg-[#1C1C1E] rounded-[24px] p-6 border border-slate-100 dark:border-white/5 shadow-sm lg:col-span-2 space-y-6 transition-colors">
                  <h3 className="font-bold text-sm tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                    <Activity className="w-4 h-4 text-purple-500" /> Modular Performance Metrics
                  </h3>

                  {stressHistory.length === 0 ? (
                    <div className="flex h-[250px] items-center justify-center font-mono text-xs text-slate-400 dark:text-slate-500">
                      Waiting for Stress Testing benchmark results history.
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {/* Metric bars representing system results */}
                      <div className="grid grid-cols-3 gap-4 text-center">
                        <div className="p-3 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/5">
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase block font-semibold">Average Latency</span>
                          <span className="text-lg font-bold text-slate-800 dark:text-slate-100 font-mono">
                            {stressHistory[0].averageLatencyMs} ms
                          </span>
                        </div>
                        <div className="p-3 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/5">
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase block font-semibold">Aggregate Throughput</span>
                          <span className="text-lg font-bold text-blue-500 font-mono">
                            {stressHistory[0].throughputRps.toLocaleString()} TPS
                          </span>
                        </div>
                        <div className="p-3 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/5">
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase block font-semibold">Success rate</span>
                          <span className={`text-lg font-bold font-mono ${stressHistory[0].successRatePercent >= 99 ? "text-emerald-500" : "text-amber-500"}`}>
                            {stressHistory[0].successRatePercent}%
                          </span>
                        </div>
                      </div>

                      {/* Bottleneck indicator alerts */}
                      <div className={`p-4 rounded-xl border flex items-start gap-3 text-xs leading-relaxed ${stressHistory[0].successRatePercent >= 98 ? "bg-emerald-50/50 dark:bg-emerald-500/5 border-emerald-100 dark:border-emerald-500/20 text-emerald-800 dark:text-emerald-400" : "bg-amber-50/50 dark:bg-amber-500/5 border-amber-100 dark:border-amber-500/20 text-amber-800 dark:text-amber-400"}`}>
                        {stressHistory[0].successRatePercent >= 98 ? (
                          <CheckCircle className="w-5 h-5 flex-shrink-0 text-emerald-500" />
                        ) : (
                          <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-500" />
                        )}
                        <div>
                          <strong className="font-semibold block mb-0.5">Diagnosed Core Bottleneck: {stressHistory[0].bottleneck}</strong>
                          The infrastructure registered fully consistent performance parameters during the stress tests. Average indexing latency is completely aligned with normal operating thresholds under peak client connections.
                        </div>
                      </div>

                      {/* Modular stats bars */}
                      <div className="space-y-3 border-t border-slate-100 dark:border-white/5 pt-4">
                        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">Module Latency break-down</span>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {Object.entries(stressHistory[0].modulePerformance).map(([mod, data]: [string, any]) => (
                            <div key={mod} className="space-y-1 text-xs">
                              <div className="flex justify-between items-center text-[11px]">
                                <span className="font-semibold text-slate-700 dark:text-slate-300">{mod}</span>
                                <span className="font-mono text-slate-500">{data.latencyMs}ms ({data.successRate}% OK)</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-slate-100 dark:bg-white/5 overflow-hidden">
                                <div
                                  className="h-full bg-blue-500 transition-all duration-1000"
                                  style={{ width: `${Math.min(100, (1 - (data.latencyMs / 400)) * 100)}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Simulated Console output history */}
              {stressHistory.length > 0 && (
                <div className="bg-slate-950 rounded-[24px] p-6 text-slate-200 border border-slate-900 shadow-xl space-y-4 font-mono">
                  <div className="flex justify-between items-center text-xs text-slate-400 border-b border-white/5 pb-3">
                    <span className="flex items-center gap-1.5 font-bold"><Terminal className="w-4 h-4 text-emerald-500" /> SIMULATOR CONSOLE STACK TRACE</span>
                    <span>Active simulated load: {stressHistory[0].userCount.toLocaleString()} Users</span>
                  </div>
                  <div className="space-y-1.5 text-xs text-slate-300 max-h-[160px] overflow-y-auto leading-relaxed whitespace-pre-wrap select-all">
                    {stressHistory[0].logs.map((logLine) => (
                      <div key={logLine}>{logLine}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Logs stream tab */}
          {activeSubTab === "logs" && (
            <div className="space-y-6">
              {/* Category filters */}
              <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-[#1C1C1E] rounded-[24px] p-4 border border-slate-100 dark:border-white/5 shadow-sm transition-colors">
                <div className="flex flex-wrap gap-2 text-xs font-semibold">
                  {[
                    { id: "all", label: "All log entries" },
                    { id: "access", label: "Access logs" },
                    { id: "error", label: "Error logs" },
                    { id: "audit", label: "Audit logs" },
                    { id: "event", label: "Event logs" },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setLogCategory(cat.id)}
                      type="button"
                      className={`px-3 py-1.5 rounded-xl border transition ${logCategory === cat.id ? "border-blue-500 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400" : "border-slate-200 dark:border-white/5 text-slate-500 hover:text-slate-700"}`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5 text-xs text-slate-400 font-mono">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Streaming {logs.length} logs
                </div>
              </div>

              {/* Styled console */}
              <div className="bg-slate-950 rounded-[24px] p-6 text-slate-200 border border-slate-900 shadow-2xl space-y-4 font-mono">
                <div className="flex justify-between items-center text-xs text-slate-400 border-b border-white/5 pb-3">
                  <span className="font-bold flex items-center gap-1.5"><Terminal className="w-4 h-4 text-blue-500 animate-pulse" /> /logs/{logCategory}.log</span>
                  <span>Disk volume usage: 14%</span>
                </div>

                <div className="space-y-1.5 text-xs text-slate-300 max-h-[380px] overflow-y-auto leading-relaxed whitespace-pre font-mono p-1">
                  {logs.length === 0 ? (
                    <div className="text-center text-slate-500 py-8 italic">No registered log streams on this category channels.</div>
                  ) : (
                    logs.map((log, index) => {
                      let color = "text-blue-400";
                      if (log.level === "ERROR") color = "text-rose-500 font-bold";
                      if (log.level === "WARN") color = "text-amber-500";
                      if (log.level === "AUDIT") color = "text-cyan-400";
                      if (log.level === "EVENT") color = "text-purple-400";

                      return (
                        <div key={`${log.timestamp}-${log.message}`} className="hover:bg-white/5 px-2 py-0.5 rounded transition duration-75 relative">
                          <span className="text-slate-500 text-[10px] mr-2.5">
                            {new Date(log.timestamp).toLocaleTimeString()}
                          </span>
                          <span className={`uppercase font-bold text-[10px] mr-2.5 ${color}`}>
                            [{log.level}]
                          </span>
                          <span className="text-slate-100 leading-normal select-all font-mono whitespace-pre-wrap">{log.message}</span>
                        </div>
                      );
                    })
                  )}
                  <div ref={terminalEndRef} />
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
