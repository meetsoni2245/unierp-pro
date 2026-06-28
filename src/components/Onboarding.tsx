import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Camera,
  ChevronRight,
  BarChart2,
  CreditCard,
  Search,
  ArrowRight,
  ShieldCheck,
  Check
} from "lucide-react";
import { cn } from "../lib/utils";
import api from "../lib/api";
import { useToast } from "../context/ToastContext.tsx";
import { safeSessionStorage, STORAGE_KEYS } from "../lib/storage.ts";

const STEPS = ["greeting", "identity", "tour"];

const TOUR_STEPS = [
  {
    title: "Your Academic Pulse.",
    description: "Keep track of your GPA, attendance, and course progress in real-time. No more guessing.",
    icon: <BarChart2 className="text-blue-500" size={32} />,
    color: "bg-blue-500/10"
  },
  {
    title: "Financial Control.",
    description: "Manage your fees and transactions with a single tap. Clear dues and unlock your reports instantly.",
    icon: <CreditCard className="text-emerald-500" size={32} />,
    color: "bg-emerald-500/10"
  },
  {
    title: "Spotlight Intelligence.",
    description: "Press ⌘K anywhere to search students, courses, or ask our AI for deep campus insights.",
    icon: <Search className="text-purple-500" size={32} />,
    color: "bg-purple-500/10"
  }
];

