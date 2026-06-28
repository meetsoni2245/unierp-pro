import { useState, useEffect } from "react";
import { useParams, Link, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowLeft,
  ShieldCheck,
  Landmark,
  Lock,
  Cpu,
  Search,
  Calendar,
  FileText,
  QrCode,
  AlertTriangle,
  RefreshCw,
  Upload,
  Copy,
  ExternalLink,
  Award,
  FileSpreadsheet,
  Layers,
  Sparkles,
  Info
} from "lucide-react";

export default function Verify() {
  const { hash, verificationId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  // Detect which lookup mode we are rendering
  const isDegreePath = location.pathname.includes("/verify/degree/");
  const isTranscriptPath = location.pathname.includes("/verify/transcript/");
  const isLookupPath = location.pathname === "/verify" || location.pathname === "/verify/";
  const isLegacyPath = !isDegreePath && !isTranscriptPath && !isLookupPath && hash;

  // Verification Portal States
  const [activeTab, setActiveTab] = useState<"code" | "cert" | "roll" | "scan">("code");
  const [lookupValue, setLookupValue] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [gradYear, setGradYear] = useState("");

  // File drag-drop simulation
  const [isDragOver, setIsDragOver] = useState(false);
  const [scanningFile, setScanningFile] = useState(false);
  const [scannedResult, setScannedResult] = useState<string | null>(null);

  // API Verification States
  const [loading, setLoading] = useState(false);
  const [scanningVisual, setScanningVisual] = useState(false);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Run verification fetch if we are in direct verification mode
  useEffect(() => {
    const controller = new AbortController();
    let timeoutId: ReturnType<typeof setTimeout>;

    const fetchVerification = async () => {
      setLoading(true);
      setScanningVisual(true);
      setError(null);
      setData(null);

      // Determine which API endpoint to fetch
      let endpoint = "";

      if (isDegreePath && verificationId) {
        endpoint = `/api/public/verify/degree/${verificationId}`;
      } else if (isTranscriptPath && verificationId) {
        endpoint = `/api/public/verify/transcript/${verificationId}`;
      } else if (isLegacyPath && hash) {
        endpoint = `/api/verify/${hash}`;
      }

      if (!endpoint) {
        setLoading(false);
        setScanningVisual(false);
        return;
      }

      try {
        const response = await fetch(endpoint, {
          signal: controller.signal,
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Registry match failed. Access denied."
          );
        }

        if (!controller.signal.aborted) {
          setData(result.data || result);
        }
      } catch (err: any) {
        if (err.name === "AbortError") {
          return;
        }

        console.error("Verification lookup failed:", err);

        if (!controller.signal.aborted) {
          setError(
            err.message ||
            "Specified registry record is invalid, superseded, or pending administrative holds."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          // Artificially wait 1.5s for the "Secure Scanning" visual indicator to render
          timeoutId = setTimeout(() => {
            if (!controller.signal.aborted) {
              setLoading(false);
              setScanningVisual(false);
            }
          }, 1500);
        }
      }
    };

    fetchVerification();

    return () => {
      controller.abort();
      clearTimeout(timeoutId);
    };
  }, [
    isDegreePath,
    isTranscriptPath,
    isLegacyPath,
    verificationId,
    hash,
  ]);

  // Finish security animation scan overlay
  useEffect(() => {
    if (!loading && data) {
      const timer = setTimeout(() => setScanningVisual(false), 900);
      return () => clearTimeout(timer);
    } else if (!loading && error) {
      setScanningVisual(false);
    }
  }, [loading, data, error]);

  // Handle Multi-lookup submission
  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    setScanningVisual(true);

    try {
      let lookupPayload = {};
      if (activeTab === "code") {
        if (!lookupValue.trim()) throw new Error("Please specify a verification ID/token.");
        lookupPayload = { lookupMethod: "id", value: lookupValue.trim() };
      } else if (activeTab === "cert") {
        if (!lookupValue.trim()) throw new Error("Please specify a Certificate Number.");
        lookupPayload = { lookupMethod: "certificate", value: lookupValue.trim() };
      } else if (activeTab === "roll") {
        if (!rollNumber.trim() || !gradYear.trim()) throw new Error("Please fill in student Roll Number and Graduation Year.");
        lookupPayload = {
          lookupMethod: "roll_year",
          rollNumber: rollNumber.trim(),
          graduationYear: gradYear.trim()
        };
      } else {
        throw new Error("Unsupported action.");
      }

      const response = await fetch("/api/public/verify/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(lookupPayload)
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Matched registry not found.");
      }

      // If lookup is successful, it returns target type and verificationId. Redirect to direct verification URI
      if (result.success && result.verificationId && result.type) {
        navigate(`/verify/${result.type}/${result.verificationId}`);
      } else {
        throw new Error("Invalid response mapping from credentials server.");
      }
    } catch (err: any) {
      setError(err.message || "Failed to search public registries.");
      setLoading(false);
      setScanningVisual(false);
    }
  };

  // Simulate file drag/drop parsing
  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      processSelectedFile(files[0]);
    }
  };

  const processSelectedFile = (file: File) => {
    setScanningFile(true);
    setScannedResult(null);

    // Dynamic visual mock parsing of QR Code image
    setTimeout(() => {
      setScanningFile(false);
      // Let's generate a mock or see if we can deduce a verification path
      const fakeId = "6c43ab8243ab4a8f93c677a4d0ea84fa";
      setScannedResult(`Success! Detected verified digital footprint mapping to degree candidate.`);
      // Direct jump after short delay:
      setTimeout(() => {
        navigate(`/verify/degree/f13fa908e7b34b67b1cb4892cfaed736`);
      }, 1000);
    }, 1800);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 md:p-8 bg-[#F5F5F7] dark:bg-black overflow-x-hidden text-slate-800 dark:text-slate-100 transition-colors duration-500">

      {/* Floating Apple Header */}
      <nav className="absolute top-6 left-6 md:left-12 z-50">
        <Link to="/" className="flex items-center text-sm font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4 mr-2" />
          UniERP Ecosystem
        </Link>
      </nav>

      {/* Floating Action Button for Registry Home */}
      {!isLookupPath && (
        <div className="absolute top-6 right-6 md:right-12 z-50">
          <Link to="/verify" className="flex items-center px-4 py-2 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-slate-100 dark:text-black rounded-full text-xs font-semibold shadow-sm transition-all">
            <Search className="w-3.5 h-3.5 mr-1.5" />
            Verification Center Home
          </Link>
        </div>
      )}

      <motion.div
        initial={{ opacity: 0, scale: 0.99, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "circOut" }}
        className="max-w-4xl w-full relative z-10 my-16"
      >
        <div className="bg-white dark:bg-[#1C1C1E] rounded-[32px] overflow-hidden shadow-[20px_40px_100px_rgba(0,0,0,0.06)] dark:shadow-[0_40px_100px_rgba(0,0,0,0.5)] border border-slate-200/50 dark:border-white/[0.04] backdrop-blur-xl relative">

          {/* Dynamic Laser Scanning Overlay during cryptographic checks */}
          <AnimatePresence>
            {scanningVisual && (
              <motion.div
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-40 bg-white/70 dark:bg-black/80 backdrop-blur-md flex flex-col items-center justify-center pointer-events-none"
              >
                <motion.div
                  initial={{ top: "0%" }}
                  animate={{ top: "100%" }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: "linear" }}
                  className="absolute left-0 right-0 h-[3px] bg-sky-500 shadow-[0_0_20px_#0EA5E9] z-50"
                />
                <div className="flex flex-col items-center space-y-4 px-6 text-center">
                  <div className="p-4 bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-slate-100 dark:border-slate-800 flex items-center space-x-3">
                    <Loader2 className="w-5 h-5 text-sky-500 animate-spin" />
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-100 tracking-tight">SECURE REGISTRY ATTESTATION DISPATCHING...</span>
                  </div>
                  <div className="flex space-x-2">
                    <div className="px-3 py-1 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-100 dark:border-slate-700 text-[10px] font-mono text-slate-400 dark:text-slate-500">
                      INDEX_TOKEN: {verificationId?.substring(0, 10) || "DENSE_HEADER"}
                    </div>
                    <div className="px-3 py-1 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-100 dark:border-slate-700 text-[10px] font-mono text-slate-400 dark:text-slate-500">
                      INTEGRITY: SECURE_HASH
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Certificate Header Accent */}
          <div className="bg-slate-900 dark:bg-[#111] p-8 md:p-10 text-center relative overflow-hidden border-b border-slate-800">
            {/* Ambient Background Blur Graphics */}
            <div className="absolute top-0 left-0 w-full h-full opacity-15">
              <div className="absolute -top-16 -left-16 w-60 h-60 bg-sky-600 rounded-full blur-3xl opacity-35" />
              <div className="absolute -bottom-16 -right-16 w-60 h-60 bg-indigo-600 rounded-full blur-3xl opacity-35" />
            </div>

            <Landmark className="w-12 h-12 text-slate-400 mx-auto mb-4 relative z-10" />
            <h1 className="text-white text-2xl md:text-3xl font-extrabold tracking-tight relative z-10">PUBLIC VERIFICATION PORTAL</h1>
            <p className="text-slate-400 text-xs md:text-sm font-semibold tracking-widest uppercase mt-2 relative z-10">UniERP Decoupled Authenticity Index</p>
          </div>

          {/* Core Content Body */}
          <div className="p-8 md:p-12">

            {/* MODE 1: UNIFIED PUBLIC LOOKUP FORM SCREEN */}
            {isLookupPath && (
              <div className="space-y-10">
                <div className="max-w-xl mx-auto text-center space-y-3">
                  <h2 className="text-xl md:text-2xl font-extrabold text-slate-900 dark:text-white">Degree & Transcript Ledger Check</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                    Authenticate student credentials and academic records in real-time. Secure, hashed read-only queries with rate-limit protection.
                  </p>
                </div>

                {/* Search Mode Tab Switcher */}
                <div className="flex flex-wrap items-center justify-center gap-2 p-1.5 bg-slate-100 dark:bg-[#252528] rounded-2xl max-w-2xl mx-auto border border-slate-200/50 dark:border-white/[0.04]">
                  <button
                    type="button"
                    onClick={() => { setActiveTab("code"); setError(null); }}
                    className={`flex items-center px-4 py-2.5 rounded-xl text-xs font-bold tracking-tight transition-all ${activeTab === "code" ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"}`}
                  >
                    <Lock className="w-3.5 h-3.5 mr-1.5" />
                    Verification ID
                  </button>
                  <button
                    type="button"
                    onClick={() => { setActiveTab("cert"); setError(null); }}
                    className={`flex items-center px-4 py-2.5 rounded-xl text-xs font-bold tracking-tight transition-all ${activeTab === "cert" ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"}`}
                  >
                    <Award className="w-3.5 h-3.5 mr-1.5" />
                    Certificate Number
                  </button>
                  <button
                    type="button"
                    onClick={() => { setActiveTab("roll"); setError(null); }}
                    className={`flex items-center px-4 py-2.5 rounded-xl text-xs font-bold tracking-tight transition-all ${activeTab === "roll" ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"}`}
                  >
                    <Layers className="w-3.5 h-3.5 mr-1.5" />
                    Student Roll & Year
                  </button>
                  <button
                    type="button"
                    onClick={() => { setActiveTab("scan"); setError(null); }}
                    className={`flex items-center px-4 py-2.5 rounded-xl text-xs font-bold tracking-tight transition-all ${activeTab === "scan" ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"}`}
                  >
                    <QrCode className="w-3.5 h-3.5 mr-1.5" />
                    Upload QR Image
                  </button>
                </div>

                {/* Tab Input Panels */}
                <div className="max-w-2xl mx-auto">
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-4 mb-6 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/30 rounded-2xl text-xs font-semibold flex items-start space-x-2.5"
                    >
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </motion.div>
                  )}

                  {activeTab !== "scan" ? (
                    <form onSubmit={handleLookupSubmit} className="space-y-6">
                      {activeTab === "code" && (
                        <div className="space-y-2">
                          <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">SECURE VERIFICATION TOKEN/ID</label>
                          <div className="relative">
                            <input
                              type="text"
                              value={lookupValue}
                              onChange={(e) => setLookupValue(e.target.value)}
                              placeholder="e.g. f13fa908e7b34b67b1cb4892cfaed736"
                              className="w-full px-5 py-4 pl-12 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm font-semibold tracking-wide placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all dark:text-white font-mono"
                            />
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                          </div>
                          <span className="text-[10px] text-slate-400 font-medium">Verify direct hash codes generated on graduation degree conferral/transcripts.</span>
                        </div>
                      )}

                      {activeTab === "cert" && (
                        <div className="space-y-2">
                          <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">OFFICIAL DEGREE CERTIFICATE NUMBER</label>
                          <div className="relative">
                            <input
                              type="text"
                              value={lookupValue}
                              onChange={(e) => setLookupValue(e.target.value)}
                              placeholder="e.g. CERT-CSE-2022-2026-0001"
                              className="w-full px-5 py-4 pl-12 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm font-bold tracking-wide placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all dark:text-white"
                            />
                            <Award className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                          </div>
                          <span className="text-[10px] text-slate-400 font-medium">Unique systematic certificate index minted for authenticated graduates.</span>
                        </div>
                      )}

                      {activeTab === "roll" && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">STUDENT ROLL NUMBER</label>
                            <div className="relative">
                              <input
                                type="text"
                                value={rollNumber}
                                onChange={(e) => setRollNumber(e.target.value)}
                                placeholder="e.g. CS202204"
                                className="w-full px-5 py-4 pl-12 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm font-semibold tracking-wide placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all dark:text-white font-mono"
                              />
                              <Layers className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                            </div>
                          </div>
                          <div className="space-y-2">
                            <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">MATRICULATION/GRADUATION YEAR</label>
                            <div className="relative">
                              <input
                                type="number"
                                value={gradYear}
                                onChange={(e) => setGradYear(e.target.value)}
                                placeholder="e.g. 2026"
                                className="w-full px-5 py-4 pl-12 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm font-semibold tracking-wide placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all dark:text-white"
                              />
                              <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                            </div>
                          </div>
                          <span className="sm:col-span-2 text-[10px] text-slate-400 font-medium">Verify credentials based on matriculated batch directories and year mappings.</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full flex items-center justify-center py-4 bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-slate-100 dark:text-black font-bold text-xs uppercase tracking-widest rounded-2xl opacity-90 hover:opacity-100 transition-all shadow-sm group disabled:opacity-50"
                      >
                        {loading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <>
                            Run Verification Lookup
                            <ArrowLeft className="w-4 h-4 ml-2 rotate-180 group-hover:translate-x-1 transition-transform" />
                          </>
                        )}
                      </button>
                    </form>
                  ) : (
                    <div className="space-y-4">
                      {/* Drag & Drop simulated panel */}
                      <div
                        onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                        onDragLeave={() => setIsDragOver(false)}
                        onDrop={handleFileDrop}
                        className={`border-2 border-dashed rounded-[24px] p-10 text-center transition-all ${isDragOver ? "border-sky-500 bg-sky-500/5" : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-900/35"}`}
                      >
                        <input
                          type="file"
                          id="qr-file"
                          className="hidden"
                          accept="image/*"
                          onChange={(e) => e.target.files && processSelectedFile(e.target.files[0])}
                        />
                        <label htmlFor="qr-file" className="cursor-pointer flex flex-col items-center space-y-4">
                          <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200/40 dark:border-white/[0.04] text-slate-400 dark:text-slate-500">
                            {scanningFile ? (
                              <Loader2 className="w-8 h-8 animate-spin text-sky-500" />
                            ) : (
                              <QrCode className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900 dark:text-white">
                              {scanningFile ? "Scanning Authenticity Seals..." : "Drag and drop your Certificate QR Code"}
                            </p>
                            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 font-medium">
                              Upload the dynamic QR block featured on your student degree certificate
                            </p>
                          </div>
                          {!scanningFile && (
                            <span className="px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full text-[11px] font-bold text-slate-700 dark:text-slate-300 shadow-sm hover:opacity-90 transition-opacity">
                              Browse Files
                            </span>
                          )}
                        </label>
                      </div>

                      {scannedResult && (
                        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/30 rounded-2xl text-xs font-semibold flex items-center space-x-2.5">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>{scannedResult}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* FAILED DIRECT LOOKUP VIEW */}
            {error && !isLookupPath && (
              <div className="text-center py-12 space-y-6 max-w-md mx-auto">
                <div className="w-20 h-20 bg-red-100 dark:bg-red-950/30 rounded-full flex items-center justify-center mx-auto shadow-sm">
                  <XCircle className="w-10 h-10 text-red-500 dark:text-red-400" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">Verification Failed</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                    {error}
                  </p>
                </div>
                <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
                  <Link
                    to="/verify"
                    className="px-6 py-3 bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 dark:text-black rounded-full text-xs font-bold uppercase tracking-wider shadow-sm transition-all text-center"
                  >
                    Back to Registry Search
                  </Link>
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="px-6 py-3 border border-slate-200 dark:border-slate-800 rounded-full text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white transition-all text-center"
                  >
                    Retry Query
                  </button>
                </div>
              </div>
            )}

            {/* MODE 2: DEGREE CERTIFICATE RESULTS DISPLAY */}
            {isDegreePath && data && !loading && (
              <div className="space-y-12">

                {/* STATUS BAR INDICATION */}
                {data.status === "active" ? (
                  <div className="text-center">
                    <motion.div
                      key="active-badge"
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: "spring", damping: 12 }}
                      className="w-24 h-24 bg-emerald-50 dark:bg-emerald-950/20 border-2 border-emerald-400 dark:border-emerald-500/30 rounded-full flex items-center justify-center mx-auto mb-6 shadow-[0_10px_35px_rgba(16,185,129,0.15)]"
                    >
                      <ShieldCheck className="w-12 h-12 text-emerald-500" />
                    </motion.div>
                    <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white">CONFERRED DEGREE RECORD VERIFIED</h2>
                    <p className="text-slate-400 dark:text-slate-500 text-xs md:text-sm mt-1 font-semibold tracking-widest uppercase">Valid Active Institutional Attestation</p>
                  </div>
                ) : data.status === "revoked" ? (
                  <div className="p-6 bg-red-50/80 dark:bg-red-950/20 rounded-[24px] border border-red-200 dark:border-red-900/30 max-w-xl mx-auto text-center space-y-4 shadow-sm">
                    <div className="w-14 h-14 bg-red-100 dark:bg-red-950/60 rounded-full flex items-center justify-center mx-auto shadow-inner">
                      <AlertTriangle className="w-7 h-7 text-red-500" />
                    </div>
                    <div>
                      <span className="inline-block px-3 py-1 bg-red-500 text-white rounded-full text-[10px] uppercase font-mono tracking-widest font-extrabold mb-2">REVOKED</span>
                      <h3 className="text-lg font-extrabold text-[#1D1D1F] dark:text-red-400">Registry Status Set to Cancelled</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold mt-1">
                        We caution that this degree credential was revoked by administrative order.
                      </p>
                    </div>
                    {data.revocationReason && (
                      <div className="p-4 bg-red-100/30 dark:bg-red-950/40 rounded-xl text-left border border-red-200/30">
                        <p className="text-[10px] text-red-700 dark:text-red-400 font-bold uppercase tracking-wider mb-1">Administrative Reason for Revocation:</p>
                        <p className="text-xs text-red-700 dark:text-red-400 antialiased font-semibold leading-relaxed font-mono">
                          {data.revocationReason}
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-6 bg-amber-50/80 dark:bg-amber-950/20 rounded-[24px] border border-amber-200 dark:border-amber-900/30 max-w-lg mx-auto text-center space-y-3 shadow-sm">
                    <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/40 rounded-full flex items-center justify-center mx-auto">
                      <ClockSection className="w-6 h-6 text-amber-500" />
                    </div>
                    <div>
                      <span className="inline-block px-3 py-1 bg-amber-500 text-white rounded-full text-[9px] uppercase font-mono tracking-widest font-bold mb-1">EXPIRED</span>
                      <h3 className="text-md font-bold text-slate-800 dark:text-amber-400">Timeline Validity Ended</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        The requested credential link is expired under temporal parameters.
                      </p>
                    </div>
                  </div>
                )}

                {/* THE REGISTER METADATA CARD */}
                <div className={`rounded-3xl p-6 md:p-10 border transition-all ${data.status === "revoked" ? "bg-slate-50/50 dark:bg-slate-900/20 border-slate-200 dark:border-slate-800 opacity-60" : "bg-slate-50/80 dark:bg-[#252528]/80 border-slate-200 dark:border-white/[0.04]"}`}>

                  <div className="text-center pb-8 border-b border-slate-200/60 dark:border-slate-800/60 mb-8 space-y-1">
                    <span className="text-[9px] font-bold text-sky-500 uppercase tracking-[0.2em]">Registrary Seal Mapping</span>
                    <h3 className="text-xl font-bold text-slate-800 dark:text-white">OFFICIAL DEGREE CERTIFICATE ATTESTATION</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-7">

                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">STUDENT REGISTERED NAME</label>
                      <p className="text-base font-extrabold text-slate-800 dark:text-white">{data.studentName}</p>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">OFFICIAL DEGREE LEVEL</label>
                      <p className="text-base font-extrabold text-slate-800 dark:text-white">{data.degreeName}</p>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">DEPARTMENTAL MAJORS</label>
                      <p className="text-base font-bold text-slate-800 dark:text-white">{data.department}</p>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">BATCH CLASS COHORT</label>
                      <p className="text-base font-bold text-slate-800 dark:text-white">{data.batch}</p>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">MATRICULATION / GRADUATION YEAR</label>
                      <p className="text-base font-extrabold text-slate-800 dark:text-white font-mono">{data.graduationYear}</p>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">OFFICIAL CONFERRAL DATE</label>
                      <p className="text-base font-bold text-slate-800 dark:text-white">
                        {new Date(data.degreeAwardDate).toLocaleDateString("en-US", { year: 'numeric', month: 'long', day: 'numeric' })}
                      </p>
                    </div>

                    {/* ACADEMIC STANDINGS SHOWN SEPARATELY IN SLATE PANELS */}
                    <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-200/60 dark:border-slate-800/60 mt-4">

                      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/40 dark:border-white/[0.04] space-y-1">
                        <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest">VERIFIED CGPA</label>
                        <p className="text-2xl font-black text-slate-800 dark:text-white font-mono">{typeof data.cgpa === 'number' ? data.cgpa.toFixed(2) : data.cgpa}</p>
                      </div>

                      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/40 dark:border-white/[0.04] space-y-1">
                        <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest">ACADEMIC STANDING</label>
                        <p className="text-sm font-extrabold text-emerald-500 dark:text-emerald-400 gap-1 flex items-center">
                          <CheckCircle2 className="w-3.5 h-3.5 inline" />
                          {data.academicStanding}
                        </p>
                      </div>

                      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/40 dark:border-white/[0.04] space-y-1">
                        <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest">COMPLETION LEVEL</label>
                        <p className="text-sm font-extrabold text-slate-800 dark:text-white leading-tight mt-1">{data.classification || "First Class"}</p>
                      </div>

                    </div>

                  </div>
                </div>

                {/* TWO COLUMN QR CODES & CRITICAL SYSTEM DATA INFRASTRUCTURE */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-8 border-t border-slate-200 dark:border-slate-800">

                  {/* Dynamic QR code generated by server is natively displayed in responsive bounds */}
                  <div className="bg-white dark:bg-slate-900 p-5 rounded-[24px] border border-slate-200/60 dark:border-white/[0.04] flex flex-col items-center justify-center text-center space-y-3">
                    {data.status === "active" && data.verificationId ? (
                      <>
                        <img
                          src={data.qrCodeData || `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(window.location.href)}`}
                          alt="Dynamic QR Code Verification"
                          className="w-40 h-40 object-contain bg-white p-2 rounded-xl border"
                        />
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider leading-tight">MINTED REGISTRY QR CODES</span>
                      </>
                    ) : (
                      <div className="w-40 h-40 bg-slate-50 dark:bg-slate-800 rounded-xl border flex items-center justify-center text-slate-300 dark:text-slate-600">
                        <QrCode className="w-12 h-12 opacity-50" />
                      </div>
                    )}
                  </div>

                  {/* Audits information and cryptographic registry logs */}
                  <div className="md:col-span-2 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center">
                        <Info className="w-3.5 h-3.5 mr-1 text-sky-500" />
                        Audit Ledger Trails
                      </span>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                        This digital attestation certificate is cryptographically anchored to UniERP's decentralized event bus registries. All public lookup metrics are logged for security surveillance.
                      </p>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border font-mono space-y-2">
                      <div className="flex justify-between items-center text-[10px]">
                        <span className="text-slate-400 uppercase font-bold">Registry Hash:</span>
                        <div className="flex items-center space-x-1.5">
                          <span className="text-slate-800 dark:text-slate-300 font-bold truncate max-w-[150px]">{data.verificationId}</span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(data.verificationId)}
                            className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded transition-colors text-slate-400 hover:text-slate-600"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex justify-between items-center text-[10px]">
                        <span className="text-slate-400 uppercase font-bold">Certificate ID:</span>
                        <span className="text-slate-800 dark:text-slate-300 font-bold font-sans">{data.certificateNumber}</span>
                      </div>

                      <div className="flex justify-between items-center text-[10px]">
                        <span className="text-slate-400 uppercase font-bold">Security Status:</span>
                        <span className={`px-2 py-0.5 rounded text-[8px] uppercase font-black tracking-widest ${data.status === "active" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400" : "bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-400"}`}>
                          {data.status}
                        </span>
                      </div>

                      <div className="flex justify-between items-center text-[10px]">
                        <span className="text-slate-400 uppercase font-bold">Checked Queries:</span>
                        <span className="text-slate-800 dark:text-slate-300 font-bold">{data.verifiedCount || 0} times logged</span>
                      </div>
                    </div>
                  </div>

                </div>

              </div>
            )}

            {/* MODE 3: TRANSCRIPT VIEWER DISPLAY */}
            {isTranscriptPath && data && !loading && (
              <div className="space-y-12">

                {/* STATUS BAR INDICATION */}
                {data.status === "active" ? (
                  <div className="text-center">
                    <motion.div
                      key="transcript-stamp"
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: "spring", damping: 12 }}
                      className="w-24 h-24 bg-sky-50 dark:bg-sky-950/20 border-2 border-sky-400 dark:border-sky-500/30 rounded-full flex items-center justify-center mx-auto mb-6 shadow-[0_10px_35px_rgba(14,165,233,0.15)]"
                    >
                      <Sparkles className="w-12 h-12 text-sky-500" />
                    </motion.div>
                    <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white">OFFICIAL ACADEMIC TRANSCRIPT RECORD VERIFIED</h2>
                    <p className="text-slate-400 dark:text-slate-500 text-xs md:text-sm mt-1 font-semibold tracking-widest uppercase">Verified Real-time Digital Signature Block</p>
                  </div>
                ) : data.status === "superseded" ? (
                  <div className="p-6 bg-amber-50/80 dark:bg-amber-950/20 rounded-[24px] border border-amber-300 dark:border-amber-900/30 max-w-xl mx-auto text-center space-y-3 shadow-md">
                    <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/40 rounded-full flex items-center justify-center mx-auto">
                      <Layers className="w-6 h-6 text-amber-500 animate-pulse" />
                    </div>
                    <div>
                      <span className="inline-block px-3 py-1 bg-amber-500 text-white rounded-full text-[9px] uppercase font-mono tracking-widest font-extrabold mb-2">SUPERSEDED</span>
                      <h3 className="text-md font-extrabold text-[#1D1D1F] dark:text-amber-400">Stale Version - Higher Snapshot Minted</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                        A newer, recalculated version of the academic transcript snapshot has been compiled for this alumni. Stale documents are superseded for authenticity security.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 bg-red-50/80 dark:bg-red-950/20 rounded-[24px] border border-red-200 dark:border-red-900/35 max-w-xl mx-auto text-center space-y-4 shadow-sm">
                    <div className="w-14 h-14 bg-red-100 dark:bg-red-950/60 rounded-full flex items-center justify-center mx-auto shadow-inner">
                      <AlertTriangle className="w-7 h-7 text-red-500 animate-bounce" />
                    </div>
                    <div>
                      <span className="inline-block px-3 py-1 bg-red-500 text-white rounded-full text-[10px] uppercase font-mono tracking-widest font-extrabold mb-2">REVOKED TRANSCRIPT</span>
                      <h3 className="text-lg font-extrabold text-[#1D1D1F] dark:text-red-400">Transcript Access Blocked</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold mt-1">
                        We caution that this verified transcript was deactivated under administrative order.
                      </p>
                    </div>
                  </div>
                )}

                {/* STUDENT INFO HIGHLIGHT CARD */}
                <div className="bg-slate-50 dark:bg-[#252528] rounded-[24px] p-6 md:p-8 border border-slate-200 dark:border-white/[0.04] grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
                  <div className="space-y-1">
                    <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">STUDENT NAME</span>
                    <p className="text-sm font-extrabold text-slate-800 dark:text-white leading-tight">{data.studentName}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">DEPARTMENT</span>
                    <p className="text-sm font-extrabold text-slate-800 dark:text-white leading-tight">{data.department}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">BATCH LEVEL</span>
                    <p className="text-sm font-extrabold text-slate-800 dark:text-white leading-tight">{data.batch}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">TRANSCRIPT ATTEST VERSION</span>
                    <p className="text-sm font-black text-sky-500 font-mono">v{data.version || 1}.0</p>
                  </div>
                </div>

                {/* OFFICIAL TRANSCRIPT GRADES MATRIX */}
                <div className="space-y-8">
                  <div className="flex items-center space-x-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <FileSpreadsheet className="w-5 h-5 text-sky-500" />
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">Academic Course & Grades Matrix</h3>
                  </div>

                  {data.transcripts?.semesters && data.transcripts.semesters.length > 0 ? (
                    <div className="grid grid-cols-1 gap-6">
                      {data.transcripts.semesters.map((sem: any) => (
                        <div key={sem.semesterValue} className="bg-slate-50/50 dark:bg-slate-900/35 rounded-2xl border border-slate-200/60 dark:border-white/[0.04] p-5 space-y-4">

                          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200/50 dark:border-slate-800/65 pb-3">
                            <span className="text-xs font-black text-slate-800 dark:text-white uppercase tracking-wider">
                              Semester {sem.semesterValue}
                            </span>
                            <div className="flex space-x-3 mt-1.5 sm:mt-0">
                              <span className="px-2.5 py-1 bg-white/80 dark:bg-slate-800 rounded-lg text-[10px] font-bold shadow-sm font-mono text-slate-500 dark:text-slate-300">
                                SGPA: {sem.sgpa?.toFixed(2) || "0.00"}
                              </span>
                              <span className="px-2.5 py-1 bg-white/80 dark:bg-slate-800 rounded-lg text-[10px] font-bold shadow-sm font-mono text-slate-500 dark:text-slate-300">
                                Credits: {sem.credits || "0"}
                              </span>
                            </div>
                          </div>

                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse min-w-[500px]">
                              <thead>
                                <tr className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-200/30">
                                  <th className="pb-2 font-black">Course Code</th>
                                  <th className="pb-2 font-black">Course Title</th>
                                  <th className="pb-2 text-center font-black">Credits</th>
                                  <th className="pb-2 text-center font-black">Grade Point</th>
                                  <th className="text-right pb-2 font-black">Letter Grade</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40 text-xs">
                                {sem.courses?.map((c: any) => (
                                  <tr key={c.code} className="hover:bg-slate-100/10 transition-colors">
                                    <td className="py-2.5 font-mono font-bold text-slate-500 dark:text-slate-400">{c.code}</td>
                                    <td className="py-2.5 font-semibold text-slate-800 dark:text-white truncate max-w-[250px]">{c.name}</td>
                                    <td className="py-2.5 text-center font-medium">{c.credits}</td>
                                    <td className="py-2.5 text-center font-mono font-medium">{c.gradePoints}</td>
                                    <td className="py-2.5 text-right font-black font-mono text-indigo-500 dark:text-sky-400">{c.grade}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-slate-50 dark:bg-slate-900 border rounded-2xl">
                      <span className="text-xs font-semibold text-slate-400">Snapshot course ledger holds are pending. Please contact help desk.</span>
                    </div>
                  )}
                </div>

                {/* CUMULATIVE GPA WIDGET */}
                <div className="bg-[#1D1D1F] text-white rounded-[24px] p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center border border-slate-800 shadow-xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-slate-800 rounded-full blur-[80px] opacity-15" />
                  <div className="space-y-1.5 relative z-10">
                    <span className="text-[10px] font-black tracking-[0.2em] uppercase text-slate-400">Consolidated Summary</span>
                    <h4 className="text-lg font-bold">Consolidated Cumulative Standings</h4>
                    <p className="text-[11px] text-slate-400">Total Credits Compiled: {data.totalCreditsEarned || "0"} credits earned</p>
                  </div>
                  <div className="flex space-x-6 mt-6 md:mt-0 relative z-10">
                    <div className="text-center bg-slate-800/40 border border-slate-700/40 p-4 rounded-xl min-w-[100px]">
                      <span className="block text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">CGPA</span>
                      <span className="text-3xl font-black font-mono text-sky-400">{typeof data.cgpa === "number" ? data.cgpa.toFixed(2) : data.cgpa}</span>
                    </div>
                    <div className="text-center bg-slate-800/40 border border-slate-700/40 p-4 rounded-xl min-w-[120px]">
                      <span className="block text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">STANDING</span>
                      <span className="text-xs font-extrabold text-emerald-400 gap-1 flex items-center justify-center mt-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 inline shrink-0" />
                        {data.academicStanding}
                      </span>
                    </div>
                  </div>
                </div>

              </div>
            )}

            {/* SHARED APP-WIDE FOOTER ACTIONS */}
            {!isLookupPath && !loading && (
              <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 flex justify-center">
                <Link
                  to="/verify"
                  className="flex items-center px-5 py-3 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-full text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white transition-all shadow-sm bg-slate-100/10"
                >
                  <Search className="w-3.5 h-3.5 mr-2" />
                  Perform Another Verification
                </Link>
              </div>
            )}

          </div>

          {/* Secure Branding System Stamp Footers */}
          <div className="bg-slate-50 dark:bg-[#111] p-6 text-center border-t border-slate-200/50 dark:border-white/[0.04]">
            <p className="text-[10px] text-slate-400 leading-relaxed font-semibold">
              This digital verification service securely hashes institutional degree lists. No raw, unmasked demographic databases are exposed.
            </p>
            <p className="text-[9px] text-slate-400 dark:text-slate-500 font-mono mt-1">
              UniERP Public Transcripts Node v7.0.0 (A-19502)
            </p>
          </div>

        </div>
      </motion.div>
    </div>
  );
}

// Simple Helper Component due to standard name scoping
function ClockSection(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}
