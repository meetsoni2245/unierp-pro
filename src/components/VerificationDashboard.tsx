import { useState, useEffect } from "react";
import { 
  ShieldCheck, 
  Search, 
  AlertTriangle, 
  RefreshCw, 
  Ban, 
  Trash2, 
  CheckCircle, 
  Cpu, 
  FileText, 
  ExternalLink,
  History,
  Activity,
  User,
  Hash,
  Filter,
  BarChart2,
  Calendar,
  Globe,
  Loader2,
  Lock,
  Menu,
  MoreVertical,
  QrCode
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
import { motion, AnimatePresence } from "motion/react";
import { useToast } from "../context/ToastContext.tsx";

interface VerificationDashboardProps {
  darkMode: boolean;
  user: any;
}

export function VerificationDashboard({ darkMode, user }: VerificationDashboardProps) {
  const toast = useToast();
  
  // Tab control within verification panel: "registry" or "logs" or "statistics"
  const [subTab, setSubTab] = useState<"registry" | "logs" | "analytics">("registry");
  
  // Data States
  const [degrees, setDegrees] = useState<any[]>([]);
  const [transcripts, setTranscripts] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Search & Filters state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  // Interaction Modals States
  const [revocationModal, setRevocationModal] = useState<{
    show: boolean;
    verificationId: string;
    type: "degree" | "transcript";
    reason: string;
  }>({
    show: false,
    verificationId: "",
    type: "degree",
    reason: ""
  });

  const [regenerateModal, setRegenerateModal] = useState<{
    show: boolean;
    verificationId: string;
    type: "degree" | "transcript";
  }>({
    show: false,
    verificationId: "",
    type: "degree"
  });

  // Load Dashboard Data
  const loadDashboardData = async () => {
    setLoading(true);
    try {
      // 1. Fetch registry lists
      const regRes = await fetch("/api/registrar/verifications");
      const regData = await regRes.json();
      if (regRes.ok) {
        setDegrees(regData.degrees || []);
        setTranscripts(regData.transcripts || []);
      }

      // 2. Fetch logs
      const logRes = await fetch("/api/registrar/verifications/logs");
      const logData = await logRes.json();
      if (logRes.ok) {
        setLogs(logData.logs || []);
      }

      // 3. Fetch statistics
      const statsRes = await fetch("/api/registrar/verifications/stats");
      const statsData = await statsRes.json();
      if (statsRes.ok) {
        setStats(statsData.stats || null);
      }
    } catch (err: any) {
      console.error("Failed to load verification registrar board:", err);
      toast.error("Failed to fetch official registries from core node.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  // Handle Revoke Submission
  const handleRevokeAction = async () => {
    if (!revocationModal.reason.trim()) {
      toast.error("Please provide legal justification for credential revocation.");
      return;
    }

    try {
      const response = await fetch("/api/registrar/verifications/revoke", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: revocationModal.type,
          verificationId: revocationModal.verificationId,
          reason: revocationModal.reason.trim()
        })
      });

      const resData = await response.json();
      if (!response.ok) {
        throw new Error(resData.message || "Failed to commit revocation hashes.");
      }

      toast.success(`Revocation committed. Status updated to revoked in digital registers.`);
      setRevocationModal({ show: false, verificationId: "", type: "degree", reason: "" });
      loadDashboardData();
    } catch (err: any) {
      toast.error(err.message || "Error revoking credential record.");
    }
  };

  // Handle Regenerate ID & QR
  const handleRegenerateAction = async () => {
    try {
      const response = await fetch("/api/registrar/verifications/regenerate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: regenerateModal.type,
          verificationId: regenerateModal.verificationId
        })
      });

      const resData = await response.json();
      if (!response.ok) {
        throw new Error(resData.message || "Could not re-sequence registries.");
      }

      toast.success(`Successfully re-sequenced security tokens and generated fresh vectors.`);
      setRegenerateModal({ show: false, verificationId: "", type: "degree" });
      loadDashboardData();
    } catch (err: any) {
      toast.error(err.message || "Error during regeneration action.");
    }
  };

  // Compile combined Registry List for easy listing / searching
  const combinedRegistry = [
    ...degrees.map(d => ({ ...d, itemType: "degree" })),
    ...transcripts.map(t => ({ ...t, itemType: "transcript" }))
  ];

  // Filter & Search Logic
  const filteredRegistry = combinedRegistry.filter(item => {
    // 1. Search Query mapping
    const matchQuery = 
      item.studentName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.rollNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.verificationId?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.certificateNumber && item.certificateNumber.toLowerCase().includes(searchQuery.toLowerCase()));

    // 2. Type Filter mapping
    const matchType = typeFilter === "all" || item.itemType === typeFilter;

    // 3. Status Filter mapping
    const matchStatus = statusFilter === "all" || item.status === statusFilter;

    return matchQuery && matchType && matchStatus;
  });

  // Recharts Pie Colors
  const COLORS = ["#0EA5E9", "#3B82F6", "#F59E0B", "#EF4444", "#10B981"];

  // Activity logs by result compiler for pie charts
  const logAuditSummaryData = stats ? [
    { name: "Verifications Conferred", value: stats.totalDegrees || 0 },
    { name: "Transcripts Sealed", value: stats.totalTranscripts || 0 },
    { name: "Revoked/Holds", value: stats.totalRevoked || 0 },
  ] : [];

  return (
    <div className="space-y-8 flex-1 flex flex-col min-h-0">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-black/[0.05] dark:border-white/10 pb-6 shrink-0">
        <div>
          <span className="text-[10px] font-black tracking-[0.2em] text-sky-500 uppercase">Modular S7 Workspace</span>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">Degree Verification Registry</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-semibold leading-relaxed">
            Manage public verification indices, monitor lookups, audit cryptographic logs, and track compliance metrics.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={loadDashboardData}
            disabled={loading}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-full text-xs font-bold shadow-sm transition-all border border-slate-200/50 dark:border-white/[0.04]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Sync Registries
          </button>
        </div>
      </div>

      {loading && stats === null ? (
        <div className="flex-1 flex flex-col items-center justify-center space-y-4">
          <Loader2 className="w-8 h-8 text-sky-500 animate-spin" />
          <span className="text-xs font-bold text-slate-400 tracking-wider uppercase">Loading security snapshots...</span>
        </div>
      ) : (
        <>
          {/* STATS COUNT CARDS SECTION */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 shrink-0">
            
            <div className="bg-white dark:bg-[#1C1C1E] rounded-[24px] p-6 border border-slate-200/50 dark:border-white/[0.04] shadow-sm flex flex-col justify-between space-y-4">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider">Conferred Degrees</span>
                <div className="p-2 bg-sky-50 dark:bg-sky-950/20 rounded-xl text-sky-500 border border-sky-100 dark:border-sky-900/30">
                  <ShieldCheck className="w-5 h-5" />
                </div>
              </div>
              <div>
                <p className="text-4xl font-extrabold text-slate-900 dark:text-white font-mono tracking-tight">{stats?.totalDegrees || 0}</p>
                <div className="flex items-center mt-1 text-[10px] text-emerald-500 font-bold">
                  <span>100% Secure anchors</span>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-[#1C1C1E] rounded-[24px] p-6 border border-slate-200/50 dark:border-white/[0.04] shadow-sm flex flex-col justify-between space-y-4">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider">Transcript Seals</span>
                <div className="p-2 bg-blue-50 dark:bg-blue-950/20 rounded-xl text-blue-500 border border-blue-100 dark:border-blue-900/30">
                  <FileText className="w-5 h-5" />
                </div>
              </div>
              <div>
                <p className="text-4xl font-extrabold text-slate-900 dark:text-white font-mono tracking-tight">{stats?.totalTranscripts || 0}</p>
                <div className="flex items-center mt-1 text-[10px] text-sky-500 font-bold">
                  <span>Version tracks controlled</span>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-[#1C1C1E] rounded-[24px] p-6 border border-slate-200/50 dark:border-white/[0.04] shadow-sm flex flex-col justify-between space-y-4">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider">Public Lookups</span>
                <div className="p-2 bg-indigo-50 dark:bg-indigo-950/20 rounded-xl text-indigo-500 border border-indigo-100 dark:border-indigo-900/30">
                  <Activity className="w-5 h-5" />
                </div>
              </div>
              <div>
                <p className="text-4xl font-extrabold text-slate-900 dark:text-white font-mono tracking-tight">{stats?.totalLookups || 0}</p>
                <div className="flex items-center mt-1 text-[10px] text-indigo-500 font-bold">
                  <span>Verified requests logged</span>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-[#1C1C1E] rounded-[24px] p-6 border border-slate-200/50 dark:border-white/[0.04] shadow-sm flex flex-col justify-between space-y-4">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider font-extrabold">Query Success Rate</span>
                <div className="p-2 bg-emerald-50 dark:bg-emerald-950/20 rounded-xl text-emerald-500 border border-emerald-100 dark:border-emerald-900/30">
                  <CheckCircle className="w-5 h-5" />
                </div>
              </div>
              <div>
                <p className="text-4xl font-extrabold text-slate-900 dark:text-white font-mono tracking-tight">{stats?.successRate || 100}%</p>
                <div className="flex items-center mt-1 text-[10px] text-red-500 font-bold">
                  <span>{stats?.totalRevoked || 0} active revocations</span>
                </div>
              </div>
            </div>

          </div>

          {/* INNER TAB BUTTONS */}
          <div className="flex border-b border-black/[0.05] dark:border-white/10 shrink-0">
            <button 
              onClick={() => setSubTab("registry")}
              className={`pb-4 px-6 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all border-b-2 ${subTab === "registry" ? "border-slate-800 dark:border-white text-slate-900 dark:text-white font-extrabold" : "border-transparent text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"}`}
            >
              <ShieldCheck className="w-4 h-4" />
              Verifications Registry
            </button>
            <button 
              onClick={() => setSubTab("logs")}
              className={`pb-4 px-6 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all border-b-2 ${subTab === "logs" ? "border-slate-800 dark:border-white text-slate-900 dark:text-white font-extrabold" : "border-transparent text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"}`}
            >
              <History className="w-4 h-4" />
              Access Logs ({logs.length})
            </button>
            <button 
              onClick={() => setSubTab("analytics")}
              className={`pb-4 px-6 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all border-b-2 ${subTab === "analytics" ? "border-slate-800 dark:border-white text-slate-900 dark:text-white font-extrabold" : "border-transparent text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"}`}
            >
              <BarChart2 className="w-4 h-4" />
              Queries Analytics Summary
            </button>
          </div>

          {/* SUB-PANEL SWITCHES */}
          <div className="flex-1 min-h-0 overflow-y-auto">
            
            {/* 1. REGISTRY TABLE CONTAINER */}
            {subTab === "registry" && (
              <div className="space-y-6">
                
                {/* ADVANCED FILTER BAR */}
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white/50 dark:bg-white/[0.01] p-4 rounded-2xl border border-slate-200/50 dark:border-white/[0.04]">
                  <div className="relative flex-1 w-full max-w-md">
                    <input 
                      type="text" 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search Roll, Student Name, Token, or Cert Number..."
                      className="w-full px-5 py-3 pl-11 bg-white dark:bg-neutral-900 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold focus:outline-none focus:border-slate-400"
                    />
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  </div>

                  <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                    <div className="flex items-center gap-2">
                      <Filter className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Type:</span>
                    </div>
                    <select 
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value)}
                      className="px-3 py-2 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 focus:outline-none"
                    >
                      <option value="all">All Records</option>
                      <option value="degree">Degrees Only</option>
                      <option value="transcript">Transcripts Only</option>
                    </select>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Status:</span>
                    </div>
                    <select 
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="px-3 py-2 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 focus:outline-none"
                    >
                      <option value="all">All Statuses</option>
                      <option value="active">Active</option>
                      <option value="revoked">Revoked</option>
                      <option value="superseded">Superseded</option>
                    </select>
                  </div>
                </div>

                {/* TABLE GRID */}
                <div className="bg-white dark:bg-[#1C1C1E] border border-slate-200/50 dark:border-white/[0.04] rounded-3xl overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[900px]">
                      <thead>
                        <tr className="border-b border-slate-100 dark:border-white/[0.04] text-[10px] font-black text-slate-400 uppercase bg-slate-50/50 dark:bg-neutral-900/40">
                          <th className="p-4 font-black">Verified Alumnus/Student</th>
                          <th className="p-4 font-black">Credential Type</th>
                          <th className="p-4 font-black">Index / Cert ID</th>
                          <th className="p-4 font-black">Generated At</th>
                          <th className="p-4 text-center font-black">Lookups</th>
                          <th className="p-4 font-black text-center">Status</th>
                          <th className="p-4 pr-6 text-right font-black">Registry Controls</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04] text-xs">
                        {filteredRegistry.length > 0 ? (
                          filteredRegistry.map((item) => (
                            <tr key={`${item.itemType}-${item.id}`} className="hover:bg-slate-50/50 dark:hover:bg-neutral-900/20 transition-colors">
                              
                              {/* Alumnus details */}
                              <td className="p-4">
                                <div className="flex items-center space-x-3">
                                  <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-extrabold text-[#1d1d1f] dark:text-white text-xs">
                                    {item.studentName?.substring(0, 2).toUpperCase()}
                                  </div>
                                  <div>
                                    <p className="font-bold text-slate-800 dark:text-slate-100">{item.studentName}</p>
                                    <p className="text-[10px] text-slate-400 font-mono">Roll: {item.rollNumber} • {item.departmentCode}</p>
                                  </div>
                                </div>
                              </td>

                              {/* Credential Type */}
                              <td className="p-4">
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold ${item.itemType === "degree" ? "bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400" : "bg-sky-50 dark:bg-sky-950/20 text-sky-600 dark:text-sky-400"}`}>
                                  {item.itemType === "degree" ? "Degree Certificate" : `Transcript (v${item.transcriptVersion}.0)`}
                                </span>
                              </td>

                              {/* Index & Cert Number */}
                              <td className="p-4">
                                <div className="space-y-0.5">
                                  <p className="font-bold font-sans text-slate-800 dark:text-slate-200">
                                    {item.itemType === "degree" ? item.certificateNumber : "Snapshot Sealed Record"}
                                  </p>
                                  <p className="text-[9px] font-mono text-slate-400 dark:text-slate-500 flex items-center gap-1 leading-none">
                                    ID: <span className="truncate max-w-[150px]" title={item.verificationId}>{item.verificationId}</span>
                                  </p>
                                </div>
                              </td>

                              {/* Generation Date */}
                              <td className="p-4 text-slate-500 font-medium">
                                {new Date(item.generatedAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                              </td>

                              {/* Lookups count */}
                              <td className="p-4 text-center font-bold font-mono text-slate-800 dark:text-white">
                                {item.verifiedCount || 0}
                              </td>

                              {/* Status Badge */}
                              <td className="p-4 text-center">
                                <span className={`px-2 py-1 rounded text-[9px] font-black tracking-wider uppercase ${item.status === "active" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400" : item.status === "revoked" ? "bg-red-100 text-red-800 dark:bg-red-950/30 dark:text-red-400" : "bg-amber-100 text-amber-800 dark:bg-amber-950/30 dark:text-amber-400"}`}>
                                  {item.status}
                                </span>
                              </td>

                              {/* Controls */}
                              <td className="p-4 pr-6 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  
                                  {/* View Public Verification page */}
                                  <a 
                                    href={`/verify/${item.itemType}/${item.verificationId}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors"
                                    title="View Public Verification Link"
                                  >
                                    <ExternalLink className="w-4 h-4" />
                                  </a>

                                  {/* Regenerate Action */}
                                  {item.status === "active" && (
                                    <button 
                                      onClick={() => setRegenerateModal({ show: true, verificationId: item.verificationId, type: item.itemType })}
                                      className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/20 rounded-lg text-slate-400 hover:text-blue-500 transition-colors"
                                      title="Regenerate Security Tokens / QR Code"
                                    >
                                      <RefreshCw className="w-4 h-4" />
                                    </button>
                                  )}

                                  {/* Revoke Action */}
                                  {item.status === "active" && (
                                    <button 
                                      onClick={() => setRevocationModal({ show: true, verificationId: item.verificationId, type: item.itemType, reason: "" })}
                                      className="p-1.5 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg text-slate-400 hover:text-red-500 transition-colors"
                                      title="Revoke Credential Authenticity"
                                    >
                                      <Ban className="w-4 h-4" />
                                    </button>
                                  )}

                                </div>
                              </td>

                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={7} className="p-8 text-center text-slate-400 font-semibold font-sans">
                              No matching verifications currently registered in database bounds.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            )}

            {/* 2. ACCESS LOGS AUDIT TRAIL FEED */}
            {subTab === "logs" && (
              <div className="space-y-6">
                
                <div className="flex justify-between items-center bg-white/50 dark:bg-white/[0.01] p-4 rounded-2xl border border-slate-200/50 dark:border-white/[0.04]">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-tight">Security Access Audit Stream</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-none font-medium">Real-time public lookup events captured on digital certificates.</p>
                  </div>
                  <span className="px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-[10px] font-mono text-slate-400 font-bold uppercase">{logs.length} events logged</span>
                </div>

                <div className="bg-white dark:bg-[#1C1C1E] border border-slate-200/50 dark:border-white/[0.04] rounded-3xl overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[800px]">
                      <thead>
                        <tr className="border-b border-slate-100 dark:border-white/[0.04] text-[10px] font-black text-slate-400 uppercase bg-slate-50/50 dark:bg-neutral-900/40">
                          <th className="p-4 font-black">Logged Date / Time</th>
                          <th className="p-4 font-black">Registry Target Key</th>
                          <th className="p-4 font-black">Queried Origin IP</th>
                          <th className="p-4 font-black">Client User Agent</th>
                          <th className="p-4 font-black">Lookup Path</th>
                          <th className="p-4 text-right pr-6 font-black">Access Outcome</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04] text-xs font-medium">
                        {logs.length > 0 ? (
                          logs.map((l) => (
                            <tr key={l.id} className="hover:bg-slate-50/50 dark:hover:bg-neutral-900/20 transition-colors">
                              
                              <td className="p-4 font-mono text-slate-500 font-semibold">
                                {new Date(l.createdAt).toLocaleString()}
                              </td>

                              <td className="p-4">
                                <span className="font-mono text-[11px] font-bold text-slate-800 dark:text-slate-300 break-all">{l.verificationId}</span>
                              </td>

                              <td className="p-4 font-mono text-slate-600 dark:text-slate-400 font-bold flex items-center gap-1">
                                <Globe className="w-3.5 h-3.5 text-slate-400 inline" />
                                {l.ipAddress}
                              </td>

                              <td className="p-4 text-slate-400 font-medium truncate max-w-[200px]" title={l.userAgent}>
                                {l.userAgent}
                              </td>

                              <td className="p-4">
                                <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-[9px] font-black font-sans uppercase text-slate-500 leading-none">
                                  {l.lookupMethod}
                                </span>
                              </td>

                              <td className="p-4 pr-6 text-right">
                                <span className={`px-2 py-1 rounded text-[9px] font-black tracking-wider uppercase ${l.result === "success" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/35 dark:text-emerald-400" : l.result === "failed" ? "bg-red-100 text-red-800 dark:bg-red-950/35 dark:text-red-400" : "bg-amber-100 text-amber-800 dark:bg-amber-950/35 dark:text-amber-400"}`}>
                                  {l.result}
                                </span>
                              </td>

                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={6} className="p-8 text-center text-slate-400 font-sans font-semibold">
                              No lookup history trails found in log registries.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            )}

            {/* 3. CHART ANALYTICS SCREEN */}
            {subTab === "analytics" && (
              <div className="space-y-8">
                
                {/* GRID FOR CHARTS */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  
                  {/* Chart 1: Query volumes */}
                  <div className="bg-white dark:bg-[#1C1C1E] border p-6 rounded-[24px]">
                    <h3 className="text-xs font-black uppercase text-slate-400 tracking-wider mb-6">Aggregate Verification Mintings</h3>
                    <div className="h-64">
                      {logAuditSummaryData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={logAuditSummaryData}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={5}
                              dataKey="value"
                            >
                              {logAuditSummaryData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip contentStyle={{ fontSize: "11px", borderRadius: "10px" }} />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-slate-400">No chart data.</div>
                      )}
                    </div>
                    {/* legend */}
                    <div className="flex flex-wrap justify-center gap-4 mt-2">
                      {logAuditSummaryData.map((item, index) => (
                        <div key={item.name} className="flex items-center space-x-1.5 text-[10px] font-bold text-slate-500">
                          <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                          <span>{item.name}: {item.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Chart 2: Top Lookups Origins */}
                  <div className="bg-white dark:bg-[#1C1C1E] border p-6 rounded-[24px] flex flex-col justify-between">
                    <div>
                      <h3 className="text-xs font-black uppercase text-slate-400 tracking-wider mb-4">Top Query IP Addresses</h3>
                      <p className="text-[10px] text-slate-400 leading-none mb-6">Surveillance of highest request counts mapped to host centers.</p>
                      
                      <div className="space-y-4">
                        {stats?.topLookups && stats.topLookups.length > 0 ? (
                          stats.topLookups.map((item: any, idx: number) => {
                            const ratio = stats.totalLookups > 0 ? Math.round((item.count / stats.totalLookups) * 100) : 0;
                            return (
                              <div key={item.ipAddress} className="space-y-1">
                                <div className="flex justify-between items-center text-[10px] font-bold">
                                  <span className="font-mono text-slate-700 dark:text-slate-300">{idx + 1}. IP {item.ipAddress}</span>
                                  <span className="text-slate-500 font-mono">{item.count} queries ({ratio}%)</span>
                                </div>
                                <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                  <div className="h-full bg-sky-500 rounded-full" style={{ width: `${ratio}%` }} />
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <p className="text-xs text-slate-400 text-center py-10 font-bold">No public logging data registered to form analytics maps.</p>
                        )}
                      </div>
                    </div>

                    <div className="pt-6 border-t border-slate-100 dark:border-white/5 mt-6 flex items-center space-x-2 text-[10px] text-slate-400 font-medium">
                      <Lock className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Security system monitors lookup floods dynamically. Intruder limits configured to 30 requests/minute.</span>
                    </div>
                  </div>

                </div>

              </div>
            )}

          </div>
        </>
      )}

      {/* CONFIRM REVOCATION MODAL */}
      <AnimatePresence>
        {revocationModal.show && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-6"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="bg-white dark:bg-[#1C1C1E] max-w-md w-full p-6 md:p-8 rounded-[32px] border border-slate-200 dark:border-white/[0.04] shadow-2xl space-y-6"
            >
              <div className="text-center space-y-3">
                <div className="w-14 h-14 bg-red-100 dark:bg-red-950/40 rounded-full flex items-center justify-center mx-auto text-red-500">
                  <AlertTriangle className="w-7 h-7" />
                </div>
                <h3 className="text-lg md:text-xl font-black text-slate-900 dark:text-white">RETIRE / REVOKE CREDENTIAL</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-normal font-medium">
                  This administrative action updates the digital certificate status to <strong>Revoked</strong> in the central registers. This cannot be undone automatically.
                </p>
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">REASON FOR CANCELLATION HOLD</label>
                <textarea 
                  rows={3}
                  value={revocationModal.reason}
                  onChange={(e) => setRevocationModal({ ...revocationModal, reason: e.target.value })}
                  placeholder="e.g. Disciplinary Expulsion, Academic Record Discrepancy Error, Administrative Suspension"
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold placeholder-slate-400 focus:outline-none focus:border-red-500 dark:text-white leading-relaxed"
                />
              </div>

              <div className="flex gap-3">
                <button 
                  onClick={() => setRevocationModal({ show: false, verificationId: "", type: "degree", reason: "" })}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-colors"
                >
                  Cancel Hold
                </button>
                <button 
                  onClick={handleRevokeAction}
                  className="flex-1 py-3 bg-red-500 hover:bg-red-600 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-colors"
                >
                  Confirm Revocation
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CONFIRM REGENERATE MODAL */}
      <AnimatePresence>
        {regenerateModal.show && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-6"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="bg-white dark:bg-[#1C1C1E] max-w-md w-full p-6 md:p-8 rounded-[32px] border border-slate-200 dark:border-white/[0.04] shadow-2xl space-y-6"
            >
              <div className="text-center space-y-3">
                <div className="w-14 h-14 bg-blue-100 dark:bg-blue-950/40 rounded-full flex items-center justify-center mx-auto text-blue-500">
                  <RefreshCw className="w-7 h-7" />
                </div>
                <h3 className="text-lg md:text-xl font-black text-slate-900 dark:text-white">REGENERATE SECURITY FOOTPRINTS</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-normal font-medium">
                  This cycles the current verification ID with a newly minted 32-character secure UUID and completely cycles QR code vectors.
                </p>
              </div>

              <p className="text-[11px] text-amber-500 dark:text-amber-400 p-3 bg-amber-50 dark:bg-amber-950/15 rounded-xl border border-amber-200/50 font-semibold leading-relaxed">
                Caution: The old URL / QR Code on printed copies will immediately fail and return 'mismatched registry holds'. The student or clients must use the newly minted barcodes.
              </p>

              <div className="flex gap-3">
                <button 
                  onClick={() => setRegenerateModal({ show: false, verificationId: "", type: "degree" })}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-colors"
                >
                  Close
                </button>
                <button 
                  onClick={handleRegenerateAction}
                  className="flex-1 py-3 bg-blue-500 hover:bg-blue-600 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-colors"
                >
                  Confirm Regeneration
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