export default function Onboarding({ user, onComplete }: { user: any, onComplete: (userData: any) => void }) {
  const initialDraft = safeSessionStorage.getItem<any>(
    STORAGE_KEYS.ONBOARDING_DRAFT,
    null
  );
  const toast = useToast();
  const [step, setStep] = useState(
    () => initialDraft?.step ?? 0
  );
  const [profilePicture, setProfilePicture] = useState<string | null>(
    () => initialDraft?.profilePicture ?? null
  );
  const [bio, setBio] = useState(
    () => initialDraft?.bio ?? ""
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [tourIndex, setTourIndex] = useState(0);
  const [activationData, setActivationData] = useState<{
    enrolledCourses: any[];
    student: any;
  } | null>(null);

  const isRestoringDraft = useRef(true);

  // Restore Student onboarding draft progress from sessionStorage on mount
  useEffect(() => {
    try {
      const draft = safeSessionStorage.getItem<any>(STORAGE_KEYS.ONBOARDING_DRAFT, null);
      if (draft) {
        console.log("[Onboarding] Restoring auto-cached draft progress step:", draft.step);
      }
    } catch (e) {
      console.warn("Could not restore student onboarding progress template:", e);
    }
    isRestoringDraft.current = false;
  }, []);
  /**
   * Intentional autosave effect.
   * Persists onboarding progress and draft data to sessionStorage.
   * Centralizing autosave in one effect avoids duplicating storage
   * writes across multiple onboarding inputs and steps.
   */
  // Sync draft dynamically as student completes steps
  useEffect(() => {
    if (isRestoringDraft.current) return;
    if (step > 0 || profilePicture || bio) {
      safeSessionStorage.setItem(STORAGE_KEYS.ONBOARDING_DRAFT, {
        step,
        profilePicture,
        bio
      });
    }
  }, [step, profilePicture, bio]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error("Image size exceeds 2MB. Please select a smaller photo.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePicture(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleComplete = async () => {
    setIsSubmitting(true);
    try {
      const res = await api.post("/me/onboard", {
        profilePicture,
        bio
      });

      // Clear auto-draft on successful database synchronization
      safeSessionStorage.removeItem(STORAGE_KEYS.ONBOARDING_DRAFT);

      if (res.data && res.data.enrolledCourses) {
        setActivationData({
          enrolledCourses: res.data.enrolledCourses,
          student: res.data.student
        });
        toast.success("Identity onboarded & core academic courses successfully registered!");
      } else {
        const updatedUser = { ...user, isOnboarded: true, profilePicture };
        toast.success("Identity onboarded successfully! Transferring to student workstation.");
        onComplete(updatedUser);
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || "Onboarding failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };



  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center overflow-hidden bg-white">
      {/* Animated Mesh Gradient Background */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none opacity-40">
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            rotate: [0, 90, 0],
            x: [0, 100, 0],
            y: [0, -50, 0],
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute -top-[20%] -left-[10%] w-[80%] h-[80%] rounded-full bg-[#f5f5f7] blur-[120px]"
        />
        <motion.div
          animate={{
            scale: [1, 1.1, 1],
            rotate: [0, -45, 0],
            x: [0, -80, 0],
            y: [0, 70, 0],
          }}
          transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
          className="absolute -bottom-[10%] -right-[10%] w-[70%] h-[70%] rounded-full bg-blue-50 blur-[100px]"
        />
      </div>

      <AnimatePresence mode="wait">
        {activationData ? (
          <motion.div
            key="activation-confirmation"
            initial={{ opacity: 0, scale: 0.95, filter: "blur(10px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 1.05, filter: "blur(10px)" }}
            transition={{ duration: 0.8, ease: "circOut" }}
            className="relative z-10 w-full max-w-2xl px-6"
          >
            <div className="bg-white/90 dark:bg-[#1C1C1E]/90 backdrop-blur-xl rounded-[40px] p-10 border border-[#D2D2D7]/50 dark:border-white/5 shadow-2xl text-center space-y-6">

              <div className="flex justify-center">
                <motion.div
                  animate={{ scale: [0.95, 1.05, 0.95] }}
                  transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                  className="w-20 h-20 bg-green-500/10 dark:bg-green-500/20 text-green-500 rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(34,197,94,0.15)]"
                >
                  <ShieldCheck size={44} strokeWidth={1.5} />
                </motion.div>
              </div>

              <div>
                <h2 className="text-3xl font-bold tracking-tight text-[#1D1D1F] dark:text-white mb-2 font-rounded">
                  Academic Account Activated!
                </h2>
                <p className="text-xs text-[#86868B] max-w-md mx-auto">
                  Your identity verification has been completed by the UniERP Academic Registrar. Your student workstation and course registration lines are now live.
                </p>
              </div>

              <div className="bg-[#F5F5F7] dark:bg-white/5 rounded-2xl p-5 text-left border border-black/[0.02] dark:border-white/5 grid grid-cols-2 gap-4">
                <div>
                  <span className="block text-[9px] font-bold text-[#86868B] uppercase tracking-wider mb-0.5">STUDENT NAME</span>
                  <span className="text-sm font-bold text-[#1D1D1F] dark:text-white truncate block">{user?.fullName}</span>
                </div>
                <div>
                  <span className="block text-[9px] font-bold text-[#86868B] uppercase tracking-wider mb-0.5">ROLL IDENTITY</span>
                  <span className="text-sm font-bold font-mono text-[#0071E3] truncate block">{activationData.student?.rollNumber || "DEPT-YEAR-001"}</span>
                </div>
                <div>
                  <span className="block text-[9px] font-bold text-[#86868B] uppercase tracking-wider mb-0.5">CURRENT LEVEL</span>
                  <span className="text-xs font-semibold text-[#1D1D1F] dark:text-white block">Semester {activationData.student?.currentSemester || 1}</span>
                </div>
                <div>
                  <span className="block text-[9px] font-bold text-[#86868B] uppercase tracking-wider mb-0.5">SYSTEM STATUS</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-green-500/10 text-green-500 rounded-md inline-block">FULL COHORT ACTIVE</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3 px-1 text-left">
                  <span className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider">
                    Automated Course Enrollment ({activationData.enrolledCourses.length})
                  </span>
                  <span className="text-[10px] text-[#86868B]">Semester {activationData.student?.currentSemester || 1} Core Curriculum</span>
                </div>

                <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                  {activationData.enrolledCourses.length === 0 ? (
                    <div className="text-center py-4 bg-[#F5F5F7] dark:bg-[#1E1E1F] rounded-xl text-neutral-400 text-xs italic">
                      No active courses found for registration in your department.
                    </div>
                  ) : (
                    activationData.enrolledCourses.map((course: any, idx: number) => (
                      <div
                        key={course.id || idx}
                        className="bg-[#F5F5F7] dark:bg-white/5 border border-black/[0.01] dark:border-white/5 rounded-xl p-3 flex items-center justify-between text-left"
                      >
                        <div className="truncate pr-4">
                          <span className="text-[9px] font-bold font-mono bg-blue-500/10 text-blue-500 px-1.5 py-0.5 rounded mr-2 inline-block">
                            {course.code}
                          </span>
                          <span className="text-xs font-bold text-[#1D1D1F] dark:text-white truncate">
                            {course.name}
                          </span>
                        </div>
                        <div className="flex items-center space-x-2 shrink-0">
                          <span className="text-[10px] font-mono text-[#86868B] font-semibold">{course.credits} Credits</span>
                          <span className="p-0.5 bg-green-500/10 text-green-500 rounded-full inline-block">
                            <Check size={12} strokeWidth={3} />
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <p className="text-[10px] text-[#86868B] mt-2 text-left leading-normal">
                  ✔️ Core course modules, classroom allocations, and weekly timetables have been automatically synchronized based on your Department cohort.
                </p>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => {
                    const updatedUser = { ...user, isOnboarded: true, profilePicture };
                    onComplete(updatedUser);
                  }}
                  className="apple-button w-full h-14 text-base font-bold rounded-full relative overflow-hidden shadow-[0_20px_50px_rgba(0,113,227,0.3)] hover:shadow-[0_20px_50px_rgba(0,113,227,0.5)] cursor-pointer"
                >
                  Enter UniERP Workspace
                </button>
              </div>

            </div>
          </motion.div>
        ) : (
          <>
            {step === 0 && (
              <motion.div
                key="step-0"
                initial={{ opacity: 0, y: 20, filter: "blur(10px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -20, filter: "blur(10px)" }}
                transition={{ duration: 1.2, ease: [0.24, 0.25, 0.05, 1] }}
                className="relative z-10 text-center max-w-2xl px-6"
              >
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.5, duration: 1 }}
                  className="mb-8"
                >
                  <div className="w-20 h-20 bg-black rounded-[22px] flex items-center justify-center mx-auto shadow-2xl">
                    <ShieldCheck color="white" size={40} strokeWidth={1} />
                  </div>
                </motion.div>
                <h1 className="text-6xl font-bold tracking-tight text-[#1D1D1F] mb-6 leading-tight">
                  Hello, {user.fullName.split(" ")[0]}.<br />
                  <span className="text-[#86868B]">Welcome to your future.</span>
                </h1>
                <p className="text-xl text-[#86868B] mb-12 max-w-lg mx-auto leading-relaxed">
                  Experience the next generation of campus management, designed for the modern student.
                </p>
                <button
                  onClick={() => setStep(1)}
                  className="apple-button h-14 px-10 text-lg group shadow-[0_20px_50px_rgba(0,113,227,0.3)]"
                >
                  Get Started <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform" />
                </button>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, scale: 0.95, filter: "blur(10px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 1.05, filter: "blur(10px)" }}
                transition={{ duration: 0.8, ease: "circOut" }}
                className="relative z-10 text-center w-full max-w-xl px-6"
              >
                <h2 className="text-4xl font-bold tracking-tight text-[#1D1D1F] mb-4">Set your identity.</h2>
                <p className="text-[#86868B] mb-12">Your profile picture will be used for your smart ID card and dashboard.</p>

                <div className="relative w-48 h-48 mx-auto mb-8 group">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                  />
                  <div className={cn(
                    "w-full h-full rounded-full border-2 border-dashed flex items-center justify-center overflow-hidden transition-all duration-500",
                    profilePicture ? "border-blue-500 bg-white" : "border-[#D2D2D7] bg-[#F5F5F7] group-hover:border-blue-400 group-hover:bg-blue-50/30"
                  )}>
                    {profilePicture ? (
                      <img src={profilePicture} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <div className="flex flex-col items-center">
                        <Camera className="text-[#86868B] mb-2" size={32} strokeWidth={1} />
                        <span className="text-xs font-semibold text-[#86868B]">DROP PHOTO</span>
                      </div>
                    )}
                  </div>
                  {profilePicture && (
                    <div className="absolute bottom-2 right-2 bg-blue-500 text-white p-2 rounded-full shadow-lg z-30">
                      <Check size={16} strokeWidth={3} />
                    </div>
                  )}
                </div>

                <div className="max-w-md mx-auto mb-12">
                  <textarea
                    placeholder="Write a short bio about yourself (optional)..."
                    className="w-full h-24 p-4 rounded-2xl bg-[#F5F5F7] border border-[#D2D2D7] focus:border-blue-500 outline-none transition-all resize-none text-[#1D1D1F] text-sm"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                  />
                </div>

                <button
                  onClick={() => setStep(2)}
                  className="apple-button h-14 px-10 text-lg shadow-xl"
                >
                  Continue
                </button>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, x: 50, filter: "blur(10px)" }}
                animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.8, ease: "circOut" }}
                className="relative z-10 w-full max-w-4xl px-8"
              >
                <div className="text-center mb-16">
                  <h2 className="text-4xl font-bold tracking-tight text-[#1D1D1F] mb-4">A quick tour.</h2>
                  <p className="text-[#86868B]">Everything you need, exactly where you expect it.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-20">
                  {TOUR_STEPS.map((s, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.2 + 0.3 }}
                      className="bg-white rounded-[40px] p-10 border border-[#D2D2D7]/50 shadow-[0_20px_40px_rgba(0,0,0,0.05)] hover:shadow-[0_40px_80px_rgba(0,0,0,0.1)] transition-all duration-500 hover:-translate-y-2 group"
                    >
                      <div className={cn("w-16 h-16 rounded-2xl flex items-center justify-center mb-8 transition-transform duration-500 group-hover:scale-110", s.color)}>
                        {s.icon}
                      </div>
                      <h3 className="text-xl font-bold mb-4 text-[#1D1D1F]">{s.title}</h3>
                      <p className="text-[#86868B] leading-relaxed text-sm">{s.description}</p>
                    </motion.div>
                  ))}
                </div>

                <div className="flex flex-col items-center">
                  <button
                    disabled={isSubmitting}
                    onClick={handleComplete}
                    className={cn(
                      "apple-button h-16 px-12 text-xl font-bold rounded-full relative overflow-hidden transition-all duration-700",
                      "shadow-[0_0_20px_rgba(0,113,227,0.3)] hover:shadow-[0_0_40px_rgba(0,113,227,0.6)]",
                      "after:absolute after:inset-0 after:bg-white after:opacity-0 hover:after:opacity-10 after:transition-opacity",
                      "animate-pulse hover:animate-none font-rounded"
                    )}
                    style={{ fontFamily: "'SF Pro Rounded', 'Outfit', sans-serif" }}
                  >
                    {isSubmitting ? (
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                      >
                        <ArrowRight />
                      </motion.div>
                    ) : (
                      <span className="flex items-center">
                        Enjoy your Campus <SparkleIcon />
                      </span>
                    )}
                  </button>
                </div>
              </motion.div>
            )}
          </>
        )}
      </AnimatePresence>

      {/* Progress Indicator */}
      {!activationData && (
        <div className="fixed bottom-12 left-1/2 -translate-x-1/2 flex space-x-2">
          {STEPS.map((_, i) => (
            <div
              key={i}
              className={cn(
                "h-1.5 rounded-full transition-all duration-500",
                step === i ? "w-8 bg-black" : "w-1.5 bg-[#D2D2D7]"
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function SparkleIcon() {
  return (
    <motion.div
      animate={{
        scale: [1, 1.3, 1],
        opacity: [0.5, 1, 0.5]
      }}
      transition={{ repeat: Infinity, duration: 2 }}
      className="ml-3 text-yellow-400"
    >
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <path d="M10 0L12.5 7.5L20 10L12.5 12.5L10 20L7.5 12.5L0 10L7.5 7.5L10 0Z" fill="currentColor" />
      </svg>
    </motion.div>
  );
}
