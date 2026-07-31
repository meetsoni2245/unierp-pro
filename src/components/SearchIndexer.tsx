import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
    Search,
    Users,
    GraduationCap,
    Briefcase,
    Library,
    DollarSign,
    ShieldCheck,
    Cpu,
    FileCheck,
    Building2,
    Filter,
    Download,
    Copy,
    Check,
    X,
    Mail,
    Phone,
    BookOpen,
    Award,
    Sparkles,
    SlidersHorizontal,
    ChevronRight,
    UserCheck,
    RefreshCw,
    ExternalLink
} from "lucide-react";
import { cn } from "../lib/utils";

interface Department {
    id: number;
    name: string;
    code: string;
}

interface Course {
    id: number;
    code: string;
    name: string;
    departmentId: number;
}

interface WorkUnit {
    id: string;
    name: string;
    code: string;
}

interface IndexedItem {
    id: number;
    userId: number;
    type: "student" | "teaching" | "non_teaching";
    fullName: string;
    email: string;
    role: string;
    departmentName?: string;
    departmentCode?: string;
    departmentId?: number;
    rollNumber?: string;
    staffId?: string;
    gpa?: number;
    currentSemester?: number;
    feeStatus?: string;
    designation?: string;
    workUnit?: string;
    workRole?: string;
    specialization?: string;
    phone?: string;
    bio?: string;
    enrolledCourses?: Array<{ id: number; code: string; name: string }>;
    taughtCourses?: Array<{ id: number; code: string; name: string }>;
}

interface SearchIndexerProps {
    user: any;
    darkMode: boolean;
    showNotify: (title: string, message: string, type?: string) => void;
    trackUxClick: (action: string) => void;
}

