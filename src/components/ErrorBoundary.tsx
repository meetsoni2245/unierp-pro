import React, { ErrorInfo, ReactNode } from "react";
import {
  AlertTriangle,
  RefreshCw,
  Trash2,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  FileCode2,
  Bug,
  Globe,
  CornerDownRight,
  ShieldAlert,
  Info
} from "lucide-react";
import { cn } from "../lib/utils.ts";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  showDiagnostics: boolean;
}

export class ErrorBoundary extends React.Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
    showDiagnostics: false
  };

  public static getDerivedStateFromError(error: Error): State {
    // Update state so the next render will show the fallback UI.
    return { hasError: true, error, errorInfo: null, showDiagnostics: false };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({
      error,
      errorInfo
    });
    console.error("Uncaught error caught by ErrorBoundary:", error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleClearAndReset = () => {
    localStorage.clear();
    sessionStorage.clear();
    window.location.href = "/login";
  };

  public render() {
    if (this.state.hasError) {
      // Inline styling backup just in case tailwind theme config is interrupted by crash
      const isDarkMode = localStorage.getItem("darkMode") === "true";

      return (
        <div className={cn(
          "min-h-screen font-sans flex flex-col justify-between p-8 md:p-12 transition-colors duration-500",
          isDarkMode ? "bg-black text-white" : "bg-[#F5F5F7] text-[#1D1D1F]"
        )}>
          {/* Header context */}
          <div className="max-w-5xl mx-auto w-full flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className={cn(
                "w-6 h-6 rounded-md flex items-center justify-center font-bold text-xs",
                isDarkMode ? "bg-white text-black" : "bg-black text-white"
              )}>
                U
              </div>
              <span className="font-semibold text-sm tracking-tight">UniERP Engine</span>
            </div>

            <a
              href="mailto:support@unierp.com"
              className="text-xs text-[#86868B] hover:underline"
            >
              Contact University System Admin
            </a>
          </div>

          {/* Focal recovery center */}
          <div className="max-w-4xl mx-auto w-full py-12 md:py-20 space-y-10">

            {/* Soft tinted error statement */}
            <div className="space-y-4">
              <div className="inline-flex items-center space-x-2 p-1 px-3 bg-red-500/10 text-red-500 rounded-full font-bold text-[10px] uppercase tracking-wider">
                <ShieldAlert size={12} />
                <span>Runtime Boundary Intervention</span>
              </div>

              <h1 className="text-4xl md:text-5xl font-black tracking-tight leading-none">
                Something went wrong.
              </h1>
              <p className="text-sm md:text-base text-[#86868B] max-w-xl leading-relaxed">
                An unhandled application error occurred in this view. The UniERP kernel isolated this thread safely to preserve active academic records.
              </p>
            </div>

            {/* Recovery actions center in modern Apple list styles */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">

              <button
                onClick={this.handleReload}
                type="button"
                className={cn(
                  "p-5 rounded-3xl border text-left transition-all duration-300 hover:scale-[1.01] hover:shadow-sm cursor-pointer flex gap-4 items-center",
                  isDarkMode
                    ? "bg-[#1C1C1E] border-white/10 hover:bg-white/10"
                    : "bg-white border-black/[0.05] hover:bg-gray-50 text-black shadow-sm"
                )}
              >
                <div className="p-3 bg-blue-500/10 text-blue-500 rounded-2xl shrink-0">
                  <RefreshCw size={18} />
                </div>
                <div>
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#86868B]">Soft Restart</h4>
                  <p className="font-bold text-sm mt-0.5">Attempt Interface Reload</p>
                  <p className="text-[10.5px] text-[#86868B] mt-0.5 leading-normal">Safest option. Restores layout caches and reconnects network sockets.</p>
                </div>
              </button>

              <button
                onClick={this.handleClearAndReset}
                type="button"
                className={cn(
                  "p-5 rounded-3xl border text-left transition-all duration-300 hover:scale-[1.01] hover:shadow-sm cursor-pointer flex gap-4 items-center",
                  isDarkMode
                    ? "bg-[#1C1C1E] border-white/10 hover:bg-white/10"
                    : "bg-white border-black/[0.05] hover:bg-gray-50 text-black shadow-sm"
                )}
              >
                <div className="p-3 bg-red-500/10 text-red-500 rounded-2xl shrink-0">
                  <Trash2 size={18} />
                </div>
                <div>
                  <h4 className="font-bold text-xs uppercase tracking-wider text-red-500">Hard recovery</h4>
                  <p className="font-bold text-sm mt-0.5 text-red-500">Sign Out & Clear Cache</p>
                  <p className="text-[10.5px] text-[#86868B] mt-0.5 leading-normal">Resolves authentication issues, expired tokens, or stale configuration profiles.</p>
                </div>
              </button>

            </div>

            {/* Diagnostics Accordion */}
            <div className={cn(
              "rounded-[28px] border overflow-hidden",
              isDarkMode ? "bg-white/[0.02] border-white/5" : "bg-white border-black/[0.04] shadow-sm"
            )}>
              <button
                onClick={() => this.setState(prev => ({ showDiagnostics: !prev.showDiagnostics }))}
                type="button"
                className="w-full p-5 flex items-center justify-between text-xs font-bold leading-normal text-[#86868B] tracking-tight hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
              >
                <div className="flex items-center space-x-2">
                  <Bug size={14} className="text-amber-500" />
                  <span>Technical Diagnostics & Stack Trace</span>
                </div>
                {this.state.showDiagnostics ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>

              {this.state.showDiagnostics && (
                <div className="p-5 pt-0 border-t border-black/[0.03] dark:border-white/5 space-y-4">
                  <div className="space-y-1 mt-4">
                    <span className="text-[9px] font-bold uppercase tracking-widest text-[#86868B]">Message</span>
                    <p className="font-mono text-xs text-red-500 bg-red-500/5 p-3 rounded-xl border border-red-500/10 max-h-24 overflow-x-auto">
                      {this.state.error?.toString() || "Unknown error detected in isolated thread."}
                    </p>
                  </div>

                  {this.state.errorInfo && (
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold uppercase tracking-widest text-[#86868B]">Stack trace logs</span>
                      <pre className="font-mono text-[10px] break-all leading-relaxed p-4 bg-black text-emerald-400 rounded-xl overflow-x-auto max-h-56">
                        {this.state.errorInfo.componentStack}
                      </pre>
                    </div>
                  )}

                  <div className="flex items-center space-x-1.5 p-3 bg-blue-500/5 border border-blue-500/10 rounded-xl text-[10.5px] leading-relaxed text-blue-500">
                    <Info size={14} className="shrink-0" />
                    <span>Diagnostics contains telemetry designed purely to help the development team resolve software defects. Your university records remain completely secure.</span>
                  </div>
                </div>
              )}
            </div>

          </div>

          {/* Minimal Footer */}
          <div className="max-w-5xl mx-auto w-full text-center py-6 border-t border-black/[0.03] dark:border-white/5 text-[10px] text-[#86868B] tracking-tight">
            UniERP Pro • Safeguarded Sandbox Context • Running at Port 3000
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
