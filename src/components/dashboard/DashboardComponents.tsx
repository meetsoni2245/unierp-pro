import React, { useState, useEffect } from "react";
import {
    ChevronDown,
    ChevronUp,
    Clock,
    Mail,
    Phone,
    ShieldCheck
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import api from "../../lib/api.ts";
import { cn } from "../../lib/utils.ts";

export function NavItem({ icon, label, active, onClick, className, darkMode }: any) {
    return (
        <button type="button" onClick={onClick} className={cn(
            "w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl transition-all duration-200",
            active ? "bg-[#0071E3] text-white shadow-[0_4px_12px_rgba(0,113,227,0.3)]" : (darkMode ? "text-white/60 hover:bg-white/5" : "text-[#1D1D1F] hover:bg-black/[0.05] opacity-70"),
            className
        )}>
            {icon}
            <span className="text-sm font-medium">{label}</span>
        </button>
    );
}

export function StatCard({ title, value, change, icon, darkMode, loading }: any) {
    if (loading) {
        return (
            <div className={cn(
                "transition-all duration-300 animate-pulse flex flex-col justify-between h-44 p-5 rounded-[20px] border shadow-sm",
                darkMode ? "bg-[#12141C] border-white/10 shadow-none" : "bg-white border-slate-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
            )}>
                <div>
                    <div className={cn(
                        "w-10 h-10 rounded-[12px] mb-5 transition-colors",
                        darkMode ? "bg-white/10" : "bg-slate-100"
                    )} />
                    <div className={cn(
                        "h-3.5 w-20 rounded-md mb-2",
                        darkMode ? "bg-white/10" : "bg-slate-200"
                    )} />
                    <div className={cn(
                        "h-7 w-28 rounded-md",
                        darkMode ? "bg-white/20" : "bg-slate-300"
                    )} />
                </div>
                <div className={cn(
                    "h-5 w-24 rounded-full mt-4",
                    darkMode ? "bg-white/10" : "bg-slate-100"
                )} />
            </div>
        );
    }

    return (
        <div className={cn(
            "transition-all duration-300 flex flex-col justify-between p-5 rounded-[20px] border shadow-sm hover:shadow-md",
            darkMode
                ? "bg-[#12141C] border-white/10 text-white shadow-none hover:border-white/20"
                : "bg-white border-slate-200/90 text-slate-900 shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:border-slate-300"
        )}>
            <div>
                <div className={cn(
                    "w-10 h-10 rounded-[12px] flex items-center justify-center mb-3.5 transition-colors",
                    darkMode ? "bg-white/5 border border-white/10 text-white" : "bg-slate-100/90 border border-slate-200/80 text-slate-800"
                )}>{icon}</div>
                <p className={cn("text-[13px] font-semibold tracking-tight", darkMode ? "text-slate-400" : "text-slate-600")}>{title}</p>
                <h4 className={cn(
                    "text-3xl font-extrabold tracking-tight mt-1 transition-colors",
                    darkMode ? "text-white" : "text-slate-900"
                )}>{value}</h4>
            </div>
            <p className={cn(
                "text-[11px] mt-3 font-bold w-fit px-2.5 py-0.5 rounded-full transition-colors border",
                darkMode ? "bg-white/5 text-slate-300 border-white/10" : "bg-slate-100/80 text-slate-700 border-slate-200/80"
            )}>{change}</p>
        </div>
    );
}

export function DashboardSkeleton({ darkMode, userRole }: { darkMode: boolean; userRole: string }) {
    return (
        <div className="max-w-[1400px] mx-auto space-y-8 animate-pulse">
            {/* Overview Header Skeleton */}
            <div className="space-y-3">
                <div className={cn("h-10 w-48 rounded-2xl", darkMode ? "bg-white/10" : "bg-black/[0.05]")} />
                <div className={cn("h-5 w-80 rounded-xl", darkMode ? "bg-white/5" : "bg-black/[0.02]")} />
            </div>

            <div className="grid grid-cols-12 gap-6">
                {/* Left column - Cards & Chart */}
                <div className="col-span-12 lg:col-span-8 space-y-6">
                    {/* Stat Cards Skeleton row */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {Array.from({ length: 3 }).map((_, i) => (
                            <div
                                key={i}
                                className={cn(
                                    "p-6 rounded-[32px] border h-44 flex flex-col justify-between transition-colors duration-500",
                                    darkMode ? "bg-[#1D1D1F] border-white/5 shadow-none" : "bg-white border-black/[0.03]"
                                )}
                            >
                                <div>
                                    <div className={cn("w-10 h-10 rounded-[12px] mb-5", darkMode ? "bg-white/10" : "bg-black/[0.03]")} />
                                    <div className={cn("h-3 w-16 rounded-md mb-2", darkMode ? "bg-white/10" : "bg-black/[0.03]")} />
                                    <div className={cn("h-6 w-24 rounded-md", darkMode ? "bg-white/20" : "bg-black/[0.05]")} />
                                </div>
                                <div className={cn("h-4 w-20 rounded-full", darkMode ? "bg-white/10" : "bg-black/[0.03]")} />
                            </div>
                        ))}
                    </div>

                    {/* Massive bento-card chart skeleton */}
                    <div
                        className={cn(
                            "bento-card h-[450px] !p-8 flex flex-col justify-between transition-colors duration-500",
                            darkMode ? "bg-[#1D1D1F] border-white/5 shadow-none" : "bg-white border-black/[0.03]"
                        )}
                    >
                        <div className="flex justify-between items-start">
                            <div className="space-y-2">
                                <div className={cn("h-5 w-40 rounded-lg", darkMode ? "bg-white/10" : "bg-black/[0.04]")} />
                                <div className={cn("h-3.5 w-60 rounded-md", darkMode ? "bg-white/5" : "bg-black/[0.02]")} />
                            </div>
                            <div className="flex space-x-3">
                                <div className={cn("h-8 w-24 rounded-full", darkMode ? "bg-white/10" : "bg-black/[0.04]")} />
                                <div className={cn("h-8 w-24 rounded-full", darkMode ? "bg-white/10" : "bg-black/[0.04]")} />
                            </div>
                        </div>

                        {/* Fake wave/graph shapes to look like real Apple chart skeleton */}
                        <div className="flex-1 w-full flex items-end justify-between h-[280px] pt-12 pb-4 px-2 relative">
                            {/* Fake horizontal grid lines */}
                            <div className="absolute inset-x-0 top-1/4 h-px border-t border-dashed border-black/[0.05] dark:border-white/5" />
                            <div className="absolute inset-x-0 top-2/4 h-px border-t border-dashed border-black/[0.05] dark:border-white/5" />
                            <div className="absolute inset-x-0 top-3/4 h-px border-t border-dashed border-black/[0.05] dark:border-white/5" />

                            {/* Pulsing bars mimicking AreaChart */}
                            {Array.from({ length: 7 }).map((_, i) => {
                                const heights = ["h-24", "h-32", "h-40", "h-36", "h-28", "h-44", "h-36"];
                                return (
                                    <div key={i} className="flex flex-col items-center space-y-3 w-12 mr-1">
                                        <div className={cn("w-2 rounded-full", heights[i], darkMode ? "bg-[#0071E3]/20" : "bg-[#0071E3]/10")} />
                                        <div className={cn("h-3 w-8 rounded-md", darkMode ? "bg-white/5" : "bg-black/[0.02]")} />
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Right column - sidebar skeletons */}
                <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
                    {(userRole === "admin" || userRole === "faculty") && (
                        <div
                            className={cn(
                                "bento-card h-[180px] p-6 flex flex-col justify-between transition-colors duration-500",
                                darkMode ? "bg-[#1D1D1F] border-white/5 shadow-none" : "bg-white border-black/[0.03]"
                            )}
                        >
                            <div className="space-y-2">
                                <div className={cn("h-5 w-28 rounded-lg", darkMode ? "bg-white/10" : "bg-black/[0.04]")} />
                                <div className={cn("h-3.5 w-full rounded-md", darkMode ? "bg-white/5" : "bg-black/[0.02]")} />
                                <div className={cn("h-3.5 w-2/3 rounded-md", darkMode ? "bg-white/5" : "bg-black/[0.02]")} />
                            </div>
                            <div className={cn("h-10 w-full rounded-xl", darkMode ? "bg-white/10" : "bg-[#0071E3]")} />
                        </div>
                    )}

                    <div
                        className={cn(
                            "bento-card h-[310px] p-6 flex flex-col justify-between transition-colors duration-500",
                            darkMode ? "bg-[#1D1D1F] border-white/5 shadow-none" : "bg-white border-black/[0.03]"
                        )}
                    >
                        <div className={cn("h-5 w-24 rounded-lg mb-6", darkMode ? "bg-white/10" : "bg-black/[0.04]")} />
                        <div className="space-y-5 flex-1">
                            {Array.from({ length: 3 }).map((_, i) => (
                                <div key={i} className="flex items-center space-x-4">
                                    <div className={cn("w-3.5 h-12 rounded-full", i === 0 ? "bg-[#0071E3]" : (darkMode ? "bg-white/10" : "bg-black/[0.05]"))} />
                                    <div className="flex-1 space-y-2">
                                        <div className={cn("h-4 w-36 rounded-md", darkMode ? "bg-white/10" : "bg-black/[0.04]")} />
                                        <div className={cn("h-3 w-24 rounded-sm", darkMode ? "bg-white/5" : "bg-black/[0.02]")} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div
                        className={cn(
                            "bento-card h-[160px] p-6 flex flex-col justify-between text-white transition-colors duration-500",
                            darkMode ? "bg-[#0071E3]/20 border border-[#0071E3]/15" : "bg-black"
                        )}
                    >
                        <div className="space-y-2 box-border">
                            <div className="h-5 w-20 rounded-lg bg-white/20" />
                            <div className="h-3.5 w-full rounded-md bg-white/10" />
                            <div className="h-3.5 w-3/4 rounded-md bg-white/10" />
                        </div>
                        <div className="h-10 w-full rounded-xl bg-white" />
                    </div>
                </div>
            </div>
        </div>
    );
}

export function StudentRowSkeleton({ darkMode, isEven }: any) {
    return (
        <tr className={cn(
            "animate-pulse transition-opacity duration-300",
            isEven ? (darkMode ? "bg-white/[0.02]" : "bg-[#FBFBFD]") : (darkMode ? "bg-transparent" : "bg-white")
        )}>
            <td className="px-8 py-5">
                <div className="flex items-center space-x-3">
                    <div className={cn(
                        "w-9 h-9 rounded-full",
                        darkMode ? "bg-white/10" : "bg-black/[0.05]"
                    )} />
                    <div className={cn(
                        "h-4 w-28 rounded-md",
                        darkMode ? "bg-white/10" : "bg-black/[0.05]"
                    )} />
                </div>
            </td>
            <td className="px-6 py-5">
                <div className={cn(
                    "h-3 w-16 rounded-md",
                    darkMode ? "bg-white/10" : "bg-black/[0.05]"
                )} />
            </td>
            <td className="px-6 py-5">
                <div className={cn(
                    "h-3 w-36 rounded-md",
                    darkMode ? "bg-white/10" : "bg-black/[0.05]"
                )} />
            </td>
            <td className="px-6 py-5">
                <div className={cn(
                    "h-3 w-24 rounded-md",
                    darkMode ? "bg-white/10" : "bg-black/[0.05]"
                )} />
            </td>
            <td className="px-6 py-5">
                <div className="flex items-center space-x-2">
                    <div className={cn(
                        "h-6 w-6 rounded-full",
                        darkMode ? "bg-white/10" : "bg-black/[0.05]"
                    )} />
                    <div className={cn(
                        "h-6 w-6 rounded-full",
                        darkMode ? "bg-white/10" : "bg-black/[0.05]"
                    )} />
                </div>
            </td>
            <td className="px-6 py-5">
                <div className={cn(
                    "h-3 w-20 rounded-md",
                    darkMode ? "bg-white/10" : "bg-black/[0.05]"
                )} />
            </td>
            <td className="px-6 py-5">
                <div className={cn(
                    "h-3 w-10 rounded-md",
                    darkMode ? "bg-white/10" : "bg-black/[0.05]"
                )} />
            </td>
            <td className="px-6 py-5">
                <div className={cn(
                    "h-5 w-14 rounded-full",
                    darkMode ? "bg-white/10" : "bg-black/[0.05]"
                )} />
            </td>
            <td className="px-8 py-5 text-right">
                <div className="flex justify-end">
                    <div className={cn(
                        "h-4 w-24 rounded-md",
                        darkMode ? "bg-white/10" : "bg-black/[0.05]"
                    )} />
                </div>
            </td>
        </tr>
    );
}

export function StudentRow({ dbId, isExpanded, onToggleExpand, name, id, email, phone, enrollmentDate, status, gpa, hasTempPassword, isAdmin, onDownload, onEnroll, isEven, darkMode }: any) {
    const [financeInfo, setFinanceInfo] = useState<any | null>(null);
    const [loadingFinance, setLoadingFinance] = useState(false);

    useEffect(() => {
        if (!isExpanded || !dbId) return;

        setLoadingFinance(true);
        api.get(`/students/${dbId}/finance`)
            .then(res => {
                setFinanceInfo(res.data);
            })
            .catch(err => {
                console.error("Error fetching student finance details:", err);
            })
            .finally(() => {
                setLoadingFinance(false);
            });
    }, [isExpanded, dbId]);

    return (
        <>
            <tr className={cn(
                "group transition-colors border-b last:border-none",
                isExpanded
                    ? (darkMode ? "bg-white/[0.04]" : "bg-[#F5F5F7]")
                    : isEven
                        ? (darkMode ? "bg-white/[0.02]" : "bg-[#FBFBFD]")
                        : (darkMode ? "bg-transparent" : "bg-white")
            )}>
                <td className="px-8 py-4">
                    <div className="flex items-center space-x-3">
                        <button
                            type="button"
                            onClick={onToggleExpand}
                            className={cn(
                                "w-6 h-6 rounded-md flex items-center justify-center border transition-all hover:scale-105",
                                darkMode
                                    ? "bg-white/5 border-white/10 text-white/60 hover:bg-[#0071E3] hover:text-white hover:border-[#0071E3]"
                                    : "bg-black/[0.03] border-black/[0.05] text-black/60 hover:bg-[#0071E3] hover:text-white hover:border-[#0071E3]"
                            )}
                            title={isExpanded ? "Collapse financial details" : "Expand financial details"}
                        >
                            {isExpanded ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                        </button>

                        <div
                            onClick={onToggleExpand}
                            className={cn(
                                "w-9 h-9 rounded-full border flex items-center justify-center text-[11px] font-bold transition-colors cursor-pointer hover:scale-105 select-none",
                                darkMode ? "bg-white/5 border-white/10 text-white hover:bg-white/10" : "bg-gradient-to-tr from-[#DEE1E6] to-[#F5F5F7] border-black/[0.05] text-black hover:opacity-90"
                            )}
                        >
                            {name.substring(0, 2).toUpperCase()}
                        </div>

                        <button
                            type="button"
                            onClick={onToggleExpand}
                            className={cn(
                                "text-sm font-semibold tracking-tight transition-colors hover:text-[#0071E3] text-left",
                                darkMode ? "text-white" : "text-[#1D1D1F]"
                            )}
                        >
                            {name}
                        </button>
                    </div>
                </td>
                <td className="px-6 py-4 text-[11px] font-bold font-mono text-[#86868B] tracking-tight">{id}</td>
                <td className={cn("px-6 py-4 text-xs transition-colors", darkMode ? "text-white/70" : "text-[#1D1D1F]")}>{email}</td>
                <td className={cn("px-6 py-4 text-xs transition-colors", darkMode ? "text-white/70" : "text-[#1D1D1F]")}>{phone}</td>
                <td className="px-6 py-4 text-xs transition-colors">
                    <div className="flex items-center space-x-2">
                        {email ? (
                            <a
                                id={`email-student-${id}`}
                                href={`mailto:${email}`}
                                className={cn(
                                    "w-7 h-7 rounded-full flex items-center justify-center border transition-all hover:scale-105",
                                    darkMode
                                        ? "bg-white/5 border-white/10 text-white/80 hover:bg-[#0071E3] hover:text-white hover:border-[#0071E3]"
                                        : "bg-[#F5F5F7] border-black/[0.05] text-[#1D1D1F]/80 hover:bg-[#0071E3] hover:text-white hover:border-[#0071E3]"
                                )}
                                title={`Email ${name} (${email})`}
                            >
                                <Mail size={13} />
                            </a>
                        ) : (
                            <span className="w-7 h-7 rounded-full flex items-center justify-center opacity-30 cursor-not-allowed">
                                <Mail size={13} />
                            </span>
                        )}
                        {phone ? (
                            <a
                                id={`call-student-${id}`}
                                href={`tel:${phone}`}
                                className={cn(
                                    "w-7 h-7 rounded-full flex items-center justify-center border transition-all hover:scale-105",
                                    darkMode
                                        ? "bg-white/5 border-white/10 text-white/80 hover:bg-[#34C759] hover:text-white hover:border-[#34C759]"
                                        : "bg-[#F5F5F7] border-black/[0.05] text-[#1D1D1F]/80 hover:bg-[#34C759] hover:text-white hover:border-[#34C759]"
                                )}
                                title={`Call ${name} (${phone})`}
                            >
                                <Phone size={13} />
                            </a>
                        ) : (
                            <span className="w-7 h-7 rounded-full flex items-center justify-center opacity-30 cursor-not-allowed">
                                <Phone size={13} />
                            </span>
                        )}
                    </div>
                </td>
                <td className={cn("px-6 py-4 text-xs transition-colors", darkMode ? "text-white/70" : "text-[#1D1D1F]")}>
                    {enrollmentDate ? new Date(enrollmentDate).toLocaleDateString() : "N/A"}
                </td>
                <td className="px-6 py-4 text-xs transition-colors">
                    <span className={cn(
                        "px-2 py-0.5 rounded-md font-mono font-bold text-xs",
                        gpa >= 3.5 ? "bg-emerald-500/10 text-emerald-600" :
                            gpa >= 3.0 ? "bg-blue-500/10 text-blue-600" :
                                gpa >= 2.0 ? "bg-orange-500/10 text-orange-600" :
                                    "bg-red-500/10 text-red-600"
                    )}>
                        {gpa !== undefined && gpa !== null ? gpa.toFixed(2) : "0.00"}
                    </span>
                </td>
                <td className="px-6 py-4">
                    <span className={cn(
                        "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.05em]",
                        status === "paid" ? "bg-[#34C759]/10 text-[#34C759]" : "bg-[#FF9500]/10 text-[#FF9500]"
                    )}>
                        {status}
                    </span>
                </td>
                {isAdmin && (
                    <td className="px-6 py-4 text-xs">
                        {hasTempPassword ? (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-[0.05em] bg-amber-500/10 text-amber-600 border border-amber-500/20">
                                Reset Pending
                            </span>
                        ) : (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-[0.05em] bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                                Secured
                            </span>
                        )}
                    </td>
                )}
                <td className="px-8 py-4 text-right">
                    <div className="flex items-center justify-end space-x-3">
                        <div className="flex items-center space-x-1 px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded-full text-[9px] font-bold uppercase tracking-tighter opacity-0 group-hover:opacity-100 transition-opacity">
                            <ShieldCheck size={10} />
                            <span>Verified</span>
                        </div>
                        {onEnroll && (
                            <button
                                onClick={onEnroll}
                                className="text-[#0071E3] text-[12px] font-semibold opacity-0 group-hover:opacity-100 transition-all hover:underline"
                            >
                                Enroll in Course
                            </button>
                        )}
                        <button
                            onClick={onDownload}
                            className="text-[#0071E3] text-[12px] font-semibold opacity-0 group-hover:opacity-100 transition-all hover:underline"
                        >
                            View Marksheet
                        </button>
                    </div>
                </td>
            </tr>
            <AnimatePresence initial={false}>
                {isExpanded && (
                    <tr>
                        <td colSpan={isAdmin ? 10 : 9} className={cn(
                            "p-0 transition-colors border-b border-black/[0.05] dark:border-white/5",
                            darkMode ? "bg-white/[0.01]" : "bg-[#F5F5F7]/30"
                        )}>
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.25, ease: "easeInOut" }}
                                className="overflow-hidden"
                            >
                                <div className="px-8 py-6 space-y-6">
                                    {loadingFinance ? (
                                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-pulse">
                                            <div className={cn(
                                                "p-5 rounded-2xl border flex flex-col justify-between space-y-8 h-44",
                                                darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03]"
                                            )}>
                                                <div>
                                                    <div className={cn("h-3 w-24 rounded-md mb-2", darkMode ? "bg-white/10" : "bg-black/[0.05]")} />
                                                    <div className={cn("h-5 w-36 rounded-md", darkMode ? "bg-white/20" : "bg-black/[0.1]")} />
                                                </div>
                                                <div className="grid grid-cols-3 gap-2">
                                                    {Array.from({ length: 3 }).map((_, i) => (
                                                        <div key={i} className={cn("p-2 rounded-xl flex flex-col space-y-1", darkMode ? "bg-white/10" : "bg-black/[0.03]")}>
                                                            <div className={cn("h-2 w-10 rounded-sm", darkMode ? "bg-white/10" : "bg-black/[0.05]")} />
                                                            <div className={cn("h-4 w-12 rounded-sm", darkMode ? "bg-white/20" : "bg-black/[0.1]")} />
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                            <div className={cn(
                                                "p-5 rounded-2xl border flex flex-col space-y-4 h-44",
                                                darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03]"
                                            )}>
                                                <div className={cn("h-3 w-32 rounded-md", darkMode ? "bg-white/10" : "bg-black/[0.05]")} />
                                                <div className="space-y-3 flex-1">
                                                    {Array.from({ length: 3 }).map((_, i) => (
                                                        <div key={i} className="flex justify-between items-center">
                                                            <div className={cn("h-3.5 w-24 rounded-sm", darkMode ? "bg-white/5" : "bg-black/[0.02]")} />
                                                            <div className={cn("h-3 w-10 rounded-sm", darkMode ? "bg-white/10" : "bg-black/[0.05]")} />
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                            <div className={cn(
                                                "p-5 rounded-2xl border flex flex-col space-y-4 h-44",
                                                darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03]"
                                            )}>
                                                <div className={cn("h-3 w-32 rounded-md", darkMode ? "bg-white/10" : "bg-black/[0.05]")} />
                                                <div className="space-y-3 flex-1">
                                                    {Array.from({ length: 2 }).map((_, i) => (
                                                        <div key={i} className="flex justify-between items-center">
                                                            <div className="space-y-1.5 flex-1">
                                                                <div className={cn("h-3 w-28 rounded-sm", darkMode ? "bg-white/10" : "bg-black/[0.05]")} />
                                                                <div className={cn("h-2 w-16 rounded-xs", darkMode ? "bg-white/5" : "bg-black/[0.02]")} />
                                                            </div>
                                                            <div className={cn("h-4 w-12 rounded-sm", darkMode ? "bg-white/10" : "bg-black/[0.05]")} />
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    ) : financeInfo ? (
                                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                            <div className={cn(
                                                "p-5 rounded-2xl border flex flex-col justify-between space-y-4",
                                                darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03] shadow-sm"
                                            )}>
                                                <div>
                                                    <span className="text-[10px] uppercase font-bold tracking-wider text-[#86868B]">Financial Summary</span>
                                                    <h4 className={cn("text-lg font-bold tracking-tight mt-1", darkMode ? "text-white" : "text-black")}>
                                                        {name}'s Account
                                                    </h4>
                                                </div>

                                                <div className="grid grid-cols-3 gap-2">
                                                    <div className="p-3 rounded-xl bg-blue-500/[0.06] flex flex-col">
                                                        <span className="text-[9px] font-bold text-[#0071E3] uppercase tracking-wider">Required</span>
                                                        <span className="text-sm font-bold mt-1 text-[#0071E3]">${financeInfo.totalRequired?.toFixed(2) || "0.00"}</span>
                                                    </div>
                                                    <div className="p-3 rounded-xl bg-emerald-500/[0.06] flex flex-col">
                                                        <span className="text-[9px] font-bold text-emerald-600 uppercase tracking-wider">Paid</span>
                                                        <span className="text-sm font-bold mt-1 text-emerald-600">${financeInfo.totalPaid?.toFixed(2) || "0.00"}</span>
                                                    </div>
                                                    <div className="p-3 rounded-xl bg-amber-500/[0.06] flex flex-col">
                                                        <span className="text-[9px] font-bold text-amber-600 uppercase tracking-wider">Balance</span>
                                                        <span className="text-sm font-bold mt-1 text-amber-600">${financeInfo.outstanding?.toFixed(2) || "0.00"}</span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center justify-between text-[11px] font-medium pt-1">
                                                    <span className="text-[#86868B]">Payment Standing</span>
                                                    <span className={cn(
                                                        "px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider",
                                                        financeInfo.feeStatus === "paid" ? "bg-emerald-500/10 text-emerald-500" : "bg-amber-500/10 text-amber-500"
                                                    )}>
                                                        {financeInfo.feeStatus}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className={cn(
                                                "p-5 rounded-2xl border flex flex-col space-y-3",
                                                darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03] shadow-sm"
                                            )}>
                                                <span className="text-[10px] uppercase font-bold tracking-wider text-[#86868B]">Billed Fee Structure</span>
                                                <div className="space-y-2 flex-1 overflow-y-auto max-h-[140px] pr-1 scrollbar-thin">
                                                    {financeInfo.feeStructure && financeInfo.feeStructure.length > 0 ? (
                                                        financeInfo.feeStructure.map((fee: any) => (
                                                            <div key={fee.id} className="flex items-center justify-between py-1.5 border-b border-black/[0.03] dark:border-white/[0.03] last:border-0 text-xs">
                                                                <span className={cn("font-medium", darkMode ? "text-white/80" : "text-black/80")}>{fee.name}</span>
                                                                <span className="font-mono font-bold text-[#86868B]">${fee.amount?.toFixed(2)}</span>
                                                            </div>
                                                        ))
                                                    ) : (
                                                        <p className="text-xs text-[#86868B] italic py-4">No standard batch fee components found.</p>
                                                    )}
                                                </div>
                                            </div>

                                            <div className={cn(
                                                "p-5 rounded-2xl border flex flex-col space-y-3",
                                                darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03] shadow-sm"
                                            )}>
                                                <span className="text-[10px] uppercase font-bold tracking-wider text-[#86868B]">Recent Transactions</span>
                                                <div className="space-y-2 flex-1 overflow-y-auto max-h-[140px] pr-1 scrollbar-thin">
                                                    {financeInfo.transactions && financeInfo.transactions.length > 0 ? (
                                                        financeInfo.transactions.map((t: any) => (
                                                            <div key={t.id} className="flex items-center justify-between py-1.5 border-b border-black/[0.03] dark:border-white/[0.03] last:border-0 text-xs">
                                                                <div className="flex flex-col min-w-0">
                                                                    <span className={cn("font-semibold truncate", darkMode ? "text-white" : "text-black")}>{t.description}</span>
                                                                    <span className="text-[9px] text-[#86868B] mt-0.5">{new Date(t.createdAt).toLocaleDateString()}</span>
                                                                </div>
                                                                <div className="flex flex-col items-end flex-shrink-0 pl-2 text-right">
                                                                    <span className={cn("font-bold font-mono", t.type === 'credit' ? "text-emerald-500" : "text-red-500")}>
                                                                        {t.type === 'credit' ? '+' : '-'}${t.amount?.toFixed(2)}
                                                                    </span>
                                                                    <span className="text-[8px] uppercase tracking-wider font-bold text-gray-400 mt-0.5">{t.status}</span>
                                                                </div>
                                                            </div>
                                                        ))
                                                    ) : (
                                                        <p className="text-xs text-[#86868B] italic py-4 text-center">No transaction logs recorded.</p>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="text-xs text-red-500 font-medium py-2">
                                            Failed to load financial records. Please try again.
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        </td>
                    </tr>
                )}
            </AnimatePresence>
        </>
    );
}

export function ScheduleItem({ title, time, room, status, darkMode }: any) {
    return (
        <div className="flex items-center space-x-4 group cursor-pointer">
            <div className={cn(
                "w-1 h-10 rounded-full transition-all duration-300",
                status === 'active' ? "bg-[#0071E3] scale-y-100" : (darkMode ? "bg-white/10 group-hover:bg-white/20" : "bg-black/[0.05] group-hover:bg-black/[0.1]")
            )} />
            <div className="flex-1">
                <h5 className={cn("text-[15px] font-semibold tracking-tight transition-colors", darkMode ? "text-white" : "text-black")}>{title}</h5>
                <div className="flex items-center space-x-3 text-[12px] text-[#86868B] mt-0.5">
                    <div className="flex items-center space-x-1">
                        <Clock size={12} />
                        <span>{time}</span>
                    </div>
                    <span className="w-1 h-1 bg-[#86868B]/30 rounded-full" />
                    <span className="font-medium">{room}</span>
                </div>
            </div>
            {status === 'active' && (
                <span className="flex h-2 w-2 rounded-full bg-[#34C759] shadow-[0_0_8px_#34C759]" />
            )}
        </div>
    );
}
