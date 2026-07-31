import { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";
import Login from "./components/Login.tsx";
import Dashboard from "./components/Dashboard.tsx";
import Verify from "./components/Verify.tsx";
import Onboarding from "./components/Onboarding.tsx";
import LandingPage from "./components/LandingPage.tsx";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { ToastProvider } from "./context/ToastContext.tsx";
import api from "./lib/api.ts";
import { safeLocalStorage, STORAGE_KEYS } from "./lib/storage.ts";

function AnimatedRoutes({ user, handleLogin, handleLogout }: any) {
  const location = useLocation();
  const shouldReduceMotion = useReducedMotion();

  const animProps: any = shouldReduceMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { opacity: 0, filter: "blur(20px)" }, animate: { opacity: 1, filter: "blur(0px)" }, exit: { opacity: 0, filter: "blur(20px)" } };

  const transitionProps: any = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.6, ease: "circOut" };

  return (
    <AnimatePresence mode="wait" initial={false}>
      <div key={location.pathname}>
        <Routes location={location}>
          <Route
            path="/login"
            element={
              <motion.div {...animProps} transition={transitionProps}>
                {user ? <Navigate to="/portal" /> : <Login onLogin={handleLogin} />}
              </motion.div>
            }
          />
          <Route
            path="/verify"
            element={
              <motion.div {...animProps} transition={transitionProps}>
                <Verify />
              </motion.div>
            }
          />
          <Route
            path="/verify/degree/:verificationId"
            element={
              <motion.div {...animProps} transition={transitionProps}>
                <Verify />
              </motion.div>
            }
          />
          <Route
            path="/verify/transcript/:verificationId"
            element={
              <motion.div {...animProps} transition={transitionProps}>
                <Verify />
              </motion.div>
            }
          />
          <Route
            path="/verify/:hash"
            element={
              <motion.div {...animProps} transition={transitionProps}>
                <Verify />
              </motion.div>
            }
          />
          <Route
            path="/"
            element={
              <motion.div {...animProps} transition={transitionProps}>
                <LandingPage user={user} onLogout={handleLogout} />
              </motion.div>
            }
          />
          <Route
            path="/portal"
            element={
              <motion.div {...animProps} transition={transitionProps}>
                {user ? (
                  user.role === "student" && !user.isOnboarded ? (
                    <Navigate to="/onboarding" />
                  ) : (
                    <Dashboard user={user} onLogout={handleLogout} onUserUpdate={handleLogin} />
                  )
                ) : (
                  <Navigate to="/login" />
                )}
              </motion.div>
            }
          />
          <Route
            path="/onboarding"
            element={
              user && user.role === "student" && !user.isOnboarded ? (
                <Onboarding
                  user={user}
                  onComplete={(updatedUser) => {
                    handleLogin(updatedUser);
                    window.location.href = "/portal?onboarded=true";
                  }}
                />
              ) : (
                <Navigate to="/portal" />
              )
            }
          />
        </Routes>
      </div>
    </AnimatePresence>
  );
}

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Initial dark mode theme injection
    const isDarkSetting = safeLocalStorage.getItem<string | boolean>(STORAGE_KEYS.DARK_MODE, "false");
    const isDark = isDarkSetting === true || isDarkSetting === "true";
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }

    const residentToken = safeLocalStorage.getItem<string>(STORAGE_KEYS.AUTH_TOKEN, "") || localStorage.getItem("token");
    if (!residentToken) {
      console.log("[Auth] No resident token stored. Defaulting to guest state.");
      setUser(null);
      setLoading(false);
    } else {
      console.log("[Auth] Validating resident token on app startup...");
      api.get("/auth/profile")
        .then((res) => {
          console.log("[Auth] Startup token validation succeeded.");
          setUser(res.data);
          safeLocalStorage.setItem(STORAGE_KEYS.USER_CACHE, res.data);
          safeLocalStorage.setItem(STORAGE_KEYS.USER_ROLE, res.data?.role || "");
          setLoading(false);
        })
        .catch((err) => {
          console.warn("[Auth] Startup token invalid or expired. Resetting local session:", err.message);
          setUser(null);
          safeLocalStorage.removeItem(STORAGE_KEYS.USER_CACHE);
          safeLocalStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
          safeLocalStorage.removeItem(STORAGE_KEYS.USER_ROLE);
          localStorage.removeItem("token");
          setLoading(false);
        });
    }
  }, []);

  const handleLogin = (userData: any, tokenData?: string) => {
    if (!userData) return;
    setUser(userData);
    safeLocalStorage.setItem(STORAGE_KEYS.USER_CACHE, userData);
    safeLocalStorage.setItem(STORAGE_KEYS.USER_ROLE, userData.role || "");
    if (tokenData) {
      safeLocalStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, tokenData);
      localStorage.setItem("token", tokenData);
    }
  };

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
    } catch (err) {
      console.warn("Logout request failed:", err);
    }
    setUser(null);
    safeLocalStorage.removeItem(STORAGE_KEYS.USER_CACHE);
    safeLocalStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    safeLocalStorage.removeItem(STORAGE_KEYS.USER_ROLE);

    // Legacy support removal
    localStorage.removeItem("user");
    localStorage.removeItem("token");
  };

  if (loading) {
    const isDarkSetting = safeLocalStorage.getItem<string | boolean>(STORAGE_KEYS.DARK_MODE, "false");
    const isDark = isDarkSetting === true || isDarkSetting === "true";
    return (
      <div className={`min-h-screen flex flex-col items-center justify-center transition-colors duration-500 ${isDark ? "bg-black text-white" : "bg-[#F5F5F7] text-[#1D1D1F]"}`}>
        <div className="flex flex-col items-center space-y-6">
          <div className={`w-16 h-16 rounded-[24px] flex items-center justify-center shadow-md relative overflow-hidden ${isDark ? "bg-[#1D1D1F]/80 border border-white/5 text-blue-400" : "bg-white text-blue-600"}`}>
            <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/10 to-transparent animate-pulse" />
            <span className="text-2xl font-bold font-serif tracking-tighter">U</span>
          </div>
          <div className="flex flex-col items-center space-y-1">
            <h1 className="text-xs font-bold uppercase tracking-[0.2em] opacity-80">UniERP Workstation</h1>
            <p className="text-[9px] text-[#86868B] font-mono">Synchronizing workspace...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <ToastProvider>
        <div className="min-h-screen bg-[#F5F5F7] dark:bg-black font-sans text-slate-900 dark:text-white selection:bg-blue-100 overflow-hidden transition-colors duration-500">
          <AnimatedRoutes user={user} handleLogin={handleLogin} handleLogout={handleLogout} />
        </div>
      </ToastProvider>
    </Router>
  );
}
