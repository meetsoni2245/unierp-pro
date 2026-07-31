import React, { useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Upload, FileText, CheckCircle2, AlertCircle, X, Loader2 } from "lucide-react";
import api from "../lib/api.ts";

interface BulkUploadProps {
  onSuccess?: (data: any) => void;
  role: "student" | "faculty";
}

export const BulkUpload: React.FC<BulkUploadProps> = ({ onSuccess, role }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [uploadStatus, setUploadStatus] = useState<"idle" | "uploading" | "success" | "error">("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.type === "text/csv") {
      setFile(droppedFile);
      setError(null);
    } else {
      setError("Please upload a valid CSV file.");
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setError(null);
    }
  };

  const clearFile = () => {
    setFile(null);
    setUploadStatus("idle");
    setProgress(0);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const uploadFile = async () => {
    if (!file) return;

    setUploadStatus("uploading");
    setProgress(0);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("role", role);

    try {
      // Intelligent progress simulation
      const startTime = Date.now();
      const duration = 2500; // 2.5s for that premium feel

      const interval = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const rawProgress = Math.min((elapsed / duration) * 100, 99);

        // Add some "jitter" to make it feel real
        const jitter = Math.sin(elapsed / 100) * 2;
        setProgress(Math.max(0, Math.min(99, rawProgress + jitter)));

        if (elapsed >= duration) clearInterval(interval);
      }, 50);

      const response = await api.post("/admin/bulk-import", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      clearInterval(interval);
      setProgress(100);

      // Delay success state for a beat to let 100% sink in
      setTimeout(() => {
        setUploadStatus("success");
        onSuccess?.(response.data);
      }, 400);
    } catch (err: any) {
      setUploadStatus("error");
      setError(err.response?.data?.message || "Import failed. Please verify CSV format.");
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-6">
      <div
        className={`relative group transition-all duration-700 rounded-[40px] p-px overflow-hidden
          ${isDragging ? "scale-[1.02] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.2)]" : "shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)]"}
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {/* Apple-style Gradient Border */}
        <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 animate-gradient-xy`} />

        {/* Glassmorphic Background */}
        <div className="absolute inset-[1px] bg-white/60 backdrop-blur-3xl rounded-[39px] z-0" />

        <div className="relative z-10 bg-white/30 backdrop-blur-md rounded-[39px] p-12 flex flex-col items-center justify-center min-h-[400px] border border-white/40">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            accept=".csv"
            className="hidden"
          />

          <AnimatePresence mode="wait">
            {uploadStatus === "idle" && !file && (
              <motion.div
                key="idle"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="text-center"
              >
                <div className="relative mb-8 group/icon">
                  <div className="absolute inset-0 bg-blue-500/20 blur-2xl rounded-full scale-0 group-hover/icon:scale-150 transition-transform duration-700" />
                  <div className="relative w-24 h-24 bg-gradient-to-b from-white to-slate-50 shadow-xl rounded-[28px] flex items-center justify-center mx-auto transition-transform duration-500 group-hover:-translate-y-2">
                    <Upload className="w-10 h-10 text-slate-800" strokeWidth={1.5} />
                  </div>
                </div>

                <h3 className="text-3xl font-bold text-slate-900 tracking-tight mb-3">
                  Deploy {role.charAt(0).toUpperCase() + role.slice(1)} Data.
                </h3>
                <p className="text-slate-500 mb-10 max-w-sm mx-auto text-lg leading-relaxed">
                  Drop your CSV here to instantly generate credentials and academic records.
                </p>

                <button
                  onClick={() => fileInputRef.current?.click()}
                  type="button"
                  className="px-8 py-3 bg-slate-900 text-white rounded-full font-semibold hover:bg-slate-800 transition-all shadow-lg hover:shadow-slate-200 active:scale-95 mb-8"
                >
                  Choose File
                </button>

                <div className="flex items-center justify-center gap-6 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-100 rounded-full border border-slate-200">
                    <CheckCircle2 className="w-3 h-3 text-blue-500" />
                    <span>CSV ONLY</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-100 rounded-full border border-slate-200">
                    <CheckCircle2 className="w-3 h-3 text-blue-500" />
                    <span>SECURE ENCRYPTION</span>
                  </div>
                </div>
              </motion.div>
            )}

            {file && uploadStatus !== "success" && (
              <motion.div
                key="file-selected"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-md"
              >
                <div className="relative overflow-hidden bg-white/40 border border-white/60 p-6 rounded-[32px] mb-10 shadow-sm backdrop-blur-sm group/file">
                  <div className="flex items-center gap-5">
                    <div className="w-14 h-14 bg-blue-500 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                      <FileText className="w-7 h-7" strokeWidth={1.5} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-lg font-bold text-slate-900 truncate tracking-tight">{file.name}</p>
                      <p className="text-sm font-medium text-slate-500">{(file.size / 1024).toFixed(1)} KB • Ready to deploy</p>
                    </div>
                    {uploadStatus === "idle" && (
                      <button
                        onClick={clearFile}
                        type="button"
                        className="p-3 bg-white/50 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-2xl transition-all border border-white/80"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>

                {uploadStatus === "uploading" ? (
                  <div className="space-y-6">
                    <div className="flex justify-between items-end">
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-600">Processing Node</span>
                        <div className="flex items-center gap-3">
                          <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
                          <span className="text-xl font-bold text-slate-900 tracking-tight">Deploying Data...</span>
                        </div>
                      </div>
                      <span className="text-3xl font-black text-slate-900 tabular-nums">{Math.round(progress)}%</span>
                    </div>

                    <div className="relative h-4 w-full bg-slate-200/50 rounded-full overflow-hidden border border-white/20 backdrop-blur-sm">
                      <motion.div
                        className="absolute inset-y-0 left-0 w-full origin-left bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 shadow-[0_0_20px_rgba(59,130,246,0.5)]"
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: progress / 100 }}
                        transition={{ type: "spring", bounce: 0, duration: 0.1 }}
                      />
                      {/* Pulse effect */}
                      <motion.div
                        className="absolute inset-y-0 h-full w-24 bg-white/40 skew-x-[20deg]"
                        initial={{ x: "-20%" }}
                        animate={{ x: ["-20%", "120%"] }}
                        transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                      />
                    </div>

                    <div className="flex justify-between text-[11px] font-bold text-slate-400 uppercase tracking-widest px-1">
                      <span>Encrypting Packets</span>
                      <span>Nodes Verified</span>
                    </div>
                  </div>
                ) : (
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={uploadFile}
                    className="w-full py-5 bg-slate-900 text-white rounded-[24px] font-bold text-lg shadow-2xl shadow-slate-900/20 transition-all relative overflow-hidden group/btn"
                  >
                    <span className="relative z-10">Start Deployment</span>
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-indigo-600 opacity-0 group-hover/btn:opacity-100 transition-opacity duration-300" />
                  </motion.button>
                )}
              </motion.div>
            )}

            {uploadStatus === "success" && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", damping: 20, stiffness: 100 }}
                className="text-center"
              >
                <div className="relative mb-10 inline-block">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1.5, opacity: 0 }}
                    transition={{ duration: 1, repeat: Infinity }}
                    className="absolute inset-0 bg-green-500/30 rounded-full blur-xl"
                  />
                  <div className="relative w-28 h-28 bg-gradient-to-br from-green-400 to-emerald-600 rounded-[32px] flex items-center justify-center shadow-[0_20px_40px_-5px_rgba(16,185,129,0.3)]">
                    <CheckCircle2 className="w-14 h-14 text-white" strokeWidth={2.5} />
                  </div>
                </div>

                <h3 className="text-4xl font-bold text-slate-900 tracking-tight mb-4">Done.</h3>
                <p className="text-slate-500 mb-10 text-xl font-medium max-w-sm mx-auto">
                  University records synchronized across all database nodes.
                </p>

                <button
                  onClick={clearFile}
                  type="button"
                  className="px-10 py-4 bg-white border border-slate-200 rounded-2xl font-bold text-slate-900 hover:bg-slate-50 transition-all shadow-sm active:scale-95"
                >
                  Import More
                </button>
              </motion.div>
            )}

            {uploadStatus === "error" && error && (
              <motion.div
                key="error"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full text-center"
              >
                <div className="w-20 h-20 bg-red-50 text-red-500 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-sm">
                  <AlertCircle className="w-10 h-10" />
                </div>
                <div className="bg-red-50/50 backdrop-blur-sm border border-red-100 p-6 rounded-3xl mb-8">
                  <p className="text-red-600 font-bold tracking-tight text-lg">{error}</p>
                </div>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  onClick={() => setUploadStatus("idle")}
                  className="px-8 py-3 bg-slate-900 text-white rounded-full font-bold shadow-lg"
                >
                  Reconnect & Retry
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
