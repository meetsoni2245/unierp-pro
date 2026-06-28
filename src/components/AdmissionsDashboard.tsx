import { useState, useEffect, useCallback } from "react";
import api from "../lib/api.ts";
import { useToast } from "../context/ToastContext.tsx";
import {
  Search, Filter, CheckCircle2, XCircle, GraduationCap,
  User, Phone, Mail, FileText, Check, Loader2, Calendar,
  DollarSign, Copy, ExternalLink, Lock, AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface Application {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  departmentId: number;
  departmentName: string;
  departmentCode: string;
  batchId: number;
  batchName: string;
  status: "submitted" | "reviewing" | "approved" | "rejected" | "fee_pending" | "enrolled";
  paymentStatus: "paid" | "unpaid";
  paymentTxnId?: string;
  amountPaid?: number;
  admissionFee: number;
  reviewNotes?: string;
  rollNumberGenerated?: string;
  createdAt: string;
  verifiedAt?: string;
}

export default function AdmissionsDashboard({ user, darkMode }: { user: any; darkMode: boolean }) {
  const [applicationsList, setApplicationsList] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [reviewNotes, setReviewNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [credentialsGenerated, setCredentialsGenerated] = useState<{
    rollNumber: string;
    email: string;
    pass: string;
    fullName: string;
  } | null>(null);

  const toast = useToast();

  const fetchApplications = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/admin/applications");
      setApplicationsList(res.data);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to load applications list");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const handleReview = async (action: "approve" | "reject") => {
    if (!selectedApp) return;
    setIsSubmitting(true);
    try {
      const res = await api.post(`/api/admin/applications/${selectedApp.id}/review`, {
        action,
        reviewNotes
      });

      if (action === "approve") {
        toast.success(`Applicant ${selectedApp.fullName} successfully admitted!`);
        setCredentialsGenerated({
          rollNumber: res.data.rollNumber,
          email: res.data.credentials.email,
          pass: res.data.credentials.temporaryPassword,
          fullName: selectedApp.fullName
        });
      } else {
        toast.success(`Application rejected.`);
      }

      // Refresh applications list
      fetchApplications();

      // Keep modal details open if approved so we show credentials, else close it
      if (action === "reject") {
        setSelectedApp(null);
        setReviewNotes("");
      } else {
        // Just refresh the active screen status inside modal
        setSelectedApp({
          ...selectedApp,
          status: "enrolled",
          paymentStatus: "paid",
          rollNumberGenerated: res.data.rollNumber,
          reviewNotes: reviewNotes || "Admission approved!"
        });
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Review action failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard!`);
  };

  // Stats Counters
  const totalApps = applicationsList.length;
  const pendingReview = applicationsList.filter(a => a.status === "reviewing" && a.paymentStatus === "paid").length;
  const admittedCount = applicationsList.filter(a => a.status === "enrolled").length;
  const totalRevenue = applicationsList
    .filter(a => a.paymentStatus === "paid")
    .reduce((sum, a) => sum + (a.amountPaid || a.admissionFee), 0);

  // Filters
  const filteredApps = applicationsList.filter(app => {
    const matchesSearch =
      app.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.phone.includes(searchQuery) ||
      (app.rollNumberGenerated && app.rollNumberGenerated.toLowerCase().includes(searchQuery.toLowerCase()));

    if (statusFilter === "all") return matchesSearch;
    if (statusFilter === "pending") return matchesSearch && app.status === "reviewing";
    if (statusFilter === "unpaid") return matchesSearch && app.paymentStatus === "unpaid";
    if (statusFilter === "enrolled") return matchesSearch && app.status === "enrolled";
    if (statusFilter === "rejected") return matchesSearch && app.status === "rejected";
    return matchesSearch;
  });

  return (
    <div className="space-y-8 pb-12" id="ams-module-container">
      {/* Title & Introduction */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white font-sans">
            Admissions Bureau
          </h1>
          <p className="text-sm text-[#86868B] mt-1">
            Real-time IAR student recruitment pipeline, ledger billing, and automated ERP account generation.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 bg-emerald-500/10 px-3 py-1.5 rounded-full">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          IAR SYNCHRONIZATION: ONLINE
        </div>
      </div>

      {/* KPI Stats Panel */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.03] dark:border-white/5 rounded-3xl p-6 shadow-sm">
          <div className="text-[10px] uppercase tracking-wider font-extrabold text-[#86868B] mb-1">Total Applications</div>
          <div className="text-3xl font-bold font-sans tracking-tight text-[#1D1D1F] dark:text-white mt-1">
            {loading ? "..." : totalApps}
          </div>
          <p className="text-[11px] text-[#A1A1A5] mt-2">All-time portal applicant entries</p>
        </div>

        <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.03] dark:border-white/5 rounded-3xl p-6 shadow-sm">
          <div className="text-[10px] uppercase tracking-wider font-extrabold text-blue-500 mb-1">Needs Review</div>
          <div className="text-3xl font-bold font-sans tracking-tight text-[#0071E3] mt-1">
            {loading ? "..." : pendingReview}
          </div>
          <p className="text-[11px] text-[#A1A1A5] mt-2">Paid admission fees awaiting vetting</p>
        </div>

        <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.03] dark:border-white/5 rounded-3xl p-6 shadow-sm">
          <div className="text-[10px] uppercase tracking-wider font-extrabold text-emerald-500 mb-1">Enrolled & Active</div>
          <div className="text-3xl font-bold font-sans tracking-tight text-emerald-500 mt-1">
            {loading ? "..." : admittedCount}
          </div>
          <p className="text-[11px] text-[#A1A1A5] mt-2">Converted student workspace files</p>
        </div>

        <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.03] dark:border-white/5 rounded-3xl p-6 shadow-sm">
          <div className="text-[10px] uppercase tracking-wider font-extrabold text-[#FF9500] mb-1">Admissions Inflow</div>
          <div className="text-3xl font-bold font-sans tracking-tight text-[#1D1D1F] dark:text-white mt-1">
            ${loading ? "0" : totalRevenue.toLocaleString()}
          </div>
          <p className="text-[11px] text-[#A1A1A5] mt-2">Cleared registration portal fees</p>
        </div>
      </div>

      {/* Roster Area */}
      <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.03] dark:border-white/5 rounded-[32px] p-6 shadow-sm space-y-6">

        {/* Search & Action Bar */}
        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-[#86868B]">
              <Search size={18} />
            </span>
            <input
              type="text"
              placeholder="Search by name, email, roll number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-[#F5F5F7] dark:bg-white/5 border-none rounded-2xl outline-none focus:ring-2 focus:ring-[#0071E3] transition-all text-sm text-[#1D1D1F] dark:text-white"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            <span className="text-[#86868B] text-xs font-semibold flex items-center gap-1 shrink-0">
              <Filter size={14} /> Filters:
            </span>
            {[
              { id: "all", label: "All Applicants" },
              { id: "pending", label: "Review Stack" },
              { id: "unpaid", label: "Unpaid" },
              { id: "enrolled", label: "Admitted Students" },
              { id: "rejected", label: "Rejected" },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`text-xs px-3 py-1.5 rounded-full transition-all cursor-pointer whitespace-nowrap font-semibold ${statusFilter === tab.id
                  ? "bg-slate-900 text-white dark:bg-white dark:text-black"
                  : "bg-[#F5F5F7] dark:bg-white/5 text-[#86868B] hover:text-black dark:hover:text-white"
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Data Table */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 space-y-4">
            <Loader2 className="w-8 h-8 animate-spin text-[#0071E3]" />
            <p className="text-xs text-[#86868B]">Loading admissions cohort from database...</p>
          </div>
        ) : filteredApps.length === 0 ? (
          <div className="text-center py-20 bg-[#F5F5F7] dark:bg-white/[0.02] rounded-3xl border border-dashed border-[#D2D2D7]/50 dark:border-white/5">
            <GraduationCap className="mx-auto w-10 h-10 text-neutral-400 mb-3" />
            <h3 className="text-sm font-semibold text-[#1D1D1F] dark:text-white">No Matching Applications Found</h3>
            <p className="text-xs text-[#86868B] max-w-sm mx-auto mt-1">
              There are no applicant files matching the current search pattern or category selectors. Use the login page to submit a new test application.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-6 sm:mx-0">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#F5F5F7] dark:border-white/5 text-[10px] uppercase font-bold text-[#86868B] tracking-wider">
                  <th className="py-4 px-6">ID / Date</th>
                  <th className="py-4 px-4">Applicant & Contact</th>
                  <th className="py-4 px-4">Department & Cohort</th>
                  <th className="py-4 px-4">Fee Payment</th>
                  <th className="py-4 px-4">Review Status</th>
                  <th className="py-4 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F5F7] dark:divide-white/5">
                {filteredApps.map(app => (
                  <tr
                    key={app.id}
                    className="hover:bg-neutral-50 dark:hover:bg-white/[0.01] transition-colors text-xs"
                  >
                    <td className="py-4 px-6">
                      <span className="font-semibold text-neutral-400 block font-mono">#{app.id}</span>
                      <span className="text-[10px] text-[#86868B] block mt-0.5">
                        {new Date(app.createdAt).toLocaleDateString()}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span className="font-bold text-[#1D1D1F] dark:text-white block">{app.fullName}</span>
                      <span className="text-[#86868B] block mt-0.5">{app.email}</span>
                      <span className="text-[10px] text-neutral-400 block font-mono mt-0.5">{app.phone}</span>
                    </td>
                    <td className="py-4 px-4">
                      <span className="font-semibold text-[#1D1D1F] dark:text-white block">{app.departmentName}</span>
                      <span className="text-[10px] bg-blue-500/10 text-blue-600 dark:text-blue-400 px-1.5 py-0.5 rounded font-bold inline-block font-mono mt-1">
                        {app.departmentCode} • {app.batchName}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <div className="space-y-1">
                        {app.paymentStatus === "paid" ? (
                          <>
                            <span className="px-2 py-0.5 font-bold rounded-full bg-green-500/10 text-green-600 dark:text-green-400 text-[10px] inline-block">
                              Cleared (${app.admissionFee})
                            </span>
                            <span className="block text-[8px] text-neutral-400 font-mono" title={app.paymentTxnId}>
                              {app.paymentTxnId ? app.paymentTxnId.substring(0, 15) : ""}
                            </span>
                          </>
                        ) : (
                          <span className="px-2 py-0.5 font-bold rounded-full bg-red-500/10 text-red-600 dark:text-red-400 text-[10px] inline-block">
                            Unpaid Fee (${app.admissionFee})
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex flex-col items-start gap-1">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${app.status === "enrolled" ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400" :
                          app.status === "reviewing" ? "bg-amber-500/10 text-amber-500" :
                            app.status === "rejected" ? "bg-rose-500/10 text-rose-500" :
                              "bg-zinc-100 dark:bg-white/5 text-[#86868B]"
                          }`}>
                          {app.status === "enrolled" ? "Activated & Enrolled" :
                            app.status === "reviewing" ? "Awaiting Screening" :
                              app.status === "rejected" ? "Rejected" : "Draft Staged"}
                        </span>
                        {app.rollNumberGenerated && (
                          <span className="text-[10px] font-bold font-mono text-[#0071E3] bg-[#0071E3]/5 px-2 py-0.5 rounded">
                            Roll: {app.rollNumberGenerated}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <button
                        onClick={() => {
                          setSelectedApp(app);
                          setReviewNotes(app.reviewNotes || "");
                          setCredentialsGenerated(null);
                        }}
                        className="text-xs font-bold text-[#0071E3] hover:text-[#0077ED] bg-[#0071E3]/10 px-3 py-1.5 rounded-full transition-all cursor-pointer inline-flex items-center gap-1 hover:scale-105"
                      >
                        Screen Files
                        <Lock size={12} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Screen Drawer / Review Modal */}
      <AnimatePresence>
        {selectedApp && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-[#1C1C1E] border border-[#D2D2D7]/50 dark:border-white/5 rounded-[32px] w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            >
              {/* Header */}
              <div className="px-6 py-5 border-b border-[#F5F5F7] dark:border-white/5 flex justify-between items-center bg-[#F5F5F7]/40 dark:bg-white/[0.01]">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-black dark:bg-[#0071E3] text-white flex items-center justify-center font-bold">
                    <GraduationCap size={16} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#1D1D1F] dark:text-white">Applicant Dossier Screening</h2>
                    <p className="text-[10px] text-[#86868B]">Application ID #{selectedApp.id}</p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedApp(null)}
                  className="p-1 px-2.5 rounded-full bg-[#F5F5F7] dark:bg-white/5 hover:bg-neutral-200 dark:hover:bg-white/10 text-neutral-500 font-bold text-xs"
                >
                  ✕
                </button>
              </div>

              {/* Scrolling Content */}
              <div className="p-6 overflow-y-auto space-y-6 flex-1">

                {/* Applicant Bio Card */}
                <div className="bg-[#F5F5F7] dark:bg-white/5 border border-black/[0.01] dark:border-white/5 rounded-2xl p-5 grid grid-cols-2 gap-4">
                  <div>
                    <span className="block text-[8px] font-bold text-[#86868B] uppercase tracking-wider mb-0.5">FULL NAME</span>
                    <span className="text-sm font-bold text-[#1D1D1F] dark:text-white flex items-center gap-1.5">
                      <User size={14} className="text-[#86868B]" />
                      {selectedApp.fullName}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[8px] font-bold text-[#86868B] uppercase tracking-wider mb-0.5">TARGET DEPARTMENT</span>
                    <span className="text-sm font-bold text-[#1D1D1F] dark:text-white">
                      {selectedApp.departmentName}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[8px] font-bold text-[#86868B] uppercase tracking-wider mb-0.5">PRIMARY EMAIL</span>
                    <span className="text-xs font-semibold text-[#1D1D1F] dark:text-white flex items-center gap-1.5 mt-0.5">
                      <Mail size={12} className="text-[#86868B]" />
                      {selectedApp.email}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[8px] font-bold text-[#86868B] uppercase tracking-wider mb-0.5">REGISTERED PHONE</span>
                    <span className="text-xs font-mono font-semibold text-[#1D1D1F] dark:text-white flex items-center gap-1.5 mt-0.5">
                      <Phone size={12} className="text-[#86868B]" />
                      {selectedApp.phone}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[8px] font-bold text-[#86868B] uppercase tracking-wider mb-0.5">COHORT BATCH</span>
                    <span className="text-xs font-semibold text-[#0071E3] block mt-0.5">
                      {selectedApp.batchName} ({selectedApp.departmentCode}-STREAM)
                    </span>
                  </div>
                  <div>
                    <span className="block text-[8px] font-bold text-[#86868B] uppercase tracking-wider mb-0.5">ENTRY REGISTRATION FEE</span>
                    <span className={`text-xs font-bold block mt-0.5 ${selectedApp.paymentStatus === 'paid' ? 'text-green-500' : 'text-red-500'}`}>
                      ${selectedApp.admissionFee} Paid ({selectedApp.paymentStatus.toUpperCase()})
                    </span>
                  </div>
                </div>

                {/* Simulated Vetting Scorecard */}
                <div className="border border-black/[0.04] dark:border-white/5 rounded-2xl p-4 space-y-3">
                  <span className="block text-[9px] font-bold text-[#86868B] uppercase tracking-wider">Public Entrance Screening Metrics</span>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="bg-neutral-50 dark:bg-white/[0.02] p-3 rounded-xl border border-black/[0.01]">
                      <span className="block text-[8px] font-bold text-neutral-400 uppercase tracking-widest">HS PERCENTAGE</span>
                      <span className="text-base font-extrabold text-[#1D1D1F] dark:text-white mt-1 block">89.4%</span>
                    </div>
                    <div className="bg-neutral-50 dark:bg-white/[0.02] p-3 rounded-xl border border-black/[0.01]">
                      <span className="block text-[8px] font-bold text-neutral-400 uppercase tracking-widest">IAR MERIT SCORE</span>
                      <span className="text-base font-extrabold text-[#0071E3] mt-1 block">94/100</span>
                    </div>
                    <div className="bg-neutral-50 dark:bg-white/[0.02] p-3 rounded-xl border border-black/[0.01]">
                      <span className="block text-[8px] font-bold text-neutral-400 uppercase tracking-widest">VERIFIED STATE</span>
                      <span className="text-xs font-bold text-green-500 mt-1.5 block">ELIGIBLE</span>
                    </div>
                  </div>
                </div>

                {/* Admission Credentials Generation Success (Render after API Approve success) */}
                {credentialsGenerated && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-5 bg-gradient-to-br from-emerald-500/10 to-indigo-500/5 border border-emerald-500/20 rounded-2xl space-y-4"
                  >
                    <div className="flex items-center gap-2">
                      <div className="p-1 h-fit bg-emerald-500/20 text-emerald-500 rounded-full">
                        <Check size={16} />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Student Admitted & ERP Provisioned!</h4>
                        <p className="text-[10px] text-neutral-400">Database synchronization lines complete. Security temporary token is active.</p>
                      </div>
                    </div>

                    <div className="bg-white/80 dark:bg-black/40 border border-neutral-200/50 dark:border-white/5 rounded-xl p-4 space-y-2.5 text-xs">
                      <div className="flex justify-between items-center border-b border-neutral-100 dark:border-white/5 pb-2">
                        <span className="text-neutral-400 font-medium">ERP Sign In Web URL</span>
                        <span className="font-semibold text-neutral-600 dark:text-neutral-300 font-mono">/ (Landing Portal Login)</span>
                      </div>
                      <div className="flex justify-between items-center border-b border-neutral-100 dark:border-white/5 pb-2">
                        <span className="text-neutral-400 font-medium">Student Roll Number</span>
                        <div className="flex items-center gap-1.5 font-bold font-mono text-[#0071E3]">
                          <span>{credentialsGenerated.rollNumber}</span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(credentialsGenerated.rollNumber, "School roll ID")}
                            className="text-neutral-400 hover:text-black py-0.5 px-1 rounded hover:bg-neutral-100 cursor-pointer"
                          >
                            <Copy size={12} />
                          </button>
                        </div>
                      </div>
                      <div className="flex justify-between items-center border-b border-neutral-100 dark:border-white/5 pb-2">
                        <span className="text-neutral-400 font-medium">Core Enrollment Email</span>
                        <div className="flex items-center gap-1.5 font-bold font-mono">
                          <span>{credentialsGenerated.email}</span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(credentialsGenerated.email, "Student email")}
                            className="text-neutral-400 hover:text-black py-0.5 px-1 rounded hover:bg-neutral-100 cursor-pointer"
                          >
                            <Copy size={12} />
                          </button>
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-neutral-400 font-medium">Temporary Activation Password</span>
                        <div className="flex items-center gap-1.5 font-bold font-mono text-pink-600">
                          <span>{credentialsGenerated.pass}</span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(credentialsGenerated.pass, "Temporaries Password")}
                            className="text-neutral-400 hover:text-black py-0.5 px-1 rounded hover:bg-neutral-100 cursor-pointer"
                          >
                            <Copy size={12} />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="p-3 bg-blue-500/10 text-blue-600 rounded-xl text-[11px] font-medium leading-normal flex gap-2">
                      <AlertCircle size={16} className="shrink-0 text-blue-500 mt-0.5" />
                      <div>
                        <strong>Onboarding Activation Sandbox Rule:</strong> Log out of this administrator dashboard and sign in with the student credentials above. The system will automatically prompt the user for the mandatory password reset and walk them through their Department active curriculum course selection.
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* Review Action Panel */}
                {selectedApp.status === "enrolled" ? (
                  <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 rounded-2xl text-center font-bold text-xs">
                    This candidate is officially matriculated under Roll ID: {selectedApp.rollNumberGenerated}.
                  </div>
                ) : selectedApp.status === "rejected" ? (
                  <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-2xl text-center font-bold text-xs">
                    Application is officially REJECTED.
                  </div>
                ) : selectedApp.paymentStatus === "unpaid" ? (
                  <div className="p-4 bg-amber-500/10 border border-amber-500/20 text-amber-600 rounded-2xl text-center font-bold text-xs flex flex-col gap-1">
                    <span>⚠️ Awaiting Fee Settlement</span>
                    <span className="text-[10px] font-normal text-neutral-400">The applicant has submitted records, but must clear the initial admission entry fee draft invoice before we can process enrollments.</span>
                  </div>
                ) : (
                  <div className="space-y-4 pt-2">
                    <div>
                      <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-2">Screening Remarks & Review Board Notes</label>
                      <textarea
                        value={reviewNotes}
                        onChange={(e) => setReviewNotes(e.target.value)}
                        placeholder="Provide formal audit log review comments... e.g. Scholastic documents authenticated and matched with university criteria."
                        rows={3}
                        className="w-full px-4 py-3 bg-[#F5F5F7] dark:bg-white/5 border border-none rounded-xl focus:ring-2 focus:ring-[#0071E3] outline-none text-xs text-[#1D1D1F] dark:text-white"
                      />
                    </div>

                    <div className="flex gap-3 justify-end">
                      <button
                        onClick={() => handleReview("reject")}
                        disabled={isSubmitting}
                        className="bg-transparent hover:bg-rose-500/10 text-rose-500 py-3 px-5 rounded-xl text-xs font-bold transition-all disabled:opacity-50 cursor-pointer border border-rose-500/20"
                      >
                        {isSubmitting ? "Processing..." : "Reject Candidate"}
                      </button>
                      <button
                        onClick={() => handleReview("approve")}
                        disabled={isSubmitting}
                        className="bg-[#0071E3] hover:bg-[#0077ED] text-white py-3 px-6 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-md active:scale-95 disabled:opacity-50 cursor-pointer"
                      >
                        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 size={14} />}
                        Approve & Auto-Matriculate
                      </button>
                    </div>
                  </div>
                )}

              </div>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-[#F5F5F7] dark:border-white/5 bg-[#F5F5F7]/30 dark:bg-white/[0.01] flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedApp(null)}
                  className="bg-black text-white dark:bg-white dark:text-black hover:opacity-90 font-bold text-xs px-4 py-2 rounded-xl cursor-pointer"
                >
                  Close Dossier
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
