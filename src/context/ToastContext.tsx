import React, { createContext, use, useState, useCallback, useMemo } from "react";
import { AnimatePresence, LazyMotion, m, domAnimation } from "motion/react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export interface Toast {
  id: string;
  message: string;
  type: "success" | "error" | "info";
  duration?: number;
}

interface ToastContextType {
  success: (message: string, duration?: number) => void;
  error: (message: string, duration?: number) => void;
  info: (message: string, duration?: number) => void;
  addToast: (message: string, type: "success" | "error" | "info", duration?: number) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function useToast() {
  const context = use(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const addToast = useCallback((message: string, type: "success" | "error" | "info", duration = 4000) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type, duration }]);

    setTimeout(() => {
      removeToast(id);
    }, duration);
  }, [removeToast]);

  const success = useCallback((message: string, duration?: number) => {
    addToast(message, "success", duration);
  }, [addToast]);

  const error = useCallback((message: string, duration?: number) => {
    addToast(message, "error", duration);
  }, [addToast]);

  const info = useCallback((message: string, duration?: number) => {
    addToast(message, "info", duration);
  }, [addToast]);

  const toastValue = useMemo(() => ({ success, error, info, addToast }), [success, error, info, addToast]);

  return (
    <ToastContext.Provider value={toastValue}>
      {children}

      {/* Toast Render Center */}
      <div className="fixed top-6 right-6 z-50 flex flex-col gap-3 pointer-events-none max-w-sm w-full font-sans">
        <LazyMotion features={domAnimation}>
          <AnimatePresence mode="popLayout">
            {toasts.map((toast) => {
              let icon = <Info size={18} className="text-blue-500 shrink-0" />;
              let borderClass = "border-black/[0.05] dark:border-white/10";
              let bgClass = "bg-white/95 dark:bg-[#1E1E1F]/95 shadow-[0_10px_30px_rgba(0,0,0,0.08)] dark:shadow-[0_10px_35px_rgba(0,0,0,0.3)] text-[#1D1D1F] dark:text-white";

              if (toast.type === "success") {
                icon = <CheckCircle2 size={18} className="text-[#34C759] shrink-0" />;
              } else if (toast.type === "error") {
                icon = <AlertCircle size={18} className="text-[#FF3B30] shrink-0" />;
              }

              return (
                <m.div
                  key={toast.id}
                  layout
                  initial={{ opacity: 0, y: -20, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.15 } }}
                  transition={{ type: "spring", stiffness: 350, damping: 25 }}
                  className={`pointer-events-auto flex items-start gap-3 p-4 rounded-2xl border ${borderClass} ${bgClass} backdrop-blur-md`}
                >
                  <div className="mt-0.5">{icon}</div>
                  <div className="flex-1 text-xs font-semibold leading-relaxed pr-1">
                    {toast.message}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeToast(toast.id)}
                    className="opacity-40 hover:opacity-100 transition-opacity p-0.5 hover:bg-black/5 dark:hover:bg-white/10 rounded-lg"
                  >
                    <X size={14} />
                  </button>
                </m.div>
              );
            })}
          </AnimatePresence>
        </LazyMotion>
      </div>
    </ToastContext.Provider>
  );
}
