import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { GraduationCap, ArrowRight, Loader2, KeyRound, Mail, CheckCircle2, ShieldCheck, RefreshCw, Undo2, Lock, Phone, User, Search, CreditCard, AlertCircle, Calendar } from "lucide-react";
import api from "../lib/api.ts";
import { useToast } from "../context/ToastContext.tsx";
import { safeLocalStorage, safeSessionStorage, STORAGE_KEYS } from "../lib/storage.ts";
import { requestNotificationPermission } from "../lib/notificationService.ts";

type AuthMode = "login" | "forgot" | "reset" | "verify" | "force-reset" | "admission-portal";

export default function Login({ onLogin }: { onLogin: (user: any) => void }) {

  const initialDraft = safeSessionStorage.getItem<any>(
    STORAGE_KEYS.ADMISSIONS_DRAFT,
    null
  );
  const toast = useToast();
  const [mode, setMode] = useState<AuthMode>("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Common inputs
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Verification & Reset Specific inputs
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Integrated Admission Portal States
  const [depts, setDepts] = useState<any[]>([]);
  const [selectedDept, setSelectedDept] = useState(
    () => initialDraft?.selectedDept ?? ""
  );
  const [applicantName, setApplicantName] = useState(
    () => initialDraft?.applicantName ?? ""
  );
  const [applicantEmail, setApplicantEmail] = useState(
    () => initialDraft?.applicantEmail ?? ""
  );
  const [applicantPhone, setApplicantPhone] = useState(
    () => initialDraft?.applicantPhone ?? ""
  );
  const [isSubmitSuccess, setIsSubmitSuccess] = useState(false);
  const [activeApplication, setActiveApplication] = useState<any>(null);

  // Status Search checking states
  const [trackEmail, setTrackEmail] = useState("");
  const [trackPhone, setTrackPhone] = useState("");
  const [trackingApplication, setTrackingApplication] = useState<any>(null);
  const [isSearchingTrack, setIsSearchingTrack] = useState(false);
  const [showStatusCheck, setShowStatusCheck] = useState(false);

  const isRestoringDraft = useRef(true);

  // Restore Admissions draft on mount
  useEffect(() => {
    try {
      const draft = safeSessionStorage.getItem<any>(STORAGE_KEYS.ADMISSIONS_DRAFT, null);
      if (draft) {
        console.log("[Admissions] Saved application form progress restored successfully.");
      }
    } catch (e) {
      console.warn("Failed to restore admissions progress template draft:", e);
    }
    isRestoringDraft.current = false;
  }, []);
  /**
   * Intentional autosave effect.
   * Persists admissions draft to sessionStorage while the user types.
   * Keeping this in one effect avoids duplicating storage writes
   * across multiple input handlers.
   */
  // Save Admissions draft automatically as fields work
  useEffect(() => {
    if (isRestoringDraft.current) return;
    if (applicantName || applicantEmail || applicantPhone || selectedDept) {
      safeSessionStorage.setItem(STORAGE_KEYS.ADMISSIONS_DRAFT, {
        applicantName,
        applicantEmail,
        applicantPhone,
        selectedDept
      });
    }
  }, [applicantName, applicantEmail, applicantPhone, selectedDept]);

  const loadDepts = async () => {
    try {
      const res = await api.get("/public/departments");
      setDepts(res.data);
      if (res.data.length > 0) {
        setSelectedDept(res.data[0].id.toString());
      }
    } catch (err) {
      console.error("Public load departments failed:", err);
    }
  };

  const resetAdmissionStates = () => {
    setApplicantName("");
    setApplicantEmail("");
    setApplicantPhone("");
    setIsSubmitSuccess(false);
    setActiveApplication(null);
    setTrackEmail("");
    setTrackPhone("");
    setTrackingApplication(null);
    setShowStatusCheck(false);
    setError("");
    loadDepts();
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await api.post(
        "/auth/login",
        { email, password },
        {
          withCredentials: true,
        }
      );

      if (res.data?.token) {
        safeLocalStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, res.data.token);
        localStorage.setItem("token", res.data.token);
      }
      if (res.data?.refreshToken) {
        safeLocalStorage.setItem("unierp_refresh_token", res.data.refreshToken);
        localStorage.setItem("refreshToken", res.data.refreshToken);
      }

      if (res.data.user.mustChangePassword) {
        setNewPassword("");
        setConfirmPassword("");
        setMode("force-reset");
        toast.info("First Login Required: Please set a secure password to activate your portal.");
        return;
      }

      toast.success(`Welcome back, ${res.data.user.fullName || "User"}!`);
      requestNotificationPermission();
      onLogin(res.data.user);
    } catch (err: any) {
      const status = err.response?.status;
      const data = err.response?.data;
      const msg = data?.message || "Login failed. Please check your credentials.";

      setError(msg);

      // If unverified, guide user to verification with returned token (convenience for sandbox)
      if (status === 403 && data && data.isEmailVerified === false) {
        toast.info("Your email address is not verified.");
        if (data.emailVerificationToken) {
          setToken(data.emailVerificationToken);
        }
        setMode("verify");
      } else if (status === 423) {
        toast.error("Account locked. Please try again after 15 minutes.");
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForceResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      setLoading(false);
      return;
    }

    try {
      await api.post("/auth/change-password", {
        currentPassword: password,
        newPassword
      });

      toast.success("Security reset successful! Your permanent credentials are now active.");

      // Fetch fresh profile now that they are activated and call onLogin!
      const profileRes = await api.get("/auth/profile");
      requestNotificationPermission();
      onLogin(profileRes.data);
    } catch (err: any) {
      const msg = err.response?.data?.message || "Password change failed.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleAdmissionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await api.post("/public/applications", {
        fullName: applicantName,
        email: applicantEmail,
        phone: applicantPhone,
        departmentId: selectedDept
      });
      // Purge layout draft upon success state
      safeSessionStorage.removeItem(STORAGE_KEYS.ADMISSIONS_DRAFT);
      toast.success("Application logged successfully! Check and clear portal fees.");
      setActiveApplication(res.data.application);
      setIsSubmitSuccess(true);
    } catch (err: any) {
      const msg = err.response?.data?.message || "Scholastic registry failed to record credentials.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSandboxedFeePayment = async (appId: number) => {
    setLoading(true);
    setError("");
    try {
      const email = activeApplication?.id === appId ? activeApplication.email : (trackingApplication?.id === appId ? trackingApplication.email : (applicantEmail || trackEmail));
      const phone = activeApplication?.id === appId ? activeApplication.phone : (trackingApplication?.id === appId ? trackingApplication.phone : (applicantPhone || trackPhone));

      const res = await api.post(`/public/applications/${appId}/pay`, { email, phone });
      toast.success("Admissions registration fee transaction cleared!");

      if (activeApplication && activeApplication.id === appId) {
        setActiveApplication({
          ...activeApplication,
          status: "reviewing",
          paymentStatus: "paid",
          paymentTxnId: res.data.paymentTxnId
        });
      }
      if (trackingApplication && trackingApplication.id === appId) {
        setTrackingApplication({
          ...trackingApplication,
          status: "reviewing",
          paymentStatus: "paid",
          paymentTxnId: res.data.paymentTxnId
        });
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || "Technical gateway issue processing payments.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleTrackStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearchingTrack(true);
    setError("");
    setTrackingApplication(null);
    try {
      const res = await api.get("/public/applications/status", {
        params: { email: trackEmail, phone: trackPhone }
      });
      setTrackingApplication(res.data[0]);
      toast.success("Application files retrieved successfully.");
    } catch (err: any) {
      const msg = err.response?.data?.message || "No records found matching this identifiers combination.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSearchingTrack(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await api.post("/auth/forgot-password", { email });
      toast.success(res.data.message || "A recovery token has been generated.");

      if (res.data.resetToken) {
        setToken(res.data.resetToken);
        toast.info("Recovery token prefilled for security testing!");
      }
      setMode("reset");
    } catch (err: any) {
      const msg = err.response?.data?.message || "Failed to trigger recovery.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await api.post("/auth/reset-password", { token, password: newPassword });
      toast.success(res.data.message || "Password updated successfully. Please login.");

      // Clear values and go back to login
      setNewPassword("");
      setToken("");
      setMode("login");
    } catch (err: any) {
      const msg = err.response?.data?.message || "Password reset failed.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await api.post("/auth/verify-email", { token });
      toast.success(res.data.message || "Email verified successfully!");
      setToken("");
      setMode("login");
    } catch (err: any) {
      const msg = err.response?.data?.message || "Email verification failed.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerify = async () => {
    if (!email) {
      toast.error("Please provide your email address first.");
      return;
    }
    setLoading(true);
    try {
      const res = await api.post("/auth/resend-verification", { email });
      toast.success(res.data.message || "New verification token sent!");
      if (res.data.verificationToken) {
        setToken(res.data.verificationToken);
        toast.info("Verification token prefilled!");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to resend.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#F5F5F7] dark:bg-black transition-colors duration-500">
      <motion.div
        layout
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="w-full max-w-[420px] bg-white dark:bg-[#1C1C1E] rounded-[32px] p-8 shadow-[0_20px_50px_rgba(0,0,0,0.04)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.25)] border border-black/[0.03] dark:border-white/5 transition-colors duration-500"
      >
        <AnimatePresence mode="wait">
          {mode === "login" && (
            <motion.div
              key="login"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.2 }}
            >
              <div className="flex flex-col items-center mb-6">
                <div className="w-14 h-14 bg-black dark:bg-[#0071E3] rounded-2xl flex items-center justify-center mb-4 shadow-md">
                  <GraduationCap className="text-white w-7 h-7" />
                </div>
                <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F] dark:text-white">Sign in to UniERP</h1>
                <p className="text-[#86868B] text-xs mt-2 text-center">
                  Unified University Operating System for students, faculty, and administrators.
                </p>
              </div>

              {/* Core System Modules Overview */}
              <div className="mb-6 p-4 rounded-2xl bg-[#F5F5F7] dark:bg-white/5 border border-black/[0.02] dark:border-white/5">
                <p className="text-[10px] font-bold text-[#1D1D1F] dark:text-white uppercase tracking-wider mb-2 ml-1 opacity-75">Integrated Modules</p>
                <div className="grid grid-cols-2 gap-2 text-[11px] text-[#515154] dark:text-[#A1A1A5]">
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0071E3]" />
                    <span>Attendance Tracking</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#34C759]" />
                    <span>Academic Records & Grades</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#AF52DE]" />
                    <span>Timetables & Rosters</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#FF9500]" />
                    <span>Faculty & Admin Services</span>
                  </div>
                </div>
              </div>

              {/* Quick Demo Credentials */}
              <div className="mb-4">
                <p className="text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-1.5 ml-1">Quick Demo Accounts</p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => { setEmail("admin@unierp.com"); setPassword("admin123"); setError(""); }}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-[#0071E3]/10 text-[#0071E3] dark:bg-[#0071E3]/20 dark:text-blue-400 rounded-lg hover:bg-[#0071E3]/20 transition-colors cursor-pointer"
                  >
                    Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => { setEmail("faculty@unierp.com"); setPassword("faculty123"); setError(""); }}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-[#34C759]/10 text-[#34C759] dark:bg-[#34C759]/20 dark:text-green-400 rounded-lg hover:bg-[#34C759]/20 transition-colors cursor-pointer"
                  >
                    Faculty
                  </button>
                  <button
                    type="button"
                    onClick={() => { setEmail("student@unierp.com"); setPassword("student123"); setError(""); }}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-[#FF9500]/10 text-[#FF9500] dark:bg-[#FF9500]/20 dark:text-amber-400 rounded-lg hover:bg-[#FF9500]/20 transition-colors cursor-pointer"
                  >
                    Student
                  </button>
                </div>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-2 ml-1">Email Address or Roll ID</label>
                  <input
                    type="text"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 bg-[#F5F5F7] dark:bg-white/5 border-none rounded-xl focus:ring-2 focus:ring-[#0071E3] transition-all outline-none text-[#1D1D1F] dark:text-white text-xs font-semibold"
                    placeholder="name@university.edu or CS-2022-001"
                    required
                  />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-2 ml-1">
                    <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider">Password</label>
                    <button
                      type="button"
                      onClick={() => setMode("forgot")}
                      className="text-[10px] font-semibold text-[#0071E3] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 bg-[#F5F5F7] dark:bg-white/5 border-none rounded-xl focus:ring-2 focus:ring-[#0071E3] transition-all outline-none text-[#1D1D1F] dark:text-white text-sm"
                    placeholder="••••••••"
                    required
                  />
                </div>

                {error && <p className="text-red-500 text-xs text-center font-medium mt-1">{error}</p>}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#0071E3] hover:bg-[#0077ED] text-white py-3 rounded-xl font-medium flex items-center justify-center space-x-2 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_8px_20px_rgba(0,113,227,0.25)] mt-3 cursor-pointer"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                    <>
                      <span>Sign In</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-4 p-3.5 bg-gradient-to-br from-[#0071E3]/5 to-indigo-500/5 rounded-2xl border border-[#0071E3]/10 text-center">
                <p className="text-[11px] text-[#86868B]">Applying as an prospective student?</p>
                <button
                  type="button"
                  onClick={() => { resetAdmissionStates(); setMode("admission-portal"); }}
                  className="text-xs font-bold text-[#0071E3] hover:underline mt-1 cursor-pointer block mx-auto"
                >
                  Enter Public Admissions Portal →
                </button>
              </div>

              <div className="mt-6 flex justify-between text-xs pt-4 border-t border-black/[0.04] dark:border-white/5">
                <button type="button" onClick={() => setMode("verify")} className="text-[#86868B] hover:text-[#0071E3] transition-colors flex items-center gap-1 font-medium">
                  <ShieldCheck size={14} />
                  Verify Email
                </button>
                <span className="text-[#86868B] text-[10px] flex items-center gap-1">
                  <CheckCircle2 size={12} className="text-[#34C759]" />
                  Verified Academic Portal
                </span>
              </div>
            </motion.div>
          )}

          {mode === "force-reset" && (
            <motion.div
              key="force-reset"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
            >
              <div className="flex flex-col items-center mb-8">
                <div className="w-14 h-14 bg-red-500/10 dark:bg-red-500/20 text-red-600 dark:text-red-400 rounded-2xl flex items-center justify-center mb-4">
                  <Lock className="w-7 h-7" />
                </div>
                <h1 className="text-xl font-bold tracking-tight text-[#1D1D1F] dark:text-white">Mandatory Password Reset</h1>
                <p className="text-[#86868B] text-xs mt-2 text-center">This is your first login. For security and workspace activation, you must change your password.</p>
              </div>

              <form onSubmit={handleForceResetSubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-2 ml-1">Current (Temporary) Password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 bg-[#F5F5F7] dark:bg-white/5 border-none rounded-xl focus:ring-2 focus:ring-[#0071E3] transition-all outline-none text-[#1D1D1F] dark:text-white text-sm"
                    placeholder="••••••••"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-2 ml-1">New Permanent Password</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-4 py-3 bg-[#F5F5F7] dark:bg-white/5 border-none rounded-xl focus:ring-2 focus:ring-[#0071E3] transition-all outline-none text-[#1D1D1F] dark:text-white text-sm"
                    placeholder="••••••••"
                    required
                  />
                  <p className="text-[10px] text-[#86868B] mt-1 ml-1 leading-normal">
                    Must be at least 8 characters long, containing both numbers and letters.
                  </p>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-2 ml-1">Confirm New Password</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-4 py-3 bg-[#F5F5F7] dark:bg-white/5 border-none rounded-xl focus:ring-2 focus:ring-[#0071E3] transition-all outline-none text-[#1D1D1F] dark:text-white text-sm"
                    placeholder="••••••••"
                    required
                  />
                </div>

                {error && <p className="text-red-500 text-xs text-center font-medium mt-1">{error}</p>}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#0071E3] hover:bg-[#0077ED] text-white py-3 rounded-xl font-medium flex items-center justify-center space-x-2 transition-all active:scale-[0.98] disabled:opacity-50 shadow-[0_8px_20px_rgba(0,113,227,0.25)] cursor-pointer"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                    <span>Activate Account & Login</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem("token");
                    setMode("login");
                    setError("");
                  }}
                  className="w-full bg-transparent text-[#86868B] py-2 text-xs font-semibold flex items-center justify-center gap-1 hover:underline mt-2"
                >
                  <Undo2 size={14} />
                  Back to Sign In
                </button>
              </form>
            </motion.div>
          )}

          {mode === "forgot" && (
            <motion.div
              key="forgot"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
            >
              <div className="flex flex-col items-center mb-8">
                <div className="w-14 h-14 bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center mb-4">
                  <KeyRound className="w-7 h-7" />
                </div>
                <h1 className="text-xl font-bold tracking-tight text-[#1D1D1F] dark:text-white">Recover Password</h1>
                <p className="text-[#86868B] text-xs mt-2 text-center">Enter your registered email address to receive a secure recovery token</p>
              </div>

              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-2 ml-1">Account Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 bg-[#F5F5F7] dark:bg-white/5 border-none rounded-xl focus:ring-2 focus:ring-[#0071E3] transition-all outline-none text-[#1D1D1F] dark:text-white text-sm"
                    placeholder="name@university.edu"
                    required
                  />
                </div>

                {error && <p className="text-red-500 text-xs text-center font-medium mt-1">{error}</p>}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#0071E3] hover:bg-[#0077ED] text-white py-3 rounded-xl font-medium flex items-center justify-center space-x-2 transition-all active:scale-[0.98] disabled:opacity-50 shadow-[0_8px_20px_rgba(0,113,227,0.25)] cursor-pointer"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                    <>
                      <span>Send Recovery Token</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className="w-full bg-transparent hover:bg-black/[0.02] dark:hover:bg-white/5 text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-colors mt-2"
                >
                  <Undo2 size={14} />
                  Back to login
                </button>
              </form>
            </motion.div>
          )}

          {mode === "reset" && (
            <motion.div
              key="reset"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <div className="flex flex-col items-center mb-8">
                <div className="w-14 h-14 bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center mb-4">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h1 className="text-xl font-bold tracking-tight text-[#1D1D1F] dark:text-white">Verify Recovery Token</h1>
                <p className="text-[#86868B] text-xs mt-2 text-center">Verify reset key and apply a new portal password</p>
              </div>

              <form onSubmit={handleResetSubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-2 ml-1">Recovery Token</label>
                  <input
                    type="text"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    className="w-full px-4 py-3 bg-[#F5F5F7] dark:bg-white/5 border-none rounded-xl focus:ring-2 focus:ring-[#0071E3] transition-all outline-none text-[#1D1D1F] dark:text-white text-xs font-mono"
                    placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-2 ml-1">New Password</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-4 py-3 bg-[#F5F5F7] dark:bg-white/5 border-none rounded-xl focus:ring-2 focus:ring-[#0071E3] transition-all outline-none text-[#1D1D1F] dark:text-white text-sm"
                    placeholder="Min. 8 characters with letter & digit"
                    required
                  />
                </div>

                {error && <p className="text-red-500 text-xs text-center font-medium mt-1">{error}</p>}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#34C759] hover:bg-[#30B651] text-white py-3 rounded-xl font-medium flex items-center justify-center space-x-2 transition-all active:scale-[0.98] disabled:opacity-50 shadow-[0_8px_20px_rgba(52,199,89,0.25)] cursor-pointer"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                    <span>Set New Password</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setMode("forgot")}
                  className="w-full bg-transparent text-[#86868B] py-2 text-xs font-semibold flex items-center justify-center gap-1 hover:underline mt-2"
                >
                  <Undo2 size={14} />
                  Back to recover email
                </button>
              </form>
            </motion.div>
          )}

          {mode === "verify" && (
            <motion.div
              key="verify"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <div className="flex flex-col items-center mb-8">
                <div className="w-14 h-14 bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center mb-4">
                  <Mail className="w-7 h-7" />
                </div>
                <h1 className="text-xl font-bold tracking-tight text-[#1D1D1F] dark:text-white">Email Validation</h1>
                <p className="text-[#86868B] text-xs mt-2 text-center">Input email and validation token to verify your student or faculty account registration</p>
              </div>

              <form onSubmit={handleVerifySubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-2 ml-1">Account Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 bg-[#F5F5F7] dark:bg-white/5 border-none rounded-xl focus:ring-2 focus:ring-[#0071E3] transition-all outline-none text-[#1D1D1F] dark:text-white text-sm"
                    placeholder="name@university.edu"
                    required
                  />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-2 ml-1">
                    <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider">Validation Token</label>
                    <button
                      type="button"
                      onClick={handleResendVerify}
                      className="text-[10px] font-bold text-[#0071E3] hover:underline flex items-center gap-1"
                      disabled={loading}
                    >
                      <RefreshCw size={10} className={loading ? "animate-spin" : ""} />
                      Request Token
                    </button>
                  </div>
                  <input
                    type="text"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    className="w-full px-4 py-3 bg-[#F5F5F7] dark:bg-white/5 border-none rounded-xl focus:ring-2 focus:ring-[#0071E3] transition-all outline-none text-[#1D1D1F] dark:text-white text-xs font-mono"
                    placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                    required
                  />
                </div>

                {error && <p className="text-red-500 text-xs text-center font-medium mt-1">{error}</p>}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#0071E3] hover:bg-[#0077ED] text-white py-3 rounded-xl font-medium flex items-center justify-center space-x-2 transition-all active:scale-[0.98] disabled:opacity-50 shadow-[0_8px_20px_rgba(0,113,227,0.25)] cursor-pointer"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                    <span>Verify Account</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className="w-full bg-transparent text-[#86868B] py-2 text-xs font-semibold flex items-center justify-center gap-1 hover:underline mt-2"
                >
                  <Undo2 size={14} />
                  Return to login
                </button>
              </form>
            </motion.div>
          )}

          {mode === "admission-portal" && (
            <motion.div
              key="admission-portal"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-6 text-left"
            >
              <div className="flex flex-col items-center mb-4 text-center">
                <div className="w-14 h-14 bg-[#0071E3]/10 dark:bg-[#0071E3]/20 text-[#0071E3] rounded-2xl flex items-center justify-center mb-3">
                  <GraduationCap className="w-8 h-8" />
                </div>
                <h1 className="text-xl font-black tracking-tight text-[#1D1D1F] dark:text-white">Public Admissions Bureau</h1>
                <p className="text-[#86868B] text-xs mt-1.5 max-w-xs">
                  Apply for dynamic matriculation, clear entry registry fees, and obtain your ERP student account.
                </p>
              </div>

              {/* Toggle Form / Track Status */}
              <div className="grid grid-cols-2 gap-1 bg-[#F5F5F7] dark:bg-white/5 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => { setShowStatusCheck(false); setError(""); }}
                  className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${!showStatusCheck ? 'bg-white dark:bg-neutral-800 text-black dark:text-white shadow-sm' : 'text-[#86868B] hover:text-black dark:hover:text-white'}`}
                >
                  New Application
                </button>
                <button
                  type="button"
                  onClick={() => { setShowStatusCheck(true); setError(""); }}
                  className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${showStatusCheck ? 'bg-white dark:bg-neutral-800 text-black dark:text-white shadow-sm' : 'text-[#86868B] hover:text-black dark:hover:text-white'}`}
                >
                  Track Status
                </button>
              </div>

              {!showStatusCheck ? (
                /* New Admission Form View */
                !isSubmitSuccess ? (
                  <form onSubmit={handleAdmissionSubmit} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-1.5 ml-1">Target Department Program</label>
                      <select
                        value={selectedDept}
                        onChange={(e) => {
                          const dept = e.target.value;
                          setSelectedDept(dept);
                        }}
                        className="w-full px-4 py-3 bg-[#F5F5F7] dark:bg-white/5 border-none rounded-xl focus:ring-2 focus:ring-[#0071E3] transition-all outline-none text-[#1D1D1F] dark:text-white text-xs font-semibold cursor-pointer"
                        required
                      >
                        {depts.length === 0 ? (
                          <option value="">No programs available...</option>
                        ) : (
                          depts.map((d: any) => (
                            <option key={d.id} value={d.id}>
                              {d.name} ({d.code})
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-1.5 ml-1">Full Legal Name</label>
                      <div className="relative">
                        <User size={14} className="absolute left-4 top-3.5 text-[#86868B]" />
                        <input
                          type="text"
                          value={applicantName}
                          onChange={(e) => {
                            const name = e.target.value;
                            setApplicantName(name);
                          }}
                          placeholder="John Fitzgerald"
                          className="w-full pl-10 pr-4 py-3 bg-[#F5F5F7] dark:bg-white/5 border-none rounded-xl focus:ring-2 focus:ring-[#0071E3] transition-all outline-none text-[#1D1D1F] dark:text-white text-xs"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-1.5 ml-1">Primary Email Address</label>
                      <div className="relative">
                        <Mail size={14} className="absolute left-4 top-3.5 text-[#86868B]" />
                        <input
                          type="email"
                          value={applicantEmail}
                          onChange={(e) => {
                            const email = e.target.value;
                            setApplicantEmail(email);
                          }}
                          placeholder="john@example.com"
                          className="w-full pl-10 pr-4 py-3 bg-[#F5F5F7] dark:bg-white/5 border-none rounded-xl focus:ring-2 focus:ring-[#0071E3] transition-all outline-none text-[#1D1D1F] dark:text-white text-xs font-mono"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-1.5 ml-1">Telephone Line Contact</label>
                      <div className="relative">
                        <Phone size={14} className="absolute left-4 top-3.5 text-[#86868B]" />
                        <input
                          type="tel"
                          value={applicantPhone}
                          onChange={(e) => {
                            const phone = e.target.value;
                            setApplicantPhone(phone);
                          }}
                          placeholder="+1 (555) 019-2834"
                          className="w-full pl-10 pr-4 py-3 bg-[#F5F5F7] dark:bg-white/5 border-none rounded-xl focus:ring-2 focus:ring-[#0071E3] transition-all outline-none text-[#1D1D1F] dark:text-white text-xs font-mono"
                          required
                        />
                      </div>
                      <p className="text-[10px] text-neutral-400 mt-2 leading-relaxed ml-1">
                        * Provide active credentials. These will secure your credentials directory and transaction receipts.
                      </p>
                    </div>

                    {error && <p className="text-red-500 text-xs text-center font-semibold mt-1 bg-red-500/10 py-2 rounded-lg">{error}</p>}

                    <button
                      type="submit"
                      disabled={loading || depts.length === 0}
                      className="w-full bg-[#0071E3] hover:bg-[#0077ED] text-white py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer shadow-md"
                    >
                      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                        <>
                          <span>Submit Application Proposal</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  /* Form Submission Followup Vetting Payment Center */
                  activeApplication && (
                    <div className="space-y-4">
                      <div className="bg-[#34C759]/10 border border-[#34C759]/20 text-[#30B651] p-4 rounded-xl text-xs font-bold leading-relaxed flex gap-2">
                        <CheckCircle2 size={16} className="shrink-0 text-[#34C759]" />
                        <div>
                          Dossier Registered Successfully! <br />
                          <span className="font-normal text-[#86868B] block mt-0.5">Your candidate profile is logged in university ledger files.</span>
                        </div>
                      </div>

                      {/* Apple-style Boarding Pass for Admission */}
                      <div className="border border-neutral-200/60 dark:border-white/5 rounded-2xl overflow-hidden shadow-sm bg-white dark:bg-black/20 text-xs">
                        <div className="bg-[#F5F5F7] dark:bg-white/5 px-4 py-3 font-bold border-b border-neutral-100 dark:border-white/5 flex justify-between items-center">
                          <span className="text-neutral-400 font-medium">Core Ledger File</span>
                          <span className="font-mono text-neutral-500 font-extrabold">#ADM-REF-{activeApplication.id}</span>
                        </div>
                        <div className="p-4 space-y-3">
                          <div className="flex justify-between">
                            <span className="text-neutral-400">Candidate</span>
                            <span className="font-bold text-[#1D1D1F] dark:text-white">{activeApplication.fullName}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-neutral-400">Selected Program</span>
                            <span className="font-bold text-neutral-600 dark:text-neutral-300">
                              {depts.find(d => d.id === activeApplication.departmentId)?.name || "Academic Track"}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-neutral-400">Registration Status</span>
                            <span className="font-bold uppercase text-amber-500">
                              {activeApplication.status.toUpperCase()}
                            </span>
                          </div>
                          <div className="flex justify-between border-t border-neutral-100 dark:border-white/5 pt-3">
                            <span className="text-neutral-400">Entrance Vetting Invoice</span>
                            <span className="font-bold text-[#1D1D1F] dark:text-white">$500.00 USD</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-neutral-400">Ledger Bill Clearance</span>
                            <span className={`font-bold ${activeApplication.paymentStatus === "paid" ? "text-green-500" : "text-amber-500"}`}>
                              {activeApplication.paymentStatus.toUpperCase()}
                            </span>
                          </div>
                        </div>
                      </div>

                      {activeApplication.paymentStatus === "unpaid" ? (
                        <div className="space-y-3">
                          <div className="p-3.5 bg-blue-500/10 text-blue-600 rounded-xl leading-relaxed text-[11px] font-medium flex gap-2">
                            <AlertCircle size={16} className="shrink-0 text-blue-500 mt-0.5" />
                            <div>
                              🛡️ <strong>Registrar Action Needed:</strong> To prevent spam filings, the review board requires clearing the standard $500 application processing fee before files appear in the administrative evaluation back-office.
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSandboxedFeePayment(activeApplication.id)}
                            disabled={loading}
                            className="w-full bg-[#0071E3] hover:bg-[#0077ED] text-white py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md mt-1 cursor-pointer"
                          >
                            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                              <>
                                <CreditCard size={14} />
                                <span>Simulate Portal Ledger Clearance ($500)</span>
                              </>
                            )}
                          </button>
                        </div>
                      ) : (
                        <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 rounded-xl text-center space-y-1.5 font-bold leading-normal">
                          <span className="block text-sm">✅ Fee Settled & Docket Dispatched</span>
                          <p className="text-[10px] font-normal text-neutral-400">
                            Your payment is mapped to Ledger TxID <code>{activeApplication.paymentTxnId}</code>. Head of Admissions panel has been notified for dossier screening and academic activation triggers.
                          </p>
                        </div>
                      )}
                    </div>
                  )
                )
              ) : (
                /* Track/Check Status View */
                <div className="space-y-4">
                  <form onSubmit={handleTrackStatus} className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-1.5 ml-1">Account Email</label>
                        <input
                          type="email"
                          value={trackEmail}
                          onChange={(e) => setTrackEmail(e.target.value)}
                          placeholder="registered@email.com"
                          className="w-full px-4 py-3 bg-[#F5F5F7] dark:bg-white/5 border-none rounded-xl focus:ring-2 focus:ring-[#0071E3] transition-all outline-none text-[#1D1D1F] dark:text-white text-xs font-mono"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-1.5 ml-1">Account Phone</label>
                        <input
                          type="text"
                          value={trackPhone}
                          onChange={(e) => setTrackPhone(e.target.value)}
                          placeholder="+1 (555) 012-3456"
                          className="w-full px-4 py-3 bg-[#F5F5F7] dark:bg-white/5 border-none rounded-xl focus:ring-2 focus:ring-[#0071E3] transition-all outline-none text-[#1D1D1F] dark:text-white text-xs font-mono"
                          required
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSearchingTrack}
                      className="w-full bg-[#0071E3] hover:bg-[#0077ED] text-white py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      {isSearchingTrack ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                        <>
                          <Search size={14} />
                          <span>Search Vetting Files</span>
                        </>
                      )}
                    </button>
                  </form>

                  {error && <p className="text-red-500 text-xs text-center font-semibold bg-red-500/10 py-2 rounded-lg">{error}</p>}

                  {/* Search Result Output Box */}
                  {trackingApplication && (
                    <motion.div
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="border border-neutral-200/60 dark:border-white/5 rounded-2xl bg-white dark:bg-black/10 text-xs text-left"
                    >
                      <div className="bg-[#F5F5F7] dark:bg-white/5 px-4 py-3 font-bold border-b border-neutral-100 dark:border-white/5 flex justify-between items-center text-xs">
                        <span className="text-[#86868B]">Application Record</span>
                        <span className="font-mono text-neutral-400">#REF-{trackingApplication.id}</span>
                      </div>

                      <div className="p-4 space-y-3 text-xs leading-relaxed">
                        <div className="flex justify-between">
                          <span className="text-neutral-400">Candidate Name</span>
                          <span className="font-bold text-[#1D1D1F] dark:text-white">{trackingApplication.fullName}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-neutral-400">Program Track</span>
                          <span className="font-bold text-[#1D1D1F] dark:text-white">
                            {trackingApplication.departmentName}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-neutral-400 font-semibold text-xs">Vetting Clearance Status</span>
                          <span className={`px-2 py-0.5 rounded-full font-extrabold font-mono text-[9px] ${trackingApplication.status === "enrolled" ? "bg-emerald-500/10 text-emerald-500" :
                            trackingApplication.status === "reviewing" ? "bg-amber-500/10 text-amber-500" :
                              trackingApplication.status === "rejected" ? "bg-rose-500/10 text-rose-500" :
                                "bg-neutral-100 text-neutral-400"
                            }`}>
                            {trackingApplication.status.toUpperCase()}
                          </span>
                        </div>

                        {/* If unpaid status - let them pay instantly */}
                        {trackingApplication.paymentStatus === "unpaid" && (
                          <div className="border-t border-dashed border-neutral-100 dark:border-white/5 pt-3 mt-3 space-y-2">
                            <p className="text-[10px] text-amber-600 font-medium">⚠️ Entrance Vetting Invoice Unpaid. Clearance required to populate review list in dashboard.</p>
                            <button
                              type="button"
                              onClick={() => handleSandboxedFeePayment(trackingApplication.id)}
                              disabled={loading}
                              className="w-full bg-[#0071E3] hover:bg-[#0077ED] text-white py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                                <>
                                  <CreditCard size={12} />
                                  <span>Clear Entrance Invoice ($500)</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}

                        {/* ENROLLED/APPROVED matriculate workflow display credential pipeline trigger! */}
                        {trackingApplication.status === "enrolled" && (
                          <div className="border-t border-dashed border-[#34C759]/20 pt-3 mt-3 bg-gradient-to-br from-[#34C759]/10 to-indigo-500/5 p-3 rounded-xl space-y-3">
                            <h4 className="text-xs font-bold text-green-600 block">🎉 ADMISSION APPROVED & ENROLLED!</h4>
                            <p className="text-[10px] text-[#86868B] leading-normal font-sans">
                              Congratulations! Verification board has cleared scholastic dossier logs. Your UniERP Student Workspace is fully active.
                            </p>

                            <div className="bg-white/80 dark:bg-black/40 border border-neutral-100 dark:border-white/5 rounded-lg p-3 space-y-2 font-mono text-[11px]">
                              <div className="flex justify-between items-center text-[10px]">
                                <span className="text-neutral-400 font-sans">Sign In ID</span>
                                <span className="font-bold text-[#0071E3] select-all">{trackingApplication.rollNumberGenerated}</span>
                              </div>
                              <div className="flex justify-between items-center text-[10px]">
                                <span className="text-neutral-400 font-sans">Verification Pass token</span>
                                <span className="font-bold text-pink-600">student123</span>
                              </div>
                            </div>

                            <div className="bg-blue-500/10 text-blue-600 p-2.5 rounded-lg text-[9px] font-semibold flex gap-1 font-sans">
                              <AlertCircle size={12} className="shrink-0 mt-0.5" />
                              <span>Instructions: Click "Return to Sign In" below. Enter your Roll ID and password "student123" to begin changing password and registering courses!</span>
                            </div>
                          </div>
                        )}

                        {/* Rejected case */}
                        {trackingApplication.status === "rejected" && (
                          <div className="border-t border-dashed border-red-100 dark:border-white/5 pt-3 mt-3 p-3 bg-rose-500/5 rounded-xl">
                            <span className="font-bold text-rose-500 block">Application Rejected</span>
                            <p className="text-[10px] text-neutral-400 leading-normal mt-1 font-sans">
                              Remarks: {trackingApplication.reviewNotes || "Does not match university enrollment standards files."}
                            </p>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </div>
              )}

              {/* Reset to main login screen buttons */}
              <button
                type="button"
                onClick={() => { resetAdmissionStates(); setMode("login"); }}
                className="w-full bg-slate-900 hover:bg-black text-white dark:bg-white dark:text-black py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition-all active:scale-[0.98] mt-4"
              >
                <Undo2 size={14} />
                Return to Admin/Faculty Sign In
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-8 pt-6 border-t border-black/[0.04] dark:border-white/5 text-center">
          <p className="text-[10px] text-[#86868B] leading-relaxed">
            Academic Management System. <br />
            Access student schedules, attendance logs, timetables, academic records, and faculty tools.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