export const SearchIndexer: React.FC<SearchIndexerProps> = ({
    user,
    darkMode,
    showNotify,
    trackUxClick
}) => {
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [category, setCategory] = useState<"all" | "student" | "teaching" | "non_teaching">("all");
    const [selectedDept, setSelectedDept] = useState<string>("all");
    const [selectedCourse, setSelectedCourse] = useState<string>("all");
    const [selectedWorkUnit, setSelectedWorkUnit] = useState<string>("all");

    const [departments, setDepartments] = useState<Department[]>([]);
    const [courses, setCourses] = useState<Course[]>([]);
    const [workUnits, setWorkUnits] = useState<WorkUnit[]>([]);

    const [results, setResults] = useState<IndexedItem[]>([]);
    const [summary, setSummary] = useState({
        total: 0,
        studentsCount: 0,
        teachingCount: 0,
        nonTeachingCount: 0
    });

    const [selectedItem, setSelectedItem] = useState<IndexedItem | null>(null);
    const [copiedEmail, setCopiedEmail] = useState<string | null>(null);

    // Fetch metadata on mount
    useEffect(() => {
        const fetchMetadata = async () => {
            try {
                const token = localStorage.getItem("token");
                const res = await fetch("/api/admin/search-indexer/metadata", {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    setDepartments(data.departments || []);
                    setCourses(data.courses || []);
                    setWorkUnits(data.nonTeachingUnits || []);
                }
            } catch (err) {
                console.error("Failed to load search indexer metadata:", err);
            }
        };
        fetchMetadata();
    }, []);

    // Fetch indexer results when filters change
    const fetchIndexResults = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem("token");
            const params = new URLSearchParams();
            if (searchQuery) params.append("q", searchQuery);
            if (category !== "all") params.append("category", category);
            if (selectedDept !== "all") params.append("departmentId", selectedDept);
            if (selectedCourse !== "all") params.append("courseId", selectedCourse);
            if (selectedWorkUnit !== "all") params.append("workUnit", selectedWorkUnit);

            const res = await fetch(`/api/admin/search-indexer?${params.toString()}`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (res.ok) {
                const data = await res.json();
                setResults(data.results || []);
                setSummary(data.summary || { total: 0, studentsCount: 0, teachingCount: 0, nonTeachingCount: 0 });
            } else {
                showNotify("Index Query Failed", "Could not fetch search index data.", "error");
            }
        } catch (err) {
            console.error("Search index fetch error:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const handler = setTimeout(() => {
            fetchIndexResults();
        }, 250);
        return () => clearTimeout(handler);
    }, [searchQuery, category, selectedDept, selectedCourse, selectedWorkUnit]);

    // Available courses filtered by chosen department
    const availableCourses = useMemo(() => {
        if (selectedDept === "all") return courses;
        const deptObj = departments.find(d => d.code === selectedDept || String(d.id) === selectedDept);
        if (!deptObj) return courses;
        return courses.filter(c => c.departmentId === deptObj.id);
    }, [courses, selectedDept, departments]);

    const handleCopyEmail = (email: string) => {
        navigator.clipboard.writeText(email);
        setCopiedEmail(email);
        showNotify("Copied to Clipboard", `Email ${email} copied for outreach.`, "success");
        setTimeout(() => setCopiedEmail(null), 2000);
    };

    const handleExportCsv = () => {
        trackUxClick("Search Indexer: Export CSV");
        if (results.length === 0) {
            showNotify("No Data", "No indexed records available to export.", "error");
            return;
        }

        const headers = ["Type", "Name", "Email", "Department", "Roll/Staff ID", "Designation/Role", "Specialization/WorkUnit"];
        const rows = results.map(r => [
            r.type.toUpperCase(),
            `"${r.fullName}"`,
            `"${r.email}"`,
            `"${r.departmentName || r.departmentCode || ""}"`,
            `"${r.rollNumber || r.staffId || ""}"`,
            `"${r.designation || (r.type === "student" ? "Enrolled Student" : "Staff")}"`,
            `"${r.specialization || r.workRole || ""}"`
        ]);

        const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `Search_Index_Report_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        showNotify("Report Downloaded", `Exported ${results.length} indexed records to CSV.`, "success");
    };

    const resetAllFilters = () => {
        setSearchQuery("");
        setCategory("all");
        setSelectedDept("all");
        setSelectedCourse("all");
        setSelectedWorkUnit("all");
        trackUxClick("Search Indexer: Reset Filters");
    };

    return (
        <div className="space-y-6 max-w-[1350px] mx-auto pb-12">
            {/* Header Banner */}
            <div className={cn(
                "p-6 sm:p-8 rounded-[28px] border shadow-sm transition-colors duration-300 relative overflow-hidden",
                darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-black/[0.05]"
            )}>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                    <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-medium bg-blue-500/10 text-blue-500 mb-3 border border-blue-500/20">
                            <Search className="w-3.5 h-3.5" />
                            <span>Institutional Master Indexer</span>
                        </div>
                        <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
                            Directory & Roster Search Indexer
                        </h1>
                        <p className="text-sm text-[#86868B] mt-1 max-w-2xl">
                            Cross-index students, teaching faculty, and non-teaching operational staff across departments (DCSE, DBB, DBM), assigned courses, and work units.
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={resetAllFilters}
                            className={cn(
                                "px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 border transition-all cursor-pointer",
                                darkMode
                                    ? "border-white/10 hover:bg-white/5 text-gray-300"
                                    : "border-black/10 hover:bg-black/5 text-gray-700"
                            )}
                        >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Reset Filters</span>
                        </button>
                        <button
                            onClick={handleExportCsv}
                            className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 shadow-md flex items-center gap-2 transition-all cursor-pointer active:scale-95"
                        >
                            <Download className="w-4 h-4" />
                            <span>Export Index CSV</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Main Search & Cascading Filter Controls */}
            <div className={cn(
                "p-6 rounded-[24px] border shadow-sm transition-colors duration-300 space-y-5",
                darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-black/[0.05]"
            )}>
                {/* Main Search Input Bar */}
                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#86868B]" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by student/faculty name, email, roll number, staff ID, course code (CS101, BB101), or specialization..."
                        className={cn(
                            "w-full pl-12 pr-10 py-3.5 rounded-2xl text-sm font-medium border transition-all outline-none",
                            darkMode
                                ? "bg-black/30 border-white/10 text-white placeholder-gray-500 focus:border-blue-500"
                                : "bg-gray-50 border-black/10 text-gray-900 placeholder-gray-400 focus:border-blue-500"
                        )}
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery("")}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-gray-400 hover:text-gray-600 dark:hover:text-white"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>

                {/* Category Filter Pills */}
                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-black/5 dark:border-white/5">
                    <span className="text-xs font-semibold text-[#86868B] mr-2 flex items-center gap-1.5">
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>Category:</span>
                    </span>

                    {[
                        { id: "all", label: "All Index Records", icon: Users },
                        { id: "student", label: "Students", icon: GraduationCap },
                        { id: "teaching", label: "Teaching Faculty", icon: BookOpen },
                        { id: "non_teaching", label: "Non-Teaching Staff", icon: Briefcase }
                    ].map(tab => {
                        const Icon = tab.icon;
                        const active = category === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => {
                                    setCategory(tab.id as any);
                                    trackUxClick(`Search Indexer: Category ${tab.id}`);
                                }}
                                className={cn(
                                    "px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 border",
                                    active
                                        ? (darkMode ? "bg-white text-black border-white" : "bg-black text-white border-black")
                                        : (darkMode ? "bg-white/5 border-white/10 text-gray-400 hover:text-white" : "bg-gray-100 border-black/5 text-gray-600 hover:text-black")
                                )}
                            >
                                <Icon className="w-3.5 h-3.5" />
                                <span>{tab.label}</span>
                            </button>
                        );
                    })}
                </div>

                {/* Cascading Dropdowns Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                    {/* Department Filter (DCSE / DBB / DBM / CS / ME) */}
                    <div>
                        <label className="block text-xs font-semibold text-[#86868B] mb-1.5 flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5 text-blue-500" />
                            <span>Department</span>
                        </label>
                        <select
                            value={selectedDept}
                            onChange={(e) => {
                                setSelectedDept(e.target.value);
                                setSelectedCourse("all"); // Reset course when dept changes
                            }}
                            className={cn(
                                "w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold border outline-none cursor-pointer transition-all",
                                darkMode
                                    ? "bg-black/30 border-white/10 text-white"
                                    : "bg-gray-50 border-black/10 text-gray-900"
                            )}
                        >
                            <option value="all">All Departments (DCSE / DBB / DBM)</option>
                            <option value="DCSE">DCSE - Computer Science & Engineering</option>
                            <option value="DBB">DBB - Bio-Business & Biotech</option>
                            <option value="DBM">DBM - Business Management</option>
                            {departments.filter(d => !["DCSE", "DBB", "DBM"].includes(d.code)).map(d => (
                                <option key={d.id} value={d.code}>{d.code} - {d.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Course Filter */}
                    <div>
                        <label className="block text-xs font-semibold text-[#86868B] mb-1.5 flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5 text-emerald-500" />
                            <span>Course</span>
                        </label>
                        <select
                            value={selectedCourse}
                            onChange={(e) => setSelectedCourse(e.target.value)}
                            className={cn(
                                "w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold border outline-none cursor-pointer transition-all",
                                darkMode
                                    ? "bg-black/30 border-white/10 text-white"
                                    : "bg-gray-50 border-black/10 text-gray-900"
                            )}
                        >
                            <option value="all">All Courses</option>
                            {availableCourses.map(c => (
                                <option key={c.id} value={c.id}>{c.code} - {c.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Non-Teaching Work Unit Filter */}
                    <div>
                        <label className="block text-xs font-semibold text-[#86868B] mb-1.5 flex items-center gap-1.5">
                            <Briefcase className="w-3.5 h-3.5 text-purple-500" />
                            <span>Non-Teaching Work Unit</span>
                        </label>
                        <select
                            value={selectedWorkUnit}
                            onChange={(e) => setSelectedWorkUnit(e.target.value)}
                            disabled={category === "student" || category === "teaching"}
                            className={cn(
                                "w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold border outline-none cursor-pointer transition-all",
                                category === "student" || category === "teaching" ? "opacity-40 cursor-not-allowed" : "",
                                darkMode
                                    ? "bg-black/30 border-white/10 text-white"
                                    : "bg-gray-50 border-black/10 text-gray-900"
                            )}
                        >
                            <option value="all">All Non-Teaching Units</option>
                            <option value="library">Library & Information Services</option>
                            <option value="finance">Finance, Treasury & Accounts</option>
                            <option value="security">Campus Security & Safety Ops</option>
                            <option value="it_support">IT Infrastructure & Support</option>
                            <option value="admissions">Admissions & Student Records</option>
                            <option value="student_affairs">Student Life & Welfare Council</option>
                            <option value="facilities">Facilities & Estate Operations</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Summary Statistics Counter Bar */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className={cn(
                    "p-4 rounded-2xl border transition-all flex items-center gap-3.5",
                    darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-black/[0.05]"
                )}>
                    <div className="p-3 rounded-xl bg-blue-500/10 text-blue-500">
                        <Users className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="text-xl font-bold text-gray-900 dark:text-white">{summary.total}</div>
                        <div className="text-xs font-medium text-[#86868B]">Indexed Results</div>
                    </div>
                </div>

                <div className={cn(
                    "p-4 rounded-2xl border transition-all flex items-center gap-3.5",
                    darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-black/[0.05]"
                )}>
                    <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-500">
                        <GraduationCap className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="text-xl font-bold text-gray-900 dark:text-white">{summary.studentsCount}</div>
                        <div className="text-xs font-medium text-[#86868B]">Enrolled Students</div>
                    </div>
                </div>

                <div className={cn(
                    "p-4 rounded-2xl border transition-all flex items-center gap-3.5",
                    darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-black/[0.05]"
                )}>
                    <div className="p-3 rounded-xl bg-amber-500/10 text-amber-500">
                        <BookOpen className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="text-xl font-bold text-gray-900 dark:text-white">{summary.teachingCount}</div>
                        <div className="text-xs font-medium text-[#86868B]">Teaching Faculty</div>
                    </div>
                </div>

                <div className={cn(
                    "p-4 rounded-2xl border transition-all flex items-center gap-3.5",
                    darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-black/[0.05]"
                )}>
                    <div className="p-3 rounded-xl bg-purple-500/10 text-purple-500">
                        <Briefcase className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="text-xl font-bold text-gray-900 dark:text-white">{summary.nonTeachingCount}</div>
                        <div className="text-xs font-medium text-[#86868B]">Non-Teaching Staff</div>
                    </div>
                </div>
            </div>

            {/* Indexing Results Grid / Cards */}
            {loading ? (
                <div className="py-16 text-center space-y-3">
                    <RefreshCw className="w-8 h-8 text-blue-500 animate-spin mx-auto" />
                    <p className="text-sm text-[#86868B]">Indexing directory records across departments and courses...</p>
                </div>
            ) : results.length === 0 ? (
                <div className={cn(
                    "p-12 text-center rounded-[24px] border",
                    darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-black/[0.05]"
                )}>
                    <Search className="w-10 h-10 text-gray-400 mx-auto mb-3 opacity-50" />
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">No Matching Directory Records</h3>
                    <p className="text-xs text-[#86868B] mt-1 max-w-md mx-auto">
                        No students, teaching faculty, or non-teaching staff matched your search query or selected department/course filters.
                    </p>
                    <button
                        onClick={resetAllFilters}
                        className="mt-4 px-4 py-2 rounded-xl text-xs font-bold text-blue-500 bg-blue-500/10 hover:bg-blue-500/20 transition-all cursor-pointer"
                    >
                        Clear All Search Filters
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {results.map((item) => {
                        const isStudent = item.type === "student";
                        const isTeaching = item.type === "teaching";
                        const isNonTeaching = item.type === "non_teaching";

                        return (
                            <motion.div
                                key={`${item.type}-${item.id}`}
                                layout
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                className={cn(
                                    "p-5 rounded-[22px] border transition-all hover:shadow-lg flex flex-col justify-between group",
                                    darkMode
                                        ? "bg-[#1C1C1E] border-white/10 hover:border-blue-500/40"
                                        : "bg-white border-black/[0.05] hover:border-blue-500/30"
                                )}
                            >
                                <div>
                                    {/* Top Badge Header */}
                                    <div className="flex items-center justify-between mb-3.5">
                                        <span className={cn(
                                            "px-2.5 py-1 rounded-full text-[11px] font-mono font-bold tracking-wide uppercase border flex items-center gap-1.5",
                                            isStudent && "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
                                            isTeaching && "bg-amber-500/10 text-amber-500 border-amber-500/20",
                                            isNonTeaching && "bg-purple-500/10 text-purple-500 border-purple-500/20"
                                        )}>
                                            {isStudent && <GraduationCap className="w-3 h-3" />}
                                            {isTeaching && <BookOpen className="w-3 h-3" />}
                                            {isNonTeaching && <Briefcase className="w-3 h-3" />}
                                            <span>{isStudent ? "Student" : isTeaching ? "Teaching Faculty" : `Staff (${item.departmentCode || "OPS"})`}</span>
                                        </span>

                                        <span className="text-xs font-mono font-bold text-gray-500">
                                            {item.rollNumber || item.staffId || `ID-#${item.id}`}
                                        </span>
                                    </div>

                                    {/* Profile Details */}
                                    <div className="flex items-start gap-3 mb-3">
                                        <div className={cn(
                                            "w-11 h-11 rounded-2xl flex items-center justify-center text-sm font-bold shrink-0",
                                            isStudent && "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
                                            isTeaching && "bg-amber-500/15 text-amber-600 dark:text-amber-400",
                                            isNonTeaching && "bg-purple-500/15 text-purple-600 dark:text-purple-400"
                                        )}>
                                            {item.fullName.split(" ").map(n => n[0]).join("").slice(0, 2)}
                                        </div>
                                        <div>
                                            <h3 className="text-base font-bold text-gray-900 dark:text-white group-hover:text-blue-500 transition-colors">
                                                {item.fullName}
                                            </h3>
                                            <p className="text-xs text-[#86868B] font-medium flex items-center gap-1">
                                                <Mail className="w-3 h-3 inline shrink-0" />
                                                <span className="truncate max-w-[200px]">{item.email}</span>
                                            </p>
                                        </div>
                                    </div>

                                    {/* Department & Specialty Info */}
                                    <div className="space-y-1.5 my-3 pt-2 border-t border-black/5 dark:border-white/5 text-xs">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[#86868B] font-medium">Department:</span>
                                            <span className="font-semibold text-gray-900 dark:text-white truncate max-w-[170px]">
                                                {item.departmentName || item.departmentCode || "General"}
                                            </span>
                                        </div>

                                        {isStudent && (
                                            <>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[#86868B] font-medium">Current GPA:</span>
                                                    <span className="font-bold text-emerald-500">{item.gpa ? item.gpa.toFixed(2) : "3.50"}</span>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[#86868B] font-medium">Fee Clearance:</span>
                                                    <span className={cn(
                                                        "px-2 py-0.5 rounded-md text-[10px] font-bold uppercase",
                                                        item.feeStatus === "paid text-emerald-500" ? "bg-emerald-500/10 text-emerald-500" : "bg-amber-500/10 text-amber-500"
                                                    )}>
                                                        {item.feeStatus || "paid"}
                                                    </span>
                                                </div>
                                            </>
                                        )}

                                        {isTeaching && (
                                            <div className="flex items-center justify-between">
                                                <span className="text-[#86868B] font-medium">Designation:</span>
                                                <span className="font-semibold text-amber-500">{item.designation || "Faculty Member"}</span>
                                            </div>
                                        )}

                                        {isNonTeaching && (
                                            <div className="flex items-center justify-between">
                                                <span className="text-[#86868B] font-medium">Work Unit:</span>
                                                <span className="font-semibold text-purple-500">{item.workRole || item.departmentName}</span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Course Chips */}
                                    {((isStudent && item.enrolledCourses && item.enrolledCourses.length > 0) ||
                                        (isTeaching && item.taughtCourses && item.taughtCourses.length > 0)) && (
                                            <div className="pt-2 border-t border-black/5 dark:border-white/5">
                                                <div className="text-[11px] font-semibold text-[#86868B] mb-1.5">
                                                    {isStudent ? "Enrolled Courses:" : "Assigned Courses:"}
                                                </div>
                                                <div className="flex flex-wrap gap-1">
                                                    {(isStudent ? item.enrolledCourses : item.taughtCourses)?.map((c) => (
                                                        <span
                                                            key={c.id}
                                                            className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-blue-500/10 text-blue-500 border border-blue-500/20"
                                                        >
                                                            {c.code}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                </div>

                                {/* Card Actions */}
                                <div className="mt-4 pt-3 border-t border-black/5 dark:border-white/5 flex items-center justify-between gap-2">
                                    <button
                                        onClick={() => handleCopyEmail(item.email)}
                                        className="p-2 rounded-xl text-xs font-semibold text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer flex items-center gap-1"
                                        title="Copy Email"
                                    >
                                        {copiedEmail === item.email ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                                        <span>Email</span>
                                    </button>

                                    <button
                                        onClick={() => {
                                            setSelectedItem(item);
                                            trackUxClick(`Search Indexer: View Profile ${item.fullName}`);
                                        }}
                                        className="px-3 py-1.5 rounded-xl text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-500/10 hover:bg-blue-500/20 transition-all cursor-pointer flex items-center gap-1"
                                    >
                                        <span>Full Dossier</span>
                                        <ChevronRight className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </motion.div>
                        );
                    })}
                </div>
            )}

            {/* Selected Item Full Dossier Modal */}
            <AnimatePresence>
                {selectedItem && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className={cn(
                                "w-full max-w-xl rounded-[28px] border p-6 sm:p-8 shadow-2xl relative overflow-hidden",
                                darkMode ? "bg-[#1C1C1E] border-white/10 text-white" : "bg-white border-black/10 text-gray-900"
                            )}
                        >
                            <button
                                onClick={() => setSelectedItem(null)}
                                className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>

                            <div className="flex items-start gap-4 mb-6">
                                <div className={cn(
                                    "w-14 h-14 rounded-2xl flex items-center justify-center text-lg font-bold shrink-0",
                                    selectedItem.type === "student" && "bg-emerald-500/20 text-emerald-400",
                                    selectedItem.type === "teaching" && "bg-amber-500/20 text-amber-400",
                                    selectedItem.type === "non_teaching" && "bg-purple-500/20 text-purple-400"
                                )}>
                                    {selectedItem.fullName.split(" ").map(n => n[0]).join("").slice(0, 2)}
                                </div>

                                <div>
                                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-blue-500/10 text-blue-500 mb-1">
                                        <span>{selectedItem.type.replace("_", " ")}</span>
                                    </div>
                                    <h2 className="text-2xl font-bold">{selectedItem.fullName}</h2>
                                    <p className="text-xs text-[#86868B] font-mono">{selectedItem.rollNumber || selectedItem.staffId || `SYS-ID-${selectedItem.id}`}</p>
                                </div>
                            </div>

                            {/* Dossier Body */}
                            <div className="space-y-4 text-xs">
                                <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5">
                                    <div>
                                        <span className="text-[#86868B] block mb-0.5">Primary Department</span>
                                        <span className="font-bold text-sm">{selectedItem.departmentName || "Institutional"}</span>
                                    </div>
                                    <div>
                                        <span className="text-[#86868B] block mb-0.5">Contact Email</span>
                                        <span className="font-bold text-sm text-blue-500">{selectedItem.email}</span>
                                    </div>
                                    {selectedItem.phone && (
                                        <div>
                                            <span className="text-[#86868B] block mb-0.5">Phone Contact</span>
                                            <span className="font-bold text-sm">{selectedItem.phone}</span>
                                        </div>
                                    )}
                                    {selectedItem.designation && (
                                        <div>
                                            <span className="text-[#86868B] block mb-0.5">Designation</span>
                                            <span className="font-bold text-sm text-amber-500">{selectedItem.designation}</span>
                                        </div>
                                    )}
                                </div>

                                {selectedItem.specialization && (
                                    <div>
                                        <h4 className="font-bold text-[#86868B] mb-1">Specialization & Scope</h4>
                                        <p className="p-3 rounded-xl bg-black/5 dark:bg-white/5 font-medium leading-relaxed">
                                            {selectedItem.specialization}
                                        </p>
                                    </div>
                                )}

                                {/* Courses section */}
                                {selectedItem.type === "student" && selectedItem.enrolledCourses && (
                                    <div>
                                        <h4 className="font-bold text-[#86868B] mb-1.5">Enrolled Academic Courses</h4>
                                        <div className="space-y-1.5">
                                            {selectedItem.enrolledCourses.map(c => (
                                                <div key={c.id} className="p-2.5 rounded-xl bg-black/5 dark:bg-white/5 flex items-center justify-between">
                                                    <span className="font-mono font-bold text-blue-500">{c.code}</span>
                                                    <span className="font-medium">{c.name}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {selectedItem.type === "teaching" && selectedItem.taughtCourses && (
                                    <div>
                                        <h4 className="font-bold text-[#86868B] mb-1.5">Courses Assigned / Taught</h4>
                                        <div className="space-y-1.5">
                                            {selectedItem.taughtCourses.map(c => (
                                                <div key={c.id} className="p-2.5 rounded-xl bg-black/5 dark:bg-white/5 flex items-center justify-between">
                                                    <span className="font-mono font-bold text-amber-500">{c.code}</span>
                                                    <span className="font-medium">{c.name}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Modal Footer */}
                            <div className="mt-6 pt-4 border-t border-black/10 dark:border-white/10 flex items-center justify-between">
                                <button
                                    onClick={() => handleCopyEmail(selectedItem.email)}
                                    className="px-4 py-2 rounded-xl text-xs font-bold text-gray-700 dark:text-gray-200 bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 transition-all cursor-pointer flex items-center gap-1.5"
                                >
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>Copy Direct Email</span>
                                </button>

                                <button
                                    onClick={() => setSelectedItem(null)}
                                    className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 transition-all cursor-pointer"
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
};
