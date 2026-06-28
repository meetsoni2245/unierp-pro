import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  Calendar,
  Settings,
  LogOut,
  Search,
  Bell,
  FileText,
  Activity,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  GraduationCap,
  Clock,
  Download,
  CreditCard,
  Check,
  AlertCircle,
  AlertTriangle,
  Sun,
  Moon,
  FileUp,
  UserPlus,
  ShieldCheck,
  Brain,
  Sparkles,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Zap,
  Mic,
  MicOff,
  BarChart2,
  Cpu,
  Database,
  Code,
  Sigma,
  FlaskConical,
  Globe,
  Heart,
  Calculator,
  Layers,
  Atom,
  Binary,
  Mail,
  Phone,
  History
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";
import api from "../lib/api.ts";
import jsPDF from "jspdf";
import { cn } from "../lib/utils.ts";
import { BulkUpload } from "./BulkUpload";
import { useToast } from "../context/ToastContext.tsx";
import { exportToCSV } from "../utils/csvExport.ts";
import { GpaProjectionModule } from "./GpaProjectionModule.tsx";
import { NotificationCenter, DeadlinesWidget } from "./NotificationCenter.tsx";
import { StudentCalendar } from "./StudentCalendar.tsx";
import { GradesConsole } from "./GradesConsole.tsx";
import { RiskAnalytics } from "./RiskAnalytics.tsx";
import { FinanceDashboard } from "./FinanceDashboard.tsx";
import { AuditDashboard } from "./AuditDashboard.tsx";
import { AcademicPlanner } from "./AcademicPlanner.tsx";
import { ReportingCenter } from "./ReportingCenter.tsx";
import { UxTelemetrySuite } from "./UxTelemetrySuite.tsx";
import { FacultyCompliance } from "./FacultyCompliance.tsx";
import AdmissionsDashboard from "./AdmissionsDashboard.tsx";
import AttendanceAnalyticsV1 from "./AttendanceAnalyticsV1.tsx";
import AcademicSessionEngine from "./AcademicSessionEngine.tsx";
import EventMonitoringDashboard from "./EventMonitoringDashboard.tsx";
import ExaminationEngine from "./ExaminationEngine.tsx";
import { CompletionModule } from "./CompletionModule.tsx";
import { ParentPortal } from "./ParentPortal.tsx";
import { synchronizeNotifications } from "../lib/notificationService.ts";
import { VerificationDashboard } from "./VerificationDashboard.tsx";
import CampusDashboard from "./CampusDashboard.tsx";
import AdminOperationsDashboard from "./AdminOperationsDashboard.tsx";

const statsData = [
  { name: "Mon", students: 400 },
  { name: "Tue", students: 300 },
  { name: "Wed", students: 500 },
  { name: "Thu", students: 450 },
  { name: "Fri", students: 600 },
  { name: "Sat", students: 200 },
  { name: "Sun", students: 150 },
];

export default function Dashboard({ user, onLogout, onUserUpdate }: { user: any, onLogout: () => void, onUserUpdate?: (user: any) => void }) {
  const toast = useToast();
  const [tempProfilePicture, setTempProfilePicture] = useState(user?.profilePicture || "");
  const [tempFullName, setTempFullName] = useState(user?.fullName || "");
  const [tempEmail, setTempEmail] = useState(user?.email || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const handleProfilePictureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        showNotify("Image must be smaller than 2MB.", "error");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setTempProfilePicture(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpdatePersonalProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.post("/me/profile", {
        profilePicture: tempProfilePicture,
        fullName: tempFullName,
        email: tempEmail
      });
      if (onUserUpdate) {
        onUserUpdate(res.data.user);
      }
      showNotify("Profile details updated successfully!", "success");
    } catch (err: any) {
      console.error(err);
      showNotify(err.response?.data?.message || "Failed to update profile details.", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const [activeTab, setActiveTab] = useState("dashboard");
  const [stats, setStats] = useState<any>(null);
  const [recentStudentGrades, setRecentStudentGrades] = useState<any[]>([]);
  const [studentGradesLoading, setStudentGradesLoading] = useState(false);
  const [recentNotifications, setRecentNotifications] = useState<any[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);

  const getWorkspaceFromTab = (tab: string) => {
    if (tab === "dashboard") return "dashboard";
    if (["courses", "attendance", "grades", "timetable", "examinations", "completion"].includes(tab)) return "academics";
    if (["students", "finance", "audit_logs", "event_monitor", "admin_operations"].includes(tab)) return "operations";
    if (["risk", "ai_planner", "analytics"].includes(tab)) return "intelligence";
    if (["reporting_center", "settings", "faculty_compliance", "campuses"].includes(tab)) return "administration";
    return "dashboard";
  };
  const activeWorkspace = getWorkspaceFromTab(activeTab);

  const handleWorkspaceClick = (workspace: string) => {
    if (workspace === "dashboard") {
      trackUxClick("Navigate: Dashboard");
      setActiveTab("dashboard");
    } else if (workspace === "academics") {
      trackUxClick("Navigate: Academics (Courses)");
      setActiveTab("courses");
    } else if (workspace === "operations") {
      if (user.role === "student") {
        trackUxClick("Navigate: Operations (Finance)");
        setActiveTab("finance");
      } else {
        trackUxClick("Navigate: Operations (Students)");
        setActiveTab("students");
      }
    } else if (workspace === "intelligence") {
      if (user.role === "student") {
        trackUxClick("Navigate: Intelligence (AI Academic Advisor)");
        setActiveTab("ai_planner");
      } else if (user.role === "faculty") {
        trackUxClick("Navigate: Intelligence (Risk Alerts Monitor)");
        setActiveTab("risk");
      } else {
        trackUxClick("Navigate: Intelligence (AI Academic Advisor)");
        setActiveTab("ai_planner");
      }
    } else if (workspace === "administration") {
      if (user.role === "admin") {
        trackUxClick("Navigate: Administration (Reporting Center)");
        setActiveTab("reporting_center");
      } else {
        trackUxClick("Navigate: Administration (Settings)");
        setActiveTab("settings");
      }
    }
  };
  const [statsLoading, setStatsLoading] = useState(true);
  const [showSpotlight, setShowSpotlight] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [spotlightMode, setSpotlightMode] = useState<"search" | "ai">("search");
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [aiResult, setAiResult] = useState<any>(null);

  const [studentsList, setStudentsList] = useState<any[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [financeData, setFinanceData] = useState<any[]>([]);
  const [coursesData, setCoursesData] = useState<any[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [attendanceData, setAttendanceData] = useState<{ summary: any[], logs: any[] }>({ summary: [], logs: [] });
  const [loading, setLoading] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState<{ show: boolean, batchId: number | null }>({ show: false, batchId: null });
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [selectedStudentForEnroll, setSelectedStudentForEnroll] = useState<any | null>(null);
  const [enrollModalSearchQuery, setEnrollModalSearchQuery] = useState("");
  const [searchedStudents, setSearchedStudents] = useState<any[]>([]);
  const [enrollModalCourseId, setEnrollModalCourseId] = useState<string | number>("");
  const [enrollModalSemester, setEnrollModalSemester] = useState("Fall 2026");
  const [availableCourses, setAvailableCourses] = useState<any[]>([]);
  const [enrollSubmitLoading, setEnrollSubmitLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("darkMode") === "true";
  });
  const [showHeaderSettings, setShowHeaderSettings] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);

  const fetchUnreadCount = async () => {
    try {
      const res = await api.get("/notifications/unread");
      if (res.data && typeof res.data.count === "number") {
        setUnreadNotifCount(res.data.count);

        // Pass unread notification lists to standard Native Notification synchronization service
        if (Array.isArray(res.data.notifications)) {
          synchronizeNotifications(res.data.notifications, () => {
            setShowNotifications(true);
          });
        }
      }
    } catch (e: any) {
      console.warn("Dashboard unread count fetch skipped (transient latency):", e?.message || e);
    }
  };


  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 25000); // Poll every 25s
    return () => clearInterval(interval);
  }, []);

  const notifiedRef = useRef(false);

  const [sandboxFailure, setSandboxFailure] = useState(() => {
    return localStorage.getItem("mock_sandbox_failure") === "true";
  });
  const [forceRuntimeCrash, setForceRuntimeCrash] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [studentsError, setStudentsError] = useState<string | null>(null);

  if (forceRuntimeCrash) {
    throw new Error("Simulated unhandled runtime crash: memory leak identified in the UniERP Canvas Scheduler component. Isolated successfully by the main thread boundary safety net.");
  }

  // Trigger student real-time reminders on mounting/viewing dashboard
  useEffect(() => {
    if (activeTab === "dashboard" && user?.role === "student" && !notifiedRef.current) {
      notifiedRef.current = true;
      // Trigger elegant real-time academic reminders dynamically
      const t1 = setTimeout(() => {
        toast.info("⏰ Academic Alert: CS-401 Homework 3 deadline is approaching (tomorrow 11:59 PM)!");
      }, 1000);

      const t2 = setTimeout(() => {
        toast.success("📢 Academic Update: Term 2 Examination schedule and seating codes are now published!");
      }, 3500);

      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [activeTab, user?.role, toast]);

  useEffect(() => {
    localStorage.setItem("darkMode", String(darkMode));
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  const [showBulkImporter, setShowBulkImporter] = useState(false);
  const [importRole, setImportRole] = useState<"student" | "faculty">("student");

  const [intelligenceQuery, setIntelligenceQuery] = useState("");
  const [intelligenceResult, setIntelligenceResult] = useState<any>(null);
  const [intelligenceLoading, setIntelligenceLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const [atRiskStudents, setAtRiskStudents] = useState<any[]>([]);

  // Password Reset States
  const [resetSearchQuery, setResetSearchQuery] = useState("");
  const [resetSearchedStudents, setResetSearchedStudents] = useState<any[]>([]);
  const [resetSelectedStudent, setResetSelectedStudent] = useState<any | null>(null);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSuccessPassword, setResetSuccessPassword] = useState<string | null>(null);
  const [isAtRiskLoading, setIsAtRiskLoading] = useState(false);
  const [courseAnalytics, setCourseAnalytics] = useState<any[]>([]);
  const [batchAnalytics, setBatchAnalytics] = useState<any[]>([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [studentListSearch, setStudentListSearch] = useState("");
  const [studentSortBy, setStudentSortBy] = useState<string>("");
  const [studentSortOrder, setStudentSortOrder] = useState<"asc" | "desc">("desc");
  const [expandedStudentId, setExpandedStudentId] = useState<number | null>(null);
  const [aiRecommendations, setAiRecommendations] = useState<any>(null);
  const [aiRecommendationsLoading, setAiRecommendationsLoading] = useState(false);

  // --- UX Telemetry & Live Feedback Simulator States ---
  const [showUxTelemetry, setShowUxTelemetry] = useState(false);
  const [telemetryCounts, setTelemetryCounts] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem("uni-erp-ux-telemetry2");
    return saved ? JSON.parse(saved) : {
      "Navigate: Dashboard": 142,
      "Navigate: Academics (Courses)": 84,
      "Navigate: Academics (Attendance)": 113,
      "Navigate: Academics (Grades)": 91,
      "Navigate: Academics (Timetable)": 128,
      "Navigate: Operations (Students)": 67,
      "Navigate: Operations (Finance)": 52,
      "Navigate: Operations (Audit Logs)": 18,
      "Navigate: Intelligence (AI Academic Advisor)": 99,
      "Navigate: Intelligence (Risk Alerts Monitor)": 112,
      "Navigate: Intelligence (Academic Forecasting)": 43,
      "Navigate: Administration (Reporting Center)": 31,
      "Navigate: Administration (Settings)": 28,
      "Action: Submit Attendance": 54,
      "Action: Increment Syllabus Progress": 41,
      "Action: Issue Risk Warning": 17,
      "Action: Recommend Student Exemption": 9,
      "Action: Search Spotlight": 36,
      "Action: Resolve Discrepancy (Executive Focus)": 12,
      "Action: Filter Clearance Categories": 24,
      "Action: Approve Overload": 8,
      "Action: Cryptographic Gradebook Commit": 19,
    };
  });

  const [uxFeedbackLogs, setUxFeedbackLogs] = useState<any[]>(() => {
    const saved = localStorage.getItem("uni-erp-ux-feedback-logs");
    return saved ? JSON.parse(saved) : [
      {
        id: "feed-1",
        timestamp: "Just now",
        role: "Student",
        userName: "Priya Nair",
        mood: "Delighted",
        description: "Clicked: Timetables on sidebar. Feedback: Reached in exactly 1 click. No depth layer fatigue.",
        uxScore: 10,
        featureSelected: "Navigate: Academics (Timetable)"
      },
      {
        id: "feed-2",
        timestamp: "2 mins ago",
        role: "Faculty",
        userName: "Dr. Dev",
        mood: "Frustrated",
        description: "Clicked: Grade Book of CS-204. Feedback: Cell inputs are too small on mobile. Touch targets need to expand.",
        uxScore: 6,
        featureSelected: "Navigate: Academics (Grades)"
      },
      {
        id: "feed-3",
        timestamp: "5 mins ago",
        role: "Admin",
        userName: "Registrar Clara",
        mood: "Satisfied",
        description: "Clicked: Finance & Waivers Clearance Tab. Feedback: Batch processing filtered my pending tasks cleanly. The reassurance empty-state empty page gives me actual confirmation that I finished my workload instead of feeling like a page failed to load.",
        uxScore: 9,
        featureSelected: "Action: Filter Clearance Categories"
      },
      {
        id: "feed-4",
        timestamp: "10 mins ago",
        role: "Student",
        userName: "Sonia Sen",
        mood: "Neutral",
        description: "Clicked: Universal Search. Feedback: Found my fee card instantly via spotlight shortcut, but did not understand what the other search options meant.",
        uxScore: 7,
        featureSelected: "Action: Search Spotlight"
      },
      {
        id: "feed-5",
        timestamp: "15 mins ago",
        role: "Faculty",
        userName: "Prof. Sen",
        mood: "Delighted",
        description: "Clicked: Optional Syllabus Progress checkbox (Advance Milestone). Feedback: This is great! I logged a review lab attendance without automatically pushing the syllabus schedule forward. No more artificial metric distortion.",
        uxScore: 10,
        featureSelected: "Action: Increment Syllabus Progress"
      }
    ];
  });

  const [uxFilterRole, setUxFilterRole] = useState<"all" | "student" | "faculty" | "admin">("all");

  const [userSubmittedRole, setUserSubmittedRole] = useState<"Student" | "Faculty" | "Admin">("Student");
  const [userSubmittedFeature, setUserSubmittedFeature] = useState("Navigate: Dashboard");
  const [userSubmittedRating, setUserSubmittedRating] = useState(9);
  const [userSubmittedFeedback, setUserSubmittedFeedback] = useState("");

  const trackUxClick = (actionName: string) => {
    setTelemetryCounts(prev => {
      const u = { ...prev, [actionName]: (prev[actionName] || 0) + 1 };
      localStorage.setItem("uni-erp-ux-telemetry2", JSON.stringify(u));
      return u;
    });
  };

  const triggerSimulationEvent = () => {
    const roles: ("Student" | "Faculty" | "Admin")[] = ["Student", "Faculty", "Admin"];
    const randomlySelectedRole = roles[Math.floor(Math.random() * roles.length)];

    const candidateNames: Record<string, string[]> = {
      "Student": ["Rahul Das", "Priya Nair", "Sonia Sen", "Amit Patel", "Anjali Rao"],
      "Faculty": ["Dr. Dev", "Prof. Sen", "Dr. Mehta", "Prof. Nair"],
      "Admin": ["Registrar Clara", "Dean Sharma", "Fin-Officer Roy"]
    };
    const randomName = candidateNames[randomlySelectedRole][Math.floor(Math.random() * candidateNames[randomlySelectedRole].length)];

    const feedbackTemplates: Record<string, { feature: string; mood: string; description: string; score: number }[]> = {
      "Student": [
        {
          feature: "Navigate: Academics (Timetable)",
          mood: "Delighted",
          description: "Checked my timetable. Responsive and readable on mobile during transit.",
          score: 10
        },
        {
          feature: "Navigate: Intelligence (AI Academic Advisor)",
          mood: "Neutral",
          description: "The AI advisor suggested perfect course load bounds, but I want a custom GPA input option as well.",
          score: 8
        },
        {
          feature: "Navigate: Operations (Finance)",
          mood: "Satisfied",
          description: "Paid fees. Instantly synchronized, clearing active blocks.",
          score: 9
        },
        {
          feature: "Action: Search Spotlight",
          mood: "Delighted",
          description: "Double-tapped Command-K. Spotlight instantly fetched my exam cards without clicking five times.",
          score: 10
        }
      ],
      "Faculty": [
        {
          feature: "Action: Increment Syllabus Progress",
          mood: "Delighted",
          description: "I love that syllabus progress check-off is optional. No more fake metrics recorded during non-standard activities.",
          score: 10
        },
        {
          feature: "Action: Issue Risk Warning",
          mood: "Satisfied",
          description: "My early warnings for slipping attendances reached Registrar immediately. Action triggers cut down manual admin delays.",
          score: 9
        },
        {
          feature: "Navigate: Academics (Grades)",
          mood: "Frustrated",
          description: "Grade entry cell spacing is a bit tight on my tablet. Please increase cell padding.",
          score: 5
        }
      ],
      "Admin": [
        {
          feature: "Action: Resolve Discrepancy (Executive Focus)",
          mood: "Delighted",
          description: "Highest Priority Hero focuses my attention instantly when starting shift. Resolved engineering balances first.",
          score: 10
        },
        {
          feature: "Action: Filter Clearance Categories",
          mood: "Satisfied",
          description: "Filtering clearance batch queues by categories (Academic, Financial, Compliance) makes processing incredibly rapid.",
          score: 9
        }
      ]
    };

    const templates = feedbackTemplates[randomlySelectedRole];
    const template = templates[Math.floor(Math.random() * templates.length)];

    const newLog = {
      id: "feed-sim-" + Date.now(),
      timestamp: "Just now",
      role: randomlySelectedRole,
      userName: randomName,
      mood: template.mood,
      description: template.description,
      uxScore: template.score,
      featureSelected: template.feature
    };

    setUxFeedbackLogs(prev => {
      const updated = [newLog, ...prev.slice(0, 19)]; // keep last 20
      localStorage.setItem("uni-erp-ux-feedback-logs", JSON.stringify(updated));
      return updated;
    });

    trackUxClick(template.feature);
    showNotify(`Simulated Live UX Event: ${randomName} (${randomlySelectedRole}) completed task on "${template.feature}". Feedback recorded.`, "success");
  };

  useEffect(() => {
    // Generate an automatic simulated UX user interaction every 50 seconds to bring the dashboard, telemetry and user tests to life!
    const interval = setInterval(() => {
      const roll = Math.random() < 0.75;
      if (roll) {
        const roles: ("Student" | "Faculty" | "Admin")[] = ["Student", "Faculty", "Admin"];
        const randomlySelectedRole = roles[Math.floor(Math.random() * roles.length)];
        const candidateNames: Record<string, string[]> = {
          "Student": ["Rahul Das", "Priya Nair", "Sonia Sen", "Amit Patel", "Anjali Rao"],
          "Faculty": ["Dr. Dev", "Prof. Sen", "Dr. Mehta", "Prof. Nair"],
          "Admin": ["Registrar Clara", "Dean Sharma", "Fin-Officer Roy"]
        };
        const randomName = candidateNames[randomlySelectedRole][Math.floor(Math.random() * candidateNames[randomlySelectedRole].length)];
        const feedbackTemplates: Record<string, { feature: string; mood: string; description: string; score: number }[]> = {
          "Student": [
            { feature: "Navigate: Academics (Timetable)", mood: "Delighted", description: "Checked my timetable. Integrated and accessible.", score: 10 },
            { feature: "Navigate: Intelligence (AI Academic Advisor)", mood: "Neutral", description: "The AI advisor suggested perfect course load bounds, handy during planning", score: 8 },
            { feature: "Navigate: Operations (Finance)", mood: "Satisfied", description: "Cleared my unpaid fees in 1 flow", score: 9 },
            { feature: "Action: Search Spotlight", mood: "Delighted", description: "Spotlight search is amazing. Typed Command-K and got grades instantly.", score: 10 }
          ],
          "Faculty": [
            { feature: "Action: Increment Syllabus Progress", mood: "Delighted", description: "Thank goodness advanced syllabus checkoff is optional. I unchecked it for exam logs.", score: 10 },
            { feature: "Action: Issue Risk Warning", mood: "Satisfied", description: "Targeted alarm triggers cut down administration loop latency drastically.", score: 9 },
            { feature: "Navigate: Academics (Grades)", mood: "Neutral", description: "Grades dashboard could use column-hiding, but overall grades loaded cleanly.", score: 8 }
          ],
          "Admin": [
            { feature: "Action: Resolve Discrepancy (Executive Focus)", mood: "Delighted", description: "Executive focus banner pointed me straight to the Engineering ledger discrepancy, saved 2 hours of report parsing.", score: 10 },
            { feature: "Action: Filter Clearance Categories", mood: "Satisfied", description: "Dividing operations clearance queue into distinct lanes lets us work efficiently.", score: 10 }
          ]
        };
        const templates = feedbackTemplates[randomlySelectedRole];
        const template = templates[Math.floor(Math.random() * templates.length)];
        const newLog = {
          id: "feed-sim-auto-" + Date.now(),
          timestamp: "Just now",
          role: randomlySelectedRole,
          userName: randomName,
          mood: template.mood,
          description: template.description,
          uxScore: template.score,
          featureSelected: template.feature
        };
        setUxFeedbackLogs(prev => {
          const updated = [newLog, ...prev.slice(0, 19)];
          localStorage.setItem("uni-erp-ux-feedback-logs", JSON.stringify(updated));
          return updated;
        });
        setTelemetryCounts(prev => {
          const u = { ...prev, [template.feature]: (prev[template.feature] || 0) + 1 };
          localStorage.setItem("uni-erp-ux-telemetry2", JSON.stringify(u));
          return u;
        });
      }
    }, 50000);
    return () => clearInterval(interval);
  }, []);

  // --- Faculty Workspace Custom States ---
  const [shouldIncrementSyllabus, setShouldIncrementSyllabus] = useState<boolean>(true);
  const [adminQueueTab, setAdminQueueTab] = useState<"all" | "academic" | "financial" | "compliance">("all");
  const [facultySyllabusPace, setFacultySyllabusPace] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem("uni-erp-faculty-syllabus");
    return saved ? JSON.parse(saved) : {
      "CS-301": 15,
      "CS-204": 22,
      "MA-302": 11
    };
  });

  const updateSyllabusPace = (courseCode: string, lectureNum: number) => {
    const newVal = { ...facultySyllabusPace, [courseCode]: lectureNum };
    setFacultySyllabusPace(newVal);
    localStorage.setItem("uni-erp-faculty-syllabus", JSON.stringify(newVal));
    showNotify(`Updated syllabus tracking for ${courseCode} to Lecture ${lectureNum}/32.`, "success");
  };

  const [facultyEvaluationQueue, setFacultyEvaluationQueue] = useState<any[]>(() => {
    const saved = localStorage.getItem("uni-erp-faculty-evaluations");
    return saved ? JSON.parse(saved) : [
      {
        id: "eval-1",
        courseCode: "CS-301",
        assignmentName: "Lab 3: System Call Interface Shell",
        pendingCount: 12,
        dueDate: "Due 2 days ago",
        priority: "High"
      },
      {
        id: "eval-2",
        courseCode: "CS-204",
        assignmentName: "Quiz 2: Normalized Form Schema Drafts",
        pendingCount: 8,
        dueDate: "Due Yesterday",
        priority: "Medium"
      },
      {
        id: "eval-3",
        courseCode: "MA-302",
        assignmentName: "Linear Algebra Midterm Marks Sheet",
        pendingCount: 42,
        dueDate: "Awaiting final locks",
        priority: "Critical"
      }
    ];
  });

  const handleGradeAssignmentItem = (id: string, courseCode: string, name: string) => {
    const updated = facultyEvaluationQueue.map(item => {
      if (item.id === id) {
        return { ...item, pendingCount: 0 };
      }
      return item;
    }).filter(item => item.pendingCount > 0);

    setFacultyEvaluationQueue(updated);
    localStorage.setItem("uni-erp-faculty-evaluations", JSON.stringify(updated));
    showNotify(`[Evaluation Secured] Grading pipeline completed for ${name} [${courseCode}]. Roll summaries uploaded to transcript ledger.`, "success");
  };

  const handleRecommendExemption = (studentName: string, rollNumber: string, currentRate: number) => {
    // Read current approvals to avoid loss
    const existingStr = localStorage.getItem("uni-erp-admin-approvals");
    const currentApprovals = existingStr ? JSON.parse(existingStr) : [
      {
        id: "app-fee-1",
        studentName: "M Manoj Kumar",
        rollNumber: "CS23B1042",
        type: "Fee Waiver Request",
        detail: "Requesting 10 days credit grace period on tuition ₹25,000.",
        payload: { amount: 25000 }
      },
      {
        id: "app-enroll-1",
        studentName: "Sonia Sen",
        rollNumber: "CS23B1089",
        type: "Manual Course Overload Approval",
        detail: "Requesting enrollment into advanced CS-405 Computer Networking.",
        payload: { courseCode: "CS-405" }
      },
      {
        id: "app-grade-1",
        studentName: "Prof. Rajesh Kumar",
        rollNumber: "Instructor ID: FAC-048",
        type: "Grade Submission Stamp Seal",
        detail: "Final grades for Linear Algebra (MA-302) require Registry lock approval.",
        payload: { courseCode: "MA-302" }
      }
    ];

    const newRequest = {
      id: `app-exempt-${Date.now()}`,
      studentName: studentName,
      rollNumber: rollNumber || "CS23B104",
      type: "Medical Exemption Review",
      detail: `Faculty recommended excusing 3 chronic illness absences. Current attendance is ${currentRate.toFixed(1)}%. Exemption restores student back to secure standing.`,
      payload: { studentName, rollNumber, currentRate }
    };

    const updated = [newRequest, ...currentApprovals];
    localStorage.setItem("uni-erp-admin-approvals", JSON.stringify(updated));
    setAdminPendingApprovals(updated);

    showNotify(`[Exemption Transmitted] Placed medical exception request for ${studentName} into Registrar's approval stream for review and audit reconciliation.`, "success");
  };

  // --- Admin Workspace Custom States ---
  const [adminPendingApprovals, setAdminPendingApprovals] = useState<any[]>(() => {
    const saved = localStorage.getItem("uni-erp-admin-approvals");
    return saved ? JSON.parse(saved) : [
      {
        id: "app-fee-1",
        studentName: "M Manoj Kumar",
        rollNumber: "CS23B1042",
        type: "Fee Waiver Request",
        detail: "Requesting 10 days credit grace period on tuition ₹25,000.",
        payload: { amount: 25000 }
      },
      {
        id: "app-enroll-1",
        studentName: "Sonia Sen",
        rollNumber: "CS23B1089",
        type: "Manual Course Overload Approval",
        detail: "Requesting enrollment into advanced CS-405 Computer Networking.",
        payload: { courseCode: "CS-405" }
      },
      {
        id: "app-grade-1",
        studentName: "Prof. Rajesh Kumar",
        rollNumber: "Instructor ID: FAC-048",
        type: "Grade Submission Stamp Seal",
        detail: "Final grades for Linear Algebra (MA-302) require Registry lock approval.",
        payload: { courseCode: "MA-302" }
      }
    ];
  });

  const [adminAnomalies, setAdminAnomalies] = useState<any[]>(() => {
    const saved = localStorage.getItem("uni-erp-admin-anomalies");
    return saved ? JSON.parse(saved) : [
      {
        id: "anom-1",
        code: "ERR-204",
        type: "Schedule Clash Alert",
        description: "Room 402-A has overlapping bookings (CS-301 & MA-302) tomorrow at 10:30 AM.",
        actionLabel: "Reallocate to Room 401-B",
        priority: "Critical"
      },
      {
        id: "anom-2",
        code: "ERR-109",
        type: "Ledger Settlement Mismatch",
        description: "4 bank transfer clearances failed automated check against bank advisory API.",
        actionLabel: "Force Manual Reconciliation",
        priority: "High"
      },
      {
        id: "anom-3",
        code: "ERR-402",
        type: "Grade Submission Delinquency",
        description: "Advanced Networking raw midterm grades draft is overdue by 7 days.",
        actionLabel: "Ping Prof. Rajesh Kumar",
        priority: "Medium"
      }
    ];
  });

  const handleResolveAnomaly = (id: string, code: string, type: string, actionLabel: string) => {
    const updated = adminAnomalies.filter(item => item.id !== id);
    setAdminAnomalies(updated);
    localStorage.setItem("uni-erp-admin-anomalies", JSON.stringify(updated));

    if (code === "ERR-204") {
      showNotify("[Resolved] Automatically rescheduled Linear Algebra (MA-302) to adjacent open Room 401-B. Timetables synchronized.", "success");
    } else if (code === "ERR-109") {
      showNotify("[Ledger Balanced] Credit transactions reconciled manually. Discrepancies cleared from ledger logs.", "success");
    } else if (code === "ERR-402") {
      showNotify("[Notification Dispatched] Warning issued to Prof. Rajesh Kumar. Deadline lock threshold set to 24-hours.", "success");
    } else {
      showNotify(`Successfully resolved: ${actionLabel}`, "success");
    }
  };

  const handleApproveAdminRequest = (id: string, name: string, type: string) => {
    const updated = adminPendingApprovals.filter(item => item.id !== id);
    setAdminPendingApprovals(updated);
    localStorage.setItem("uni-erp-admin-approvals", JSON.stringify(updated));

    if (type.includes("Fee")) {
      showNotify(`[Approved Credit] Granted 10 days grace extension period for student ${name}.`, "success");
    } else if (type.includes("Course")) {
      showNotify(`[Enrollment Finalized] Registered student ${name} into course stream.`, "success");
    } else if (type.includes("Grade")) {
      showNotify(`[Registry Approved] Grade sheet for ${name} locked & published to official student transcripts.`, "success");
    } else if (type.includes("Medical")) {
      showNotify(`[Audited & Approved] Exemption granted to student ${name}. Past absences excused from attendance percentage logs.`, "success");
    } else {
      showNotify(`Successfully approved ${type} for ${name}.`, "success");
    }
  };

  const handleDeclineAdminRequest = (id: string, name: string) => {
    const updated = adminPendingApprovals.filter(item => item.id !== id);
    setAdminPendingApprovals(updated);
    localStorage.setItem("uni-erp-admin-approvals", JSON.stringify(updated));
    showNotify(`Declined and archived request.`, "error");
  };

  // --- Student Homepage Custom Interactive Decision-Making States ---
  const [studentHomeworkProgress, setStudentHomeworkProgress] = useState(45);
  const [studentHomeworkHoursLeft, setStudentHomeworkHoursLeft] = useState(24);
  const [completedActions, setCompletedActions] = useState<string[]>([]);

  // --- Scheduler & Timetable States ---
  const [timetableSlots, setTimetableSlots] = useState<any[]>([]);
  const [timetableLoading, setTimetableLoading] = useState(false);
  const [batchesList, setBatchesList] = useState<any[]>([]);
  const [selectedTimetableBatchId, setSelectedTimetableBatchId] = useState<string>("");
  const [coursesList, setCoursesList] = useState<any[]>([]);
  const [slotDay, setSlotDay] = useState<number>(1);
  const [slotStartTime, setSlotStartTime] = useState<string>("09:00");
  const [slotEndTime, setSlotEndTime] = useState<string>("10:30");
  const [slotRoom, setSlotRoom] = useState<string>("Room 101");
  const [slotCourseId, setSlotCourseId] = useState<string>("");
  const [slotSaving, setSlotSaving] = useState(false);
  const [studentDetails, setStudentDetails] = useState<any>(null);
  const [pingingStudentId, setPingingStudentId] = useState<number | null>(null);

  // --- Attendance Management States (MVP) ---
  const [mAttendanceStudentData, setMAttendanceStudentData] = useState<any>(null);
  const [mAttendanceStudentLoading, setMAttendanceStudentLoading] = useState(false);
  const [selectedCourseForAttendance, setSelectedCourseForAttendance] = useState<string | number>("");
  const [courseRosterData, setCourseRosterData] = useState<any>(null);
  const [courseRosterLoading, setCourseRosterLoading] = useState(false);
  const [attendanceMarkingDate, setAttendanceMarkingDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [attendanceMarks, setAttendanceMarks] = useState<Record<number, string>>({}); // studentId -> status
  const [attendanceAnalyticsData, setAttendanceAnalyticsData] = useState<any>(null);
  const [attendanceAnalyticsLoading, setAttendanceAnalyticsLoading] = useState(false);
  const [facultyCoursesList, setFacultyCoursesList] = useState<any[]>([]);
  const [attendanceSubmitting, setAttendanceSubmitting] = useState(false);
  const [facultyAttendanceTab, setFacultyAttendanceTab] = useState<"mark" | "course_summary" | "admin_dashboard" | "analytics_v1">("mark");
  const [studentAttendanceTab, setStudentAttendanceTab] = useState<"summary" | "analytics_v1">("summary");

  // --- Persistent Floating Virtual Chatbot States ---
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState<any[]>([]);
  const [chatLoading, setChatLoading] = useState(false);

  // --- CSV Export Functions ---
  const handleExportCoursesCSV = () => {
    if (!coursesData || coursesData.length === 0) {
      showNotify("No course data available to export.", "error");
      return;
    }

    if (user.role === "student") {
      const columns = [
        { header: "Course Name", key: (item: any) => item.courseName || item.name || "" },
        { header: "Course Code", key: (item: any) => item.courseCode || item.code || "" },
        { header: "Semester", key: "semester" },
        { header: "Grade", key: (item: any) => item.grade || "-" },
        { header: "Completion Status", key: (item: any) => item.status || "" },
        { header: "Course Status", key: (item: any) => item.isActive ? "Active" : "Closed" },
        { header: "Department", key: (item: any) => item.departmentName || "" }
      ];
      exportToCSV(coursesData, columns, `Student_Courses_Report_${new Date().toISOString().slice(0, 10)}`);
      showNotify("Student course data exported successfully!");
    } else {
      const columns = [
        { header: "Course Name", key: (item: any) => item.courseName || item.name || "" },
        { header: "Course Code", key: (item: any) => item.courseCode || item.code || "" },
        { header: "Enrollment Count", key: "enrollmentCount" },
        { header: "Average GPA", key: (item: any) => typeof item.avgGpa === 'number' ? item.avgGpa.toFixed(2) : (item.avgGpa || "0.00") },
        { header: "Pass Rate (%)", key: (item: any) => typeof item.passRate === 'number' ? item.passRate.toFixed(1) : (item.passRate || "0.0") },
        { header: "Course Status", key: (item: any) => item.isActive ? "Active" : "Closed" },
        { header: "Department", key: (item: any) => item.departmentName || "" }
      ];
      exportToCSV(coursesData, columns, `University_Course_Catalog_${new Date().toISOString().slice(0, 10)}`);
      showNotify("Course catalog exported successfully!");
    }
  };

  const handleExportAnalyticsCSV = () => {
    if (!courseAnalytics || courseAnalytics.length === 0) {
      showNotify("No analytics data available to export.", "error");
      return;
    }

    const columns = [
      { header: "Course Name", key: (item: any) => item.name || item.courseName || "" },
      { header: "Course Code", key: (item: any) => item.code || item.courseCode || "" },
      { header: "Enrollment Count", key: "enrollmentCount" },
      { header: "Average GPA", key: (item: any) => typeof item.avgGpa === 'number' ? item.avgGpa.toFixed(2) : (item.avgGpa || "0.00") },
      { header: "Pass Rate (%)", key: (item: any) => typeof item.passRate === 'number' ? item.passRate.toFixed(1) : (item.passRate || "0.0") },
      { header: "Department", key: (item: any) => item.departmentName || "" }
    ];

    exportToCSV(courseAnalytics, columns, `Academic_Insights_Report_${new Date().toISOString().slice(0, 10)}`);
    showNotify("Academic insights report exported successfully!");
  };
  const loadTimetableData = async () => {
    setTimetableLoading(true);
    if (user.role === "student") {
      api.get("/me/student").then(res => {
        setStudentDetails(res.data);
        const bid = res.data.batchId;
        setSelectedTimetableBatchId(String(bid));
        return api.get(`/timetable/batch/${bid}`);
      }).then(res => {
        if (res) setTimetableSlots(res.data);
      }).catch(err => {
        console.error(err);
        showNotify("Failed to fetch student timetable.", "error");
      }).finally(() => {
        setTimetableLoading(false);
      });
    } else {
      Promise.all([
        api.get("/batches"),
        api.get("/courses?limit=100")
      ]).then(([batchesRes, coursesRes]) => {
        setBatchesList(batchesRes.data || []);
        setCoursesList(coursesRes.data.results || []);
        if (batchesRes.data && batchesRes.data.length > 0) {
          const firstBatchId = batchesRes.data[0].id;
          setSelectedTimetableBatchId(String(firstBatchId));
          return api.get(`/timetable/batch/${firstBatchId}`);
        }
      }).then(res => {
        if (res) setTimetableSlots(res.data);
      }).catch(err => {
        console.error(err);
        showNotify("Failed to load scheduler resources.", "error");
      }).finally(() => {
        setTimetableLoading(false);
      });
    }
  };
  // Multi-tab effect triggers
  const handleBatchFilterChange = (batchId: string) => {
    setSelectedTimetableBatchId(batchId);
    if (!batchId) return;
    setTimetableLoading(true);
    api.get(`/timetable/batch/${batchId}`).then(res => {
      setTimetableSlots(res.data);
    }).catch(err => {
      console.error(err);
      showNotify("Failed to load timetable for selected batch.", "error");
    }).finally(() => {
      setTimetableLoading(false);
    });
  };

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotCourseId || !selectedTimetableBatchId) {
      showNotify("Please select both a course and a batch.", "error");
      return;
    }
    setSlotSaving(true);
    try {
      await api.post("/timetable", {
        courseId: parseInt(slotCourseId),
        batchId: parseInt(selectedTimetableBatchId),
        dayOfWeek: slotDay,
        startTime: slotStartTime,
        endTime: slotEndTime,
        roomNumber: slotRoom
      });
      showNotify("Academic slot scheduled successfully!", "success");
      const res = await api.get(`/timetable/batch/${selectedTimetableBatchId}`);
      setTimetableSlots(res.data);
    } catch (err: any) {
      console.error(err);
      showNotify(err.response?.data?.message || "Scheduling conflict. Room is booked.", "error");
    } finally {
      setSlotSaving(false);
    }
  };

  const handleDeleteSlot = async (slotId: number) => {
    if (!window.confirm("Are you sure you want to delete this schedule entry?")) return;
    try {
      await api.delete(`/timetable/${slotId}`);
      showNotify("Schedule entry removed.", "success");
      const res = await api.get(`/timetable/batch/${selectedTimetableBatchId}`);
      setTimetableSlots(res.data);
    } catch (err: any) {
      console.error(err);
      showNotify("Failed to delete slot.", "error");
    }
  };

  const handlePingStudent = async (studentId: number, studentName: string) => {
    setPingingStudentId(studentId);
    setTimeout(() => {
      showNotify(`Dispatched academic warning & advisory directive to ${studentName}!`, "success");
      setPingingStudentId(null);
    }, 1200);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;
    const userMsg = chatInput.trim();
    setChatInput("");

    const newHistory = [...chatHistory, { role: "user", content: userMsg }];
    setChatHistory(newHistory);
    setChatLoading(true);

    try {
      const res = await api.post("/ai/chat", {
        message: userMsg,
        history: chatHistory
      });
      setChatHistory([...newHistory, { role: "model", content: res.data.text }]);
    } catch (err: any) {
      console.error(err);
      setChatHistory([...newHistory, { role: "model", content: "Oops, I encountered an issue connecting to the academic grid. Please retry soon." }]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleSendPresetMessage = (preset: string) => {
    setChatInput(preset);
  };

  const getDepartmentIcon = (deptName: string) => {
    const name = deptName?.toLowerCase() || "";
    if (name.includes("computer") || name.includes("it") || name.includes("software")) return <Cpu size={20} />;
    if (name.includes("data") || name.includes("science")) return <Database size={20} />;
    if (name.includes("math") || name.includes("physics") || name.includes("statistics")) return <Sigma size={20} />;
    if (name.includes("chem") || name.includes("bio") || name.includes("lab")) return <FlaskConical size={20} />;
    if (name.includes("mechanical") || name.includes("civil") || name.includes("engineering")) return <Settings size={20} />;
    if (name.includes("business") || name.includes("commerce") || name.includes("economics")) return <BarChart2 size={20} />;
    if (name.includes("medicine") || name.includes("health") || name.includes("nursing")) return <Heart size={20} />;
    if (name.includes("art") || name.includes("design") || name.includes("humanities")) return <Layers size={20} />;
    if (name.includes("electr")) return <Zap size={20} />;
    if (name.includes("coding") || name.includes("programming")) return <Code size={20} />;
    return <BookOpen size={20} />;
  };

  const showNotify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    if (type === 'success') {
      toast.success(message);
    } else {
      toast.error(message);
    }
  }, [toast]);

  const [studentsPagination, setStudentsPagination] = useState({ count: 0, next: null, previous: null, page: 1 });

  const fetchAtRiskStudents = useCallback(async () => {
    if (user.role !== "admin") return;
    setIsAtRiskLoading(true);
    try {
      const res = await api.get("/admin/at-risk-students");
      setAtRiskStudents(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAtRiskLoading(false);
    }
  }, [user.role]);

  const startVoiceSearch = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showNotify("Voice search is not supported in this browser.", "error");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setSpotlightMode("ai");
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setSearchQuery(transcript);
      handleAiCommand(transcript);
    };

    recognition.onerror = (event: any) => {
      console.error(event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  const loadDashboardStats = useCallback(() => {
    setStatsLoading(true);
    setStatsError(null);

    if (localStorage.getItem("mock_sandbox_failure") === "true") {
      setTimeout(() => {
        setStatsError("HTTP 503 Service Unavailable: Database Cluster Pod [Edu-Store-Primary-A] failed high-availability connection probe.");
        setStatsLoading(false);
      }, 800);
    } else {
      api.get("/dashboard/stats")
        .then(res => {
          setStats(res.data);
          setStatsError(null);
        })
        .catch(err => {
          console.error(err);
          setStatsError(err.response?.data?.message || err.message || "Failed to contact database nodes.");
        })
        .finally(() => setStatsLoading(false));
    }
  }, []);

  const fetchStudents = useCallback(
    async (
      page = 1,
      reset = false,
      search = studentListSearch,
      sortBy = studentSortBy,
      order = studentSortOrder
    ) => {
      setStudentsLoading(true);
      if (reset) {
        setStudentsList([]);
      }
      try {
        const res = await api.get(`/students?page=${page}&limit=50&q=${search}&sortBy=${sortBy}&order=${order}`);
        const { results = [], count = 0, next = null, previous = null } = res.data;

        if (reset) {
          setStudentsList(Array.isArray(results) ? results : []);
        } else {
          setStudentsList(prev => [...prev, ...(Array.isArray(results) ? results : [])]);
        }

        setStudentsPagination({ count, next, previous, page });
      } catch (err) {
        console.error(err);
      } finally {
        setStudentsLoading(false);
      }
    }, [studentListSearch, studentSortBy, studentSortOrder]);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("onboarded") === "true") {
      showNotify("Configuration Complete. Welcome Home.", "success");
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    loadDashboardStats();
    if (user.role === "admin" || user.role === "faculty") {
      fetchStudents(1, true, studentListSearch);
    }
    if (user.role === "admin") {
      fetchAtRiskStudents();
    }
    if (user.role === "faculty") {
      // Preload faculty courses list on mount
      api.get("/courses?limit=100")
        .then(res => {
          const list = res.data.results || res.data;
          setFacultyCoursesList(Array.isArray(list) ? list : []);
        })
        .catch(console.error);

      // Preload at risk list
      api.get("/risk/at-risk")
        .then(res => {
          setAtRiskStudents(Array.isArray(res.data) ? res.data : []);
        })
        .catch(console.error);
    }
    if (user.role === "student") {
      // 1. Fetch Student Details & Timetable
      api.get("/me/student").then(res => {
        setStudentDetails(res.data);
        const bid = res.data.batchId;
        setSelectedTimetableBatchId(String(bid));
        api.get(`/timetable/batch/${bid}`).then(tRes => {
          setTimetableSlots(tRes.data);
        }).catch(err => console.warn("Failed to schedule timetable:", err));
      }).catch(err => console.warn("Failed to get student details:", err));

      // 2. Fetch Attendance
      api.get(`/attendance/student/${user.id}`)
        .then(res => {
          setMAttendanceStudentData(res.data);
          setAttendanceData({
            summary: res.data.courseSummary || [],
            logs: res.data.historicalLogs || []
          });
        })
        .catch(err => console.warn("Failed to get attendance detailed logs:", err));

      // 3. Fetch Grades
      setStudentGradesLoading(true);
      api.get(`/grades/student/${user.id}`)
        .then(res => {
          setRecentStudentGrades(Array.isArray(res.data) ? res.data : []);
        })
        .catch(() => {
          api.get(`/api/grades/student/${user.id}`)
            .then(res => {
              setRecentStudentGrades(Array.isArray(res.data) ? res.data : []);
            })
            .catch(err => console.warn("Failed to load student quiz marks:", err));
        })
        .finally(() => setStudentGradesLoading(false));

      // 4. Fetch Broadcast Notifications
      setNotificationsLoading(true);
      api.get("/notifications")
        .then(res => {
          setRecentNotifications(Array.isArray(res.data) ? res.data : []);
        })
        .catch(err => console.warn("Failed to sync notifications stream:", err))
        .finally(() => setNotificationsLoading(false));
    }

    if (activeTab === "finance") {
      api.get("/finance/transactions").then(res => {
        const data = res.data.results || res.data;
        setFinanceData(Array.isArray(data) ? data : []);
      }).catch(console.error);
    }
    if (activeTab === "courses") {
      const endpoint = (user.role === "admin" || user.role === "faculty") ? "/courses/analytics" : "/courses/enrollments";
      setCoursesLoading(true);
      api.get(endpoint).then(res => {
        const data = res.data.results || res.data;
        setCoursesData(Array.isArray(data) ? data : []);
      }).catch(console.error).finally(() => setCoursesLoading(false));

      if (user.role === "student") {
        setAiRecommendationsLoading(true);
        api.get("/ai/recommendations").then(res => {
          setAiRecommendations(res.data);
        }).catch(console.error).finally(() => setAiRecommendationsLoading(false));
      }
    }
    if (activeTab === "attendance") {
      if (user.role === "student") {
        setMAttendanceStudentLoading(true);
        api.get(`/attendance/student/${user.id}`)
          .then(res => {
            setMAttendanceStudentData(res.data);
            setAttendanceData({
              summary: res.data.courseSummary || [],
              logs: res.data.historicalLogs || []
            });
          })
          .catch(console.error)
          .finally(() => setMAttendanceStudentLoading(false));
      } else {
        setAttendanceAnalyticsLoading(true);
        api.get("/attendance/analytics")
          .then(res => {
            setAttendanceAnalyticsData(res.data);
          })
          .catch(console.error)
          .finally(() => setAttendanceAnalyticsLoading(false));

        api.get("/courses?limit=100")
          .then(res => {
            const list = res.data.results || res.data;
            setFacultyCoursesList(Array.isArray(list) ? list : []);
          })
          .catch(console.error);
      }
    }
    if (activeTab === "analytics") {
      setAnalyticsLoading(true);
      Promise.all([
        api.get("/courses/analytics"),
        api.get("/admin/batch-analytics")
      ]).then(([coursesRes, batchRes]) => {
        const cData = coursesRes.data?.results || coursesRes.data?.courseAnalytics || coursesRes.data;
        const bData = batchRes.data?.results || batchRes.data?.batchAnalytics || batchRes.data;
        setCourseAnalytics(Array.isArray(cData) ? cData : []);
        setBatchAnalytics(Array.isArray(bData) ? bData : []);
      }).catch(console.error).finally(() => setAnalyticsLoading(false));
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setShowSpotlight(true);
        setSpotlightMode("search");
        setAiResult(null);
      }
      if (e.key === 'Escape') {
        setShowSpotlight(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, user.role, user.id, studentListSearch, showNotify, loadDashboardStats, fetchStudents, fetchAtRiskStudents]);

  const loadCourseAttendanceRoster = async (courseId: string) => {
    if (!courseId) return;

    try {
      setCourseRosterLoading(true);

      const res = await api.get(`/attendance/course/${courseId}`);

      setCourseRosterData(res.data);

      const initialMarks: Record<number, string> = {};

      if (res.data?.students) {
        res.data.students.forEach((s: any) => {
          initialMarks[s.studentId] = "present";
        });
      }

      setAttendanceMarks(initialMarks);
    } catch (err) {
      console.error(err);
      showNotify("Failed to fetch course attendance roster.", "error");
    } finally {
      setCourseRosterLoading(false);
    }
  };


  /**
   * Intentional debounced search effect.
   * Searches students after the user pauses typing in the
   * enrollment modal and cancels pending searches on further
   * input changes. This debounce logic is intentionally managed
   * in an effect with cleanup.
   */
  useEffect(() => {
    if (showEnrollModal && enrollModalSearchQuery.trim().length >= 2) {
      const delayDebounce = setTimeout(() => {
        api.get(`/students?q=${enrollModalSearchQuery}`).then(res => {
          setSearchedStudents(res.data.results || []);
        }).catch(console.error);
      }, 300);
      return () => clearTimeout(delayDebounce);
    } else {
      setSearchedStudents([]);
    }
  }, [enrollModalSearchQuery, showEnrollModal]);

  useEffect(() => {
    if (activeTab === "settings" && resetSearchQuery.trim().length >= 2) {
      const delayDebounce = setTimeout(() => {
        api.get(`/students?q=${resetSearchQuery}`).then(res => {
          setResetSearchedStudents(res.data.results || []);
        }).catch(console.error);
      }, 300);
      return () => clearTimeout(delayDebounce);
    } else {
      setResetSearchedStudents([]);
    }
  }, [resetSearchQuery, activeTab]);

  const studentSearchFirstRender = useRef(true);

  useEffect(() => {
    if (studentSearchFirstRender.current) {
      studentSearchFirstRender.current = false;
      return;
    }
    const delayDebounce = setTimeout(() => {
      fetchStudents(1, true, studentListSearch);
    }, 300);
    return () => clearTimeout(delayDebounce);
  }, [studentListSearch]);

  const handleManualEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentForEnroll) {
      showNotify("Please select a student to enroll.", "error");
      return;
    }
    if (!enrollModalCourseId) {
      showNotify("Please select a course to enroll.", "error");
      return;
    }

    setEnrollSubmitLoading(true);
    try {
      await api.post("/courses/enroll", {
        studentId: selectedStudentForEnroll.id,
        courseId: Number(enrollModalCourseId),
        semester: enrollModalSemester
      });

      showNotify(`Successfully enrolled ${selectedStudentForEnroll.fullName}!`, "success");
      setShowEnrollModal(false);

      // Refresh students list
      fetchStudents(1, true);
    } catch (err: any) {
      console.error(err);
      showNotify(err.response?.data?.message || "Enrollment failed. Student might already be enrolled.", "error");
    } finally {
      setEnrollSubmitLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetSelectedStudent) {
      showNotify("Please search and select a student profile.", "error");
      return;
    }

    setResetLoading(true);
    setResetSuccessPassword(null);
    try {
      const res = await api.post("/admin/reset-password", {
        studentId: resetSelectedStudent.id
      });
      setResetSuccessPassword(res.data.tempPassword);
      showNotify("Temporary password successfully reset!", "success");
      fetchStudents(1, true); // update the student lists
    } catch (err: any) {
      console.error(err);
      showNotify(err.response?.data?.message || "Password reset failed.", "error");
    } finally {
      setResetLoading(false);
    }
  };



  const loadMoreStudents = useCallback(() => {
    if (studentsPagination.next && !studentsLoading) {
      fetchStudents(studentsPagination.page + 1, false, studentListSearch, studentSortBy, studentSortOrder);
    }
  }, [studentsPagination.next, studentsLoading, fetchStudents, studentListSearch, studentSortBy, studentSortOrder]);

  const handleSort = (field: string) => {
    let nextOrder: "asc" | "desc" = "desc";
    let nextField = field;

    if (studentSortBy === field) {
      if (studentSortOrder === "desc") {
        nextOrder = "asc";
      } else {
        // clear sort
        nextField = "";
        nextOrder = "desc";
      }
    } else {
      if (field === "gpa") {
        nextOrder = "desc";
      } else {
        nextOrder = "asc";
      }
    }

    setStudentSortBy(nextField);
    setStudentSortOrder(nextOrder);
    fetchStudents(1, true, studentListSearch, nextField, nextOrder);
  };

  const handlePromoteBatch = async (batchId: number) => {
    setLoading(true);
    try {
      const res = await api.post("/admin/promote-batch", { batchId });
      showNotify(`Promotion completed: ${res.data.summary.promoted} promoted.`);
      if (res.data.flaggedStudents && Array.isArray(res.data.flaggedStudents) && res.data.flaggedStudents.length > 0) {
        console.table(res.data.flaggedStudents);
      }
      fetchStudents();
    } catch (err: any) {
      alert(err.response?.data?.message || "Promotion failed.");
    } finally {
      setLoading(false);
      setShowConfirmModal({ show: false, batchId: null });
    }
  };

  const handlePayment = async () => {
    setLoading(true);
    setStatsLoading(true);
    try {
      await api.post("/finance/pay");
      // Refresh user stats to update fee status
      const statsRes = await api.get("/dashboard/stats");
      setStats(statsRes.data);
      showNotify("Payment successful! Financial blocks lifted.");
    } catch (err: any) {
      showNotify("Payment failed. Please try again.", "error");
    } finally {
      setLoading(false);
      setStatsLoading(false);
    }
  };

  const runIntelligenceQuery = async () => {
    if (!intelligenceQuery.trim()) return;
    setIntelligenceLoading(true);
    setIntelligenceResult(null);
    try {
      const res = await api.post("/admin/intelligence", { query: intelligenceQuery });
      setIntelligenceResult(res.data);
    } catch (err: any) {
      showNotify(err.response?.data?.message || "AI Analysis failed.", "error");
    } finally {
      setIntelligenceLoading(false);
    }
  };

  const handleAddStudent = async () => {
    setLoading(true);
    try {
      const firstNames = ["Arjun", "Neha", "Rohan", "Priya", "Kabir", "Ananya", "Aarav", "Meera", "Vikram", "Siddharth", "Aisha", "Zara", "Dev", "Kiara", "Karan"];
      const lastNames = ["Sharma", "Patel", "Verma", "Iyer", "Mehta", "Singh", "Joshi", "Gupta", "Rao", "Nair", "Choudhury", "Kapoor", "Reddy", "Das", "Bose"];

      const randomFirst = firstNames[Math.floor(Math.random() * firstNames.length)];
      const randomLast = lastNames[Math.floor(Math.random() * lastNames.length)];
      const fullName = `${randomFirst} ${randomLast}`;
      const email = `${randomFirst.toLowerCase()}.${randomLast.toLowerCase()}.${Math.floor(100 + Math.random() * 900)}@university.edu`;
      const phone = `555-${String(Math.floor(100 + Math.random() * 900)).padStart(3, "0")}-${String(Math.floor(1000 + Math.random() * 9000)).padStart(4, "0")}`;

      await api.post("/students", {
        fullName,
        email,
        phone,
        departmentId: 1,
        batchId: 1,
        enrollmentDate: new Date().toISOString()
      });
      fetchStudents();
      showNotify(`Student ${fullName} enrolled successfully.`);
    } catch (err: any) {
      showNotify(err.response?.data?.message || "Enrolment failed.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (searchQuery.startsWith("/")) {
      setSpotlightMode("ai");
    } else if (searchQuery.length > 0 && spotlightMode === "ai" && !searchQuery.startsWith("/")) {
      // Stay in AI mode if we're already there and user is typing
    } else if (searchQuery.length === 0) {
      setSpotlightMode("search");
      setAiResult(null);
    }

    if (spotlightMode === "search" && searchQuery.length > 1) {
      const delayDebounce = setTimeout(() => {
        api.get(`/search?q=${searchQuery}`).then(res => {
          setSearchResults(Array.isArray(res.data) ? res.data : []);
        }).catch(console.error);
      }, 300);
      return () => clearTimeout(delayDebounce);
    } else {
      setSearchResults([]);
    }
  }, [searchQuery, spotlightMode]);

  const handleAiCommand = async (directQuery?: string) => {
    const q = directQuery || searchQuery;
    if (!q.trim()) return;
    const cleanQuery = q.startsWith("/") ? q.substring(1) : q;
    if (!cleanQuery.trim()) return;

    setIsAiThinking(true);
    setAiResult(null);
    try {
      const res = await api.post("/admin/intelligence", { query: cleanQuery });
      setAiResult(res.data);
    } catch (err: any) {
      showNotify("AI Analysis failed.", "error");
    } finally {
      setIsAiThinking(false);
    }
  };

  const downloadReport = async (type: "marksheet" | "id-card") => {
    if (user.role === "student" && stats?.feeStatus !== "paid") {
      alert("Access Denied: Please clear your outstanding fee dues to download reports.");
      return;
    }

    try {
      const targetId = user.role === "student" ? stats?.id : 1; // Default to 1 for admin demo if no specific student selected
      const res = await api.get(`/reports/${type}/${targetId}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${type}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err: any) {
      console.error(err);
      alert("Failed to download report. Check permissions or fee status.");
    }
  };

  const overallAttendanceRatio = attendanceData?.summary?.length
    ? Math.round(attendanceData.summary.reduce((acc: number, item: any) => acc + (item.attendanceRate || 0), 0) / attendanceData.summary.length)
    : 78;

  const isAttendanceAtRisk = overallAttendanceRatio < 75;

  const queryDayNum = new Date().getDay() || 1; // 1-7 Monday-Sunday index representation
  const getDayName = (dayNum: number) => {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    return days[dayNum] || "Weekday";
  };

  const todayClasses = timetableSlots?.filter((slot: any) => slot.dayOfWeek === queryDayNum) || [];

  if (user?.role === "parent") {
    return <ParentPortal user={user} onLogout={onLogout} />;
  }

  return (
    <div className={cn(
      "flex h-screen w-full overflow-hidden select-none transition-colors duration-500",
      darkMode ? "bg-black text-white" : "bg-[#F5F5F7] text-[#1D1D1F]"
    )}>
      {/* Confirmation Modal */}
      <AnimatePresence>
        {showConfirmModal.show && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/20 backdrop-blur-sm p-6"
            onClick={() => !loading && setShowConfirmModal({ show: false, batchId: null })}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 10 }}
              className={cn(
                "rounded-[32px] p-8 max-w-sm w-full shadow-2xl text-center transition-colors duration-500",
                darkMode ? "bg-[#1D1D1F] border border-white/10" : "bg-white"
              )}
              onClick={e => e.stopPropagation()}
            >
              <div className="w-16 h-16 bg-[#0071E3]/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <TrendingUp size={32} className="text-[#0071E3]" />
              </div>
              <h3 className={cn(
                "text-2xl font-bold tracking-tight mb-2 transition-colors",
                darkMode ? "text-white" : "text-black"
              )}>Promote Batch.</h3>
              <p className="text-[#86868B] text-sm leading-relaxed mb-8">
                Are you sure you want to advance all students to the next semester? This action will check for financial dues and academic eligibility.
              </p>
              <div className="flex flex-col space-y-3">
                <button
                  type="button"
                  onClick={() => showConfirmModal.batchId && handlePromoteBatch(showConfirmModal.batchId)}
                  disabled={loading}
                  className="apple-button w-full h-12 flex items-center justify-center"
                >
                  {loading ? <Clock className="animate-spin" size={18} /> : <span>Confirm Promotion</span>}
                </button>
                <button
                  type="button"
                  onClick={() => setShowConfirmModal({ show: false, batchId: null })}
                  disabled={loading}
                  className={cn(
                    "h-12 text-sm font-semibold transition-colors",
                    darkMode ? "text-white/40 hover:text-white" : "text-[#86868B] hover:text-[#1D1D1F]"
                  )}
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Manual Enrollment Modal */}
      <AnimatePresence>
        {showEnrollModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/30 backdrop-blur-md p-6"
            onClick={() => !enrollSubmitLoading && setShowEnrollModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className={cn(
                "rounded-[32px] p-8 max-w-lg w-full shadow-2xl transition-all duration-500 max-h-[90vh] overflow-y-auto",
                darkMode ? "bg-[#1C1C1E] border border-white/10 text-white" : "bg-white text-[#1D1D1F]"
              )}
              onClick={e => e.stopPropagation()}
            >
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="text-2xl font-bold tracking-tight">Manual Enrollment.</h3>
                  <p className="text-[#86868B] text-xs mt-1">Register a student into a specific course section.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowEnrollModal(false)}
                  disabled={enrollSubmitLoading}
                  className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors",
                    darkMode ? "bg-white/5 hover:bg-white/10" : "bg-black/[0.05] hover:bg-black/[0.1]"
                  )}
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleManualEnroll} className="space-y-6">
                {/* Student Selection */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold uppercase tracking-widest text-[#86868B]">
                    Student Profile
                  </label>

                  {selectedStudentForEnroll ? (
                    <div className={cn(
                      "p-4 rounded-2xl flex items-center justify-between border",
                      darkMode ? "bg-white/[0.03] border-white/10" : "bg-[#FBFBFD] border-black/[0.05]"
                    )}>
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-blue-600/10 text-blue-600 flex items-center justify-center font-bold text-xs">
                          {selectedStudentForEnroll.fullName?.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="text-sm font-bold leading-snug">{selectedStudentForEnroll.fullName}</h4>
                          <p className="text-[11px] font-mono text-[#86868B]">{selectedStudentForEnroll.rollNumber} • {selectedStudentForEnroll.email}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedStudentForEnroll(null)}
                        className="text-xs text-red-500 font-semibold hover:underline"
                      >
                        Reset
                      </button>
                    </div>
                  ) : (
                    <div className="relative">
                      <div className={cn(
                        "flex items-center relative rounded-2xl border",
                        darkMode ? "bg-white/[0.03] border-white/10" : "bg-[#FBFBFD] border-black/[0.05]"
                      )}>
                        <Search className="absolute left-4 text-[#86868B]" size={16} />
                        <input
                          type="text"
                          placeholder="Search candidate by name or roll number..."
                          className="w-full bg-transparent py-3.5 pl-11 pr-4 outline-none text-xs font-medium"
                          value={enrollModalSearchQuery}
                          onChange={(e) => setEnrollModalSearchQuery(e.target.value)}
                        />
                      </div>

                      {/* Dropdown search results */}
                      {enrollModalSearchQuery.trim().length >= 2 && (
                        <div className={cn(
                          "absolute top-full left-0 right-0 z-20 mt-2 max-h-52 overflow-y-auto rounded-2xl border shadow-xl p-2",
                          darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-black/[0.05]"
                        )}>
                          {searchedStudents.length > 0 ? (
                            searchedStudents.map((st: any) => (
                              <button
                                key={st.id}
                                type="button"
                                onClick={() => {
                                  setSelectedStudentForEnroll(st);
                                  setEnrollModalSearchQuery("");
                                }}
                                className={cn(
                                  "w-full text-left flex items-center justify-between p-2.5 rounded-xl text-xs transition-colors hover:bg-blue-600/10",
                                  darkMode ? "hover:text-blue-400" : "hover:text-blue-600"
                                )}
                              >
                                <div>
                                  <span className="font-bold">{st.fullName}</span>
                                  <span className="text-[#86868B] ml-2">({st.rollNumber})</span>
                                </div>
                                <span className="text-[10px] opacity-60 font-mono">{st.email}</span>
                              </button>
                            ))
                          ) : (
                            <p className="text-xs text-[#86868B] p-4 text-center">No students found matching your search.</p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Course Selection */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold uppercase tracking-widest text-[#86868B]">
                    Academic Course
                  </label>
                  <select
                    value={enrollModalCourseId}
                    onChange={(e) => setEnrollModalCourseId(e.target.value)}
                    required
                    className={cn(
                      "w-full py-3.5 px-4 outline-none text-xs font-semibold rounded-2xl border transition-all appearance-none cursor-pointer",
                      darkMode ? "bg-[#2C2C2E] border-white/10 text-white focus:border-blue-500" : "bg-[#FBFBFD] border-black/[0.05] text-[#1D1D1F] focus:border-blue-500"
                    )}
                  >
                    <option value="" disabled>Select a Course...</option>
                    {availableCourses.map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {c.courseCode} — {c.courseName}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Semester Selection */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold uppercase tracking-widest text-[#86868B]">
                    Enrollment Semester
                  </label>
                  <select
                    value={enrollModalSemester}
                    onChange={(e) => setEnrollModalSemester(e.target.value)}
                    required
                    className={cn(
                      "w-full py-3.5 px-4 outline-none text-xs font-semibold rounded-2xl border transition-all appearance-none cursor-pointer",
                      darkMode ? "bg-[#2C2C2E] border-white/10 text-white focus:border-blue-500" : "bg-[#FBFBFD] border-black/[0.05] text-[#1D1D1F] focus:border-blue-500"
                    )}
                  >
                    <option value="Fall 2026">Fall 2026 (Active)</option>
                    <option value="Spring 2026">Spring 2026</option>
                    <option value="Summer 2026">Summer 2026</option>
                    <option value="Fall 2025">Fall 2025</option>
                    <option value="Spring 2025">Spring 2025</option>
                  </select>
                </div>

                {/* Form Buttons */}
                <div className="flex flex-col space-y-3 pt-4">
                  <button
                    type="submit"
                    disabled={enrollSubmitLoading}
                    className="apple-button w-full h-12 flex items-center justify-center !bg-blue-600 !text-white hover:!bg-blue-700"
                  >
                    {enrollSubmitLoading ? <Clock className="animate-spin" size={18} /> : <span>Confirm & Enroll</span>}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEnrollModal(false)}
                    disabled={enrollSubmitLoading}
                    className={cn(
                      "h-12 text-sm font-semibold transition-colors",
                      darkMode ? "text-white/40 hover:text-white" : "text-[#86868B] hover:text-[#1D1D1F]"
                    )}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Spotlight Search Overlay */}
      <AnimatePresence>
        {showSpotlight && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="spotlight-overlay"
            onClick={() => setShowSpotlight(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 10 }}
              className={cn(
                "spotlight-content transition-all duration-500 overflow-hidden",
                darkMode ? "bg-[#1D1D1F] border border-white/10" : "bg-white"
              )}
              onClick={e => e.stopPropagation()}
            >
              {/* Dynamic Island Mode Indicator & Thinking Animation */}
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10">
                <AnimatePresence>
                  {(spotlightMode === "ai" || isAiThinking) && (
                    <motion.div
                      initial={{ width: 100, height: 10, opacity: 0 }}
                      animate={{
                        width: isAiThinking ? 180 : 120,
                        height: 28,
                        opacity: 1,
                        transition: { type: "spring", stiffness: 300, damping: 25 }
                      }}
                      exit={{ width: 100, opacity: 0 }}
                      className="bg-black rounded-full flex items-center justify-center space-x-2 px-3 shadow-2xl"
                    >
                      {isAiThinking ? (
                        <>
                          <div className="flex space-x-1">
                            <motion.div
                              animate={{ scale: [1, 1.5, 1] }}
                              transition={{ repeat: Infinity, duration: 1, times: [0, 0.5, 1] }}
                              className="w-1.5 h-1.5 rounded-full bg-blue-400 shadow-[0_0_8px_#3B82F6]"
                            />
                            <motion.div
                              animate={{ scale: [1, 1.5, 1] }}
                              transition={{ repeat: Infinity, duration: 1, delay: 0.2, times: [0, 0.5, 1] }}
                              className="w-1.5 h-1.5 rounded-full bg-purple-400 shadow-[0_0_8px_#A855F7]"
                            />
                            <motion.div
                              animate={{ scale: [1, 1.5, 1] }}
                              transition={{ repeat: Infinity, duration: 1, delay: 0.4, times: [0, 0.5, 1] }}
                              className="w-1.5 h-1.5 rounded-full bg-pink-400 shadow-[0_0_8px_#EC4899]"
                            />
                          </div>
                          <span className="text-[10px] font-bold text-white tracking-widest uppercase">Thinking...</span>
                        </>
                      ) : (
                        <>
                          <Brain size={12} className="text-blue-400" />
                          <span className="text-[10px] font-bold text-white tracking-widest uppercase">AI Mode</span>
                        </>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className={cn(
                "p-8 flex items-center space-x-4 border-b transition-colors mt-4",
                darkMode ? "border-white/10 font-medium" : "border-black/[0.05]"
              )}>
                {spotlightMode === "ai" ? (
                  <Brain size={28} className="text-blue-500 animate-pulse" />
                ) : (
                  <Search size={28} className="text-[#86868B]" />
                )}
                <input
                  autoFocus
                  type="text"
                  placeholder={spotlightMode === "ai" ? "Ask university intelligence..." : "Search or type '/' for AI..."}
                  className={cn(
                    "bg-transparent border-none outline-none text-2xl w-full placeholder:text-[#86868B] transition-colors",
                    darkMode ? "text-white" : "text-[#1D1D1F]"
                  )}
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && spotlightMode === "ai") {
                      handleAiCommand();
                    }
                  }}
                />
                <div className="flex items-center space-x-2">
                  <button
                    onClick={startVoiceSearch}
                    className={cn(
                      "p-2 rounded-full transition-all relative overflow-hidden",
                      isListening ? "bg-red-500 text-white" : "hover:bg-black/5 text-[#86868B]"
                    )}
                  >
                    {isListening ? <MicOff size={20} /> : <Mic size={20} />}
                    {isListening && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: [1, 1.5, 1] }}
                        transition={{ repeat: Infinity, duration: 1.5 }}
                        className="absolute inset-0 bg-red-400/30 rounded-full"
                      />
                    )}
                  </button>
                  {spotlightMode === "ai" && (
                    <button
                      onClick={() => handleAiCommand()}
                      disabled={isAiThinking}
                      className="bg-blue-600 text-white p-2 rounded-full hover:bg-blue-700 transition-all disabled:opacity-50"
                    >
                      <Zap size={20} />
                    </button>
                  )}
                  <span className={cn(
                    "text-xs px-2 py-1 rounded font-mono transition-colors",
                    darkMode ? "bg-white/10 text-white/40" : "bg-black/[0.05] text-[#86868B]"
                  )}>ESC</span>
                </div>
              </div>

              <div className="max-h-[500px] overflow-y-auto p-6 space-y-2 custom-scrollbar">
                {aiResult ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={cn(
                      "p-8 rounded-[32px] border transition-all duration-500 shadow-2xl",
                      darkMode ? "bg-white/5 border-white/10" : "bg-blue-50/50 border-blue-100"
                    )}
                  >
                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-600/30">
                          <Sparkles className="text-white" size={20} />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-[#86868B] uppercase tracking-[0.2em]">Summary Result</p>
                          <h3 className="font-bold text-lg capitalize">{aiResult.intent.replace(/([A-Z])/g, ' $1').trim()}</h3>
                        </div>
                      </div>
                      <div className="px-3 py-1 bg-emerald-500/10 text-emerald-500 rounded-full text-[10px] font-bold tracking-tight">VERIFIED DATA</div>
                    </div>

                    {Array.isArray(aiResult.results) ? (
                      <div className="space-y-4">
                        {aiResult.results.map((r: any, i: number) => (
                          <div key={i} className={cn(
                            "flex items-center justify-between p-4 rounded-2xl border transition-colors",
                            darkMode ? "bg-black/20 border-white/5" : "bg-white border-black/[0.03]"
                          )}>
                            <div className="flex items-center space-x-3">
                              <div className="w-8 h-8 rounded-full bg-[#DEE1E6] flex items-center justify-center text-[10px] font-bold">{r.name.substring(0, 2).toUpperCase()}</div>
                              <div>
                                <p className="font-semibold text-sm">{r.name}</p>
                                <p className="text-[10px] text-[#86868B] font-mono">{r.rollNumber}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-blue-600 font-bold text-lg">
                                {r.gpa !== undefined ? r.gpa.toFixed(2) : (r.attendanceRate !== undefined ? `${r.attendanceRate.toFixed(1)}%` : "")}
                              </p>
                              <p className="text-[10px] text-[#86868B] uppercase font-bold tracking-tighter">
                                {r.gpa !== undefined ? "GPA SCORE" : "ATTENDANCE"}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-4">
                        <div className={cn("p-6 rounded-3xl", darkMode ? "bg-black/40" : "bg-white shadow-sm")}>
                          <p className="text-[10px] font-bold text-[#86868B] mb-2 uppercase tracking-widest">Pending Balance</p>
                          <p className="text-3xl font-bold text-blue-600">${aiResult.results.totalPending.toLocaleString()}</p>
                          <p className="text-[11px] text-[#86868B] mt-2 italic">Found in {aiResult.results.department}</p>
                        </div>
                        <div className="space-y-2">
                          <div className={cn("p-4 rounded-2xl", darkMode ? "bg-white/5" : "bg-white/80")}>
                            <p className="text-[9px] font-bold text-[#86868B] uppercase">Total Required</p>
                            <p className="text-sm font-bold">${aiResult.results.totalRequired.toLocaleString()}</p>
                          </div>
                          <div className={cn("p-4 rounded-2xl", darkMode ? "bg-white/5" : "bg-white/80")}>
                            <p className="text-[9px] font-bold text-[#86868B] uppercase tracking-tighter">Total Collected</p>
                            <p className="text-sm font-bold text-emerald-600">${aiResult.results.totalPaid.toLocaleString()}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="mt-8 pt-6 border-t border-black/[0.05] flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 rounded-full bg-[#34C759] animate-pulse" />
                        <span className="text-[10px] text-[#86868B] font-medium uppercase tracking-tighter">Live System Sync Active</span>
                      </div>
                      <button
                        onClick={() => {
                          setAiResult(null);
                          setSearchQuery("");
                          setSpotlightMode("search");
                        }}
                        className="text-xs font-bold text-blue-600 hover:underline"
                      >
                        Clear Analysis
                      </button>
                    </div>
                  </motion.div>
                ) : spotlightMode === "ai" ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center space-y-6">
                    <div className="relative">
                      <div className="absolute inset-0 bg-blue-500/20 blur-3xl rounded-full scale-150 animate-pulse" />
                      <Brain size={64} className="text-blue-500 relative z-10" />
                    </div>
                    <div className="space-y-1">
                      <p className={cn("text-xl font-bold", darkMode ? "text-white" : "text-[#1D1D1F]")}>Ask Anything.</p>
                      <p className="text-[#86868B] max-w-sm">"Who are the top students?" or "Revenue for CSE department"</p>
                    </div>
                    <div className="flex flex-wrap justify-center gap-2 pt-4">
                      {["Top 3 students", "Revenue for CSE", "Attendance low"].map(suggestion => (
                        <button
                          key={suggestion}
                          onClick={() => {
                            const q = "/" + suggestion;
                            setSearchQuery(q);
                            setSpotlightMode("ai");
                            handleAiCommand(q);
                          }}
                          className={cn(
                            "px-4 py-2 rounded-full text-xs font-bold transition-all",
                            darkMode ? "bg-white/5 border-white/10 hover:bg-white/10 text-white/60" : "bg-black/5 hover:bg-black/10 text-[#86868B]"
                          )}
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : searchResults.length > 0 ? (
                  searchResults.map((result: any) => (
                    <div key={result.id} className={cn(
                      "flex items-center space-x-4 p-4 rounded-2xl cursor-pointer transition-colors group",
                      darkMode ? "hover:bg-white/5" : "hover:bg-black/[0.03]"
                    )}>
                      <div className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center border transition-colors",
                        darkMode ? "bg-white/5 border-white/10" : "bg-black/[0.02] border-black/[0.03]"
                      )}>
                        {result.type === "student" ? <Users size={20} /> : <BookOpen size={20} />}
                      </div>
                      <div className="flex-1">
                        <p className={cn("font-medium transition-colors", darkMode ? "text-white" : "text-[#1D1D1F]")}>{result.title}</p>
                        <p className="text-xs text-[#86868B]">{result.subtitle}</p>
                      </div>
                      <ChevronRight size={16} className="text-[#86868B] opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  ))
                ) : searchQuery.length > 1 ? (
                  <p className="text-center py-8 text-[#86868B] text-sm">No results found for "{searchQuery}"</p>
                ) : (
                  <div className="py-8 text-center space-y-4">
                    <div className="flex items-center justify-center space-x-1 mb-2">
                      <kbd className="px-2 py-1 bg-black/[0.05] rounded text-[10px] font-mono">/</kbd>
                      <span className="text-[10px] font-bold text-[#86868B] uppercase tracking-widest">Type '/' for AI Analysis</span>
                    </div>
                    <p className="text-[#86868B] text-sm">Type to search across UniERP.</p>
                    <div className="flex justify-center space-x-6 pt-4">
                      <div className="flex items-center space-x-2 text-[10px] font-bold text-[#86868B] uppercase tracking-[0.2em]">
                        <Users size={14} /> <span>Students</span>
                      </div>
                      <div className="flex items-center space-x-2 text-[10px] font-bold text-[#86868B] uppercase tracking-[0.2em]">
                        <BookOpen size={14} /> <span>Courses</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.aside
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className={cn(
          "w-64 border-r flex flex-col p-5 space-y-5 z-10 transition-colors duration-500 h-full overflow-hidden",
          darkMode ? "bg-black border-white/10" : "bg-white border-black/[0.05]"
        )}
      >
        <div className="flex items-center space-x-3 px-2 flex-shrink-0">
          <div className={cn(
            "w-8 h-8 rounded-lg flex items-center justify-center transition-colors",
            darkMode ? "bg-white" : "bg-black"
          )}>
            <GraduationCap className={cn("w-5 h-5", darkMode ? "text-black" : "text-white")} />
          </div>
          <span className="font-semibold text-xl tracking-tight">UniERP Pro</span>
        </div>

        <nav className="flex-1 space-y-2 overflow-y-auto pr-1 scrollbar-thin">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#86868B] dark:text-neutral-500 px-3 block select-none mb-1">
            Workspaces
          </span>

          <NavItem
            icon={<LayoutDashboard size={18} />}
            label="Overview"
            active={activeWorkspace === "dashboard"}
            onClick={() => handleWorkspaceClick("dashboard")}
            darkMode={darkMode}
          />

          <NavItem
            icon={<BookOpen size={18} />}
            label="Academics"
            active={activeWorkspace === "academics"}
            onClick={() => handleWorkspaceClick("academics")}
            darkMode={darkMode}
          />

          <NavItem
            icon={<Layers size={18} />}
            label="Operations"
            active={activeWorkspace === "operations"}
            onClick={() => handleWorkspaceClick("operations")}
            darkMode={darkMode}
          />

          <NavItem
            icon={<Brain size={18} />}
            label="Intelligence"
            active={activeWorkspace === "intelligence"}
            onClick={() => handleWorkspaceClick("intelligence")}
            darkMode={darkMode}
          />

          {user.role === "admin" && (
            <NavItem
              icon={<Settings size={18} />}
              label="Administration"
              active={activeWorkspace === "administration"}
              onClick={() => handleWorkspaceClick("administration")}
              darkMode={darkMode}
            />
          )}

          {/* Role specific quick label indicator */}
          <div className={cn(
            "mt-6 p-3 rounded-xl border select-none transition-colors duration-500",
            darkMode ? "bg-white/5 border-white/5" : "bg-[#F5F5F7] border-black/[0.03]"
          )}>
            <div className="flex items-center space-x-2 text-[10px] font-bold text-[#86868B] dark:text-neutral-400 tracking-wider uppercase">
              <ShieldCheck size={12} className="text-emerald-500 shrink-0" />
              <span>Role Authorization</span>
            </div>
            <p className="text-xs font-semibold text-slate-800 dark:text-neutral-200 mt-1 uppercase tracking-wider">{user.role}</p>
          </div>
        </nav>

        <div className={cn(
          "pt-4 border-t font-semibold transition-colors duration-500 flex-shrink-0 space-y-1",
          darkMode ? "border-white/10" : "border-black/[0.05]"
        )}>
          {/* Settings shortcut for all */}
          <NavItem
            icon={<Settings size={18} />}
            label="Settings"
            active={activeTab === "settings"}
            onClick={() => setActiveTab("settings")}
            darkMode={darkMode}
          />

          <NavItem
            icon={<LogOut size={18} />}
            label="Logout"
            className={cn("transition-colors", darkMode ? "text-red-400 hover:bg-red-900/20" : "text-red-500 hover:bg-red-50")}
            onClick={onLogout}
            darkMode={darkMode}
          />
        </div>
      </motion.aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        {/* Sticky Header with Apple Blur */}
        <header className={cn(
          "sticky top-0 h-16 glass z-20 flex items-center justify-between px-8 transition-colors duration-500",
          darkMode ? "bg-black/80 border-white/10" : "bg-white/72 border-black/[0.05]"
        )}>
          <div className="flex items-center space-x-4">
            <h2 className={cn(
              "text-sm font-semibold tracking-tight border-r pr-4 transition-colors",
              darkMode ? "text-white border-white/20" : "text-[#1D1D1F] border-black/[0.1]"
            )}>
              {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}.
            </h2>
            <div
              onClick={() => { trackUxClick("Action: Search Spotlight"); setShowSpotlight(true); }}
              className={cn(
                "flex items-center space-x-2 px-3 py-1.5 rounded-lg cursor-pointer transition-colors",
                darkMode ? "bg-white/10 hover:bg-white/20" : "bg-black/[0.04] hover:bg-black/[0.06]"
              )}
            >
              <Search size={14} className="text-[#86868B]" />
              <span className="text-xs text-[#86868B]">Search</span>
              <span className={cn(
                "text-[10px] border px-1 rounded-sm font-mono shadow-sm transition-colors",
                darkMode ? "bg-black border-white/10 text-white" : "bg-white border-black/[0.05] text-[#86868B]"
              )}>⌘K</span>
            </div>
          </div>

          <div className="flex items-center space-x-6 relative">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={cn(
                "p-2 rounded-full transition-all duration-500",
                darkMode ? "bg-white/10 text-yellow-400" : "bg-black/5 text-slate-400"
              )}
              title="Toggle Dark Mode"
            >
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            {user.role === "admin" && (
              <button
                onClick={async () => {
                  try {
                    await api.post("/admin/seed");
                    showNotify("System seeded successfully.");
                    fetchStudents();
                  } catch (err) {
                    console.error(err);
                  }
                }}
                className="text-[10px] font-bold tracking-widest uppercase px-3 py-1 bg-black text-white rounded-full hover:bg-black/80 transition-colors"
              >
                Seed System
              </button>
            )}
            <div className="relative">
              <button
                id="btn-bell-toggle"
                onClick={() => {
                  const next = !showNotifications;
                  setShowNotifications(next);

                  if (!next) {
                    fetchUnreadCount();
                  }
                }}
                className="text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white transition-colors relative p-2 rounded-full cursor-pointer flex items-center justify-center"
              >
                <Bell size={20} />
                {unreadNotifCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 flex items-center justify-center bg-[#FF3B30] text-white rounded-full text-[8.5px] font-bold px-1 border-2 border-white dark:border-[#1A1A1B] leading-none transition-transform scale-105">
                    {unreadNotifCount}
                  </span>
                )}
              </button>

              <NotificationCenter
                darkMode={darkMode}
                isOpen={showNotifications}
                onClose={() => setShowNotifications(false)}
                userRole={user.role}
              />
            </div>

            {/* Header Settings Trigger Button */}
            <button
              onClick={() => setShowHeaderSettings(!showHeaderSettings)}
              className={cn(
                "p-2 rounded-full transition-all relative",
                darkMode
                  ? "text-[#86868B] hover:text-white hover:bg-white/10"
                  : "text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/5",
                showHeaderSettings && (darkMode ? "bg-white/10 text-white" : "bg-black/5 text-black")
              )}
              title="Dashboard Header Settings"
            >
              <Settings size={20} />
            </button>

            <div
              onClick={() => setShowHeaderSettings(!showHeaderSettings)}
              className="flex items-center space-x-3 cursor-pointer"
            >
              <div className="text-right hidden sm:block">
                <p className="text-xs font-semibold leading-tight max-w-[120px] truncate" title={user.fullName}>
                  {user.fullName}
                </p>
                <p className="text-[10px] text-[#86868B] uppercase tracking-wider font-bold">
                  {user.role}
                </p>
              </div>
              <div className={cn(
                "w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold overflow-hidden transition-all duration-300 ring-2 ring-transparent hover:ring-blue-500/20 cursor-pointer shadow-sm",
                darkMode ? "bg-white/10" : "bg-gradient-to-tr from-[#DEE1E6] to-[#F5F5F7] border border-black/[0.05]"
              )}>
                {user.profilePicture ? (
                  <img src={user.profilePicture} alt={user.fullName} className="w-full h-full object-cover" />
                ) : (
                  <span className={darkMode ? "text-white" : "text-[#1D1D1F]"}>
                    {user.fullName.substring(0, 2).toUpperCase()}
                  </span>
                )}
              </div>
            </div>

            {/* Quick Header Settings Popover Dropdown */}
            <AnimatePresence>
              {showHeaderSettings && (
                <>
                  <div
                    className="fixed inset-0 z-30 cursor-default"
                    onClick={() => setShowHeaderSettings(false)}
                  />
                  <motion.div
                    initial={{ opacity: 0, y: 15, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.2, ease: [0.24, 0.25, 0.05, 1] }}
                    className={cn(
                      "absolute top-14 right-0 w-80 rounded-3xl border shadow-2xl p-5 z-40 space-y-4 text-left transition-colors duration-300",
                      darkMode ? "bg-[#1C1C1E] border-white/10 text-white" : "bg-white border-black/[0.05] text-[#1D1D1F]"
                    )}
                  >
                    <div>
                      <span className="text-[10px] font-bold text-[#86868B] uppercase tracking-widest">Header Settings</span>
                      <h4 className="font-bold text-sm tracking-tight mb-2">Workspace Appearance</h4>
                    </div>

                    {/* Dark Mode sliding toggle switch */}
                    <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F5F5F7]/80 dark:bg-white/[0.03] border border-black/[0.03] dark:border-white/5">
                      <div className="space-y-0.5">
                        <span className="text-xs font-bold block">Appearance Theme</span>
                        <span className="text-[10px] text-[#86868B] block">Toggle Dark layout theme</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setDarkMode(!darkMode)}
                        className={cn(
                          "relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-[#0071E3] focus:ring-offset-2",
                          darkMode ? "bg-[#0071E3]" : "bg-gray-300"
                        )}
                      >
                        <span className="sr-only">Toggle Dark Mode</span>
                        <span
                          className={cn(
                            "pointer-events-none relative inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition-transform duration-300 ease-in-out",
                            darkMode ? "translate-x-5" : "translate-x-0"
                          )}
                        >
                          <span
                            className={cn(
                              "absolute inset-0 flex h-full w-full items-center justify-center transition-opacity ease-out duration-200",
                              darkMode ? "opacity-0 ease-out duration-100" : "opacity-100 ease-in duration-200"
                            )}
                          >
                            <Sun size={10} className="text-amber-500" />
                          </span>
                          <span
                            className={cn(
                              "absolute inset-0 flex h-full w-full items-center justify-center transition-opacity ease-in duration-200",
                              darkMode ? "opacity-100 ease-in duration-200" : "opacity-0 ease-out duration-100"
                            )}
                          >
                            <Moon size={10} className="text-blue-600" />
                          </span>
                        </span>
                      </button>
                    </div>

                    {/* Quick navigation and stats links */}
                    <div className="pt-2 border-t border-black/[0.05] dark:border-white/5 space-y-1.5">
                      <button
                        onClick={() => {
                          setActiveTab("settings");
                          setShowHeaderSettings(false);
                        }}
                        className={cn(
                          "w-full flex items-center space-x-2.5 p-2 rounded-xl text-xs font-semibold transition-all hover:bg-black/[0.03] dark:hover:bg-white/5",
                          darkMode ? "text-white" : "text-black"
                        )}
                      >
                        <Settings size={14} className="text-blue-500" />
                        <span>All ERP Settings</span>
                      </button>

                      <button
                        onClick={() => {
                          setShowHeaderSettings(false);
                          onLogout();
                        }}
                        className="w-full flex items-center space-x-2.5 p-2 rounded-xl text-xs font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all text-left"
                      >
                        <LogOut size={14} />
                        <span>Sign Out Session</span>
                      </button>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </header>

        {/* Domain Workspace Secondary Horizontal Navigation Sub-bar */}
        {activeWorkspace !== "dashboard" && (
          <div className={cn(
            "px-8 py-3 border-b flex items-center space-x-6 overflow-x-auto select-none transition-colors duration-500 shrink-0",
            darkMode ? "bg-neutral-900/50 border-white/10" : "bg-[#F5F5F7] border-black/[0.05]"
          )}>
            {/* Under Academics Workspace */}
            {activeWorkspace === "academics" && (
              <>
                <button
                  type="button"
                  onClick={() => { trackUxClick("Navigate: Academics (Courses)"); setActiveTab("courses"); }}
                  className={cn(
                    "text-xs font-semibold px-4 py-1.5 rounded-full transition-all cursor-pointer",
                    activeTab === "courses"
                      ? (darkMode ? "bg-white text-black font-bold" : "bg-black text-white font-bold")
                      : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                  )}
                >
                  Courses
                </button>
                <button
                  type="button"
                  onClick={() => { trackUxClick("Navigate: Academics (Attendance)"); setActiveTab("attendance"); }}
                  className={cn(
                    "text-xs font-semibold px-4 py-1.5 rounded-full transition-all cursor-pointer",
                    activeTab === "attendance"
                      ? (darkMode ? "bg-white text-black font-bold" : "bg-black text-white font-bold")
                      : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                  )}
                >
                  Attendance Tracker
                </button>
                <button
                  type="button"
                  onClick={() => { trackUxClick("Navigate: Academics (Grades)"); setActiveTab("grades"); }}
                  className={cn(
                    "text-xs font-semibold px-4 py-1.5 rounded-full transition-all cursor-pointer",
                    activeTab === "grades"
                      ? (darkMode ? "bg-white text-black font-bold" : "bg-black text-white font-bold")
                      : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                  )}
                >
                  Grade Book
                </button>
                {(user.role === "admin" || user.role === "student") && (
                  <button
                    onClick={() => { trackUxClick("Navigate: Academics (Timetable)"); setActiveTab("timetable"); }}
                    className={cn(
                      "text-xs font-semibold px-4 py-1.5 rounded-full transition-all cursor-pointer",
                      activeTab === "timetable"
                        ? (darkMode ? "bg-white text-black font-bold" : "bg-black text-white font-bold")
                        : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                    )}
                  >
                    Timetables
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => { trackUxClick("Navigate: Academics (Examinations)"); setActiveTab("examinations"); }}
                  className={cn(
                    "text-xs font-semibold px-4 py-1.5 rounded-full transition-all cursor-pointer",
                    activeTab === "examinations"
                      ? (darkMode ? "bg-white text-black font-bold" : "bg-black text-white font-bold")
                      : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                  )}
                >
                  Examinations
                </button>
                <button
                  type="button"
                  onClick={() => { trackUxClick("Navigate: Academics (Completion)"); setActiveTab("completion"); }}
                  className={cn(
                    "text-xs font-semibold px-4 py-1.5 rounded-full transition-all cursor-pointer",
                    activeTab === "completion"
                      ? (darkMode ? "bg-white text-black font-bold" : "bg-black text-white font-bold")
                      : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                  )}
                >
                  Transcripts & Graduation
                </button>
                {user.role === "admin" && (
                  <button
                    onClick={() => { trackUxClick("Navigate: Academics (Verification)"); setActiveTab("verification"); }}
                    className={cn(
                      "text-xs font-semibold px-4 py-1.5 rounded-full transition-all cursor-pointer",
                      activeTab === "verification"
                        ? (darkMode ? "bg-white text-black font-bold" : "bg-black text-white font-bold")
                        : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                    )}
                  >
                    Degree Verification Index
                  </button>
                )}
              </>
            )}

            {/* Under Operations Workspace */}
            {activeWorkspace === "operations" && (
              <>
                {(user.role === "admin" || user.role === "faculty") && (
                  <button
                    onClick={() => { trackUxClick("Navigate: Operations (Students)"); setActiveTab("students"); }}
                    className={cn(
                      "text-xs font-semibold px-4 py-1.5 rounded-full transition-all cursor-pointer",
                      activeTab === "students"
                        ? (darkMode ? "bg-white text-black font-bold" : "bg-black text-white font-bold")
                        : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                    )}
                  >
                    Student Roster
                  </button>
                )}
                {user.role === "admin" && (
                  <button
                    onClick={() => { trackUxClick("Navigate: Operations (Admissions)"); setActiveTab("admissions"); }}
                    className={cn(
                      "text-xs font-semibold px-4 py-1.5 rounded-full transition-all cursor-pointer",
                      activeTab === "admissions"
                        ? (darkMode ? "bg-white text-black font-bold" : "bg-black text-white font-bold")
                        : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                    )}
                  >
                    Admissions Bureau
                  </button>
                )}
                {(user.role === "admin" || user.role === "student") && (
                  <button
                    onClick={() => { trackUxClick("Navigate: Operations (Finance)"); setActiveTab("finance"); }}
                    className={cn(
                      "text-xs font-semibold px-4 py-1.5 rounded-full transition-all cursor-pointer",
                      activeTab === "finance"
                        ? (darkMode ? "bg-white text-black font-bold" : "bg-black text-white font-bold")
                        : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                    )}
                  >
                    Finance & Fees
                  </button>
                )}
                {user.role === "admin" && (
                  <button
                    onClick={() => { trackUxClick("Navigate: Operations (Audit Logs)"); setActiveTab("audit_logs"); }}
                    className={cn(
                      "text-xs font-semibold px-4 py-1.5 rounded-full transition-all cursor-pointer",
                      activeTab === "audit_logs"
                        ? (darkMode ? "bg-white text-black font-bold" : "bg-black text-white font-bold")
                        : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                    )}
                  >
                    Audit Hub Logs
                  </button>
                )}
                {user.role === "admin" && (
                  <button
                    onClick={() => { trackUxClick("Navigate: Operations (Event Monitor)"); setActiveTab("event_monitor"); }}
                    className={cn(
                      "text-xs font-semibold px-4 py-1.5 rounded-full transition-all cursor-pointer",
                      activeTab === "event_monitor"
                        ? (darkMode ? "bg-white text-black font-bold" : "bg-black text-white font-bold")
                        : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                    )}
                  >
                    Event Monitor
                  </button>
                )}
                {user.role === "admin" && (
                  <button
                    onClick={() => { trackUxClick("Navigate: Operations (Workbench)"); setActiveTab("admin_operations"); }}
                    className={cn(
                      "text-xs font-semibold px-4 py-1.5 rounded-full transition-all cursor-pointer",
                      activeTab === "admin_operations"
                        ? (darkMode ? "bg-white text-black font-bold" : "bg-black text-white font-bold")
                        : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                    )}
                  >
                    Operations Workbench
                  </button>
                )}
              </>
            )}

            {/* Under Intelligence Workspace */}
            {activeWorkspace === "intelligence" && (
              <>
                {(user.role === "admin" || user.role === "student") && (
                  <button
                    onClick={() => { trackUxClick("Navigate: Intelligence (AI Academic Advisor)"); setActiveTab("ai_planner"); }}
                    className={cn(
                      "text-xs font-semibold px-4 py-1.5 rounded-full transition-all cursor-pointer",
                      activeTab === "ai_planner"
                        ? (darkMode ? "bg-white text-black font-bold" : "bg-black text-white font-bold")
                        : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                    )}
                  >
                    AI Academic Advisor
                  </button>
                )}
                {(user.role === "admin" || user.role === "faculty") && (
                  <button
                    onClick={() => { trackUxClick("Navigate: Intelligence (Risk Alerts Monitor)"); setActiveTab("risk"); }}
                    className={cn(
                      "text-xs font-semibold px-4 py-1.5 rounded-full transition-all cursor-pointer",
                      activeTab === "risk"
                        ? (darkMode ? "bg-white text-black font-bold" : "bg-black text-white font-bold")
                        : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                    )}
                  >
                    Risk Alerts Monitor
                  </button>
                )}
                {(user.role === "admin" || user.role === "faculty") && (
                  <button
                    onClick={() => { trackUxClick("Navigate: Intelligence (Academic Forecasting)"); setActiveTab("analytics"); }}
                    className={cn(
                      "text-xs font-semibold px-4 py-1.5 rounded-full transition-all cursor-pointer",
                      activeTab === "analytics"
                        ? (darkMode ? "bg-white text-black font-bold" : "bg-black text-white font-bold")
                        : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                    )}
                  >
                    Academic Forecasting
                  </button>
                )}
              </>
            )}

            {/* Under Administration Workspace */}
            {activeWorkspace === "administration" && (
              <>
                {user.role === "admin" && (
                  <button
                    onClick={() => { trackUxClick("Navigate: Administration (Reporting Center)"); setActiveTab("reporting_center"); }}
                    className={cn(
                      "text-xs font-semibold px-4 py-1.5 rounded-full transition-all cursor-pointer",
                      activeTab === "reporting_center"
                        ? (darkMode ? "bg-white text-black font-bold" : "bg-black text-white font-bold")
                        : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                    )}
                  >
                    Reporting Center
                  </button>
                )}
                {user.role === "admin" && (
                  <button
                    onClick={() => { trackUxClick("Navigate: Administration (Faculty Compliance)"); setActiveTab("faculty_compliance"); }}
                    className={cn(
                      "text-xs font-semibold px-4 py-1.5 rounded-full transition-all cursor-pointer",
                      activeTab === "faculty_compliance"
                        ? (darkMode ? "bg-white text-black font-bold" : "bg-black text-white font-bold")
                        : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                    )}
                  >
                    Faculty Compliance Guard
                  </button>
                )}
                {user.role === "admin" && (
                  <button
                    onClick={() => { trackUxClick("Navigate: Administration (Academic Session Engine)"); setActiveTab("academic_session_engine"); }}
                    className={cn(
                      "text-xs font-semibold px-4 py-1.5 rounded-full transition-all cursor-pointer",
                      activeTab === "academic_session_engine"
                        ? (darkMode ? "bg-white text-black font-bold" : "bg-black text-white font-bold")
                        : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                    )}
                  >
                    Academic Session Engine
                  </button>
                )}
                {user.role === "admin" && (
                  <button
                    onClick={() => { trackUxClick("Navigate: Administration (Campus Control Node)"); setActiveTab("campuses"); }}
                    className={cn(
                      "text-xs font-semibold px-4 py-1.5 rounded-full transition-all cursor-pointer",
                      activeTab === "campuses"
                        ? (darkMode ? "bg-white text-black font-bold" : "bg-black text-white font-bold")
                        : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                    )}
                  >
                    Multi-Campus Hub
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => { trackUxClick("Navigate: Administration (Settings)"); setActiveTab("settings"); }}
                  className={cn(
                    "text-xs font-semibold px-4 py-1.5 rounded-full transition-all cursor-pointer",
                    activeTab === "settings"
                      ? (darkMode ? "bg-white text-black font-bold" : "bg-black text-white font-bold")
                      : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                  )}
                >
                  University Rules & Settings
                </button>
              </>
            )}
          </div>
        )}

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto p-8 pt-12">
          <AnimatePresence mode="wait">
            {activeTab === "dashboard" && (
              statsLoading && !stats ? (
                <DashboardSkeleton darkMode={darkMode} userRole={user.role} />
              ) : (
                <motion.div
                  key="dash"
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -20, opacity: 0 }}
                  transition={{ duration: 0.4, ease: [0.24, 0.25, 0.05, 1] }}
                  className="max-w-[1400px] mx-auto space-y-8"
                >
                  {/* Database failure banner if simulate failures */}
                  {statsError && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={cn(
                        "p-6 rounded-[32px] border flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors duration-500",
                        darkMode ? "bg-red-500/10 border-red-500/20 text-white" : "bg-red-55 border-red-100 text-[#1D1D1F]"
                      )}
                    >
                      <div className="flex items-start space-x-4">
                        <div className="p-3 bg-red-500/10 text-red-500 rounded-2xl shrink-0">
                          <AlertTriangle size={20} />
                        </div>
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 bg-red-500/25 text-red-600 dark:text-red-400 rounded-full">
                              Database Outage Detected
                            </span>
                            <span className="text-[10px] uppercase font-mono text-[#86868B] font-bold">
                              Status Code: 503 Service Unavailable
                            </span>
                          </div>
                          <h3 className="font-bold text-sm tracking-tight">Failed to Synchronise Core Academic Metrics</h3>
                          <p className="text-xs text-[#86868B] max-w-2xl leading-relaxed font-semibold">{statsError}</p>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          localStorage.removeItem("mock_sandbox_failure");
                          setSandboxFailure(false);
                          loadDashboardStats();
                          showNotify("Connection to database clusters reconstituted successfully!", "success");
                        }}
                        className="px-4 py-2 bg-red-500 hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-700 text-white text-xs font-bold rounded-full transition-all shrink-0 cursor-pointer shadow-sm hover:scale-[1.01]"
                      >
                        Disable Simulation & Reconnect
                      </button>
                    </motion.div>
                  )}

                  {/* ----------------- 1. STUDENT HOMEPAGE ----------------- */}
                  {user.role === "student" && (
                    <div className="space-y-8">
                      {/* Dashboard Title & Welcome Banner */}
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-black/[0.05] dark:border-white/10">
                        <div>
                          <div className="flex items-center space-x-3">
                            <span className="text-3.5xl font-black tracking-tight text-slate-900 dark:text-white">Workspace.</span>
                            <span className={cn(
                              "text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider",
                              isAttendanceAtRisk
                                ? "bg-red-500/10 text-red-500"
                                : "bg-emerald-500/10 text-emerald-500"
                            )}>
                              {isAttendanceAtRisk ? "Risk Flag: Low Attendance" : "Academic Standing: Compliant"}
                            </span>
                          </div>
                          <p className="text-slate-500 dark:text-gray-400 text-sm mt-1">
                            Welcome back, {user.fullName}. Surfacing your direct priorities for today.
                          </p>
                        </div>

                        {/* Top quick metrics for reference */}
                        <div className="flex items-center space-x-6">
                          <div className="text-right">
                            <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest font-sans">Enrollment Id</p>
                            <p className="text-sm font-semibold text-slate-800 dark:text-gray-200 mt-0.5">{stats?.rollNumber || "2026-F104"}</p>
                          </div>
                          <div className="h-8 w-px bg-black/[0.05] dark:bg-white/15" />
                          <div className="text-right">
                            <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest font-sans">Active GPA</p>
                            <p className="text-sm font-semibold text-[#0071E3] dark:text-blue-400 mt-0.5">{stats?.gpa || "3.80"}</p>
                          </div>
                        </div>
                      </div>

                      {/* Outstanding Tuition Clearance Reminder Bar */}
                      {stats?.feeStatus !== "paid" && (
                        <motion.div
                          initial={{ scale: 0.99, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="bg-orange-50 border border-orange-200/55 dark:bg-orange-950/15 dark:border-orange-500/10 p-5 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm"
                        >
                          <div className="flex items-center space-x-3.5">
                            <div className="p-2.5 bg-orange-500 text-white rounded-full shrink-0">
                              <CreditCard size={18} />
                            </div>
                            <div>
                              <h4 className="text-sm font-bold text-orange-950 dark:text-orange-200">Pending Financial Dues</h4>
                              <p className="text-xs text-orange-700/85 dark:text-orange-300/80 mt-1 leading-relaxed">
                                An outstanding tuition balance of <span className="font-bold">₹25,000</span> holds official transcript and certificate exports. Pay to release all locks.
                              </p>
                            </div>
                          </div>
                          <button
                            onClick={handlePayment}
                            disabled={loading}
                            className="w-full md:w-auto px-6 py-2.5 bg-orange-600 hover:bg-orange-700 dark:bg-orange-700 dark:hover:bg-orange-850 text-white text-xs font-bold rounded-2xl transition-all cursor-pointer active:scale-95 disabled:opacity-50 inline-flex items-center justify-center gap-2"
                          >
                            {loading ? "Approving Bank clearance..." : "Pay Pending Balance"}
                          </button>
                        </motion.div>
                      )}

                      {/* FOUR CORE QUESTIONS GRID */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                        {/* Q1: WHAT CLASS IS NEXT? */}
                        <div className={cn(
                          "p-6 rounded-[28px] border transition-all flex flex-col justify-between shadow-sm hover:scale-[1.005] duration-300 minimum-h-[240px]",
                          darkMode ? "bg-[#1C1C1E] border-white/5" : "bg-white border-[#E5E5EA]"
                        )}>
                          <div>
                            <div className="flex items-center justify-between mb-4">
                              <span className="text-[10px] font-bold text-[#86868B] uppercase tracking-widest font-sans">Question 1 — Next Session</span>
                              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase bg-blue-500/10 text-blue-600 dark:text-blue-400">
                                Lectures Chrono
                              </span>
                            </div>

                            <h3 className="text-xl font-bold tracking-tight mb-2">What class is next?</h3>

                            {/* Dynamic upcoming class check */}
                            {(() => {
                              if (!timetableSlots || timetableSlots.length === 0) {
                                return (
                                  <div className="mt-4 p-4 rounded-2xl bg-black/[0.015] dark:bg-white/[0.015] border border-dashed border-neutral-200 dark:border-neutral-800 text-center py-6">
                                    <p className="text-xs text-neutral-500">Your cohort timetable schedule has not been configured yet.</p>
                                    <p className="text-[10px] text-neutral-400 mt-1">Please contact your academic office to register your current term enrollment streams.</p>
                                  </div>
                                );
                              }

                              const now = new Date();
                              const currentMinutes = now.getHours() * 60 + now.getMinutes();
                              // Find today's slots first
                              const parseTimeToMin = (tStr: string) => {
                                if (!tStr) return 0;
                                const [h, m] = tStr.split(":").map(Number);
                                return h * 60 + m;
                              };
                              const todaySlots = timetableSlots
                                .filter((slot: any) => slot.dayOfWeek === queryDayNum)
                                .map((slot: any) => ({
                                  ...slot,
                                  startMin: parseTimeToMin(slot.startTime),
                                  endMin: parseTimeToMin(slot.endTime)
                                }))
                                .sort((a, b) => a.startMin - b.startMin);

                              let activeSlot = todaySlots.find((slot: any) => slot.endMin > currentMinutes);
                              let isFutureDay = false;
                              let targetDayLabel = "";

                              // If no classes remaining today, look for tomorrow or next days
                              if (!activeSlot) {
                                for (let offset = 1; offset <= 7; offset++) {
                                  const nextDayNum = ((queryDayNum - 1 + offset) % 7) + 1;
                                  const futureDaySlots = timetableSlots
                                    .filter((slot: any) => slot.dayOfWeek === nextDayNum)
                                    .map((slot: any) => ({
                                      ...slot,
                                      startMin: parseTimeToMin(slot.startTime),
                                      endMin: parseTimeToMin(slot.endTime)
                                    }))
                                    .sort((a, b) => a.startMin - b.startMin);

                                  if (futureDaySlots.length > 0) {
                                    activeSlot = futureDaySlots[0];
                                    isFutureDay = true;
                                    const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
                                    // Adjust for index (1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat, 7=Sun)
                                    const adjustedIndex = nextDayNum === 7 ? 0 : nextDayNum;
                                    targetDayLabel = offset === 1 ? "Tomorrow" : dayNames[adjustedIndex];
                                    break;
                                  }
                                }
                              }

                              if (!activeSlot) {
                                return (
                                  <div className="mt-4 p-4 rounded-2xl bg-black/[0.015] dark:bg-white/[0.015] border border-black/[0.03] dark:border-white/5 text-center py-6">
                                    <p className="text-xs text-slate-500">No active classes scheduled in this term ledger.</p>
                                  </div>
                                );
                              }

                              const isOngoing = !isFutureDay && currentMinutes >= activeSlot.startMin && currentMinutes <= activeSlot.endMin;

                              return (
                                <div className="mt-4 p-4 rounded-2xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/[0.03] dark:border-white/5 space-y-3">
                                  {isFutureDay && (
                                    <div className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-widest leading-none mb-1">
                                      No classes remaining today. Next scheduled class:
                                    </div>
                                  )}
                                  <div className="flex items-start justify-between">
                                    <div>
                                      <span className="text-[10px] font-mono font-semibold uppercase text-slate-500">
                                        {activeSlot.courseCode} • {activeSlot.instructor || "Assigned Faculty Member"}
                                      </span>
                                      <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                                        {activeSlot.courseName}
                                      </h4>
                                    </div>
                                    <span className="text-[10px] font-mono uppercase bg-neutral-100 dark:bg-white/10 px-2 py-1 rounded-lg text-neutral-600 dark:text-neutral-300 font-bold shrink-0">
                                      {activeSlot.roomNumber || "Online Stream"}
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-2 text-xs">
                                    <Clock size={13} className="text-[#0071E3]" />
                                    <span className="font-medium text-slate-700 dark:text-gray-300">
                                      {isFutureDay ? `${targetDayLabel} at ` : ""}{activeSlot.startTime} - {activeSlot.endTime}
                                    </span>
                                    <span className={cn(
                                      "ml-2 text-[9px] font-bold uppercase px-2 py-0.5 rounded-full",
                                      isOngoing
                                        ? "bg-red-500/10 text-red-500 animate-pulse"
                                        : isFutureDay
                                          ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                                          : "bg-blue-500/10 text-blue-500"
                                    )}>
                                      {isOngoing ? "Ongoing Class Now" : isFutureDay ? "Future Class" : "Upcoming Next"}
                                    </span>
                                  </div>
                                </div>
                              );
                            })()}
                          </div>

                          <div className="mt-4 pt-4 border-t border-black/[0.05] dark:border-white/5 flex gap-2 justify-between items-center text-xs text-neutral-400">
                            <span>Today's timetable logs contain {todayClasses?.length || 0} scheduled session lectures.</span>
                            <button
                              onClick={() => {
                                setActiveTab("timetable");
                                loadTimetableData();
                              }}
                              className="text-blue-500 hover:underline font-bold text-[11px] shrink-0 inline-flex items-center gap-1 cursor-pointer"
                            >
                              View Timetable <ChevronRight size={12} />
                            </button>
                          </div>
                        </div>

                        {/* Q2: AM I AT ATTENDANCE RISK? */}
                        <div className={cn(
                          "p-6 rounded-[28px] border transition-all flex flex-col justify-between shadow-sm hover:scale-[1.005] duration-300 minimum-h-[240px]",
                          darkMode ? "bg-[#1C1C1E] border-white/5" : "bg-white border-[#E5E5EA]"
                        )}>
                          <div>
                            <div className="flex items-center justify-between mb-4">
                              <span className="text-[10px] font-bold text-[#86868B] uppercase tracking-widest font-sans">Question 2 — Attendance Audit</span>
                              <span className={cn(
                                "text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase",
                                isAttendanceAtRisk ? "bg-red-500/10 text-red-500" : "bg-emerald-500/10 text-emerald-500"
                              )}>
                                {overallAttendanceRatio}% Semester Average
                              </span>
                            </div>

                            <h3 className="text-xl font-bold tracking-tight mb-2">Am I at attendance risk?</h3>

                            {/* Math-Accurate Attendance Warning */}
                            {(() => {
                              // Find individual courses below 75%
                              const atRiskCoursesList = attendanceData?.summary?.filter((course: any) => course.percentage < 75) || [];
                              const hasLowAttendance = atRiskCoursesList.length > 0;

                              if (hasLowAttendance) {
                                const targetCourse = atRiskCoursesList[0];
                                const currentRate = targetCourse.percentage || 0;
                                const present = targetCourse.present || 0;
                                const total = targetCourse.total || 0;

                                // (present + x) / (total + x) >= 0.75
                                // 4present + 4x >= 3total + 3x
                                // x >= 3total - 4present
                                const classesNeeded = Math.max(1, Math.ceil(3 * total - 4 * present));

                                return (
                                  <div className="mt-4 p-4 rounded-2xl bg-red-500/5 dark:bg-red-500/10 border border-red-500/10 space-y-2">
                                    <div className="flex items-start gap-2.5">
                                      <AlertTriangle className="text-red-500 shrink-0 mt-0.5" size={16} />
                                      <div>
                                        <h4 className="text-sm font-bold text-red-950 dark:text-red-200">
                                          Yes: Short compliance in {targetCourse.courseCode}
                                        </h4>
                                        <p className="text-xs text-red-850 dark:text-red-300 leading-normal mt-1">
                                          Your current rate is <span className="font-bold">{currentRate.toFixed(1)}%</span> (required is 75.0%). To restore compliance and unlock examinations, you must attend the next <span className="font-bold underline text-red-650 dark:text-red-400">{classesNeeded}</span> lecture{classesNeeded !== 1 ? "s" : ""} in {targetCourse.courseCode} consecutively.
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                );
                              } else if (attendanceData?.summary && attendanceData.summary.length > 0) {
                                return (
                                  <div className="mt-4 p-4 rounded-2xl bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/10 space-y-2">
                                    <div className="flex items-start gap-2.5">
                                      <Check className="text-emerald-500 shrink-0 mt-0.5" size={16} />
                                      <div>
                                        <h4 className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
                                          No: All courses compliant
                                        </h4>
                                        <p className="text-xs text-emerald-800 dark:text-emerald-350 mt-1 leading-normal">
                                          Every enrolled stream registers above the mandatory 75.0% erp checkpoint. Your examinations status is fully secured and approved.
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                );
                              } else {
                                return (
                                  <div className="mt-4 p-4 rounded-2xl bg-black/[0.015] dark:bg-white/[0.015] border border-black/[0.03] dark:border-white/5 text-center py-4">
                                    <p className="text-xs text-neutral-500 font-bold">No attendance records loaded yet.</p>
                                    <p className="text-[10px] text-neutral-400 mt-1">Standings will recompute live once your instructors register the initial rosters.</p>
                                  </div>
                                );
                              }
                            })()}
                          </div>

                          <div className="mt-4 pt-4 border-t border-black/[0.05] dark:border-white/5 flex gap-2 justify-between items-center text-xs text-neutral-400">
                            <span>Computed strictly from your live classroom register logs.</span>
                            <button
                              onClick={() => setActiveTab("attendance")}
                              className="text-blue-500 hover:underline font-bold text-[11px] shrink-0 inline-flex items-center gap-1 cursor-pointer"
                            >
                              Check Attendance Ledger <ChevronRight size={12} />
                            </button>
                          </div>
                        </div>

                        {/* Q3: DO I HAVE ANYTHING URGENT DUE? */}
                        <div className={cn(
                          "p-6 rounded-[28px] border transition-all flex flex-col justify-between shadow-sm hover:scale-[1.005] duration-300 minimum-h-[240px]",
                          darkMode ? "bg-[#1C1C1E] border-white/5" : "bg-white border-[#E5E5EA]"
                        )}>
                          <div>
                            <div className="flex items-center justify-between mb-4">
                              <span className="text-[10px] font-bold text-[#86868B] uppercase tracking-widest font-sans">Question 3 — Milestones</span>
                              <span className={cn(
                                "text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase bg-orange-500/10 text-orange-600 dark:text-orange-400 animate-pulse"
                              )}>
                                {studentHomeworkHoursLeft} Hours Remaining
                              </span>
                            </div>

                            <h3 className="text-xl font-bold tracking-tight mb-2">Do I have anything urgent due?</h3>

                            <div className="mt-4 p-4 rounded-2xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/[0.03] dark:border-white/5 space-y-3.5">
                              <div>
                                <span className="text-[9px] uppercase font-bold tracking-widest text-[#86868B] block mb-0.5">
                                  CS-401 • Computational Theory
                                </span>
                                <h4 className="text-sm font-bold text-slate-800 dark:text-white leading-tight">
                                  Homework 3: Turing Machines & Decidability
                                </h4>
                              </div>

                              {/* Progress bar */}
                              <div className="space-y-1.5">
                                <div className="flex justify-between text-[10px] font-bold text-slate-600 dark:text-gray-400">
                                  <span>My Logged Progress</span>
                                  <span>{studentHomeworkProgress}%</span>
                                </div>
                                <div className="h-1.5 w-full bg-black/5 dark:bg-white/10 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-blue-500 rounded-full transition-all duration-500"
                                    style={{ width: `${studentHomeworkProgress}%` }}
                                  />
                                </div>
                              </div>

                              {/* Educational Actions Only */}
                              <div className="flex items-center gap-2 pt-2 border-t border-black/[0.03] dark:border-white/5">
                                <button
                                  onClick={() => {
                                    if (studentHomeworkProgress >= 100) {
                                      showNotify("Homework 3 has already been fully finalized & logged!");
                                      return;
                                    }
                                    const nextProg = Math.min(100, studentHomeworkProgress + 15);
                                    setStudentHomeworkProgress(nextProg);
                                    if (nextProg === 100) {
                                      showNotify("Outstanding work! You have completed your homework requirements! Action log updated.");
                                    } else {
                                      showNotify("Study block registered. Homework progress advanced by 15%!");
                                    }
                                  }}
                                  disabled={studentHomeworkProgress >= 100}
                                  className="flex-1 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-[10.5px] font-bold rounded-xl transition-all cursor-pointer active:scale-95 disabled:bg-neutral-200 dark:disabled:bg-neutral-800 dark:disabled:text-neutral-500"
                                >
                                  {studentHomeworkProgress >= 100 ? "✓ Finalized & Completed" : "+ Log 30m Lecture Study (+15%)"}
                                </button>
                                <button
                                  onClick={() => {
                                    showNotify("Downloaded assessment rubrics and decidability guidelines for Homework 3.", "success");
                                  }}
                                  className="px-3 py-1.5 bg-neutral-100 dark:bg-white/10 hover:bg-neutral-200 text-slate-800 dark:text-white text-[10.5px] font-bold rounded-xl transition-all cursor-pointer active:scale-95"
                                >
                                  View Rubric
                                </button>
                              </div>
                            </div>
                          </div>

                          <div className="mt-4 pt-4 border-t border-black/[0.05] dark:border-white/5 flex justify-between items-center text-xs text-slate-400">
                            <span>Syllabus milestones integrate with coursework deliverables.</span>
                          </div>
                        </div>

                        {/* Q4: IS THERE ANY ACTION I NEED TO TAKE TODAY? */}
                        <div className={cn(
                          "p-6 rounded-[28px] border transition-all flex flex-col justify-between shadow-sm hover:scale-[1.005] duration-300 minimum-h-[240px]",
                          darkMode ? "bg-[#1C1C1E] border-white/5" : "bg-white border-[#E5E5EA]"
                        )}>
                          <div>
                            <div className="flex items-center justify-between mb-4">
                              <span className="text-[10px] font-bold text-[#86868B] uppercase tracking-widest font-sans">Question 4 — To-Do Protocols</span>
                              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                                Decisive Operations
                              </span>
                            </div>

                            <h3 className="text-xl font-bold tracking-tight mb-2">Is there any action I need to take today?</h3>

                            {/* Multi-action smart checklist */}
                            <div className="mt-4 space-y-2.5">
                              {(() => {
                                const todoList = [
                                  {
                                    id: "act-fee",
                                    label: "Pay Indian Rupee outstanding tuition fee installment (₹25,000)",
                                    detail: "Needed to restore official transcript exports access",
                                    isActive: stats?.feeStatus !== "paid",
                                    action: () => handlePayment()
                                  },
                                  {
                                    id: "act-hw",
                                    label: "Advance Computational Theory Homework 3",
                                    detail: `Current progress: ${studentHomeworkProgress}% (Aim for 100% completion)`,
                                    isActive: studentHomeworkProgress < 100,
                                    action: () => {
                                      setStudentHomeworkProgress(100);
                                      showNotify("Advanced homework progress to 100% completion!");
                                    }
                                  },
                                  {
                                    id: "act-att",
                                    label: "Attend next scheduled lecture to secure standing",
                                    detail: "Required for low-attendance buffer criteria",
                                    isActive: isAttendanceAtRisk,
                                    action: () => showNotify("System reminder alerts set for upcoming lectures.")
                                  },
                                  {
                                    id: "act-profile",
                                    label: "Register emergency contact details to clear database profile lock",
                                    detail: "Required before spring-semester registration window closes",
                                    isActive: !completedActions.includes("act-profile"),
                                    action: () => {
                                      setCompletedActions(prev => [...prev, "act-profile"]);
                                      showNotify("Emergency contact details logged as compliant.", "success");
                                    }
                                  }
                                ];

                                const activeToDos = todoList.filter(t => t.isActive);

                                if (activeToDos.length === 0) {
                                  return (
                                    <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl text-center py-6">
                                      <span className="text-emerald-500 text-lg">🎉</span>
                                      <h4 className="text-sm font-bold text-emerald-950 dark:text-emerald-200 mt-1">Excellent Stand!</h4>
                                      <p className="text-xs text-emerald-800 dark:text-emerald-400 mt-1">
                                        All administrative, academic, and financial tasks are fully resolved.
                                      </p>
                                    </div>
                                  );
                                }

                                return (
                                  <div className="space-y-2">
                                    {activeToDos.slice(0, 3).map((item) => (
                                      <div
                                        key={item.id}
                                        onClick={item.action}
                                        className="p-3 rounded-xl border border-black/[0.03] dark:border-white/5 hover:border-blue-500/30 bg-black/[0.01] dark:bg-white/[0.01] hover:bg-blue-500/[0.02] dark:hover:bg-blue-500/[0.03] flex items-start gap-2.5 transition-all duration-150 cursor-pointer text-left group"
                                      >
                                        <div className="h-4.5 w-4.5 rounded border border-neutral-300 dark:border-neutral-700 flex items-center justify-center shrink-0 mt-0.5 group-hover:border-blue-500 transition-colors">
                                          <div className="h-2 w-2 rounded-sm bg-transparent group-hover:bg-blue-500/50" />
                                        </div>
                                        <div>
                                          <p className="text-xs font-bold leading-normal text-slate-800 dark:text-gray-200 group-hover:text-blue-500">
                                            {item.label}
                                          </p>
                                          {item.detail && (
                                            <p className="text-[10px] text-neutral-400 mt-0.5">{item.detail}</p>
                                          )}
                                        </div>
                                      </div>
                                    ))}
                                    <p className="text-[10px] text-[#86868B] text-right mt-1 font-mono">
                                      {activeToDos.length} task{activeToDos.length !== 1 ? "s" : ""} pending attention
                                    </p>
                                  </div>
                                );
                              })()}
                            </div>
                          </div>

                          <div className="mt-4 pt-4 border-t border-black/[0.05] dark:border-white/5 flex justify-between items-center text-xs text-slate-400">
                            <span>Tap any item card to complete or trigger action.</span>
                          </div>
                        </div>

                      </div>

                      {/* Dynamic secondary support links */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">

                        {/* Outcome-Led Academic Planning card */}
                        <div className={cn(
                          "p-6 rounded-[28px] border transition-all flex flex-col justify-between shadow-sm",
                          darkMode ? "bg-indigo-950/15 border-indigo-900/30" : "bg-indigo-50/50 border-indigo-100"
                        )}>
                          <div>
                            <span className="text-[9px] font-bold text-indigo-500 uppercase tracking-widest font-sans">Academics Progression Tool</span>
                            <h4 className="text-sm font-bold text-indigo-950 dark:text-indigo-300 mt-1">Academic Planning & Future Progress</h4>
                            <p className="text-xs text-indigo-800/80 dark:text-indigo-400/85 mt-2 leading-relaxed">
                              Simulate your upcoming semester streams, verify program graduation credits requirements, and map course paths to graduate on schedule.
                            </p>
                          </div>
                          <button
                            onClick={() => {
                              handleWorkspaceClick("intelligence");
                              setActiveTab("ai_planner");
                            }}
                            className="mt-4 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1.5 cursor-pointer max-w-max self-start"
                          >
                            <span>Open Academic Planner & Progress Tools</span>
                            <ChevronRight size={13} />
                          </button>
                        </div>

                        {/* Recent Graded Items Snapshot Log list (Secondary) */}
                        <div className={cn(
                          "p-6 rounded-[28px] border transition-all flex flex-col justify-between shadow-sm",
                          darkMode ? "bg-[#1C1C1E] border-white/5" : "bg-white border-[#E5E5EA]"
                        )}>
                          <div>
                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest font-sans">Registrar Direct Records</span>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1">Recent Graded Marks</h4>

                            <div className="mt-3 space-y-2 max-h-[80px] overflow-y-auto">
                              {recentStudentGrades && recentStudentGrades.length > 0 ? (
                                recentStudentGrades.slice(0, 2).map((g, idx) => (
                                  <div key={idx} className="flex justify-between items-center text-xs">
                                    <span className="font-semibold text-neutral-600 dark:text-neutral-300">{g.courseCode || "CS-401"} - {g.assessmentName || "Exam"}</span>
                                    <span className="font-mono font-bold text-emerald-500">{g.marksObtained}/{g.maxMarks} ({g.grade})</span>
                                  </div>
                                ))
                              ) : (
                                <p className="text-xs text-[#86868B] italic">No grading marks finalized yet on the system catalog.</p>
                              )}
                            </div>
                          </div>

                          <button
                            onClick={() => setActiveTab("grades")}
                            className="mt-4 text-xs font-bold text-slate-800 dark:text-gray-200 hover:underline flex items-center gap-1.5 cursor-pointer max-w-max self-start"
                          >
                            <span>Open Grades Console</span>
                            <ChevronRight size={13} />
                          </button>
                        </div>

                      </div>
                    </div>
                  )}

                  {/* ----------------- 2. FACULTY HOMEPAGE ----------------- */}
                  {user.role === "faculty" && (
                    <div className="space-y-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-black/[0.05] dark:border-white/10">
                        <div>
                          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Workspace Instructor Console</h1>
                          <p className="text-slate-500 dark:text-gray-400 text-sm mt-1">
                            Operational control panel is active. Track active teaching periods, student risk alerts, and syllabus paces.
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-3">
                          <button
                            onClick={() => { setActiveTab("attendance"); setFacultyAttendanceTab("mark"); }}
                            className="px-4 py-2 bg-[#0071E3] hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center space-x-1.5 cursor-pointer"
                          >
                            <Calendar size={13} />
                            <span>Take Attendance</span>
                          </button>
                          <button
                            onClick={() => setActiveTab("grades")}
                            className="px-4 py-2 bg-neutral-100 dark:bg-white/10 hover:bg-neutral-200 dark:hover:bg-white/20 rounded-xl text-xs font-semibold text-slate-900 dark:text-white transition-all flex items-center space-x-1.5 cursor-pointer"
                          >
                            <GraduationCap size={13} />
                            <span>Launch Grade Book</span>
                          </button>
                        </div>
                      </div>

                      {/* Top Action Ledger Row: Visual checklist answers critical questions within 5 seconds */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

                        {/* 1. Next Class Alert Card */}
                        <div className={cn(
                          "p-5 rounded-2xl border flex flex-col justify-between transition-all duration-300",
                          darkMode ? "bg-blue-950/20 border-blue-500/30 text-white" : "bg-blue-50/50 border-blue-100 text-slate-900"
                        )}>
                          <div>
                            <div className="flex items-center space-x-2 text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest">
                              <Clock size={12} />
                              <span>Critical: Direct Action Needed</span>
                            </div>
                            <h3 className="text-sm font-bold mt-2.5">Immediate Lecturing Schedule</h3>
                            {facultyCoursesList && facultyCoursesList.length > 0 ? (
                              <div className="mt-2 text-xs">
                                <p className="font-bold text-blue-600 dark:text-blue-400">{facultyCoursesList[0].code} • {facultyCoursesList[0].name}</p>
                                <p className="text-[#86868B] dark:text-gray-400 text-[10px] uppercase font-bold mt-1">Today 10:30 AM • Room 402-A</p>
                              </div>
                            ) : (
                              <p className="mt-2 text-xs text-slate-500">No lecturing schedules logged for today.</p>
                            )}
                          </div>
                          <div className="mt-4 pt-3 border-t border-blue-500/10">
                            {facultyCoursesList && facultyCoursesList.length > 0 ? (
                              <button
                                onClick={() => {
                                  const courseId = String(
                                    facultyCoursesList[0].id || facultyCoursesList[0].code
                                  );

                                  setSelectedCourseForAttendance(courseId);
                                  setActiveTab("attendance");
                                  setFacultyAttendanceTab("mark");
                                  loadCourseAttendanceRoster(courseId);
                                }}
                                className="w-full py-1.5 text-center bg-blue-600 text-white rounded-lg text-[10px] font-bold hover:bg-blue-700 transition-colors cursor-pointer"
                              >
                                Record Today's Attendance
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-400 font-medium">All sessions synchronized</span>
                            )}
                          </div>
                        </div>

                        {/* 2. Attendance Exemption Alert Card */}
                        <div className={cn(
                          "p-5 rounded-2xl border flex flex-col justify-between transition-all duration-300",
                          darkMode ? "bg-amber-950/20 border-amber-500/30 text-white" : "bg-amber-50/40 border-amber-100 text-slate-900"
                        )}>
                          <div>
                            <div className="flex items-center space-x-2 text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-widest">
                              <AlertTriangle size={12} />
                              <span>Attendance Risk Pool</span>
                            </div>
                            <h3 className="text-sm font-bold mt-2.5">Borderline Students Warning</h3>
                            <p className="mt-2 text-xs text-slate-600 dark:text-gray-300">
                              {atRiskStudents.length} {atRiskStudents.length === 1 ? 'student has' : 'students have'} slipped below the 75% system compliance line.
                            </p>
                          </div>
                          <div className="mt-4 pt-3 border-t border-amber-500/10">
                            <button
                              onClick={() => handleWorkspaceClick("intelligence")}
                              className="w-full py-1.5 text-center bg-amber-600 text-white rounded-lg text-[10px] font-bold hover:bg-amber-700 transition-colors cursor-pointer"
                            >
                              Open Academic Risk Hub
                            </button>
                          </div>
                        </div>

                        {/* 3. Grading Pipeline Card */}
                        <div className={cn(
                          "p-5 rounded-2xl border flex flex-col justify-between transition-all duration-300",
                          darkMode ? "bg-purple-950/20 border-purple-500/30 text-white" : "bg-purple-50/40 border-purple-100 text-slate-900"
                        )}>
                          <div>
                            <div className="flex items-center space-x-2 text-[10px] font-bold text-purple-600 dark:text-purple-400 uppercase tracking-widest">
                              <FileText size={12} />
                              <span>Evaluation Queue</span>
                            </div>
                            <h3 className="text-sm font-bold mt-2.5">Marks Finalization Task</h3>
                            <p className="mt-2 text-xs text-slate-600 dark:text-gray-300">
                              Midterm scorecards for assigned courses are awaiting final signature upload.
                            </p>
                          </div>
                          <div className="mt-4 pt-3 border-t border-purple-500/10">
                            <button
                              onClick={() => { setActiveTab("grades"); }}
                              className="w-full py-1.5 text-center bg-purple-600 text-white rounded-lg text-[10px] font-bold hover:bg-purple-700 transition-colors cursor-pointer"
                            >
                              Examine Evaluation Papers
                            </button>
                          </div>
                        </div>

                      </div>

                      {/* Main Workspace Layout */}
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                        <div className="lg:col-span-2 space-y-6">

                          {/* Interactive Course Lecturing Syllabus milestones */}
                          <div className={cn(
                            "p-6 rounded-[24px] border flex flex-col justify-between transition-all duration-500",
                            darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03]"
                          )}>
                            <div>
                              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Syllabus Milestone Registry</span>
                              <h3 className="font-bold text-lg mt-1 mb-5 tracking-tight">Interactive Course Portfolios</h3>

                              <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1 scrollbar-thin">
                                {facultyCoursesList && facultyCoursesList.length > 0 ? (
                                  facultyCoursesList.map((lecture: any) => {
                                    const courseCode = lecture.code || "CS-301";
                                    const currentLecture = facultySyllabusPace[courseCode] || 12;
                                    const syllabusPercent = Math.min(100, Math.round((currentLecture / 32) * 100));
                                    return (
                                      <div
                                        key={lecture.id}
                                        className="p-4 bg-black/[0.01] dark:bg-white/[0.01] border border-black/[0.03] dark:border-white/5 rounded-2xl flex flex-col justify-between gap-3"
                                      >
                                        <div className="flex items-center justify-between">
                                          <div className="flex items-center space-x-3.5 pr-2 truncate">
                                            <div className="w-9 h-9 bg-blue-500/10 text-blue-500 rounded-xl flex items-center justify-center font-bold text-xs shrink-0">
                                              {courseCode.substring(0, 2).toUpperCase()}
                                            </div>
                                            <div className="truncate">
                                              <h4 className="text-xs font-bold truncate">{lecture.name}</h4>
                                              <p className="text-[9px] text-[#86868B] font-mono mt-0.5 truncate">{courseCode} • {lecture.departmentName || "Engineering Department"}</p>
                                            </div>
                                          </div>

                                          <div className="flex items-center space-x-2">
                                            <button
                                              onClick={() => {
                                                const courseId = String(lecture.id || lecture.code);

                                                setSelectedCourseForAttendance(courseId);
                                                setActiveTab("attendance");
                                                setFacultyAttendanceTab("mark");
                                                loadCourseAttendanceRoster(courseId);
                                              }}
                                              className="px-2.5 py-1 bg-black text-white dark:bg-white dark:text-black rounded-lg text-[10px] font-bold hover:opacity-85 transition-opacity cursor-pointer"
                                            >
                                              Attend Log
                                            </button>
                                            <button
                                              onClick={() => {
                                                setActiveTab("grades");
                                              }}
                                              className="px-2.5 py-1 bg-neutral-100 text-slate-800 dark:bg-white/5 dark:text-neutral-300 rounded-lg text-[10px] font-semibold hover:opacity-85 transition-opacity cursor-pointer"
                                            >
                                              Grades
                                            </button>
                                          </div>
                                        </div>

                                        {/* Interactive Syllabus slider */}
                                        <div className="pt-2 border-t border-black/[0.02] dark:border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                          <div className="flex-1">
                                            <div className="flex justify-between items-center text-[10px] text-[#86868B] mb-1 font-mono">
                                              <span>Syllabus Completed</span>
                                              <span className="font-bold flex items-center gap-1.5">
                                                {currentLecture}/32 Lectures ({syllabusPercent}%)
                                                {localStorage.getItem("uni-erp-compliance-syllabus-autopilot") !== "false" && (
                                                  <span className="text-[8.5px] px-1 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-full font-sans font-bold">
                                                    Proj: {Math.min(32, currentLecture + 3)}
                                                  </span>
                                                )}
                                              </span>
                                            </div>
                                            <div className="w-full bg-slate-100 dark:bg-neutral-800 h-1.5 rounded-full overflow-hidden relative">
                                              <div
                                                className="bg-blue-600 h-full rounded-full transition-all duration-500"
                                                style={{ width: `${syllabusPercent}%` }}
                                              />
                                              {localStorage.getItem("uni-erp-compliance-syllabus-autopilot") !== "false" && (
                                                <div
                                                  className="absolute top-0 bottom-0 bg-blue-400/35 border-r border-[#007AFF] animate-pulse"
                                                  style={{ left: `${syllabusPercent}%`, width: `${Math.min(100 - syllabusPercent, (3 / 32) * 100)}%` }}
                                                  title="Staleness alignment autopilot projection zone"
                                                />
                                              )}
                                            </div>
                                          </div>

                                          <div className="flex items-center space-x-1 shrink-0 self-end">
                                            <button
                                              onClick={() => updateSyllabusPace(courseCode, Math.max(0, currentLecture - 1))}
                                              className="w-6 h-6 rounded bg-slate-50 dark:bg-white/[0.03] hover:bg-slate-200 dark:hover:bg-white/10 flex items-center justify-center text-xs font-bold text-slate-600 dark:text-slate-300"
                                              title="Decrement Lecture Completed"
                                            >
                                              -
                                            </button>
                                            <button
                                              onClick={() => updateSyllabusPace(courseCode, Math.min(32, currentLecture + 1))}
                                              className="w-6 h-6 rounded bg-slate-50 dark:bg-white/[0.03] hover:bg-slate-200 dark:hover:bg-white/10 flex items-center justify-center text-xs font-bold text-slate-600 dark:text-slate-300"
                                              title="Increment Lecture Completed"
                                            >
                                              +
                                            </button>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })
                                ) : (
                                  <div className="text-center py-12 text-[#86868B] opacity-65">
                                    <Calendar size={24} className="mx-auto mb-2 text-neutral-400" />
                                    <p className="text-xs">No active courses registered under your faculty name today.</p>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* 4. Staff Grading & Assessment Queue (Actionable grading in <=3 clicks!) */}
                          <div className={cn(
                            "p-6 rounded-[24px] border flex flex-col justify-between transition-all duration-500",
                            darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03]"
                          )}>
                            <div>
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 uppercase tracking-widest">Grading & Evaluation Pipeline</span>
                                <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-600 text-[10px] font-bold font-mono">
                                  {facultyEvaluationQueue.length} Task{facultyEvaluationQueue.length !== 1 ? 's' : ''} Active
                                </span>
                              </div>
                              <h3 className="font-bold text-lg mb-1 tracking-tight">Papers & Marks Awaiting Verification</h3>
                              <p className="text-xs text-[#86868B] mb-4">Grade pending items and publish to transcript archives in a single click.</p>

                              <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1">
                                {facultyEvaluationQueue.length > 0 ? (
                                  facultyEvaluationQueue.map((item) => (
                                    <div
                                      key={item.id}
                                      className="p-4 bg-black/[0.01] dark:bg-white/[0.01] border border-black/[0.02] dark:border-white/5 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                                    >
                                      <div className="space-y-1 truncate pr-2">
                                        <div className="flex items-center space-x-2">
                                          <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-600 font-bold">
                                            {item.courseCode}
                                          </span>
                                          <span className="text-[9.5px] text-[#86868B] font-medium">
                                            {item.dueDate}
                                          </span>
                                          {item.priority === "Critical" && (
                                            <span className="w-1.5 h-1.5 rounded-full bg-red-500 inline-block animate-pulse" title="Critical Overdue" />
                                          )}
                                        </div>
                                        <h4 className="text-xs font-bold truncate text-slate-800 dark:text-gray-200">
                                          {item.assignmentName}
                                        </h4>
                                        <p className="text-[9.5px] text-[#86868B]">
                                          <span className="font-bold text-red-500 dark:text-red-400">{item.pendingCount}</span> students require immediate review.
                                        </p>
                                      </div>

                                      <button
                                        onClick={() => handleGradeAssignmentItem(item.id, item.courseCode, item.assignmentName)}
                                        className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-[10.5px] font-bold transition-all shrink-0 self-end sm:self-center cursor-pointer font-sans"
                                      >
                                        Grade All ({item.pendingCount})
                                      </button>
                                    </div>
                                  ))
                                ) : (
                                  <div className="text-center py-8 bg-purple-500/[0.01] border border-purple-500/10 rounded-2xl">
                                    <span className="text-xs font-bold text-purple-600">All submissions graded!</span>
                                    <p className="text-[10px] text-slate-400 mt-0.5">Your evaluation pipelines are fully synced with the registrar transcript database.</p>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                        </div>

                        {/* Cohort Health: Actionable At-Risk and Attention Triggers */}
                        <div className={cn(
                          "p-6 rounded-[24px] border flex flex-col justify-between transition-all duration-500",
                          darkMode ? "bg-[#1D1D1F] border-white/5 text-white" : "bg-white border-black/[0.03] text-slate-900"
                        )}>
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[10px] font-bold text-red-500 uppercase tracking-widest">Cohort Attention Triggers</span>
                              <div className="flex items-center space-x-1 text-[10px] font-bold text-red-500 bg-red-500/10 px-2 py-0.5 rounded-full animate-pulse">
                                <span>3 Urgent Alerts</span>
                              </div>
                            </div>
                            <h3 className="font-bold text-lg mb-1 tracking-tight">Students Requiring Attention</h3>
                            <p className="text-xs text-[#86868B] mb-5 font-sans">Active risk indicators identifying academic slipping, attendance drop-offs, and idle LMS engagement.</p>

                            <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1">
                              {[
                                {
                                  id: "attn-1",
                                  name: "Sonia Sen",
                                  rollNumber: "CS23B1089",
                                  reason: "Attendance Declining",
                                  detail: "Attendance rate dropped to 68%. Missed last 2 consecutive lectures of CS-301.",
                                  metricValue: "68% Att.",
                                  riskBg: "bg-red-500/10 text-red-600 dark:text-red-400",
                                  actionText: "Issue Alert"
                                },
                                {
                                  id: "attn-2",
                                  name: "Amit Patel",
                                  rollNumber: "CS23B1042",
                                  reason: "Grades Falling",
                                  detail: "Formative assignment average slipped from B+ to D-. Lab 3 score of 42% triggers immediate attention.",
                                  metricValue: "Grade: D-",
                                  riskBg: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
                                  actionText: "Recommend Tutoring"
                                },
                                {
                                  id: "attn-3",
                                  name: "Rohan Sharma",
                                  rollNumber: "CS23B1022",
                                  reason: "No LMS Activity",
                                  detail: "Zero interactive logins or lecture notes checked out in the past 12 consecutive calendar days.",
                                  metricValue: "12d Idle",
                                  riskBg: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
                                  actionText: "Ping Portal"
                                }
                              ].map((student: any) => (
                                <div
                                  key={student.id}
                                  className="p-3.5 border border-black/[0.04] dark:border-white/5 bg-black/[0.01] dark:bg-white/[0.005] rounded-2xl flex flex-col gap-2.5"
                                >
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-2.5 truncate pr-2">
                                      <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-white/5 flex items-center justify-center text-slate-700 dark:text-slate-300 text-[10px] font-bold shrink-0">
                                        {student.name.substring(0, 2).toUpperCase()}
                                      </div>
                                      <div className="truncate">
                                        <div className="flex items-center space-x-1.5">
                                          <p className="text-xs font-bold leading-tight truncate">{student.name}</p>
                                          <span className={`text-[8.5px] font-mono px-1.5 py-0.5 rounded font-bold uppercase tracking-wider ${student.riskBg}`}>
                                            {student.reason}
                                          </span>
                                        </div>
                                        <p className="text-[9px] text-[#86868B] mt-0.5 truncate">{student.rollNumber}</p>
                                      </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                      <span className="text-[10px] font-extrabold font-mono px-2 py-0.5 rounded-full bg-black/[0.04] dark:bg-white/10">{student.metricValue}</span>
                                    </div>
                                  </div>

                                  <div className="p-2.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.01] text-[10px] text-slate-600 dark:text-neutral-400 font-medium leading-relaxed">
                                    {student.detail}
                                  </div>

                                  {/* Clear actions */}
                                  <div className="flex items-center justify-end space-x-2">
                                    <button
                                      onClick={() => {
                                        showNotify(`System transmitted a counseling warning notice for ${student.name} regarding theme [${student.reason}].`, "success");
                                      }}
                                      className="px-2.5 py-1 bg-red-500/10 text-red-600 dark:bg-red-500/20 dark:text-red-300 rounded-lg text-[9.5px] font-bold hover:opacity-80 transition-all cursor-pointer"
                                    >
                                      {student.actionText}
                                    </button>
                                    <button
                                      onClick={() => {
                                        handleRecommendExemption(student.name, student.rollNumber, student.reason === "Attendance Declining" ? 68 : 82);
                                      }}
                                      className="px-2.5 py-1 bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300 rounded-lg text-[9.5px] font-bold hover:opacity-80 transition-all cursor-pointer"
                                    >
                                      Request Override
                                    </button>
                                  </div>
                                </div>
                              ))}

                              {/* Real-time calculated at-risk list appended beneath for true operational telemetry */}
                              {atRiskStudents.filter(st => !["Sonia Sen", "Amit Patel"].includes(st.fullName || st.name)).map((student: any) => {
                                const name = student.fullName || student.name || "Unknown Student";
                                const rate = student.attendance !== undefined ? student.attendance : (student.attendanceRate || 71);
                                const present = student.presentCount !== undefined ? Number(student.presentCount) : Math.round((rate / 100) * 8);
                                const total = student.totalCount !== undefined ? Number(student.totalCount) : 8;
                                const consecutiveNeeded = Math.max(1, Math.ceil(3 * total - 4 * present));

                                return (
                                  <div
                                    key={student.studentId || student.id}
                                    className="p-3.5 border border-red-500/10 bg-red-500/[0.015] dark:border-red-900/10 rounded-2xl flex flex-col gap-2.5"
                                  >
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center space-x-2.5 truncate pr-2">
                                        <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center text-red-600 text-[10px] font-bold shrink-0">
                                          {name.substring(0, 2).toUpperCase()}
                                        </div>
                                        <div className="truncate">
                                          <div className="flex items-center space-x-1.5">
                                            <p className="text-xs font-bold leading-tight truncate">{name}</p>
                                            <span className="text-[8.5px] font-mono px-1.5 py-0.5 rounded bg-red-500/10 text-red-500 font-bold">
                                              At Risk
                                            </span>
                                          </div>
                                          <p className="text-[9px] text-[#86868B] mt-0.5 truncate">{student.rollNumber || "CS23B104"}</p>
                                        </div>
                                      </div>
                                      <div className="text-right shrink-0">
                                        <span className="text-[10px] font-extrabold font-mono px-2 py-0.5 rounded-full bg-red-500/5 text-red-500">{rate.toFixed(0)}% Att.</span>
                                      </div>
                                    </div>

                                    <div className="p-2.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.01] text-[10px] text-slate-600 dark:text-neutral-400 font-medium leading-relaxed">
                                      Must attend <span className="font-bold text-red-500 text-xs px-0.5">{consecutiveNeeded}</span> consecutive lectures to cross the safety line.
                                    </div>

                                    <div className="flex items-center justify-end space-x-2">
                                      <button
                                        onClick={() => {
                                          trackUxClick("Action: Issue Risk Warning");
                                          showNotify(`Attendance warning sent to ${name}. Target required consecutive classes: ${consecutiveNeeded}.`, "success");
                                        }}
                                        className="px-2.5 py-1 bg-red-500/10 text-red-600 dark:bg-red-500/20 dark:text-red-300 rounded-lg text-[9.5px] font-bold hover:opacity-80 transition-all cursor-pointer"
                                      >
                                        Issue Alert
                                      </button>
                                      <button
                                        onClick={() => {
                                          trackUxClick("Action: Recommend Student Exemption");
                                          handleRecommendExemption(name, student.rollNumber || "CS23B104", rate);
                                        }}
                                        className="px-2.5 py-1 bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300 rounded-lg text-[9.5px] font-bold hover:opacity-80 transition-all cursor-pointer"
                                      >
                                        Recommend Exemption
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>

                    </div>
                  )}
                  {/* ----------------- 3. ADMIN HOMEPAGE ----------------- */}
                  {user.role === "admin" && (
                    <div className="space-y-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-black/[0.05] dark:border-white/10">
                        <div>
                          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">University Intelligence.</h1>
                          <p className="text-slate-500 dark:text-gray-400 text-sm mt-1">
                            Operational Command Center • Live metrics, financial collections, trends and systemic adjustments.
                          </p>
                        </div>

                        <div className="p-1 px-3 bg-black/[0.04] dark:bg-white/10 rounded-full text-[10px] font-bold text-slate-800 dark:text-white tracking-widest uppercase flex items-center space-x-1.5 select-none shrink-0 border border-black/[0.02]">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse" />
                          <span>Enterprise Platform Core</span>
                        </div>
                      </div>

                      {/* 1. Executive Priority Focus Block */}
                      <div className={cn(
                        "p-6 rounded-[24px] border-2 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-md transition-all duration-300",
                        darkMode ? "bg-amber-950/20 border-amber-500/40 text-white" : "bg-amber-50/70 border-amber-200/90 text-slate-900"
                      )}>
                        <div className="space-y-1.5 flex-1">
                          <div className="flex items-center space-x-2 text-[10px] font-extrabold text-[#9F580A] dark:text-amber-400 uppercase tracking-widest font-sans">
                            <AlertTriangle size={14} className="animate-pulse text-amber-500 shrink-0" />
                            <span>Highest Priority Executive Focus Today</span>
                          </div>
                          <h2 className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
                            Fee Reconciliation Failure — Department of Engineering
                          </h2>
                          <p className="text-xs text-slate-600 dark:text-gray-300 max-w-3xl leading-relaxed">
                            An automated systems audit flagged a <span className="font-bold text-red-500 dark:text-red-400">$44,200 clearing deficit</span> between local student enrollment ledgers and direct treasury bank receipts for active engineering candidates. Remediation is required today.
                          </p>
                        </div>
                        <div className="flex items-center gap-3 self-end md:self-center shrink-0">
                          <button
                            onClick={() => {
                              trackUxClick("Action: Resolve Discrepancy (Executive Focus)");
                              showNotify("Auditing engineering bank records... No systemic double-ledger records detected. Discrepancy logged as under resolution.", "success");
                            }}
                            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm shadow-amber-600/20"
                          >
                            Resolve Discrepancy
                          </button>
                        </div>
                      </div>

                      {/* Immediate Approvals Checklist Section - Answers "What requires action?" in 5 seconds */}
                      <div className={cn(
                        "p-6 rounded-[24px] border flex flex-col justify-between transition-all duration-300",
                        darkMode ? "bg-[#1D1D1F] border-white/5 text-white" : "bg-white border-black/[0.03] text-slate-900"
                      )}>
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <div className="space-y-0.5">
                              <span className="text-[10px] font-bold text-[#0071E3] uppercase tracking-widest">Registrar Clearances Queue</span>
                              <h3 className="font-bold text-base tracking-tight">Pending Administrative Approvals</h3>
                            </div>
                            <span className="px-2.5 py-1 rounded-full bg-[#0071E3]/10 text-[#0071E3] text-[10.5px] font-bold font-mono">
                              {adminPendingApprovals.length} Candidate Overrides
                            </span>
                          </div>
                          <p className="text-xs text-[#86868B] mb-5">Categorize approvals and authorize exemptions, medical waivers, or course load locks instantly below.</p>

                          {/* Categorized filter tabs */}
                          <div className="flex flex-wrap gap-2 mb-5 border-b border-black/[0.04] dark:border-white/5 pb-3">
                            {[
                              { id: "all", label: "All Clearances" },
                              { id: "academic", label: "Academic & Overloads" },
                              { id: "financial", label: "Finance & Waivers" },
                              { id: "compliance", label: "Medical & Attendance" }
                            ].map((tab) => {
                              const isActive = adminQueueTab === tab.id;
                              return (
                                <button
                                  key={tab.id}
                                  onClick={() => {
                                    trackUxClick("Action: Filter Clearance Categories");
                                    setAdminQueueTab(tab.id as any);
                                  }}
                                  className={cn(
                                    "px-3 py-1.5 rounded-full text-[10.5px] font-bold transition-all cursor-pointer select-none",
                                    isActive
                                      ? "bg-[#0071E3] text-white shadow-sm"
                                      : "bg-black/[0.04] text-[#86868B] hover:bg-black/[0.08] dark:bg-white/10 dark:text-gray-300 dark:hover:bg-white/15"
                                  )}
                                >
                                  {tab.label}
                                </button>
                              );
                            })}
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {(() => {
                              const filteredPendingApprovals = adminPendingApprovals.filter((item: any) => {
                                if (adminQueueTab === "all") return true;
                                const typeLower = item.type.toLowerCase();
                                if (adminQueueTab === "academic") {
                                  return typeLower.includes("course") || typeLower.includes("grade") || typeLower.includes("overload") || typeLower.includes("mark");
                                }
                                if (adminQueueTab === "financial") {
                                  return typeLower.includes("fee") || typeLower.includes("tuition") || typeLower.includes("money") || typeLower.includes("reconciliation") || typeLower.includes("waiver");
                                }
                                if (adminQueueTab === "compliance") {
                                  return typeLower.includes("medical") || typeLower.includes("exemption") || typeLower.includes("attendance") || typeLower.includes("standing");
                                }
                                return true;
                              });

                              if (filteredPendingApprovals.length > 0) {
                                return filteredPendingApprovals.map((item: any) => (
                                  <div
                                    key={item.id}
                                    className="p-4 bg-black/[0.01] dark:bg-white/[0.015] border border-black/[0.04] dark:border-white/5 rounded-2xl flex flex-col justify-between gap-3 shadow-none hover:border-[#0071E3]/25 transition-all"
                                  >
                                    <div>
                                      <div className="flex items-center justify-between">
                                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#0071E3]/10 text-[#0071E3] uppercase tracking-wide">
                                          {item.type}
                                        </span>
                                      </div>
                                      <h4 className="text-xs font-bold text-slate-800 dark:text-neutral-200 mt-2">{item.studentName}</h4>
                                      <p className="text-[9px] text-[#86868B] font-mono mt-0.5">{item.rollNumber}</p>
                                      <p className="text-[11px] text-slate-600 dark:text-neutral-400 mt-1.5 leading-normal">{item.detail}</p>
                                    </div>

                                    <div className="flex items-center justify-between gap-2 border-t border-black/[0.03] dark:border-white/5 pt-2 mt-1 font-sans">
                                      <button
                                        onClick={() => handleDeclineAdminRequest(item.id, item.studentName)}
                                        className="text-[10px] font-bold text-red-500 hover:opacity-80 transition-opacity cursor-pointer font-sans"
                                      >
                                        Decline
                                      </button>
                                      <button
                                        onClick={() => handleApproveAdminRequest(item.id, item.studentName, item.type)}
                                        className="px-3 py-1 bg-emerald-600 text-white rounded-lg text-[10px] font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                                      >
                                        Approve Overload
                                      </button>
                                    </div>
                                  </div>
                                ));
                              }

                              return (
                                <div className="col-span-3 text-center py-10 bg-emerald-500/[0.01] border border-emerald-500/10 rounded-2xl">
                                  <ShieldCheck size={24} className="text-emerald-500 mx-auto mb-2" />
                                  <p className="text-xs font-bold text-emerald-600">No Pending Requests in Category</p>
                                  <p className="text-[10px] text-slate-400 mt-0.5 max-w-sm mx-auto">All candidates in this specific category are fully synced and cleared with the main registrar standing database.</p>
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      </div>

                      {/* Vital Indicators row */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        <StatCard darkMode={darkMode} title="Enrolled Students" value="1,250" change="+12.4% Semester Growth" icon={<Users size={20} className="text-[#0071E3]" />} loading={statsLoading} />
                        <StatCard darkMode={darkMode} title="Revenue Collected" value="$1,240,450" change="94.2% Collected target" icon={<CreditCard size={20} className="text-[#34C759]" />} loading={statsLoading} />
                        <StatCard darkMode={darkMode} title="Registered Faculty" value="48" change="Active roster sync" icon={<GraduationCap size={20} className="text-[#AF52DE]" />} loading={statsLoading} />
                        <StatCard darkMode={darkMode} title="At-Risk Cohort alert" value={atRiskStudents.length.toString() || "3"} change="Requires intervention" icon={<AlertTriangle size={20} className="text-[#FF9500]" />} loading={statsLoading} />
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

                        {/* Daily Operations Exception Board */}
                        <div className={cn(
                          "lg:col-span-8 p-6 rounded-[24px] border flex flex-col justify-between transition-colors duration-500 h-[430px] overflow-hidden",
                          darkMode ? "bg-[#1D1D1F] border-white/5 text-white" : "bg-white border-black/[0.03] text-slate-900"
                        )}>
                          <div>
                            <div className="flex justify-between items-center mb-4">
                              <div>
                                <span className="text-[10px] font-bold text-red-500 uppercase tracking-widest flex items-center space-x-1">
                                  <AlertTriangle size={11} className="mr-1 animate-pulse" />
                                  <span>Automated Anomaly Monitor</span>
                                </span>
                                <h3 className="font-bold text-lg tracking-tight mt-0.5">What needs attention today?</h3>
                              </div>
                              <span className="px-2.5 py-0.5 rounded-full bg-red-500/10 text-red-500 text-xs font-bold font-mono">
                                {adminAnomalies.length} unresolved
                              </span>
                            </div>
                            <p className="text-xs text-[#86868B] mb-5">Uni-ERP active rules engine detected the following exceptions requiring manual administrative override.</p>

                            <div className="space-y-3.5 max-h-[290px] overflow-y-auto pr-1 scrollbar-thin">
                              {adminAnomalies.length > 0 ? (
                                adminAnomalies.map((item) => (
                                  <div
                                    key={item.id}
                                    className="p-3.5 bg-black/[0.01] dark:bg-white/[0.01] border border-black/[0.03] dark:border-white/5 rounded-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                                  >
                                    <div className="space-y-1 pr-2 truncate">
                                      <div className="flex items-center space-x-2">
                                        <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-red-500/10 text-red-500 font-bold">
                                          {item.code}
                                        </span>
                                        <span className={cn(
                                          "text-[9.5px] font-bold px-1.5 py-0.5 rounded",
                                          item.priority === "Critical" ? "bg-red-500/10 text-red-500" :
                                            item.priority === "High" ? "bg-amber-500/10 text-amber-500" : "bg-blue-500/10 text-blue-500"
                                        )}>
                                          {item.type}
                                        </span>
                                      </div>
                                      <p className="text-xs text-slate-700 dark:text-neutral-300 font-semibold leading-relaxed whitespace-normal mt-1.5 text-left">
                                        {item.description}
                                      </p>
                                    </div>

                                    <button
                                      onClick={() => handleResolveAnomaly(item.id, item.code, item.type, item.actionLabel)}
                                      className="px-3.5 py-2 bg-[#0071E3] hover:opacity-90 text-white rounded-xl text-[10.5px] font-bold transition-all shrink-0 self-end sm:self-center cursor-pointer font-sans shadow-sm"
                                    >
                                      Resolve Conflict
                                    </button>
                                  </div>
                                ))
                              ) : (
                                <div className="text-center py-16 bg-emerald-500/[0.01] border border-emerald-500/10 rounded-2xl">
                                  <ShieldCheck size={28} className="text-emerald-500 mx-auto mb-2" />
                                  <span className="text-xs font-bold text-emerald-600">Zero System Anomalies Flagged</span>
                                  <p className="text-[10px] text-slate-400 mt-1 max-w-sm mx-auto">The automated checker confirms that all class timetables, gateway transactions, and draft grades match perfectly.</p>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Admin Action Shortcuts */}
                        <div className={cn(
                          "lg:col-span-4 p-6 rounded-[24px] border flex flex-col justify-between transition-colors duration-500 h-[430px] overflow-hidden",
                          darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-[#F5F5F7] border-black/[0.03]"
                        )}>
                          <div>
                            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Automation Commands</span>
                            <h3 className="font-bold text-lg mt-1 mb-5 tracking-tight">System Control.</h3>

                            <div className="space-y-3 font-sans">

                              <button
                                onClick={() => setShowConfirmModal({ show: true, batchId: 1 })}
                                className="w-full p-3.5 bg-black/[0.04] dark:bg-white/5 hover:opacity-90 rounded-2xl flex items-center justify-between text-left transition-all cursor-pointer"
                              >
                                <div className="flex items-center space-x-3">
                                  <div className="p-2 bg-blue-500 text-white rounded-xl">
                                    <TrendingUp size={16} />
                                  </div>
                                  <div>
                                    <h4 className="text-xs font-bold">End-of-Term Batch Promotion</h4>
                                    <p className="text-[10px] text-slate-500 mt-0.5">Automate class graduates cohorts.</p>
                                  </div>
                                </div>
                                <ChevronRight size={14} className="text-[#86868B]" />
                              </button>

                              <button
                                onClick={() => setActiveTab("reporting_center")}
                                className="w-full p-3.5 bg-black/[0.04] dark:bg-white/5 hover:opacity-90 rounded-2xl flex items-center justify-between text-left transition-all cursor-pointer"
                              >
                                <div className="flex items-center space-x-3">
                                  <div className="p-2 bg-emerald-500 text-white rounded-xl">
                                    <FileText size={16} />
                                  </div>
                                  <div>
                                    <h4 className="text-xs font-bold">Enterprise PDF Exporter</h4>
                                    <p className="text-[10px] text-slate-500 mt-0.5 font-sans">Generate compliant registrar files.</p>
                                  </div>
                                </div>
                                <ChevronRight size={14} className="text-[#86868B]" />
                              </button>

                              {/* Secondary security logs button demoted according to feedback */}
                              <div className="pt-2">
                                <button
                                  onClick={() => setActiveTab("audit_logs")}
                                  className="w-full py-2.5 text-center bg-black/[0.02] dark:bg-white/[0.02] hover:bg-black/[0.05] dark:hover:bg-white/5 rounded-xl text-[10.5px] font-bold text-slate-500 dark:text-neutral-400 hover:text-slate-800 dark:hover:text-white transition-all cursor-pointer flex items-center justify-center space-x-1.5"
                                >
                                  <ShieldCheck size={12} />
                                  <span>View System Security Audits (Low Priority)</span>
                                </button>
                              </div>

                            </div>
                          </div>

                          <div className="pt-4 border-t border-black/[0.04] dark:border-white/5 text-center">
                            <span className="text-[10px] font-mono text-[#86868B] font-bold uppercase">Revision Status: 2.1.20-Live</span>
                          </div>
                        </div>

                      </div>
                    </div>
                  )}

                </motion.div>
              )
            )}

            {activeTab === "admissions" && user.role === "admin" && (
              <motion.div
                key="admissions"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                className="max-w-[1400px] mx-auto space-y-8 text-left"
              >
                <div className="flex justify-between items-end">
                  <div>
                    <h1 className="text-4xl font-black tracking-tight mb-2">Admissions Bureau.</h1>
                    <p className="text-lg text-[#86868B]">Monitor candidate filings, confirm registry clearance invoices, and trigger student matriculations.</p>
                  </div>
                </div>
                <div className="bg-[#F5F5F7]/40 dark:bg-black/10 p-1.5 rounded-3xl border border-neutral-200/50 dark:border-white/5">
                  <AdmissionsDashboard user={user} darkMode={darkMode} />
                </div>
              </motion.div>
            )}

            {activeTab === "academic_session_engine" && user.role === "admin" && (
              <motion.div
                key="academic_session_engine"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                className="max-w-[1400px] mx-auto space-y-8 text-left"
              >
                <div className="flex justify-between items-end">
                  <div>
                    <h1 className="text-4xl font-black tracking-tight mb-2">Academic Session Engine.</h1>
                    <p className="text-lg text-[#86868B]">Monitor active university semesters, configure active terms, and run batch promotions with transactional billing checks.</p>
                  </div>
                </div>
                <div className="bg-[#F5F5F7]/40 dark:bg-black/10 p-1.5 rounded-3xl border border-neutral-200/50 dark:border-white/5">
                  <AcademicSessionEngine darkMode={darkMode} />
                </div>
              </motion.div>
            )}

            {activeTab === "students" && (
              <motion.div
                key="students"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                className="max-w-[1400px] mx-auto space-y-8"
              >
                <div className="flex justify-between items-end">
                  <div>
                    <h1 className="text-4xl font-bold tracking-tight mb-2">Students.</h1>
                    <p className="text-lg text-[#86868B]">Manage university enrolments and records.</p>
                  </div>
                  <div className="flex space-x-4">
                    <button
                      onClick={() => setShowBulkImporter(!showBulkImporter)}
                      className={cn(
                        "apple-button flex items-center space-x-2 transition-all",
                        showBulkImporter ? "!bg-slate-900 !text-white" : "!bg-white !text-slate-900 border border-slate-200"
                      )}
                    >
                      <FileUp size={18} />
                      <span>{showBulkImporter ? "View List" : "Bulk Import"}</span>
                    </button>
                    <button
                      onClick={() => handlePromoteBatch(1)}
                      disabled={loading}
                      className="apple-button !bg-black/[0.05] !text-black flex items-center space-x-2"
                    >
                      <TrendingUp size={18} />
                      <span>Promote Batch</span>
                    </button>
                    <button
                      onClick={handleAddStudent}
                      disabled={loading}
                      className="apple-button flex items-center space-x-2"
                    >
                      {loading ? <Clock className="animate-spin" size={18} /> : <Users size={18} />}
                      <span>Enrol Test Student</span>
                    </button>
                    {(user.role === "admin" || user.role === "faculty") && (
                      <button
                        onClick={() => {
                          setSelectedStudentForEnroll(null);
                          setEnrollModalSearchQuery("");
                          setEnrollModalCourseId("");
                          setEnrollModalSemester("Fall 2026");

                          api.get("/courses?limit=100")
                            .then((res) => {
                              setAvailableCourses(res.data.results || []);
                            })
                            .catch(console.error);

                          setShowEnrollModal(true);
                        }}
                        className="apple-button !bg-blue-600 !text-white hover:!bg-blue-700 flex items-center space-x-2 transition-all shadow-md shadow-blue-600/10"
                      >
                        <UserPlus size={18} />
                        <span>Manual Course Enroll</span>
                      </button>
                    )}
                  </div>
                </div>
                <AnimatePresence mode="wait">
                  {showBulkImporter ? (
                    <motion.div
                      key="bulk-import"
                      initial={{ opacity: 0, scale: 0.95, y: 20 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 1.05, y: -20 }}
                      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                      className="space-y-8"
                    >
                      <div className="flex justify-center gap-4">
                        <button
                          onClick={() => setImportRole("student")}
                          className={cn(
                            "px-8 py-2.5 rounded-full text-sm font-bold tracking-tight transition-all duration-300",
                            importRole === "student" ? "bg-black text-white shadow-xl shadow-black/20" : "bg-white text-slate-400 border border-slate-100 hover:text-slate-900"
                          )}
                        >
                          Students
                        </button>
                        <button
                          onClick={() => setImportRole("faculty")}
                          className={cn(
                            "px-8 py-2.5 rounded-full text-sm font-bold tracking-tight transition-all duration-300",
                            importRole === "faculty" ? "bg-black text-white shadow-xl shadow-black/20" : "bg-white text-slate-400 border border-slate-100 hover:text-slate-900"
                          )}
                        >
                          Faculty
                        </button>
                      </div>
                      <BulkUpload role={importRole} onSuccess={() => {
                        fetchStudents();
                        showNotify("System synchronized successfully.");
                      }} />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="student-list"
                      initial={{ opacity: 0, scale: 1.02, y: 20 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.98, y: -20 }}
                      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                      className="space-y-6"
                    >
                      <div className="flex items-center space-x-4">
                        <div className={cn(
                          "flex-1 relative group transition-all duration-300",
                          darkMode ? "bg-white/[0.03]" : "bg-[#F5F5F7]"
                          , "rounded-2xl border border-transparent focus-within:border-blue-500/50 shadow-sm")}>
                          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#86868B]" size={18} />
                          <input
                            type="text"
                            placeholder="Search students by name or roll number..."
                            className={cn(
                              "w-full bg-transparent py-4 pl-12 pr-4 outline-none text-sm font-medium",
                              darkMode ? "text-white" : "text-[#1D1D1F]"
                            )}
                            value={studentListSearch}
                            onChange={(e) => {
                              setStudentListSearch(e.target.value);
                            }}
                          />
                        </div>
                      </div>

                      <div className={cn(
                        "bento-card !p-0 overflow-hidden border-none shadow-sm transition-colors duration-500",
                        darkMode ? "bg-[#1D1D1F]" : "bg-white"
                      )}>
                        <table className="w-full text-left">
                          <thead>
                            <tr className={cn(
                              "text-[11px] font-bold uppercase tracking-widest transition-colors",
                              darkMode ? "text-white/40 bg-white/[0.02]" : "text-[#86868B] bg-[#F5F5F7]/50"
                            )}>
                              <th className="px-8 py-6">
                                <button
                                  type="button"
                                  onClick={() => handleSort("fullName")}
                                  className="flex items-center space-x-1.5 focus:outline-none select-none hover:text-[#0071E3] transition-colors font-bold uppercase tracking-widest text-[11px]"
                                >
                                  <span>Student Name</span>
                                  {studentSortBy === "fullName" ? (
                                    studentSortOrder === "asc" ? <ArrowUp size={12} className="text-[#0071E3]" /> : <ArrowDown size={12} className="text-[#0071E3]" />
                                  ) : (
                                    <ArrowUpDown size={12} className="opacity-45 hover:opacity-100" />
                                  )}
                                </button>
                              </th>
                              <th className="px-6 py-6">Roll Number</th>
                              <th className="px-6 py-6">Email</th>
                              <th className="px-6 py-6 font-semibold">Phone</th>
                              <th className="px-6 py-6">Quick Contact</th>
                              <th className="px-6 py-6">
                                <button
                                  type="button"
                                  onClick={() => handleSort("enrollmentDate")}
                                  className="flex items-center space-x-1.5 focus:outline-none select-none hover:text-[#0071E3] transition-colors font-bold uppercase tracking-widest text-[11px]"
                                >
                                  <span>Enrolled</span>
                                  {studentSortBy === "enrollmentDate" ? (
                                    studentSortOrder === "asc" ? <ArrowUp size={12} className="text-[#0071E3]" /> : <ArrowDown size={12} className="text-[#0071E3]" />
                                  ) : (
                                    <ArrowUpDown size={12} className="opacity-45 hover:opacity-100" />
                                  )}
                                </button>
                              </th>
                              <th className="px-6 py-6">
                                <button
                                  type="button"
                                  onClick={() => handleSort("gpa")}
                                  className="flex items-center space-x-1.5 focus:outline-none select-none hover:text-[#0071E3] transition-colors font-bold uppercase tracking-widest text-[11px]"
                                >
                                  <span>GPA</span>
                                  {studentSortBy === "gpa" ? (
                                    studentSortOrder === "asc" ? <ArrowUp size={12} className="text-[#0071E3]" /> : <ArrowDown size={12} className="text-[#0071E3]" />
                                  ) : (
                                    <ArrowUpDown size={12} className="opacity-45 hover:opacity-100" />
                                  )}
                                </button>
                              </th>
                              <th className="px-6 py-6">Fee Status</th>
                              {user.role === "admin" && <th className="px-6 py-6">ERP Password</th>}
                              <th className="px-8 py-6 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="">
                            {studentsLoading && studentsList.length === 0 ? (
                              Array.from({ length: 5 }).map((_, idx) => (
                                <StudentRowSkeleton
                                  key={`student-skeleton-${idx}`}
                                  darkMode={darkMode}
                                  isEven={idx % 2 !== 0}
                                />
                              ))
                            ) : studentsList.length > 0 ? (
                              studentsList.map((s: any, idx: number) => (
                                <StudentRow
                                  key={s.id}
                                  dbId={s.id}
                                  isExpanded={expandedStudentId === s.id}
                                  onToggleExpand={() => setExpandedStudentId(expandedStudentId === s.id ? null : s.id)}
                                  name={s.fullName}
                                  id={s.rollNumber}
                                  email={s.email}
                                  phone={s.phone}
                                  enrollmentDate={s.enrollmentDate}
                                  status={s.feeStatus}
                                  gpa={s.gpa}
                                  tempPassword={s.tempPassword}
                                  isAdmin={user.role === "admin"}
                                  onDownload={() => {
                                    // Use the actual database ID for reports
                                    const targetId = s.id;
                                    api.get(`/reports/marksheet/${targetId}`, { responseType: 'blob' })
                                      .then(res => {
                                        const url = window.URL.createObjectURL(new Blob([res.data]));
                                        const link = document.createElement('a');
                                        link.href = url;
                                        link.setAttribute('download', `marksheet_${s.rollNumber}.pdf`);
                                        document.body.appendChild(link);
                                        link.click();
                                        link.remove();
                                      })
                                      .catch(err => {
                                        console.error(err);
                                        alert("Permission denied or student has outstanding dues.");
                                      });
                                  }}
                                  onEnroll={(user.role === "admin" || user.role === "faculty") ? () => {
                                    setSelectedStudentForEnroll(s);
                                    setEnrollModalSearchQuery("");
                                    setEnrollModalCourseId("");
                                    setEnrollModalSemester("Fall 2026");
                                    setShowEnrollModal(true);
                                  } : undefined}
                                  isEven={idx % 2 !== 0}
                                  darkMode={darkMode}
                                />
                              ))
                            ) : (
                              <tr>
                                <td colSpan={7} className="py-20 text-center text-[#86868B] font-medium">
                                  <Users size={40} className="mx-auto mb-4 opacity-10" />
                                  <p>No students enrolled yet.</p>
                                  <p className="text-xs mt-1">Click "Enrol Test Student" to preview automation.</p>
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>

                      {studentsPagination.count > 0 && (
                        <div className="flex items-center justify-between px-2">
                          <p className="text-xs text-[#86868B] font-medium">
                            Showing <span className="text-black font-bold">{studentsList.length}</span> of <span className="text-black font-bold">{studentsPagination.count}</span> students
                          </p>
                          {studentsPagination.next && (
                            <button
                              onClick={loadMoreStudents}
                              className="px-6 py-2 bg-black text-white text-xs font-bold rounded-full hover:bg-black/80 transition-all shadow-lg shadow-black/10"
                            >
                              Load More Students
                            </button>
                          )}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}

            {activeTab === "finance" && (
              <motion.div
                key="finance"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                className="max-w-[1400px] mx-auto space-y-8"
              >
                <FinanceDashboard user={user} darkMode={darkMode} />
              </motion.div>
            )}

            {activeTab === "risk" && (
              <motion.div
                key="risk"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                className="max-w-[1400px] mx-auto space-y-8"
              >
                <RiskAnalytics user={user} darkMode={darkMode} />
              </motion.div>
            )}

            {activeTab === "audit_logs" && (
              <motion.div
                key="audit_logs"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                className="max-w-[1400px] mx-auto space-y-8"
              >
                <AuditDashboard />
              </motion.div>
            )}

            {activeTab === "event_monitor" && (
              <motion.div
                key="event_monitor"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                className="max-w-[1400px] mx-auto space-y-8"
              >
                <EventMonitoringDashboard darkMode={darkMode} />
              </motion.div>
            )}

            {activeTab === "ai_planner" && (
              <motion.div
                key="ai_planner"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                className="max-w-[1400px] mx-auto space-y-8"
              >
                <AcademicPlanner user={user} darkMode={darkMode} />
              </motion.div>
            )}

            {activeTab === "reporting_center" && (
              <motion.div
                key="reporting_center"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                className="max-w-[1400px] mx-auto space-y-8"
              >
                <ReportingCenter user={user} darkMode={darkMode} />
              </motion.div>
            )}

            {activeTab === "faculty_compliance" && (
              <motion.div
                key="faculty_compliance"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                className="max-w-[1400px] mx-auto space-y-8"
              >
                <FacultyCompliance user={user} darkMode={darkMode} />
              </motion.div>
            )}

            {activeTab === "campuses" && user.role === "admin" && (
              <motion.div
                key="campuses"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                className="max-w-[1400px] mx-auto space-y-8"
              >
                <CampusDashboard
                  user={user}
                  darkMode={darkMode}
                  showNotify={showNotify}
                  trackUxClick={trackUxClick}
                />
              </motion.div>
            )}

            {activeTab === "courses" && (
              <motion.div
                key="courses"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                className="max-w-[1400px] mx-auto space-y-8"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-4xl font-bold tracking-tight mb-2">
                      {user.role === "student" ? "Your Academic Courses." : "University Course Catalog."}
                    </h1>
                    <p className="text-lg text-[#86868B]">
                      {user.role === "student" ? "Enrolled modules and credit achievements." : "Detailed performance metrics and enrollment data across all active courses."}
                    </p>
                  </div>
                  <div className="flex items-center space-x-3">
                    {user.role !== "student" && (
                      <div className="flex items-center space-x-2 bg-blue-500/10 text-blue-500 px-4 py-2 rounded-2xl font-bold text-sm">
                        <TrendingUp size={16} />
                        <span>Live Academic Performance</span>
                      </div>
                    )}
                    <button
                      id="btn-export-courses-csv"
                      onClick={handleExportCoursesCSV}
                      disabled={coursesLoading || coursesData.length === 0}
                      className={cn(
                        "flex items-center space-x-2 px-4 py-2 rounded-2xl text-sm font-bold shadow-sm border transition-all duration-300 cursor-pointer",
                        darkMode
                          ? "bg-[#1D1D1F] hover:bg-[#2C2C2E] border-white/5 text-white disabled:opacity-40"
                          : "bg-white hover:bg-gray-50 border-black/[0.08] text-black disabled:opacity-40"
                      )}
                    >
                      <Download size={16} />
                      <span>Export CSV</span>
                    </button>
                  </div>
                </div>

                {user.role === "student" && (
                  <div className="space-y-4">
                    <div className="flex items-center space-x-2">
                      <div className="p-1.5 bg-blue-500 rounded-lg">
                        <Sparkles size={16} className="text-white" />
                      </div>
                      <h2 className="text-xl font-bold">AI Course Advisor.</h2>
                      <span className="text-[10px] font-bold text-[#86868B] uppercase tracking-widest bg-black/5 px-2 py-0.5 rounded-full">New</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {aiRecommendationsLoading ? (
                        [1, 2, 3].map(i => (
                          <div key={i} className={cn(
                            "h-48 rounded-[32px] animate-pulse",
                            darkMode ? "bg-white/5" : "bg-black/[0.02]"
                          )} />
                        ))
                      ) : aiRecommendations?.recommendations?.map((rec: any, i: number) => (
                        <motion.div
                          key={rec.courseId}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.1 }}
                          className={cn(
                            "p-6 rounded-[32px] border relative overflow-hidden group transition-all duration-500",
                            darkMode ? "bg-[#1D1D1F] border-white/10 hover:bg-white/[0.08]" : "bg-white border-black/[0.05] shadow-sm hover:shadow-xl hover:-translate-y-1"
                          )}
                        >
                          <div className="flex justify-between items-start mb-4">
                            <div className={cn(
                              "w-10 h-10 rounded-2xl flex items-center justify-center transition-colors shadow-lg",
                              darkMode ? "bg-blue-600/20 text-blue-400" : "bg-blue-600 text-white"
                            )}>
                              {getDepartmentIcon(rec.departmentName)}
                            </div>
                            <span className={cn(
                              "px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider",
                              rec.difficultyRating === "Easy" ? "bg-emerald-500/10 text-emerald-500" :
                                (rec.difficultyRating === "Medium" ? "bg-blue-500/10 text-blue-500" : "bg-orange-500/10 text-orange-500")
                            )}>
                              {rec.difficultyRating}
                            </span>
                          </div>

                          <h3 className="font-bold text-lg leading-tight mb-1">{rec.courseName}</h3>
                          <p className="text-[10px] font-mono text-[#86868B] uppercase font-bold mb-4">{rec.courseCode}</p>

                          <p className="text-xs text-[#86868B] leading-relaxed mb-4 line-clamp-2 italic">
                            "{rec.reason}"
                          </p>

                          <div className="pt-4 border-t border-black/[0.05] flex items-center justify-between">
                            <div className="flex items-center space-x-1">
                              <Zap size={12} className="text-amber-400" />
                              <span className="text-[10px] font-bold uppercase text-[#86868B]">{rec.impact}</span>
                            </div>
                            <button className="text-blue-600 hover:underline text-[11px] font-bold">Enroll Now</button>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}

                {user.role === "student" && (
                  <GpaProjectionModule
                    darkMode={darkMode}
                    coursesData={coursesData}
                    currentGpa={stats?.gpa ? parseFloat(stats.gpa) : (user?.gpa ? parseFloat(user.gpa) : 3.64)}
                  />
                )}

                <div className={cn(
                  "bento-card !p-0 overflow-hidden border-none shadow-sm transition-colors duration-500",
                  darkMode ? "bg-[#1D1D1F]" : "bg-white"
                )}>
                  <table className="w-full text-left">
                    <thead>
                      <tr className={cn(
                        "text-[11px] font-bold uppercase tracking-widest transition-colors",
                        darkMode ? "text-white/40 bg-white/[0.02]" : "text-[#86868B] bg-[#F5F5F7]/50"
                      )}>
                        <th className="px-8 py-6">Course</th>
                        {user.role === "student" ? (
                          <>
                            <th className="px-6 py-6">Semester</th>
                            <th className="px-6 py-6">Grade</th>
                            <th className="px-8 py-6 text-right">Status</th>
                          </>
                        ) : (
                          <>
                            <th className="px-6 py-6">Enrollment</th>
                            <th className="px-6 py-6">Performance</th>
                            <th className="px-8 py-6 text-right">Pass Rate</th>
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {coursesLoading && coursesData.length === 0 ? (
                        Array.from({ length: 4 }).map((_, idx) => (
                          <tr key={idx} className={cn("animate-pulse border-b border-black/[0.02] dark:border-white/[0.02] transition-colors", idx % 2 !== 0 ? (darkMode ? "bg-white/[0.02]" : "bg-[#FBFBFD]") : "")}>
                            <td className="px-8 py-5">
                              <div className="flex items-center space-x-4">
                                <div className={cn("w-10 h-10 rounded-xl", darkMode ? "bg-white/10" : "bg-black/[0.04]")} />
                                <div className="space-y-2">
                                  <div className={cn("h-4 w-32 rounded-md", darkMode ? "bg-white/10" : "bg-black/[0.04]")} />
                                  <div className={cn("h-3 w-16 rounded-sm", darkMode ? "bg-white/5" : "bg-black/[0.02]")} />
                                </div>
                              </div>
                            </td>
                            {user.role === "student" ? (
                              <>
                                <td className="px-6 py-5">
                                  <div className={cn("h-4 w-16 rounded-md", darkMode ? "bg-white/10" : "bg-black/[0.04]")} />
                                </td>
                                <td className="px-6 py-5">
                                  <div className={cn("h-4 w-8 rounded-md", darkMode ? "bg-white/10" : "bg-black/[0.04]")} />
                                </td>
                                <td className="px-8 py-5 text-right">
                                  <div className={cn("h-5 w-16 rounded-full ml-auto", darkMode ? "bg-white/10" : "bg-black/[0.04]")} />
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="px-6 py-5">
                                  <div className={cn("h-4 w-20 rounded-md", darkMode ? "bg-white/10" : "bg-black/[0.04]")} />
                                </td>
                                <td className="px-6 py-5">
                                  <div className={cn("h-4 w-24 rounded-md", darkMode ? "bg-white/10" : "bg-black/[0.04]")} />
                                </td>
                                <td className="px-8 py-5 text-right">
                                  <div className={cn("h-4 w-12 rounded-md ml-auto", darkMode ? "bg-white/10" : "bg-black/[0.04]")} />
                                </td>
                              </>
                            )}
                          </tr>
                        ))
                      ) : coursesData.length > 0 ? (
                        coursesData.map((c: any, idx: number) => (
                          <tr key={c.id} className={cn(
                            "transition-colors group",
                            idx % 2 !== 0 ? (darkMode ? "bg-white/[0.02]" : "bg-[#FBFBFD]") : ""
                          )}>
                            <td className="px-8 py-5">
                              <div className="flex items-center space-x-4">
                                <div className={cn(
                                  "w-10 h-10 rounded-xl flex items-center justify-center transition-colors",
                                  darkMode ? "bg-white/5" : "bg-black/[0.04]"
                                )}>
                                  <span className={darkMode ? "text-blue-400" : "text-blue-600"}>
                                    {getDepartmentIcon(c.departmentName)}
                                  </span>
                                </div>
                                <div>
                                  <p className={cn("text-sm font-semibold transition-colors", darkMode ? "text-white" : "text-black")}>
                                    {c.courseName || c.name}
                                    <span className={cn(
                                      "ml-2 inline-flex items-center space-x-1 px-1.5 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider",
                                      c.isActive ? "bg-emerald-500/10 text-emerald-500" : "bg-[#86868B]/10 text-[#86868B]"
                                    )}>
                                      <span className={cn("w-1 h-1 rounded-full", c.isActive ? "bg-emerald-500 animate-pulse" : "bg-[#86868B]")}></span>
                                      <span>{c.isActive ? "Active" : "Closed"}</span>
                                    </span>
                                  </p>
                                  <p className={cn("text-[10px] font-mono font-bold uppercase mt-0.5 transition-colors", darkMode ? "text-white/40" : "text-[#86868B]")}>
                                    {c.courseCode || c.code}
                                  </p>
                                </div>
                              </div>
                            </td>

                            {user.role === "student" ? (
                              <>
                                <td className="px-6 py-5 text-sm font-semibold text-[#86868B]">Sem {c.semester}</td>
                                <td className="px-6 py-5">
                                  <span className={cn(
                                    "w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold transition-colors",
                                    darkMode ? "bg-white/5 text-white" : "bg-black/[0.05] text-black"
                                  )}>
                                    {c.grade || "-"}
                                  </span>
                                </td>
                                <td className="px-8 py-5 text-right">
                                  <span className={cn(
                                    "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
                                    c.status === 'completed' ? "bg-[#34C759]/10 text-[#34C759]" : "bg-[#0071E3]/10 text-[#0071E3]"
                                  )}>{c.status}</span>
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="px-6 py-5">
                                  <div className="flex items-center space-x-2">
                                    <Users size={14} className="text-[#86868B]" />
                                    <span className={cn("text-sm font-bold transition-colors", darkMode ? "text-white" : "text-black")}>
                                      {c.enrollmentCount}
                                    </span>
                                    <div className="w-12 bg-black/5 h-1 rounded-full overflow-hidden hidden sm:block">
                                      <div
                                        className="bg-blue-500 h-full transition-all duration-1000"
                                        style={{ width: `${Math.min(c.enrollmentCount * 10, 100)}%` }}
                                      />
                                    </div>
                                  </div>
                                </td>
                                <td className="px-6 py-5">
                                  <div className="flex items-center space-x-2">
                                    <TrendingUp size={14} className="text-[#86868B]" />
                                    <span className={cn(
                                      "font-mono font-bold text-xs px-2 py-1 rounded-lg transition-all",
                                      c.avgGpa >= 3.0 ? "bg-emerald-500/10 text-emerald-500" : (c.avgGpa >= 2.0 ? "bg-blue-500/10 text-blue-500" : "bg-red-500/10 text-red-500")
                                    )}>
                                      {c.avgGpa.toFixed(2)} GPA
                                    </span>
                                  </div>
                                </td>
                                <td className="px-8 py-5 text-right">
                                  <p className={cn(
                                    "font-bold text-sm transition-colors",
                                    c.passRate >= 75 ? "text-emerald-500" : (c.passRate >= 60 ? "text-amber-500" : "text-red-500")
                                  )}>
                                    {c.passRate.toFixed(1)}%
                                  </p>
                                  <p className="text-[9px] font-bold text-[#86868B] uppercase tracking-tighter">Overall Success</p>
                                </td>
                              </>
                            )}
                          </tr>
                        ))) : (
                        <tr>
                          <td colSpan={user.role === "student" ? 4 : 4} className="py-24 text-center text-[#86868B] font-medium">
                            <BookOpen size={48} className="mx-auto mb-4 opacity-10" />
                            <p className="text-lg font-bold">No academic records found.</p>
                            <p className="text-xs max-w-xs mx-auto mt-2">The system will automatically populate enrollment data as candidates are verified.</p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}

            {activeTab === "attendance" && (
              <motion.div
                key="attendance"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                className="max-w-[1400px] mx-auto space-y-8"
              >
                {/* Unified Attendance Header */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <h1 className="text-4xl font-bold tracking-tight mb-2">Attendance Console.</h1>
                    <p className="text-lg text-[#86868B]">
                      {user.role === "student"
                        ? "Monitor your active enrollment, hour ratios, and mandatory course thresholds."
                        : "Mark daily class sheets, audit student attendance logs, and survey department-wide trends."}
                    </p>
                  </div>

                  {/* Student Sub-Navigation Toggler */}
                  {user.role === "student" && (
                    <div className={cn(
                      "flex p-1.5 rounded-full border border-black/[0.05] whitespace-nowrap",
                      darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-[#F5F5F7]"
                    )}>
                      <button
                        onClick={() => setStudentAttendanceTab("summary")}
                        className={cn(
                          "px-4 py-2 rounded-full text-xs font-bold transition-all duration-300",
                          studentAttendanceTab === "summary"
                            ? "bg-[#0071E3] text-white shadow-sm"
                            : cn("text-[#86868B] hover:text-black", darkMode && "hover:text-white")
                        )}
                      >
                        Tracker Summary
                      </button>
                      <button
                        onClick={() => setStudentAttendanceTab("analytics_v1")}
                        className={cn(
                          "px-4 py-2 rounded-full text-xs font-bold transition-all duration-300",
                          studentAttendanceTab === "analytics_v1"
                            ? "bg-[#0071E3] text-white shadow-sm"
                            : cn("text-[#86868B] hover:text-black", darkMode && "hover:text-white")
                        )}
                      >
                        Analytics Console v1
                      </button>
                    </div>
                  )}

                  {/* Faculty or Admin Sub-Navigation Hub */}
                  {(user.role === "faculty" || user.role === "admin") && (
                    <div className={cn(
                      "flex p-1.5 rounded-full border border-black/[0.05] whitespace-nowrap overflow-x-auto",
                      darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-[#F5F5F7]"
                    )}>
                      <button
                        onClick={() => setFacultyAttendanceTab("mark")}
                        className={cn(
                          "px-4 py-2 rounded-full text-xs font-bold transition-all duration-300",
                          facultyAttendanceTab === "mark"
                            ? "bg-[#0071E3] text-white shadow-sm"
                            : cn("text-[#86868B] hover:text-black", darkMode && "hover:text-white")
                        )}
                      >
                        Mark Daily Roll
                      </button>
                      <button
                        onClick={() => setFacultyAttendanceTab("course_summary")}
                        className={cn(
                          "px-4 py-2 rounded-full text-xs font-bold transition-all duration-300",
                          facultyAttendanceTab === "course_summary"
                            ? "bg-[#0071E3] text-white shadow-sm"
                            : cn("text-[#86868B] hover:text-black", darkMode && "hover:text-white")
                        )}
                      >
                        Audits & Revisions
                      </button>
                      <button
                        onClick={() => setFacultyAttendanceTab("admin_dashboard")}
                        className={cn(
                          "px-4 py-2 rounded-full text-xs font-bold transition-all duration-300",
                          facultyAttendanceTab === "admin_dashboard"
                            ? "bg-[#0071E3] text-white shadow-sm"
                            : cn("text-[#86868B] hover:text-black", darkMode && "hover:text-white")
                        )}
                      >
                        Campus & Risk Reports
                      </button>
                      <button
                        onClick={() => setFacultyAttendanceTab("analytics_v1")}
                        className={cn(
                          "px-4 py-2 rounded-full text-xs font-bold transition-all duration-300",
                          facultyAttendanceTab === "analytics_v1"
                            ? "bg-[#0071E3] text-white shadow-sm"
                            : cn("text-[#86868B] hover:text-black", darkMode && "hover:text-white")
                        )}
                      >
                        Analytics Console v1
                      </button>
                    </div>
                  )}
                </div>

                {/* --- 1. STUDENT VIEW --- */}
                {user.role === "student" && (
                  studentAttendanceTab === "analytics_v1" ? (
                    <AttendanceAnalyticsV1 user={user} darkMode={darkMode} showNotify={showNotify} />
                  ) : (
                    mAttendanceStudentLoading ? (
                      <div className="space-y-6 animate-pulse">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          <div className={cn("h-32 rounded-3xl", darkMode ? "bg-white/10" : "bg-black/5")} />
                          <div className={cn("h-32 rounded-3xl", darkMode ? "bg-white/10" : "bg-black/5")} />
                          <div className={cn("h-32 rounded-3xl", darkMode ? "bg-white/10" : "bg-black/5")} />
                        </div>
                        <div className={cn("h-64 rounded-3xl", darkMode ? "bg-white/10" : "bg-black/5")} />
                      </div>
                    ) : mAttendanceStudentData ? (
                      <div className="space-y-8">
                        {/* Mandate Alarm Warning */}
                        {mAttendanceStudentData.overallPercentage < 75 && (
                          <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="p-6 rounded-[24px] bg-red-500/10 border border-red-500/20 flex items-start gap-4"
                          >
                            <AlertTriangle className="text-red-500 flex-shrink-0 mt-1" size={24} />
                            <div>
                              <h4 className="text-red-500 font-bold text-lg leading-snug">Attendance Alarm: Performance Below Mandate</h4>
                              <p className="text-sm text-red-500/80 font-medium mt-1">
                                Your collective attendance rate is currently <strong>{mAttendanceStudentData.overallPercentage}%</strong>, which falls below the mandatory <strong>75%</strong> institutional credit requirement. You are currently at risk of being barred from completing final examinations. Please register your attendance in upcoming classes to recover your status.
                              </p>
                            </div>
                          </motion.div>
                        )}

                        {/* Summary Cards Row */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          <div className={cn(
                            "p-6 rounded-[32px] border relative overflow-hidden flex flex-col justify-between",
                            darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05] shadow-sm"
                          )}>
                            <div>
                              <span className="text-xs font-bold text-[#86868B] uppercase tracking-widest">Aggregate Standing</span>
                              <h3 className="text-4xl font-extrabold mt-3 tracking-tight">{mAttendanceStudentData.overallPercentage?.toFixed(1)}%</h3>
                            </div>
                            <div className="mt-4">
                              <div className="w-full bg-black/[0.05] h-2 rounded-full overflow-hidden">
                                <div
                                  className={cn("h-full rounded-full transition-all duration-1000", mAttendanceStudentData.overallPercentage >= 75 ? "bg-emerald-500" : "bg-red-500")}
                                  style={{ width: `${mAttendanceStudentData.overallPercentage}%` }}
                                />
                              </div>
                              <span className="text-[10px] uppercase font-bold text-[#86868B] tracking-tight block mt-2">75% Mandatory Credit Line</span>
                            </div>
                          </div>

                          <div className={cn(
                            "p-6 rounded-[32px] border relative overflow-hidden flex flex-col justify-between",
                            darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05] shadow-sm"
                          )}>
                            <div>
                              <span className="text-xs font-bold text-[#86868B] uppercase tracking-widest">Lecture Totals</span>
                              <h3 className="text-4xl font-extrabold mt-3 tracking-tight">
                                {mAttendanceStudentData.attendedClasses} <span className="text-lg text-[#86868B] font-medium">/ {mAttendanceStudentData.totalClasses}</span>
                              </h3>
                            </div>
                            <div className="flex justify-between items-center text-xs font-semibold mt-4">
                              <span className="text-emerald-500">{mAttendanceStudentData.attendedClasses} Present</span>
                              <span className="text-[#86868B]">•</span>
                              <span className="text-red-500">{mAttendanceStudentData.missedClasses} Missed</span>
                            </div>
                          </div>

                          <div className={cn(
                            "p-6 rounded-[32px] border relative overflow-hidden flex flex-col justify-between",
                            darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05] shadow-sm"
                          )}>
                            <div>
                              <span className="text-xs font-bold text-[#86868B] uppercase tracking-widest">Academic Status</span>
                              <div className="mt-3">
                                <span className={cn(
                                  "px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-widest",
                                  mAttendanceStudentData.overallPercentage >= 85 ? "bg-emerald-500/10 text-emerald-500" :
                                    mAttendanceStudentData.overallPercentage >= 75 ? "bg-amber-500/10 text-amber-500" : "bg-red-500/10 text-red-500 animate-pulse"
                                )}>
                                  {mAttendanceStudentData.overallPercentage >= 85 ? "Good Standing" :
                                    mAttendanceStudentData.overallPercentage >= 75 ? "Warning Risk" : "Critical Limit"}
                                </span>
                              </div>
                            </div>
                            <p className="text-[11px] text-[#86868B] font-bold uppercase mt-4">Calculated from verified enrollment logs</p>
                          </div>
                        </div>

                        {/* Course Trend & Stats Bento Row */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                          {/* Attendance Trend Chart */}
                          <div className={cn(
                            "p-6 rounded-[32px] border lg:col-span-2 flex flex-col justify-between gap-4",
                            darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05] shadow-sm"
                          )}>
                            <div>
                              <h3 className="font-bold text-xl tracking-tight">Lecture Engagement Trend</h3>
                              <p className="text-sm text-[#86868B]">Daily attendance summary over the last 30 days.</p>
                            </div>
                            <div className="h-64 w-full">
                              {mAttendanceStudentData.attendanceTrend && mAttendanceStudentData.attendanceTrend.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                  <AreaChart data={mAttendanceStudentData.attendanceTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                    <defs>
                                      <linearGradient id="colorAttended" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#0071E3" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#0071E3" stopOpacity={0} />
                                      </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" opacity={darkMode ? 0.05 : 0.1} />
                                    <XAxis dataKey="date" tickLine={false} style={{ fontSize: 9, fill: '#86868B', fontWeight: 'bold' }} />
                                    <YAxis tickLine={false} domain={[0, 'auto']} style={{ fontSize: 9, fill: '#86868B', fontWeight: 'bold' }} />
                                    <Tooltip contentStyle={{ borderRadius: 16, backgroundColor: darkMode ? '#1D1D1F' : '#FFF', borderColor: 'rgba(0,0,0,0.1)', fontSize: 11, fontWeight: 'bold' }} />
                                    <Area type="monotone" dataKey="attended" stroke="#0071E3" strokeWidth={2.5} fillOpacity={1} fill="url(#colorAttended)" name="Attended Sessions" />
                                  </AreaChart>
                                </ResponsiveContainer>
                              ) : (
                                <div className="h-full flex flex-col items-center justify-center text-[#86868B] gap-2">
                                  <TrendingUp size={32} className="opacity-20" />
                                  <span className="text-xs font-medium">Recent participation logs are flat.</span>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Ratios Info Block */}
                          <div className={cn(
                            "p-6 rounded-[32px] border flex flex-col justify-between",
                            darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05] shadow-sm"
                          )}>
                            <div>
                              <h3 className="font-bold text-xl tracking-tight">Hourly Matrix</h3>
                              <p className="text-sm text-[#86868B] mb-4">Engagement values across currently enrolled lectures.</p>

                              <div className="space-y-4">
                                {mAttendanceStudentData.courseSummary?.map((c: any) => (
                                  <div key={c.courseId} className="space-y-1">
                                    <div className="flex justify-between items-center text-xs font-bold">
                                      <span className="truncate max-w-[150px]">{c.courseName}</span>
                                      <span>{c.present}/{c.total} hrs</span>
                                    </div>
                                    <div className="w-full bg-black/5 h-1.5 rounded-full overflow-hidden">
                                      <div
                                        className={cn("h-full rounded-full", c.percentage >= 75 ? "bg-emerald-500" : "bg-red-500")}
                                        style={{ width: `${c.percentage}%` }}
                                      />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className={cn(
                              "p-4 rounded-2xl text-[10px] font-medium leading-snug tracking-wide mt-4",
                              darkMode ? "bg-white/[0.02]" : "bg-[#F5F5F7]"
                            )}>
                              Attendance is synchronised live. If you spot a discrepancy, submit a revision appeal to your course tutor.
                            </div>
                          </div>
                        </div>

                        {/* Course Donut Grid */}
                        <div>
                          <h2 className="text-2xl font-bold mb-4 tracking-tight">Subject Breakdown.</h2>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {mAttendanceStudentData.courseSummary?.map((s: any, i: number) => {
                              const pieData = s.total > 0 ? [
                                { name: "Present", value: s.present, color: "#34C759" },
                                { name: "Absent", value: s.total - s.present, color: "#FF3B30" }
                              ] : [
                                { name: "No Data", value: 1, color: darkMode ? "#3A3A3C" : "#E5E5EA" }
                              ];

                              return (
                                <motion.div
                                  key={s.courseId}
                                  initial={{ opacity: 0, scale: 0.95 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  transition={{ delay: i * 0.1 }}
                                  className={cn(
                                    "p-6 rounded-[32px] border relative overflow-hidden flex justify-between items-center gap-4 hover:scale-[1.02] transition-transform duration-300",
                                    darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05] shadow-sm"
                                  )}
                                >
                                  <div className="flex-1 min-w-0 space-y-4">
                                    <div>
                                      <p className="text-[10px] font-bold text-[#86868B] uppercase tracking-widest">{s.courseCode}</p>
                                      <h3 className="font-bold text-lg leading-tight mt-1 truncate">{s.courseName}</h3>
                                    </div>

                                    <div>
                                      <div className="flex justify-between items-center mb-1.5 text-xs font-bold">
                                        <span className={cn(
                                          "px-2 py-0.5 rounded-md",
                                          s.percentage >= 75 ? "bg-[#34C759]/10 text-[#34C759]" : "bg-[#FF3B30]/10 text-[#FF3B30]"
                                        )}>
                                          {s.percentage.toFixed(0)}% Attendance
                                        </span>
                                        <span className="text-[10px] text-[#86868B]">
                                          {s.present} / {s.total} Lectures
                                        </span>
                                      </div>

                                      <div className="w-full bg-black/[0.05] h-1.5 rounded-full overflow-hidden">
                                        <motion.div
                                          initial={{ width: 0 }}
                                          animate={{ width: `${s.percentage}%` }}
                                          transition={{ duration: 1, ease: "easeOut" }}
                                          className={cn(
                                            "h-full rounded-full",
                                            s.percentage >= 75 ? "bg-emerald-500" : "bg-red-500"
                                          )}
                                        />
                                      </div>
                                    </div>

                                    <div className="flex items-center space-x-3 text-[10px] font-bold text-[#86868B]">
                                      <div className="flex items-center space-x-1">
                                        <div className="w-2.5 h-2.5 rounded-full bg-[#34C759]" />
                                        <span>{s.present} PRESENT</span>
                                      </div>
                                      <div className="flex items-center space-x-1">
                                        <div className="w-2.5 h-2.5 rounded-full bg-[#FF3B30]" />
                                        <span>{s.total - s.present} ABSENT</span>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Recharts Interactive Donut Chart */}
                                  <div className="w-24 h-24 flex-shrink-0 relative flex items-center justify-center">
                                    <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                                      <PieChart>
                                        <Pie
                                          data={pieData}
                                          cx="50%"
                                          cy="50%"
                                          innerRadius="65%"
                                          outerRadius="85%"
                                          paddingAngle={s.total > 0 ? 4 : 0}
                                          dataKey="value"
                                        >
                                          {pieData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                          ))}
                                        </Pie>
                                        <Tooltip
                                          content={({ active, payload }: any) => {
                                            if (active && payload && payload.length) {
                                              const data = payload[0].payload;
                                              if (data.name === "No Data") {
                                                return (
                                                  <div className={cn(
                                                    "px-2.5 py-1.5 rounded-xl border text-[10px] font-bold shadow-md",
                                                    darkMode ? "bg-[#1D1D1F] border-white/10 text-white" : "bg-white border-black/[0.05] text-black"
                                                  )}>
                                                    <p className="text-gray-400">No sessions yet</p>
                                                  </div>
                                                );
                                              }
                                              return (
                                                <div className={cn(
                                                  "px-2.5 py-1.5 rounded-xl border text-[10px] font-bold shadow-md",
                                                  darkMode ? "bg-[#1D1D1F] border-white/10 text-white" : "bg-white border-black/[0.05] text-black"
                                                )}>
                                                  <p style={{ color: data.color }}>
                                                    {data.name}: {data.value} {data.value === 1 ? "session" : "sessions"}
                                                  </p>
                                                </div>
                                              );
                                            }
                                            return null;
                                          }}
                                        />
                                      </PieChart>
                                    </ResponsiveContainer>
                                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                      <span className={cn(
                                        "text-[8px] font-bold uppercase tracking-tight",
                                        darkMode ? "text-white/40" : "text-[#86868B]"
                                      )}>
                                        Ratio
                                      </span>
                                      <span className="text-xs font-bold tracking-tight">
                                        {s.total > 0 ? ((s.present / s.total) * 100).toFixed(0) : "0"}%
                                      </span>
                                    </div>
                                  </div>
                                </motion.div>
                              );
                            })}
                          </div>
                        </div>

                        {/* History Log Table */}
                        <div className={cn(
                          "bento-card !p-0 overflow-hidden border border-black/[0.05] shadow-sm transition-colors duration-500",
                          darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05]"
                        )}>
                          <div className="px-8 py-6 border-b border-black/[0.05] flex items-center justify-between">
                            <h3 className="font-bold text-xl">Attendance Records.</h3>
                            <span className="text-xs text-[#86868B] font-medium uppercase tracking-widest">History Log</span>
                          </div>
                          <table className="w-full text-left">
                            <thead>
                              <tr className={cn(
                                "text-[11px] font-bold uppercase tracking-widest transition-colors",
                                darkMode ? "text-white/40 bg-white/[0.02]" : "text-[#86868B] bg-[#F5F5F7]/50"
                              )}>
                                <th className="px-8 py-6">Date</th>
                                <th className="px-6 py-6">Course</th>
                                <th className="px-6 py-6 text-center">Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {mAttendanceStudentData.historicalLogs && mAttendanceStudentData.historicalLogs.length > 0 ? (
                                mAttendanceStudentData.historicalLogs.map((log: any, idx: number) => (
                                  <tr key={log.id} className={cn(
                                    "transition-colors",
                                    idx % 2 !== 0 ? (darkMode ? "bg-white/[0.02]" : "bg-[#FBFBFD]") : ""
                                  )}>
                                    <td className={cn("px-8 py-4 text-sm font-medium transition-colors", darkMode ? "text-white/70" : "text-[#1D1D1F]")}>
                                      {new Date(log.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                                    </td>
                                    <td className="px-6 py-4">
                                      <p className={cn("text-sm font-semibold transition-colors", darkMode ? "text-white" : "text-black")}>{log.courseName}</p>
                                      <p className={cn("text-[10px] font-mono font-bold uppercase mt-0.5 transition-colors", darkMode ? "text-white/40" : "text-[#86868B]")}>{log.courseCode}</p>
                                    </td>
                                    <td className="px-6 py-4">
                                      <div className="flex justify-center">
                                        <span className={cn(
                                          "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                                          log.status === 'present' ? (darkMode ? "bg-emerald-500/10 text-emerald-400" : "bg-emerald-50 text-emerald-600") :
                                            log.status === 'absent' ? (darkMode ? "bg-red-500/10 text-red-400" : "bg-red-50 text-red-600") :
                                              (darkMode ? "bg-amber-500/10 text-amber-400" : "bg-amber-50 text-amber-600")
                                        )}>
                                          {log.status}
                                        </span>
                                      </div>
                                    </td>
                                  </tr>
                                ))
                              ) : (
                                <tr>
                                  <td colSpan={3} className="py-24 text-center text-sm font-medium text-[#86868B]">
                                    No attendance logs matched.
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : (
                      <div className="py-24 text-center font-bold text-lg text-[#86868B]">
                        No student attendance data found. Enrollment record could be pending activation.
                      </div>
                    )
                  ))}

                {/* --- 2. FACULTY / ADMIN VIEW: MARK TAB --- */}
                {(user.role === "faculty" || user.role === "admin") && facultyAttendanceTab === "mark" && (
                  <div className="space-y-6">
                    {/* Controls Row */}
                    <div className={cn(
                      "p-6 rounded-[32px] border grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-end",
                      darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05] shadow-sm"
                    )}>
                      {/* Course Dropdown */}
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-[#86868B]">Course Assignment</label>
                        <select
                          value={selectedCourseForAttendance}
                          onChange={(e) => {
                            const courseId = e.target.value;
                            setSelectedCourseForAttendance(courseId);
                            loadCourseAttendanceRoster(courseId);
                          }}
                          className={cn(
                            "w-full px-4 py-3 rounded-2xl border text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#0071E3] transition-all",
                            darkMode ? "bg-[#2C2C2E] border-white/10 text-white" : "bg-[#F5F5F7] border-black/[0.05]"
                          )}
                        >
                          <option value="">-- Select Course --</option>
                          {facultyCoursesList.map((course: any) => (
                            <option key={course.id} value={course.id}>
                              {course.code} - {course.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Date Picker */}
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-[#86868B]">Academic Date</label>
                        <input
                          type="date"
                          value={attendanceMarkingDate}
                          onChange={(e) => setAttendanceMarkingDate(e.target.value)}
                          className={cn(
                            "w-full px-4 py-3 rounded-2xl border text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#0071E3] transition-all",
                            darkMode ? "bg-[#2C2C2E] border-white/10 text-white" : "bg-[#F5F5F7] border-black/[0.05]"
                          )}
                        />
                      </div>

                      {/* Fast Mark Toggles */}
                      {courseRosterData && (
                        <div className="flex gap-4">
                          <button
                            type="button"
                            onClick={() => {
                              const marks: Record<number, string> = {};
                              courseRosterData.students.forEach((s: any) => { marks[s.studentId] = "present"; });
                              setAttendanceMarks(marks);
                              showNotify("All students marked present.", "success");
                            }}
                            className={cn(
                              "flex-1 py-3 px-4 rounded-2xl text-xs font-bold hover:scale-[1.02] transition-transform",
                              darkMode ? "bg-emerald-500/10 text-emerald-400" : "bg-emerald-50 text-emerald-700"
                            )}
                          >
                            Mark All Present
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const marks: Record<number, string> = {};
                              courseRosterData.students.forEach((s: any) => { marks[s.studentId] = "absent"; });
                              setAttendanceMarks(marks);
                              showNotify("All students marked absent.", "error");
                            }}
                            className={cn(
                              "flex-1 py-3 px-4 rounded-2xl text-xs font-bold hover:scale-[1.02] transition-transform",
                              darkMode ? "bg-red-500/10 text-red-400" : "bg-red-50 text-red-700"
                            )}
                          >
                            Mark All Absent
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Active Roster List */}
                    {courseRosterLoading ? (
                      <div className="space-y-4 animate-pulse">
                        <div className={cn("h-48 rounded-3xl", darkMode ? "bg-white/10" : "bg-black/5")} />
                      </div>
                    ) : courseRosterData ? (
                      <div className="space-y-6">
                        <div className={cn(
                          "bento-card !p-0 overflow-hidden border",
                          darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05]"
                        )}>
                          <div className="px-8 py-6 border-b border-black/[0.05] flex justify-between items-center bg-black/[0.01]">
                            <div>
                              <h3 className="font-bold text-xl">{courseRosterData.courseName} Roster.</h3>
                              <p className="text-xs text-[#86868B] font-bold mt-1 uppercase tracking-wider">{courseRosterData.courseCode} 수업목록</p>
                            </div>
                            <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#0071E3]/10 text-[#0071E3]">
                              {courseRosterData.students?.length} Candidates Enrolled
                            </span>
                          </div>

                          {/* Responsive Mobile-First and Desktop-First Layouts */}

                          {/* 1. Mobile-friendly touch list stack (Hidden on Desktop) */}
                          {(() => {
                            const presentCount = courseRosterData.students?.filter((s: any) => {
                              const mark = attendanceMarks[s.studentId] || "present";
                              return mark === "present";
                            }).length || 0;
                            const absentCount = courseRosterData.students?.filter((s: any) => attendanceMarks[s.studentId] === "absent").length || 0;
                            const lateCount = courseRosterData.students?.filter((s: any) => attendanceMarks[s.studentId] === "late").length || 0;

                            return (
                              <div className="block md:hidden border-b border-black/[0.05] dark:border-white/5" id="mobile-attendance-pills-stack">
                                {/* Live Floating Counter Board */}
                                <div className={cn(
                                  "px-6 py-3.5 border-b flex items-center justify-between sticky top-0 z-10 backdrop-blur-md",
                                  darkMode ? "bg-[#1D1D1F]/90 border-white/5" : "bg-white/95 border-neutral-100 shadow-sm"
                                )}>
                                  <span className="text-[10px] uppercase font-black tracking-wider text-[#86868B]">Live Sheet Tally</span>
                                  <div className="flex gap-1.5 text-[10px] font-mono font-bold">
                                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                      P: {presentCount}
                                    </span>
                                    <span className="px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400">
                                      A: {absentCount}
                                    </span>
                                    <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-500">
                                      L: {lateCount}
                                    </span>
                                  </div>
                                </div>

                                {/* Scrollable Touch Stack */}
                                <div className="divide-y divide-black/[0.04] dark:divide-white/5 max-h-[500px] overflow-y-auto">
                                  {courseRosterData.students?.map((s: any) => {
                                    const currentMark = attendanceMarks[s.studentId] || "present";
                                    const isPresent = currentMark === "present";
                                    const isAbsent = currentMark === "absent";
                                    const isLate = currentMark === "late";

                                    const initials = s.fullName
                                      ? s.fullName.split(" ").map((n: string) => n[0]).slice(0, 2).join("").toUpperCase()
                                      : "ST";

                                    return (
                                      <div
                                        key={s.studentId}
                                        className={cn(
                                          "p-4 flex flex-col gap-3 transition-all duration-300 border-l-4",
                                          isPresent && (darkMode ? "bg-emerald-500/[0.02] border-l-emerald-500" : "bg-emerald-50/15 border-l-emerald-500"),
                                          isAbsent && (darkMode ? "bg-rose-500/[0.04] border-l-rose-500" : "bg-rose-50/30 border-l-rose-500"),
                                          isLate && (darkMode ? "bg-amber-500/[0.03] border-l-amber-500" : "bg-amber-50/25 border-l-amber-500")
                                        )}
                                      >
                                        <div className="flex items-center justify-between">
                                          <div className="flex items-center gap-2.5">
                                            <div className={cn(
                                              "w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-black border shrink-0",
                                              isPresent && "bg-emerald-500/10 text-emerald-500 border-emerald-500/10",
                                              isAbsent && "bg-rose-500/10 text-rose-500 border-rose-500/10",
                                              isLate && "bg-amber-500/10 text-amber-500 border-amber-500/10"
                                            )}>
                                              {initials}
                                            </div>
                                            <div>
                                              <h4 className="font-extrabold text-xs text-[13px] leading-tight">{s.fullName}</h4>
                                              <div className="flex items-center gap-1.5 text-[10px] text-[#86868B] font-semibold mt-0.5 font-mono">
                                                <span>{s.rollNumber}</span>
                                                <span>&bull;</span>
                                                <span className={cn(
                                                  "font-black text-[9px]",
                                                  s.percentage >= 85 ? "text-emerald-500" :
                                                    s.percentage >= 75 ? "text-amber-500" : "text-red-500"
                                                )}>{s.percentage}%</span>
                                              </div>
                                            </div>
                                          </div>

                                          {s.percentage < 75 && (
                                            <span className="shrink-0 px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase bg-red-500/10 text-red-500 font-mono animate-pulse">
                                              At Risk
                                            </span>
                                          )}
                                        </div>

                                        {/* Large fat-finger friendly segmented switches (height: 44px/h-11 for touchscreen guidelines) */}
                                        <div className="grid grid-cols-3 gap-1 bg-[#86868B]/10 p-0.5 rounded-xl">
                                          <button
                                            type="button"
                                            onClick={() => setAttendanceMarks(prev => ({ ...prev, [s.studentId]: "present" }))}
                                            className={cn(
                                              "h-11 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1",
                                              isPresent
                                                ? "bg-emerald-500 text-white shadow-md"
                                                : "text-[#86868B] hover:text-[#1D1D1F] active:bg-[#86868B]/10"
                                            )}
                                          >
                                            <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                            <span>Present</span>
                                          </button>

                                          <button
                                            type="button"
                                            onClick={() => setAttendanceMarks(prev => ({ ...prev, [s.studentId]: "absent" }))}
                                            className={cn(
                                              "h-11 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1",
                                              isAbsent
                                                ? "bg-red-500 text-white shadow-md"
                                                : "text-[#86868B] hover:text-[#1D1D1F] active:bg-[#86868B]/10"
                                            )}
                                          >
                                            <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                            <span>Absent</span>
                                          </button>

                                          <button
                                            type="button"
                                            onClick={() => setAttendanceMarks(prev => ({ ...prev, [s.studentId]: "late" }))}
                                            className={cn(
                                              "h-11 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1",
                                              isLate
                                                ? "bg-amber-500 text-white shadow-md"
                                                : "text-[#86868B] hover:text-[#1D1D1F] active:bg-[#86868B]/10"
                                            )}
                                          >
                                            <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                            <span>Late</span>
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })()}

                          {/* 2. Desktop-optimized classic table layout (Hidden on Mobile) */}
                          <table className="w-full text-left hidden md:table">
                            <thead>
                              <tr className={cn(
                                "text-[11px] font-bold uppercase tracking-widest",
                                darkMode ? "text-white/40 bg-white/[0.01]" : "text-[#86868B] bg-[#F5F5F7]/30"
                              )}>
                                <th className="px-8 py-5">Student Name</th>
                                <th className="px-6 py-5">Roll Number</th>
                                <th className="px-6 py-5 text-center">Existing Average</th>
                                <th className="px-8 py-5 text-center w-[300px]">Mark Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {courseRosterData.students?.map((s: any, idx: number) => (
                                <tr key={s.studentId} className={cn(
                                  "hover:bg-black/[0.02]",
                                  idx % 2 !== 0 ? (darkMode ? "bg-white/[0.01]" : "bg-[#FBFBFD]") : ""
                                )}>
                                  <td className="px-8 py-4 font-bold border-r border-black/[0.02]">{s.fullName}</td>
                                  <td className="px-6 py-4 font-semibold text-xs text-[#86868B] font-mono">{s.rollNumber}</td>
                                  <td className="px-6 py-4 text-center">
                                    <span className={cn(
                                      "px-2.5 py-0.5 rounded-full text-xs font-bold",
                                      s.percentage >= 85 ? "bg-emerald-500/10 text-emerald-500" :
                                        s.percentage >= 75 ? "bg-amber-500/10 text-amber-500" : "bg-red-500/10 text-red-500"
                                    )}>
                                      {s.percentage}%
                                    </span>
                                  </td>
                                  <td className="px-8 py-4">
                                    <div className="flex gap-2 justify-center">
                                      <button
                                        type="button"
                                        onClick={() => setAttendanceMarks(prev => ({ ...prev, [s.studentId]: "present" }))}
                                        className={cn(
                                          "flex-1 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all",
                                          attendanceMarks[s.studentId] === "present"
                                            ? "bg-emerald-500 text-white shadow"
                                            : "bg-black/[0.05] text-[#86868B]"
                                        )}
                                      >
                                        Present
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setAttendanceMarks(prev => ({ ...prev, [s.studentId]: "absent" }))}
                                        className={cn(
                                          "flex-1 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all",
                                          attendanceMarks[s.studentId] === "absent"
                                            ? "bg-red-500 text-white shadow"
                                            : "bg-black/[0.05] text-[#86868B]"
                                        )}
                                      >
                                        Absent
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setAttendanceMarks(prev => ({ ...prev, [s.studentId]: "late" }))}
                                        className={cn(
                                          "flex-1 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all",
                                          attendanceMarks[s.studentId] === "late"
                                            ? "bg-amber-500 text-white shadow"
                                            : "bg-black/[0.05] text-[#86868B]"
                                        )}
                                      >
                                        Late
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>

                          <div className="px-8 py-6 border-t border-black/[0.05] flex flex-col sm:flex-row items-center justify-between gap-4 bg-black/[0.01]">
                            <label className="flex items-center space-x-2.5 text-xs font-semibold text-[#86868B] select-none cursor-pointer">
                              <input
                                type="checkbox"
                                checked={shouldIncrementSyllabus}
                                onChange={(e) => {
                                  trackUxClick("Action: Increment Syllabus Progress");
                                  setShouldIncrementSyllabus(e.target.checked);
                                }}
                                className="w-4.5 h-4.5 rounded border-neutral-300 dark:border-white/10 text-[#0071E3] focus:ring-[#0071E3] focus:ring-offset-0 cursor-pointer"
                              />
                              <span>Advance course milestone pace with this session (+1 Lecture Milestone)</span>
                            </label>

                            <button
                              type="button"
                              onClick={() => {
                                trackUxClick("Action: Submit Attendance");
                                const records = Object.entries(attendanceMarks).map(([studentId, status]) => ({
                                  studentId: parseInt(studentId),
                                  status
                                }));
                                setAttendanceSubmitting(true);
                                api.post("/attendance/mark", { courseId: selectedCourseForAttendance, date: attendanceMarkingDate, records })
                                  .then(() => {
                                    showNotify("Class attendance recorded successfully!", "success");
                                    // Refresh roster
                                    api.get(`/attendance/course/${selectedCourseForAttendance}`).then(res => setCourseRosterData(res.data));

                                    // Automatically auto-increment course syllabus completed pace!
                                    // Because attendance taking is linked to lecture progress.
                                    if (shouldIncrementSyllabus) {
                                      let courseCodeToIncrement = "CS-301";
                                      const matchingCourse = facultyCoursesList.find(c => String(c.id) === String(selectedCourseForAttendance) || String(c.code) === String(selectedCourseForAttendance));
                                      if (matchingCourse) {
                                        courseCodeToIncrement = matchingCourse.code || "CS-301";
                                      }
                                      const currentLectureNum = facultySyllabusPace[courseCodeToIncrement] || 12;
                                      const nextLectureNum = Math.min(32, currentLectureNum + 1);

                                      const updatedPace = { ...facultySyllabusPace, [courseCodeToIncrement]: nextLectureNum };
                                      setFacultySyllabusPace(updatedPace);
                                      localStorage.setItem("uni-erp-faculty-syllabus", JSON.stringify(updatedPace));

                                      showNotify(`[Syllabus Linked] Registered today's session. Syllabus progress for ${courseCodeToIncrement} auto-incremented to Lecture ${nextLectureNum}/32.`, "success");
                                    } else {
                                      showNotify("[Standing Tracked] Attendance session recorded without incrementing lesson syllabus pace.", "success");
                                    }
                                  })
                                  .catch(() => showNotify("Failed to submit attendance roster", "error"))
                                  .finally(() => setAttendanceSubmitting(false));
                              }}
                              disabled={attendanceSubmitting}
                              className="px-6 py-3 bg-[#0071E3] hover:bg-[#0077ED] text-white font-bold text-xs rounded-2xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2"
                            >
                              {attendanceSubmitting ? "Submitting..." : "Submit Course Sheet"}
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="py-24 text-center border-2 border-dashed border-black/[0.05] rounded-[32px] font-semibold text-lg text-[#86868B]">
                        Select an assigned course above to load the candidate roll sheet.
                      </div>
                    )}
                  </div>
                )}

                {/* --- 3. FACULTY / ADMIN VIEW: REVISIONS TAB --- */}
                {(user.role === "faculty" || user.role === "admin") && facultyAttendanceTab === "course_summary" && (
                  <div className="space-y-6">
                    {/* Course Selection Bar */}
                    <div className={cn(
                      "p-6 rounded-[32px] border flex flex-col md:flex-row items-end md:items-center justify-between gap-4",
                      darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05] shadow-sm"
                    )}>
                      <div className="space-y-2 flex-1 max-w-sm">
                        <label className="text-xs font-bold uppercase tracking-widest text-[#86868B]">Course Audit Select</label>
                        <select
                          value={selectedCourseForAttendance}
                          onChange={(e) => {
                            const courseId = e.target.value;
                            setSelectedCourseForAttendance(courseId);
                            loadCourseAttendanceRoster(courseId);
                          }}
                          className={cn(
                            "w-full px-4 py-3 rounded-2xl border text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#0071E3] transition-all",
                            darkMode ? "bg-[#2C2C2E] border-white/10 text-white" : "bg-[#F5F5F7] border-black/[0.05]"
                          )}
                        >
                          <option value="">-- Select Course --</option>
                          {facultyCoursesList.map((course: any) => (
                            <option key={course.id} value={course.id}>
                              {course.code} - {course.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {courseRosterData && (
                        <div className="flex gap-6 items-center">
                          <div className="text-right">
                            <span className="text-[10px] uppercase font-bold text-[#86868B]">Course Attendance Avg</span>
                            <h4 className="text-2xl font-black mt-1 text-[#0071E3]">{courseRosterData.courseAverageAttendance}%</h4>
                          </div>

                          <div className="text-right">
                            <span className="text-[10px] uppercase font-bold text-[#86868B]">Under Limit (&lt;75%)</span>
                            <h4 className="text-2xl font-black mt-1 text-red-500">{courseRosterData.lowAttendanceStudents?.length} Students</h4>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Roster & Revision Panel */}
                    {courseRosterData ? (
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Roster list */}
                        <div className={cn(
                          "p-6 border rounded-[32px] col-span-2 space-y-4",
                          darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05] shadow-sm"
                        )}>
                          <h3 className="font-bold text-xl tracking-tight">Active Students</h3>

                          <table className="w-full text-left">
                            <thead>
                              <tr className="text-[10px] font-black uppercase text-[#86868B] tracking-widest border-b border-black/[0.05]">
                                <th className="py-2">Student</th>
                                <th className="py-2">Records</th>
                                <th className="py-2 text-right">Ratios</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-black/[0.02]">
                              {courseRosterData.students?.map((s: any) => (
                                <tr key={s.studentId} className="hover:bg-black/[0.01]">
                                  <td className="py-3 font-semibold">{s.fullName}</td>
                                  <td className="py-3 text-xs font-medium font-mono text-[#86868B]">{s.rollNumber}</td>
                                  <td className="py-3 text-right">
                                    <span className={cn(
                                      "px-2 py-0.5 rounded-full text-xs font-bold",
                                      s.percentage >= 75 ? "bg-emerald-500/10 text-emerald-500" : "bg-red-500/10 text-red-500"
                                    )}>
                                      {s.percentage}%
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        {/* Recent History Logs With Toggles */}
                        <div className={cn(
                          "p-6 border rounded-[32px] space-y-4 flex flex-col justify-between",
                          darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05] shadow-sm"
                        )}>
                          <div className="space-y-4 flex-1">
                            <h3 className="font-bold text-xl tracking-tight">Audit Log Log</h3>
                            <p className="text-xs text-[#86868B]">Click logs below to flip and update standard participation tags (Present &harr; Absent &harr; Late).</p>

                            <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                              {courseRosterData.students?.flatMap((s: any) =>
                                s.logs?.map((l: any) => ({
                                  studentId: s.studentId,
                                  fullName: s.fullName,
                                  logId: l.id,
                                  date: l.date,
                                  status: l.status
                                })) || []
                              ).sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((item: any) => (
                                <div
                                  key={item.logId}
                                  onClick={() => {
                                    const nextStatus = item.status === "present" ? "absent" : item.status === "absent" ? "late" : "present";
                                    api.put("/attendance/update", { attendanceId: item.logId, status: nextStatus })
                                      .then(() => {
                                        showNotify(`Flipped log for ${item.fullName} to ${nextStatus}`, "success");
                                        api.get(`/attendance/course/${selectedCourseForAttendance}`).then(res => setCourseRosterData(res.data));
                                      })
                                      .catch(() => showNotify("Failed to update status", "error"));
                                  }}
                                  className={cn(
                                    "p-3 rounded-2xl border text-xs flex justify-between items-center cursor-pointer hover:border-[#0071E3] transition-colors",
                                    darkMode ? "bg-white/[0.02] border-white/10" : "bg-black/[0.01] border-black/[0.05]"
                                  )}
                                >
                                  <div>
                                    <h4 className="font-bold truncate max-w-[120px]">{item.fullName}</h4>
                                    <p className="text-[10px] text-[#86868B] mt-1">
                                      {new Date(item.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                    </p>
                                  </div>

                                  <span className={cn(
                                    "px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider inline-block",
                                    item.status === 'present' ? "bg-emerald-500/15 text-emerald-500" :
                                      item.status === 'absent' ? "bg-red-500/15 text-red-500" : "bg-amber-500/15 text-amber-500"
                                  )}>
                                    {item.status}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="py-24 text-center border-2 border-dashed border-black/[0.05] rounded-[32px] font-semibold text-lg text-[#86868B]">
                        Select an assigned course above to audit historical logs.
                      </div>
                    )}
                  </div>
                )}

                {/* --- 4. FACULTY / ADMIN VIEW: ANALYTICS TAB --- */}
                {(user.role === "faculty" || user.role === "admin") && facultyAttendanceTab === "admin_dashboard" && (
                  attendanceAnalyticsLoading ? (
                    <div className="space-y-6 animate-pulse">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className={cn("h-64 rounded-3xl", darkMode ? "bg-white/10" : "bg-black/5")} />
                        <div className={cn("h-64 rounded-3xl", darkMode ? "bg-white/10" : "bg-black/5")} />
                      </div>
                    </div>
                  ) : attendanceAnalyticsData ? (
                    <div className="space-y-8">
                      {/* Comparative Dashboard Graphs */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Department Comparison */}
                        <div className={cn(
                          "p-6 rounded-[32px] border flex flex-col justify-between gap-4",
                          darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05] shadow-sm"
                        )}>
                          <div>
                            <h3 className="font-bold text-xl tracking-tight">Department Comparison</h3>
                            <p className="text-sm text-[#86868B]">Institution averages across departments.</p>
                          </div>

                          <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={attendanceAnalyticsData.departmentOverview}>
                                <CartesianGrid strokeDasharray="3 3" opacity={darkMode ? 0.05 : 0.1} />
                                <XAxis dataKey="code" tickLine={false} style={{ fontSize: 10, fill: '#86868B', fontWeight: 'bold' }} />
                                <YAxis tickLine={false} domain={[0, 100]} style={{ fontSize: 10, fill: '#86868B', fontWeight: 'bold' }} />
                                <Tooltip cursor={{ fill: 'rgba(0,0,0,0.02)' }} contentStyle={{ borderRadius: 16, backgroundColor: darkMode ? '#1D1D1F' : '#FFF', borderColor: 'rgba(0,0,0,0.1)', fontSize: 11, fontWeight: 'bold' }} />
                                <Bar dataKey="percentage" fill="#0071E3" radius={[8, 8, 0, 0]} name="Avg Attendance %">
                                  {attendanceAnalyticsData.departmentOverview?.map((entry: any, index: number) => (
                                    <Cell key={`cell-${index}`} fill={entry.percentage >= 75 ? "#0071E3" : "#FF3B30"} />
                                  ))}
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </div>

                        {/* Batch Year Comparison */}
                        <div className={cn(
                          "p-6 rounded-[32px] border flex flex-col justify-between gap-4",
                          darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05] shadow-sm"
                        )}>
                          <div>
                            <h3 className="font-bold text-xl tracking-tight">Year Batch Indices</h3>
                            <p className="text-sm text-[#86868B]">Participation scores sorted by batch.</p>
                          </div>

                          <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={attendanceAnalyticsData.batchOverview}>
                                <CartesianGrid strokeDasharray="3 3" opacity={darkMode ? 0.05 : 0.1} />
                                <XAxis dataKey="name" tickLine={false} style={{ fontSize: 10, fill: '#86868B', fontWeight: 'bold' }} />
                                <YAxis tickLine={false} domain={[0, 100]} style={{ fontSize: 10, fill: '#86868B', fontWeight: 'bold' }} />
                                <Tooltip cursor={{ fill: 'rgba(0,0,0,0.02)' }} contentStyle={{ borderRadius: 16, backgroundColor: darkMode ? '#1D1D1F' : '#FFF', borderColor: 'rgba(0,0,0,0.1)', fontSize: 11, fontWeight: 'bold' }} />
                                <Bar dataKey="percentage" fill="#30B0C7" radius={[8, 8, 0, 0]} name="Avg Attendance %" />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </div>
                      </div>

                      {/* Campus-Wide Warning Flag Roster */}
                      <div className={cn(
                        "p-6 border rounded-[32px] space-y-4",
                        darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05] shadow-sm"
                      )}>
                        <div className="flex justify-between items-center bg-black/[0.01] p-4 rounded-3xl">
                          <div>
                            <h3 className="font-bold text-xl tracking-tight">Campus Warning Flag Alarms</h3>
                            <p className="text-sm text-[#86868B]">Underrepresented students with average attendance rates below <strong>75%</strong> limits.</p>
                          </div>
                          <span className="px-4 py-1.5 rounded-full text-xs font-black bg-red-500/10 text-red-500">
                            Total Alert Count: {attendanceAnalyticsData.atRiskStudents?.length} Students
                          </span>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left">
                            <thead>
                              <tr className="text-[10px] font-bold uppercase text-[#86868B] tracking-widest border-b border-black/[0.05]">
                                <th className="py-3 px-4">Student Name</th>
                                <th className="py-3 px-4">Roll Number</th>
                                <th className="py-3 px-4">Major/Dept</th>
                                <th className="py-3 px-4">Year Batch</th>
                                <th className="py-3 px-4 text-center">Summary Rate</th>
                                <th className="py-3 px-4 text-right">Emergency Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-black/[0.02]">
                              {attendanceAnalyticsData.atRiskStudents && attendanceAnalyticsData.atRiskStudents.length > 0 ? (
                                attendanceAnalyticsData.atRiskStudents.map((s: any) => (
                                  <tr key={s.studentId} className="hover:bg-black/[0.01]">
                                    <td className="py-4 px-4 font-bold">{s.fullName}</td>
                                    <td className="py-4 px-4 font-mono text-xs font-bold text-[#86868B]">{s.rollNumber}</td>
                                    <td className="py-4 px-4 font-bold text-xs">{s.departmentCode}</td>
                                    <td className="py-4 px-4 font-bold text-xs text-[#86868B]">{s.batchName}</td>
                                    <td className="py-4 px-4 text-center">
                                      <span className="text-xs font-extrabold text-red-500 bg-red-500/10 px-2.5 py-0.5 rounded-full">
                                        {s.percentage}%
                                      </span>
                                    </td>
                                    <td className="py-4 px-4 text-right">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          showNotify(`Academic warning directive dispatched to ${s.fullName}!`, "success");
                                        }}
                                        className="text-[10px] uppercase font-black bg-black/[0.05] hover:bg-red-500 hover:text-white px-3 py-1.5 rounded-xl transition-all"
                                      >
                                        Dispatch Warning
                                      </button>
                                    </td>
                                  </tr>
                                ))
                              ) : (
                                <tr>
                                  <td colSpan={6} className="py-12 text-center text-sm font-medium text-[#86868B]">
                                    No elements recorded under risk limit! All students are in good standing.
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="py-24 text-center border-2 border-dashed border-black/[0.05] rounded-[32px] font-semibold text-lg text-[#86868B]">
                      General comparative records not calculated. Enroll students to build campus averages.
                    </div>
                  )
                )}

                {/* --- 2.5 FACULTY / ADMIN VIEW: DETAILED ANALYTICS COMMAND DECK v1 --- */}
                {(user.role === "faculty" || user.role === "admin") && facultyAttendanceTab === "analytics_v1" && (
                  <AttendanceAnalyticsV1 user={user} darkMode={darkMode} showNotify={showNotify} />
                )}
              </motion.div>
            )}

            {activeTab === "grades" && (
              <motion.div
                key="grades"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                className="max-w-[1400px] mx-auto space-y-8 flex-1 flex flex-col min-h-0"
              >
                <GradesConsole
                  user={user}
                  darkMode={darkMode}
                  onNotify={(msg, type) => type === "success" ? toast.success(msg) : toast.error(msg)}
                />
              </motion.div>
            )}

            {activeTab === "completion" && (
              <motion.div
                key="completion"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                className="max-w-[1400px] mx-auto space-y-8 flex-1 flex flex-col min-h-0"
              >
                <CompletionModule
                  user={user}
                  darkMode={darkMode}
                />
              </motion.div>
            )}

            {activeTab === "verification" && user.role === "admin" && (
              <motion.div
                key="verification"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                className="max-w-[1400px] mx-auto space-y-8 flex-1 flex flex-col min-h-0"
              >
                <VerificationDashboard
                  user={user}
                  darkMode={darkMode}
                />
              </motion.div>
            )}

            {activeTab === "analytics" && (user.role === "admin" || user.role === "faculty") && (
              analyticsLoading && courseAnalytics.length === 0 ? (
                <div className="max-w-[1400px] mx-auto space-y-10 animate-pulse">
                  <div className="space-y-3">
                    <div className={cn("h-10 w-64 rounded-2xl", darkMode ? "bg-white/10" : "bg-black/[0.05]")} />
                    <div className={cn("h-5 w-96 rounded-xl", darkMode ? "bg-white/5" : "bg-black/[0.02]")} />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {Array.from({ length: 3 }).map((_, idx) => (
                      <div key={idx} className={cn("p-8 rounded-[32px] border h-36 flex flex-col justify-between", darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03]")}>
                        <div className={cn("h-3.5 w-24 rounded-md", darkMode ? "bg-white/10" : "bg-black/[0.05]")} />
                        <div className={cn("h-8 w-20 rounded-md", darkMode ? "bg-white/20" : "bg-black/[0.1]")} />
                        <div className={cn("h-3 w-32 rounded-full", darkMode ? "bg-white/5" : "bg-black/[0.02]")} />
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {Array.from({ length: 2 }).map((_, idx) => (
                      <div key={idx} className={cn("p-10 rounded-[40px] border h-[480px] flex flex-col justify-between", darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.05]")}>
                        <div className="flex items-center space-x-3 mb-6">
                          <div className={cn("w-8 h-8 rounded-lg", darkMode ? "bg-white/10" : "bg-black/[0.05]")} />
                          <div className={cn("h-4 w-48 rounded-md", darkMode ? "bg-white/20" : "bg-black/[0.1]")} />
                        </div>
                        <div className="flex-1 w-full flex items-end justify-between px-4 pb-4">
                          {Array.from({ length: 6 }).map((_, barIdx) => {
                            const barHeights = ["h-32", "h-48", "h-64", "h-40", "h-56", "h-48"];
                            return (
                              <div key={barIdx} className="flex flex-col items-center space-y-3 w-12 mr-1">
                                <div className={cn("w-5 rounded-md", barHeights[barIdx], darkMode ? "bg-[#0071E3]/20" : "bg-[#0071E3]/10")} />
                                <div className={cn("h-3 w-8 rounded-md", darkMode ? "bg-white/5" : "bg-black/[0.02]")} />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <motion.div
                  key="analytics"
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -20, opacity: 0 }}
                  className="max-w-[1400px] mx-auto space-y-10"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h1 className="text-4xl font-bold tracking-tight mb-2">Academic Insights.</h1>
                      <p className="text-lg text-[#86868B]">Strategic performance metrics and enrollment trends.</p>
                    </div>
                    <div className="flex items-center space-x-3">
                      <button
                        id="btn-export-analytics-csv"
                        onClick={handleExportAnalyticsCSV}
                        disabled={analyticsLoading || courseAnalytics.length === 0}
                        className={cn(
                          "flex items-center space-x-2 px-4 py-2 rounded-2xl text-sm font-bold shadow-sm border transition-all duration-300 cursor-pointer",
                          darkMode
                            ? "bg-[#1D1D1F] hover:bg-[#2C2C2E] border-white/5 text-white disabled:opacity-40"
                            : "bg-white hover:bg-gray-50 border-black/[0.08] text-black disabled:opacity-40"
                        )}
                      >
                        <Download size={16} />
                        <span>Export CSV</span>
                      </button>
                      <div className="bg-blue-500/10 text-blue-500 px-4 py-2 rounded-2xl flex items-center space-x-2 font-bold text-sm">
                        <Sparkles size={16} />
                        <span>AI Enhanced Overview</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className={cn("p-8 rounded-[32px] border", darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03]")}>
                      <p className="text-xs font-bold text-[#86868B] uppercase tracking-[0.2em] mb-2">University Reach</p>
                      <p className="text-4xl font-bold">{courseAnalytics.reduce((acc, c) => acc + c.enrollmentCount, 0)}</p>
                      <p className="text-sm font-medium text-emerald-500 mt-2 flex items-center">
                        <Zap size={14} className="mr-1" /> Active Enrollments
                      </p>
                    </div>
                    <div className={cn("p-8 rounded-[32px] border", darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03]")}>
                      <p className="text-xs font-bold text-[#86868B] uppercase tracking-[0.2em] mb-2">Success Index</p>
                      <p className="text-4xl font-bold">
                        {(courseAnalytics.reduce((acc, c) => acc + c.passRate, 0) / (courseAnalytics.length || 1)).toFixed(1)}%
                      </p>
                      <p className="text-sm font-medium text-blue-500 mt-2 flex items-center">
                        <ShieldCheck size={14} className="mr-1" /> Avg. Course Completion
                      </p>
                    </div>
                    <div className={cn("p-8 rounded-[32px] border", darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03]")}>
                      <p className="text-xs font-bold text-[#86868B] uppercase tracking-[0.2em] mb-2">Academic Standard</p>
                      <p className="text-4xl font-bold">
                        {(courseAnalytics.reduce((acc, c) => acc + c.avgGpa, 0) / (courseAnalytics.length || 1)).toFixed(2)}
                      </p>
                      <p className="text-sm font-medium text-purple-500 mt-2 flex items-center">
                        <BarChart2 size={14} className="mr-1" /> Mean University GPA
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className={cn("p-10 rounded-[40px] border", darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.05]")}>
                      <h3 className="font-bold text-xl mb-10 flex items-center">
                        <div className="w-8 h-8 bg-blue-500/10 text-blue-500 rounded-lg flex items-center justify-center mr-3">
                          <BarChart2 size={18} />
                        </div>
                        Grade Performance distribution.
                      </h3>
                      <div className="h-[350px] w-full">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                          <BarChart data={courseAnalytics}>
                            <CartesianGrid vertical={false} stroke={darkMode ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"} />
                            <XAxis dataKey="code" axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 'bold' }} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                            <Tooltip
                              cursor={{ fill: darkMode ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)' }}
                              contentStyle={{
                                borderRadius: '16px',
                                border: 'none',
                                boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
                                backgroundColor: darkMode ? '#1D1D1F' : '#FFFFFF'
                              }}
                            />
                            <Bar
                              dataKey="avgGpa"
                              fill="#3B82F6"
                              radius={[8, 8, 8, 8]}
                              barSize={32}
                              animationDuration={1500}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className={cn("p-10 rounded-[40px] border", darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.05]")}>
                      <h3 className="font-bold text-xl mb-10 flex items-center">
                        <div className="w-8 h-8 bg-purple-500/10 text-purple-500 rounded-lg flex items-center justify-center mr-3">
                          <Users size={18} />
                        </div>
                        Enrollment Dynamics.
                      </h3>
                      <div className="h-[350px] w-full">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                          <AreaChart data={courseAnalytics}>
                            <defs>
                              <linearGradient id="colorEnrollment" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid vertical={false} stroke={darkMode ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"} />
                            <XAxis dataKey="code" axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 'bold' }} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                            <Tooltip
                              contentStyle={{
                                borderRadius: '16px',
                                border: 'none',
                                boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
                                backgroundColor: darkMode ? '#1D1D1F' : '#FFFFFF'
                              }}
                            />
                            <Area
                              type="monotone"
                              dataKey="enrollmentCount"
                              stroke="#8B5CF6"
                              fillOpacity={1}
                              fill="url(#colorEnrollment)"
                              strokeWidth={3}
                              animationDuration={1800}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  <div className={cn(
                    "p-8 rounded-[40px] border",
                    darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.05] shadow-sm"
                  )}>
                    <div className="flex items-center justify-between mb-8">
                      <h3 className="font-bold text-xl">Operational course metrics.</h3>
                      <span className="text-[10px] font-bold text-[#86868B] uppercase tracking-[0.2em]">Detailed Ledger</span>
                    </div>
                    <div className="overflow-hidden rounded-2xl border border-black/[0.03]">
                      <table className="w-full text-left">
                        <thead>
                          <tr className={cn(darkMode ? "bg-white/5" : "bg-[#F5F5F7]")}>
                            <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-[#86868B]">Course Catalog</th>
                            <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-[#86868B]">Enrollment</th>
                            <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-[#86868B]">Performance</th>
                            <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-[#86868B] text-right">Pass Rate</th>
                          </tr>
                        </thead>
                        <tbody>
                          {courseAnalytics.map((c, idx) => (
                            <tr key={c.id} className={cn(
                              "border-t border-black/[0.03] transition-colors",
                              darkMode ? "hover:bg-white/5" : "hover:bg-black/5"
                            )}>
                              <td className="px-8 py-5">
                                <p className="font-bold text-sm tracking-tight">{c.name}</p>
                                <p className="text-[10px] font-mono text-[#86868B]">{c.code}</p>
                              </td>
                              <td className="px-6 py-5">
                                <div className="flex items-center space-x-2">
                                  <span className="font-bold text-sm">{c.enrollmentCount}</span>
                                  <div className="w-16 bg-black/5 h-1 rounded-full overflow-hidden">
                                    <div className="bg-blue-500 h-full" style={{ width: `${Math.min(c.enrollmentCount * 10, 100)}%` }} />
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-5">
                                <span className={cn(
                                  "font-mono font-bold text-xs px-2 py-1 rounded-lg",
                                  c.avgGpa >= 3.0 ? "bg-emerald-500/10 text-emerald-500" : (c.avgGpa >= 2.0 ? "bg-blue-500/10 text-blue-500" : "bg-red-500/10 text-red-500")
                                )}>
                                  {c.avgGpa.toFixed(2)} GPA
                                </span>
                              </td>
                              <td className="px-6 py-5 text-right">
                                <p className={cn(
                                  "font-bold text-sm",
                                  c.passRate >= 75 ? "text-emerald-500" : (c.passRate >= 60 ? "text-amber-500" : "text-red-500")
                                )}>{c.passRate.toFixed(1)}%</p>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Batch Analytics Section */}
                  <div className={cn("border-t pt-10", darkMode ? "border-white/5" : "border-black/[0.05]")}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
                      <div>
                        <h3 className="text-2xl font-bold tracking-tight mb-1">Batch Analytics</h3>
                        <p className="text-sm text-[#86868B]">Comparative cohort progression, enrollment counts, and GPA metrics across academic batches.</p>
                      </div>
                      <div className="flex items-center space-x-2 bg-emerald-500/10 text-emerald-500 px-3 py-1 rounded-xl text-xs font-bold font-mono">
                        <Layers size={14} />
                        <span>{batchAnalytics.length} Academic Cohorts Loaded</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                      {/* GPA Comparison Chart */}
                      <div className={cn("p-8 rounded-[40px] border", darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.05]")}>
                        <h4 className="font-bold text-lg mb-6 flex items-center">
                          <div className="w-8 h-8 bg-blue-500/10 text-blue-500 rounded-lg flex items-center justify-center mr-3">
                            <Sparkles size={16} />
                          </div>
                          Cohort Average GPA Progress
                        </h4>
                        <div className="h-[300px] w-full">
                          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                            <BarChart data={batchAnalytics.map(b => ({ ...b, displayName: `${b.departmentCode} (${b.name})` }))}>
                              <CartesianGrid vertical={false} stroke={darkMode ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"} />
                              <XAxis dataKey="displayName" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                              <YAxis domain={[0, 4]} axisLine={false} tickLine={false} tick={{ fontSize: 10 }} />
                              <Tooltip
                                cursor={{ fill: darkMode ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)' }}
                                contentStyle={{
                                  borderRadius: '16px',
                                  border: 'none',
                                  boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
                                  backgroundColor: darkMode ? '#1D1D1F' : '#FFFFFF'
                                }}
                              />
                              <Bar
                                dataKey="avgGpa"
                                fill="#10B981"
                                radius={[6, 6, 0, 0]}
                                barSize={24}
                                animationDuration={1500}
                              />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      {/* Student Count & Enrollments AreaChart */}
                      <div className={cn("p-8 rounded-[40px] border", darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.05]")}>
                        <h4 className="font-bold text-lg mb-6 flex items-center">
                          <div className="w-8 h-8 bg-purple-500/10 text-purple-500 rounded-lg flex items-center justify-center mr-3">
                            <Users size={16} />
                          </div>
                          Cohort Demographics & Course Registrations
                        </h4>
                        <div className="h-[300px] w-full">
                          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                            <AreaChart data={batchAnalytics.map(b => ({ ...b, displayName: `${b.departmentCode} (${b.name})` }))}>
                              <defs>
                                <linearGradient id="colorStudents" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                                </linearGradient>
                                <linearGradient id="colorRegs" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.3} />
                                  <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                                </linearGradient>
                              </defs>
                              <CartesianGrid vertical={false} stroke={darkMode ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"} />
                              <XAxis dataKey="displayName" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10 }} />
                              <Tooltip
                                contentStyle={{
                                  borderRadius: '16px',
                                  border: 'none',
                                  boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
                                  backgroundColor: darkMode ? '#1D1D1F' : '#FFFFFF'
                                }}
                              />
                              <Area
                                type="monotone"
                                dataKey="studentCount"
                                name="Student Size"
                                stroke="#3B82F6"
                                fillOpacity={1}
                                fill="url(#colorStudents)"
                                strokeWidth={3}
                                animationDuration={1800}
                              />
                              <Area
                                type="monotone"
                                dataKey="enrollmentCount"
                                name="Course Enrollments"
                                stroke="#8B5CF6"
                                fillOpacity={1}
                                fill="url(#colorRegs)"
                                strokeWidth={3}
                                animationDuration={1800}
                              />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </div>

                    {/* Table Ledger of batch analytics */}
                    <div className={cn(
                      "p-8 rounded-[40px] border mb-8",
                      darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.05] shadow-sm"
                    )}>
                      <div className="flex items-center justify-between mb-8">
                        <h4 className="font-bold text-xl">Batch Ledger Overview</h4>
                        <span className="text-[10px] font-bold text-[#86868B] uppercase tracking-[0.2em]">Live Ledger</span>
                      </div>
                      <div className="overflow-hidden rounded-2xl border border-black/[0.03] dark:border-white/5">
                        <table className="w-full text-left font-sans">
                          <thead>
                            <tr className={cn(darkMode ? "bg-white/5" : "bg-[#F5F5F7]")}>
                              <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-[#86868B]">Batch Name & Department</th>
                              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-[#86868B]">Academic Years</th>
                              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-[#86868B]">Cohort Size</th>
                              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-[#86868B]">Avg GPA</th>
                              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-[#86868B] text-right">Tuition Fee Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {batchAnalytics.map((b) => {
                              const paid = b.feeStatus.paid;
                              const pending = b.feeStatus.pending;
                              const total = paid + pending;
                              const paidPct = total > 0 ? (paid / total) * 100 : 0;
                              return (
                                <tr key={b.id} className={cn(
                                  "border-t border-black/[0.03] dark:border-white/5 transition-colors",
                                  darkMode ? "hover:bg-white/5" : "hover:bg-black/5"
                                )}>
                                  <td className="px-8 py-5">
                                    <div className="flex items-center space-x-3">
                                      <span className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center font-bold text-xs">
                                        {b.departmentCode}
                                      </span>
                                      <div>
                                        <p className="font-bold text-sm tracking-tight">{b.name}</p>
                                        <p className="text-[10px] text-[#86868B]">{b.departmentName}</p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-6 py-5">
                                    <span className="text-xs font-mono font-bold bg-black/5 dark:bg-white/5 px-2.5 py-1 rounded-md text-[#1D1D1F] dark:text-white">
                                      {b.startYear} - {b.endYear}
                                    </span>
                                  </td>
                                  <td className="px-6 py-5">
                                    <span className="font-bold text-sm">{b.studentCount} students</span>
                                  </td>
                                  <td className="px-6 py-5">
                                    <span className={cn(
                                      "font-mono font-bold text-xs px-2 py-1 rounded-lg",
                                      b.avgGpa >= 3.0 ? "bg-emerald-500/10 text-emerald-500" : (b.avgGpa >= 2.0 ? "bg-blue-500/10 text-blue-500" : "bg-red-500/10 text-red-500")
                                    )}>
                                      {b.avgGpa.toFixed(2)} GPA
                                    </span>
                                  </td>
                                  <td className="px-6 py-5 text-right font-mono text-xs">
                                    <div className="flex items-center justify-end space-x-2">
                                      <span className="text-emerald-500 font-bold">{paid} Paid</span>
                                      <span className="text-black/30 dark:text-white/30">/</span>
                                      <span className="text-amber-500 font-bold">{pending} Pending</span>
                                      <div className="w-12 bg-black/5 dark:bg-white/5 h-2 rounded-full overflow-hidden ml-2">
                                        <div className="bg-emerald-500 h-full" style={{ width: `${paidPct}%` }} />
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                            {batchAnalytics.length === 0 && (
                              <tr>
                                <td colSpan={5} className="text-center py-10 text-sm text-[#86868B]">
                                  No batch analytics data currently available.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                  {/* Early Academic Danger Sentinel Watchlist */}
                  {user.role === "admin" && (
                    <div className={cn(
                      "p-8 rounded-[40px] border mt-10 transition-colors duration-500",
                      darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.05] shadow-xs"
                    )}>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                        <div>
                          <h3 className="text-xl font-bold tracking-tight">GPA & Attendance Sentinel Support (At-Risk Watchlist)</h3>
                          <p className="text-xs text-[#86868B] mt-1">Automatic real-time early warning flagging system for students with GPA &lt; 2.0 and Attendance &lt; 75%.</p>
                        </div>
                        <div className="bg-red-500/10 text-red-500 px-3 py-1 rounded-xl text-xs font-bold font-mono">
                          Early Warning flagged: {atRiskStudents.length} Students
                        </div>
                      </div>

                      {isAtRiskLoading ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
                          {Array.from({ length: 3 }).map((_, i) => (
                            <div
                              key={i}
                              className={cn(
                                "p-6 rounded-3xl border flex flex-col justify-between space-y-4 h-52",
                                darkMode ? "bg-white/[0.02] border-white/5" : "bg-black/[0.01] border-black/[0.03]"
                              )}
                            >
                              <div className="space-y-3">
                                <div className="flex justify-between items-start">
                                  <div className="space-y-1.5 flex-1">
                                    <div className={cn("h-4 w-28 rounded-md", darkMode ? "bg-white/10" : "bg-black/[0.05]")} />
                                    <div className={cn("h-2.5 w-16 rounded-md", darkMode ? "bg-white/5" : "bg-black/[0.02]")} />
                                  </div>
                                  <div className={cn("w-8 h-8 rounded-full", darkMode ? "bg-white/10" : "bg-black/[0.05]")} />
                                </div>
                                <div className="space-y-2 pt-2">
                                  <div className={cn("h-3 w-full rounded-sm", darkMode ? "bg-white/5" : "bg-black/[0.02]")} />
                                  <div className={cn("h-3 w-2/3 rounded-sm", darkMode ? "bg-white/5" : "bg-black/[0.02]")} />
                                </div>
                              </div>
                              <div className="flex justify-between items-center pt-2">
                                <div className={cn("h-6 w-16 rounded-full", darkMode ? "bg-white/10" : "bg-black/[0.05]")} />
                                <div className={cn("h-6 w-16 rounded-full", darkMode ? "bg-white/10" : "bg-black/[0.05]")} />
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : atRiskStudents.length === 0 ? (
                        <div className="text-center py-10 border border-dashed rounded-3xl border-black/[0.05] dark:border-white/5">
                          <p className="text-sm font-semibold text-emerald-500">Academic Standing Pristine.</p>
                          <p className="text-[11px] text-[#86868B] mt-1">All catalog students are currently operating fully above warning thresholds!</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {atRiskStudents.map((s) => (
                            <div
                              key={s.studentId}
                              className={cn(
                                "p-6 rounded-3xl border flex flex-col justify-between space-y-4 hover:scale-[1.01] active:scale-[0.99] transition-all",
                                darkMode ? "bg-black/40 border-white/5 hover:border-red-500/20" : "bg-red-500/[0.01] border-red-500/10 hover:bg-red-50"
                              )}
                            >
                              <div>
                                <div className="flex justify-between items-start">
                                  <span className="text-[10px] uppercase font-bold tracking-wider text-red-500 font-mono px-2 py-0.5 bg-red-500/10 rounded-md">At Risk</span>
                                  <span className="text-[10px] font-mono text-gray-500 font-bold">{s.rollNumber}</span>
                                </div>
                                <h4 className="font-bold text-sm mt-3 tracking-tight">{s.name}</h4>
                              </div>

                              <div className="grid grid-cols-2 gap-4 border-t border-b border-black/[0.03] dark:border-white/5 py-3 text-xs">
                                <div>
                                  <span className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-0.5">GPA Standing</span>
                                  <span className="font-extrabold text-red-500 font-mono">{(s.gpa || 0).toFixed(2)}</span>
                                </div>
                                <div>
                                  <span className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-0.5">Attendance</span>
                                  <span className="font-extrabold text-red-500 font-mono">{(s.attendanceRate || 0).toFixed(1)}%</span>
                                </div>
                              </div>

                              <div className="flex items-center justify-between pt-1">
                                <span className="text-[10px] font-medium text-[#86868B] italic">Probation Flag Level 1</span>
                                <button
                                  onClick={() => handlePingStudent(s.studentId, s.name)}
                                  disabled={pingingStudentId === s.studentId}
                                  className="apple-button text-[11px] px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white font-bold transition-all disabled:opacity-40"
                                >
                                  {pingingStudentId === s.studentId ? "Alerting..." : "Ping Alert"}
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              ))}

            {activeTab === "intelligence" && user.role === "admin" && (
              <motion.div
                key="intelligence"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                transition={{ duration: 0.4, ease: [0.24, 0.25, 0.05, 1] }} // Apple Bezier
                className="max-w-[1000px] mx-auto space-y-10"
              >
                <div className="text-center space-y-4">
                  <div className="w-16 h-16 bg-blue-500 rounded-[22px] flex items-center justify-center mx-auto shadow-xl shadow-blue-500/20">
                    <Brain className="text-white w-8 h-8" />
                  </div>
                  <div>
                    <h1 className="text-4xl font-bold tracking-tight mb-2">University Intelligence.</h1>
                    <p className="text-[#86868B] text-lg">Harness artificial intelligence to search, analyze, and predict university trends.</p>
                  </div>
                </div>

                <div className={cn(
                  "p-8 rounded-[32px] border transition-all duration-500",
                  darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05] shadow-sm"
                )}>
                  <div className="relative">
                    <input
                      type="text"
                      value={intelligenceQuery}
                      onChange={(e) => setIntelligenceQuery(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && runIntelligenceQuery()}
                      placeholder="Ask me: Who are the top 3 students? How much revenue is pending in CSE?"
                      className={cn(
                        "w-full pl-12 pr-32 py-5 rounded-2xl text-lg font-medium transition-all outline-hidden border",
                        darkMode ? "bg-black border-white/10 text-white placeholder:text-white/20 focus:border-blue-500" : "bg-[#F5F5F7] border-transparent text-[#1D1D1F] focus:border-blue-500 focus:bg-white"
                      )}
                    />
                    <Sparkles className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-500 w-6 h-6" />
                    <button
                      onClick={runIntelligenceQuery}
                      disabled={intelligenceLoading || !intelligenceQuery.trim()}
                      className="absolute right-3 top-1/2 -translate-y-1/2 bg-blue-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                    >
                      {intelligenceLoading ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      ) : (
                        <>
                          <Zap size={14} />
                          <span>Analyze</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="mt-8 grid grid-cols-2 lg:grid-cols-3 gap-3">
                    {["Top 3 students by GPA", "CSE Pending revenue", "Attendance below 75%", "At-risk students"].map((hint) => (
                      <button
                        key={hint}
                        onClick={() => {
                          setSearchQuery("/" + hint);
                          setSpotlightMode("ai");
                          handleAiCommand("/" + hint);
                        }}
                        className={cn(
                          "px-4 py-3 rounded-xl border text-left text-xs font-semibold transition-all hover:border-blue-500 group",
                          darkMode ? "bg-white/5 border-white/10 hover:bg-white/10" : "bg-black/[0.02] border-transparent hover:bg-white"
                        )}
                      >
                        <span className="text-[#86868B] group-hover:text-blue-500 uppercase tracking-tighter">Query Idea</span>
                        <p className={cn("mt-1", darkMode ? "text-white" : "text-[#1D1D1F]")}>{hint}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Proactive Insights Section */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className={cn(
                    "p-8 rounded-[32px] border",
                    darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05]"
                  )}>
                    <div className="flex items-center space-x-2 mb-6">
                      <div className="w-8 h-8 bg-purple-500/10 text-purple-500 rounded-lg flex items-center justify-center">
                        <Zap size={18} />
                      </div>
                      <h3 className="font-bold">Strategic Insights.</h3>
                    </div>
                    <div className="space-y-4">
                      {[
                        { title: "Revenue Leakage", desc: "CSE Department has $12k in uncollected fees from high-performing students.", color: "text-red-500" },
                        { title: "Academic Updrift", desc: "Batch of 2024 shows a 12% improvement in average GPA vs previous year.", color: "text-emerald-500" },
                        { title: "Engagement Alert", desc: "Attendance patterns suggest a dip in Friday morning lectures.", color: "text-amber-500" }
                      ].map((insight, idx) => (
                        <div key={idx} className={cn("p-4 rounded-2xl border", darkMode ? "bg-white/5 border-white/5" : "bg-black/[0.02] border-transparent")}>
                          <p className={cn("text-[10px] font-bold uppercase tracking-widest mb-1", insight.color)}>{insight.title}</p>
                          <p className="text-sm">{insight.desc}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className={cn(
                    "p-8 rounded-[32px] border relative overflow-hidden",
                    darkMode ? "bg-blue-600 border-transparent shadow-xl shadow-blue-600/20" : "bg-black border-transparent shadow-xl shadow-black/20"
                  )}>
                    <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 blur-[80px] rounded-full -mr-32 -mt-32" />
                    <h3 className="text-white font-bold text-xl mb-2 relative z-10">AI Recommendations.</h3>
                    <p className="text-white/70 text-sm mb-8 relative z-10">Based on system-wide trends, the following actions are recommended for the Dean:</p>

                    <div className="space-y-3 relative z-10">
                      {[
                        "Trigger Fee Reminders for CSE Batch",
                        "Schedule Mid-term review for At-Risk students",
                        "Audit 'Logic & Design' course attendance"
                      ].map((rec, i) => (
                        <button key={i} className="w-full p-4 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-2xl text-left border border-white/10 transition-all flex items-center justify-between group">
                          <span className="text-white text-sm font-medium">{rec}</span>
                          <div className="w-6 h-6 rounded-full bg-white text-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <Zap size={10} />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <AnimatePresence>
                  {intelligenceResult && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={cn(
                        "p-10 rounded-[32px] border transition-all duration-500 space-y-8",
                        darkMode ? "bg-[#1D1D1F] border-white/10" : "bg-white border-black/[0.05] shadow-sm"
                      )}
                    >
                      <div className="flex items-center justify-between border-b pb-6 mb-6">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-emerald-500/10 text-emerald-500 rounded-lg">
                            <Sparkles size={18} />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-[#86868B] uppercase tracking-widest">Intelligence Insights</p>
                            <h3 className="font-bold text-xl capitalize">{intelligenceResult.intent.replace(/([A-Z])/g, ' $1').trim()}</h3>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] font-bold text-[#86868B] uppercase tracking-widest mb-1">Process Time</p>
                          <div className="bg-[#34C759]/10 text-[#34C759] px-2 py-0.5 rounded-full text-[10px] font-bold">OPTIMIZED</div>
                        </div>
                      </div>

                      {Array.isArray(intelligenceResult.results) ? (
                        <div className="overflow-hidden rounded-2xl border border-black/[0.05]">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className={cn(darkMode ? "bg-white/5" : "bg-[#F5F5F7]")}>
                                <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-[#86868B]">Identify</th>
                                <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-[#86868B]">Roll Number</th>
                                <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-[#86868B] text-right">Metric</th>
                              </tr>
                            </thead>
                            <tbody>
                              {intelligenceResult.results.map((r: any, i: number) => (
                                <tr key={i} className="border-t border-black/[0.03]">
                                  <td className="px-6 py-4 font-semibold">{r.name}</td>
                                  <td className="px-6 py-4 font-mono text-xs">{r.rollNumber}</td>
                                  <td className="px-6 py-4 text-right">
                                    <span className="font-bold text-blue-600">
                                      {r.gpa !== undefined ? r.gpa.toFixed(2) : (r.attendanceRate !== undefined ? `${r.attendanceRate.toFixed(1)}%` : "")}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                              {intelligenceResult.results.length === 0 && (
                                <tr>
                                  <td colSpan={3} className="py-12 text-center text-[#86868B]">No records found matching the automated criteria.</td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div className={cn("p-6 rounded-2xl", darkMode ? "bg-white/5" : "bg-blue-50")}>
                            <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-4">Financial Summation</p>
                            <div className="space-y-4">
                              <div className="flex justify-between">
                                <span className={darkMode ? "text-white/60" : "text-[#86868B]"}>Department</span>
                                <span className="font-bold">{intelligenceResult.results.department}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className={darkMode ? "text-white/60" : "text-[#86868B]"}>Total Required</span>
                                <span className="font-bold text-black">${intelligenceResult.results.totalRequired.toLocaleString()}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className={darkMode ? "text-white/60" : "text-[#86868B]"}>Collected</span>
                                <span className="font-bold text-emerald-600">${intelligenceResult.results.totalPaid.toLocaleString()}</span>
                              </div>
                              <div className="pt-4 border-t border-blue-200">
                                <div className="flex justify-between items-end">
                                  <span className="text-sm font-bold">Outstanding Revenue</span>
                                  <span className="text-2xl font-bold text-blue-600">${intelligenceResult.results.totalPending.toLocaleString()}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col justify-center space-y-4">
                            <div className={cn("p-4 rounded-xl border", darkMode ? "bg-white/5 border-white/10" : "bg-white border-black/[0.05]")}>
                              <p className="text-[10px] font-bold text-[#86868B] uppercase tracking-widest mb-1">Confidence Score</p>
                              <p className="text-lg font-bold">99.2% Accurate</p>
                            </div>
                            <div className={cn("p-4 rounded-xl border", darkMode ? "bg-white/5 border-white/10" : "bg-white border-black/[0.05]")}>
                              <p className="text-[10px] font-bold text-[#86868B] uppercase tracking-widest mb-1">Source Trace</p>
                              <p className="text-xs">Consolidated Ledger Transaction Analysis</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}

            {activeTab === "settings" && (
              <motion.div
                key="settings"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                transition={{ duration: 0.4, ease: [0.24, 0.25, 0.05, 1] }}
                className="max-w-[800px] mx-auto space-y-8"
              >
                <div>
                  <h1 className="text-4xl font-bold tracking-tight mb-1">ERP Settings.</h1>
                  <p className="text-[#86868B] text-sm">Configure institutional variables, user directories, and administrative security overrides.</p>
                </div>

                {/* System Theme Settings Card */}
                <div className={cn(
                  "p-8 rounded-[32px] border space-y-6 shadow-sm transition-colors duration-500",
                  darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-black/[0.05]"
                )}>
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-4">
                      <div className="w-10 h-10 rounded-xl bg-indigo-600/10 text-indigo-600 flex items-center justify-center font-bold text-lg dark:bg-indigo-500/20 dark:text-indigo-400">
                        {darkMode ? "🌙" : "☀️"}
                      </div>
                      <div>
                        <h2 className="text-xl font-bold tracking-tight">System Theme Settings</h2>
                        <p className="text-xs text-[#86868B] mt-0.5">Configure system-wide visual profiles and workspace appearance.</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-6 rounded-2xl bg-[#F5F5F7]/50 dark:bg-white/[0.02] border border-black/[0.03] dark:border-white/5 gap-4">
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold tracking-tight">Dark Appearance Mode</h4>
                      <p className="text-xs text-[#86868B] leading-relaxed max-w-md">Enable safe dark-spectrum layout across dashboards, metrics, and directories. Recommended to preserve clarity in dark conditions.</p>
                    </div>

                    <div className="flex items-center space-x-3 self-end sm:self-auto">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#86868B]">
                        {darkMode ? "Dark Active" : "Light Active"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setDarkMode(!darkMode)}
                        className={cn(
                          "relative inline-flex h-7 w-14 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-[#0071E3] focus:ring-offset-2",
                          darkMode ? "bg-[#0071E3]" : "bg-gray-300"
                        )}
                      >
                        <span
                          className={cn(
                            "pointer-events-none relative inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition-transform duration-300 ease-in-out",
                            darkMode ? "translate-x-7" : "translate-x-0"
                          )}
                        >
                          <span
                            className={cn(
                              "absolute inset-0 flex h-full w-full items-center justify-center transition-opacity ease-out duration-200",
                              darkMode ? "opacity-0 ease-out duration-100" : "opacity-100 ease-in duration-200"
                            )}
                          >
                            <Sun size={12} className="text-amber-500" />
                          </span>
                          <span
                            className={cn(
                              "absolute inset-0 flex h-full w-full items-center justify-center transition-opacity ease-in duration-200",
                              darkMode ? "opacity-100 ease-in duration-200" : "opacity-0 ease-out duration-100"
                            )}
                          >
                            <Moon size={12} className="text-blue-600" />
                          </span>
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Simulation & Error Sandbox Admin Card */}
                <div className={cn(
                  "p-8 rounded-[32px] border space-y-6 shadow-sm transition-colors duration-500",
                  darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-black/[0.05]"
                )}>
                  <div className="flex items-start space-x-4">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold">
                      ⚠️
                    </div>
                    <div>
                      <h2 className="text-xl font-bold tracking-tight">Institutional Error Sandbox</h2>
                      <p className="text-xs text-[#86868B] mt-0.5">Test resiliency, automated system fallbacks, and real-time safe isolated boundaries.</p>
                    </div>
                  </div>

                  <div className="space-y-4 pt-2">

                    {/* Failure Simulation Option Row */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-6 rounded-2xl bg-[#F5F5F7]/50 dark:bg-white/[0.02] border border-black/[0.03] dark:border-white/5 gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <h4 className="text-sm font-bold tracking-tight">Simulate Active API Server Failure</h4>
                          {sandboxFailure && (
                            <span className="p-0.5 px-2 bg-red-500/15 text-red-500 font-bold uppercase text-[8px] rounded-full">
                              Active Outage Simulated
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#86868B] leading-relaxed max-w-md">Forces backend API request endpoints to report HTTP 503 Connection refusals, displaying local error state banners with localized reconnection controllers.</p>
                      </div>

                      <div className="flex items-center space-x-3 self-end sm:self-auto shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const nextState = !sandboxFailure;
                            setSandboxFailure(nextState);
                            if (nextState) {
                              localStorage.setItem("mock_sandbox_failure", "true");
                              showNotify("API Failure Mode Enabled. Navigate to Overview to witness the local error banner.", "error");
                            } else {
                              localStorage.removeItem("mock_sandbox_failure");
                              showNotify("Simulation Disabled. Connection routes clear.", "success");
                            }
                            loadDashboardStats();
                          }}
                          className={cn(
                            "px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer",
                            sandboxFailure
                              ? "bg-red-500 text-white hover:bg-red-600"
                              : (darkMode ? "bg-white/5 text-white hover:bg-white/10" : "bg-black/[0.05] text-[#1D1D1F] hover:bg-black/[0.08]")
                          )}
                        >
                          {sandboxFailure ? "Stop Outage Simulation" : "Simulate Outage"}
                        </button>
                      </div>
                    </div>

                    {/* Unhandled Exception Option Row */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-6 rounded-2xl bg-[#F5F5F7]/50 dark:bg-white/[0.02] border border-black/[0.03] dark:border-white/5 gap-4">
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold tracking-tight">Simulate Unhandled Kernel exception</h4>
                        <p className="text-xs text-[#86868B] leading-relaxed max-w-md">Forces a critical unhandled UI code exception. Test the top-level isolated React Error Boundary's state diagnostics, clear cache trigger, and telemetry trace.</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          showNotify("Launching simulated kernel fault in 800ms...", "error");
                          setTimeout(() => {
                            setForceRuntimeCrash(true);
                          }, 800);
                        }}
                        className="px-4 py-1.5 rounded-full text-xs font-bold bg-[#FF9500] hover:bg-[#E08500] text-white transition-colors cursor-pointer shrink-0 self-end sm:self-auto"
                      >
                        Throw Runtime Crash
                      </button>
                    </div>

                  </div>
                </div>

                {/* Personal Profile Settings - For ALL Users */}
                <div className={cn(
                  "p-8 rounded-[32px] border space-y-6 shadow-sm",
                  darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-black/[0.05]"
                )}>
                  <div className="flex items-start space-x-4">
                    <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center font-bold">
                      👤
                    </div>
                    <div>
                      <h2 className="text-xl font-bold tracking-tight">Personal Profile Settings</h2>
                      <p className="text-xs text-[#86868B] mt-0.5">Customize your name, email, and profile picture (pfp) displayed on your ID card and dashboard.</p>
                    </div>
                  </div>

                  <form onSubmit={handleUpdatePersonalProfile} className="space-y-6">
                    <div className="flex flex-col sm:flex-row items-center gap-6 pb-2 border-b border-black/[0.05] dark:border-white/5">
                      {/* Avatar preview */}
                      <div className="relative w-24 h-24 group">
                        <div className={cn(
                          "w-full h-full rounded-full overflow-hidden border flex items-center justify-center font-bold text-xl select-none relative",
                          darkMode ? "bg-white/5 border-white/10 text-white" : "bg-gradient-to-tr from-[#DEE1E6] to-[#F5F5F7] border-black/[0.05] text-[#1D1D1F]"
                        )}>
                          {tempProfilePicture ? (
                            <img src={tempProfilePicture} alt={tempFullName} className="w-full h-full object-cover" />
                          ) : (
                            <span>{tempFullName.substring(0, 2).toUpperCase()}</span>
                          )}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center text-white text-[10px] font-semibold cursor-pointer">
                            CHANGE
                          </div>
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleProfilePictureUpload}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        />
                      </div>

                      <div className="flex-1 space-y-2 text-center sm:text-left">
                        <h4 className="text-sm font-semibold">Profile Picture</h4>
                        <p className="text-xs text-[#86868B]">Supported formats: JPG, PNG, GIF. Max size: 2MB.</p>
                        <div className="flex flex-wrap gap-2 justify-center sm:justify-start pt-1">
                          <button
                            type="button"
                            className={cn(
                              "px-3 py-1.5 rounded-xl border text-xs font-semibold relative transition-all",
                              darkMode ? "bg-white/5 border-white/10 text-white hover:bg-white/10" : "bg-[#F5F5F7] border-black/[0.05] text-[#1D1D1F] hover:bg-black/[0.03]"
                            )}
                          >
                            Upload Photo
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleProfilePictureUpload}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                          </button>
                          {tempProfilePicture && (
                            <button
                              type="button"
                              onClick={() => setTempProfilePicture("")}
                              className="px-3 py-1.5 rounded-xl border border-red-500/20 bg-red-500/5 text-red-500 hover:bg-red-500/10 transition-all text-xs font-semibold"
                            >
                              Remove Photo
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold uppercase tracking-widest text-[#86868B]">Full Name</label>
                        <input
                          type="text"
                          value={tempFullName}
                          onChange={(e) => setTempFullName(e.target.value)}
                          className={cn(
                            "w-full px-4 py-3 text-xs font-medium rounded-2xl border bg-transparent focus:outline-none focus:ring-2 focus:ring-blue-500/20",
                            darkMode
                              ? "border-white/10 text-white focus:border-white/20"
                              : "border-black/[0.05] text-black focus:border-black/10"
                          )}
                          placeholder="Your Name"
                          required
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold uppercase tracking-widest text-[#86868B]">Email Address</label>
                        <input
                          type="email"
                          value={tempEmail}
                          onChange={(e) => setTempEmail(e.target.value)}
                          className={cn(
                            "w-full px-4 py-3 text-xs font-medium rounded-2xl border bg-transparent focus:outline-none focus:ring-2 focus:ring-blue-500/20",
                            darkMode
                              ? "border-white/10 text-white focus:border-white/20"
                              : "border-black/[0.05] text-black focus:border-black/10"
                          )}
                          placeholder="Your email address"
                          required
                        />
                      </div>
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="apple-button px-6 h-10 text-xs font-semibold bg-[#0071E3] text-white hover:bg-[#0071E3]/90 disabled:opacity-50"
                      >
                        {savingProfile ? "Saving changes..." : "Save Profile Details"}
                      </button>
                    </div>
                  </form>
                </div>

                {user.role !== "admin" ? (
                  <div className={cn(
                    "p-8 rounded-[24px] border text-center space-y-4",
                    darkMode ? "bg-white/[0.02] border-white/10" : "bg-[#FBFBFD] border-black/[0.05]"
                  )}>
                    <div className="w-12 h-12 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto">
                      <AlertCircle size={24} />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-lg font-bold">Administrative Permission Required</h3>
                      <p className="text-xs text-[#86868B] max-w-sm mx-auto">You are currently logged in as a <strong>{user.role}</strong>. Secure administrative tools and credential resets are only accessible to system administrators.</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-8">
                    {/* User Profile Info Summary */}
                    <div className={cn(
                      "p-6 rounded-[24px] border flex items-center justify-between",
                      darkMode ? "bg-white/[0.02] border-white/10" : "bg-white border-black/[0.05]"
                    )}>
                      <div>
                        <span className="text-[10px] font-bold text-[#86868B] uppercase tracking-wider">Active Session credentials</span>
                        <h3 className="text-lg font-bold">{user.fullName}</h3>
                        <p className="text-xs text-[#86868B]">{user.email} • System Administrator</p>
                      </div>
                      <div className="px-3 py-1 bg-emerald-500/10 text-emerald-500 rounded-full font-bold text-[10px] uppercase tracking-wider">
                        Super User Access
                      </div>
                    </div>

                    {/* Reset Password Card */}
                    <div className={cn(
                      "p-8 rounded-[32px] border space-y-6 shadow-sm",
                      darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-black/[0.05]"
                    )}>
                      <div className="flex items-start space-x-4">
                        <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center font-bold">
                          🔑
                        </div>
                        <div>
                          <h2 className="text-xl font-bold tracking-tight">Administrative Password Override</h2>
                          <p className="text-xs text-[#86868B] mt-0.5">Directly reset a student profile's login password to a high-entropy temporary pass.</p>
                        </div>
                      </div>

                      <form onSubmit={handleResetPassword} className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-[11px] font-bold uppercase tracking-widest text-[#86868B]">
                            Search Student Profile
                          </label>

                          {resetSelectedStudent ? (
                            <div className={cn(
                              "p-4 rounded-2xl flex items-center justify-between border",
                              darkMode ? "bg-white/[0.03] border-white/10" : "bg-[#FBFBFD] border-black/[0.05]"
                            )}>
                              <div className="flex items-center space-x-3">
                                <span className="text-2xl">👤</span>
                                <div>
                                  <h4 className="text-sm font-bold leading-snug">{resetSelectedStudent.fullName}</h4>
                                  <p className="text-[11px] font-mono text-[#86868B]">
                                    Roll: {resetSelectedStudent.rollNumber} • ID: {resetSelectedStudent.id}
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setResetSelectedStudent(null);
                                  setResetSuccessPassword(null);
                                }}
                                className="text-xs text-red-500 font-semibold hover:underline"
                              >
                                Deselect Profile
                              </button>
                            </div>
                          ) : (
                            <div className="relative">
                              <div className={cn(
                                "flex items-center relative rounded-2xl border",
                                darkMode ? "bg-white/[0.03] border-white/10" : "bg-[#FBFBFD] border-black/[0.05]"
                              )}>
                                <Search className="absolute left-4 text-[#86868B]" size={16} />
                                <input
                                  type="text"
                                  placeholder="Type name or roll number of student..."
                                  className="w-full bg-transparent py-4 pl-11 pr-4 outline-none text-xs font-semibold"
                                  value={resetSearchQuery}
                                  onChange={(e) => setResetSearchQuery(e.target.value)}
                                />
                              </div>

                              {/* Dropdown candidates */}
                              {resetSearchQuery.trim().length >= 2 && (
                                <div className={cn(
                                  "absolute top-full left-0 right-0 z-20 mt-2 max-h-52 overflow-y-auto rounded-2xl border shadow-xl p-2",
                                  darkMode ? "bg-[#1C1C1E] border-white/10" : "bg-white border-black/[0.05]"
                                )}>
                                  {resetSearchedStudents.length > 0 ? (
                                    resetSearchedStudents.map((st: any) => (
                                      <button
                                        key={st.id}
                                        type="button"
                                        onClick={() => {
                                          setResetSelectedStudent(st);
                                          setResetSearchQuery("");
                                          setResetSuccessPassword(null);
                                        }}
                                        className={cn(
                                          "w-full text-left flex items-center justify-between p-2.5 rounded-xl text-xs transition-colors hover:bg-blue-600/10",
                                          darkMode ? "hover:text-blue-400" : "hover:text-blue-600"
                                        )}
                                      >
                                        <div>
                                          <span className="font-bold">{st.fullName}</span>
                                          <span className="text-[#86868B] ml-2">({st.rollNumber})</span>
                                        </div>
                                        <span className="text-[10px] opacity-60 font-mono">{st.email}</span>
                                      </button>
                                    ))
                                  ) : (
                                    <p className="text-xs text-[#86868B] p-4 text-center">No students found matching your search.</p>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Success Panel */}
                        {resetSuccessPassword && resetSelectedStudent && (
                          <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 space-y-3 dark:text-emerald-400"
                          >
                            <div className="flex items-center space-x-2">
                              <ShieldCheck size={18} className="text-emerald-500" />
                              <span className="text-xs font-bold uppercase tracking-wider">New Password Generated</span>
                            </div>
                            <div className="flex items-center justify-between bg-black/5 dark:bg-white/5 rounded-xl p-3.5 border border-emerald-500/10">
                              <code className="text-sm font-bold font-mono tracking-wider">{resetSuccessPassword}</code>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(resetSuccessPassword);
                                  showNotify("Copied to clipboard!", "success");
                                }}
                                className="text-[10px] font-bold text-[#0071E3] uppercase hover:underline"
                              >
                                Copy Credentials
                              </button>
                            </div>
                            <p className="text-[10px] text-[#86868B]">The student can now use this key to log in. Please securely hand them their new secret credential.</p>
                          </motion.div>
                        )}

                        {resetSelectedStudent && (
                          <button
                            type="submit"
                            disabled={resetLoading}
                            className="apple-button w-full h-12 flex items-center justify-center !bg-blue-600 !text-white hover:!bg-blue-700 font-bold tracking-tight rounded-2xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {resetLoading ? (
                              <Clock className="animate-spin" size={18} />
                            ) : (
                              <span>Reset Password & Generate Temporary Key</span>
                            )}
                          </button>
                        )}
                      </form>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === "timetable" && (
              <motion.div
                key="timetable"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                transition={{ duration: 0.4, ease: [0.24, 0.25, 0.05, 1] }}
                className="max-w-[1400px] mx-auto space-y-8"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-4xl font-bold tracking-tight mb-2">Class Schedule.</h1>
                    <p className="text-lg text-[#86868B]">Organized weekly timetables, classroom allocations, and resource mapping.</p>
                  </div>

                  <div className="flex items-center space-x-3">
                    {(user.role === "admin" || user.role === "faculty") ? (
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-bold text-[#86868B] uppercase tracking-[0.1em]">Select Batch:</span>
                        <select
                          value={selectedTimetableBatchId}
                          onChange={(e) => handleBatchFilterChange(e.target.value)}
                          className={cn(
                            "px-3 py-1.5 rounded-xl border font-semibold outline-hidden text-xs transition-all",
                            darkMode ? "bg-[#1D1D1F] border-white/10 text-white" : "bg-white border-black/[0.05] shadow-xs"
                          )}
                        >
                          <option value="">-- Choose Batch --</option>
                          {batchesList.map((b) => (
                            <option key={b.id} value={b.id}>{b.name}</option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      studentDetails && (
                        <div className={cn("px-4 py-2 rounded-2xl border text-xs font-bold flex items-center space-x-2", darkMode ? "bg-white/5 border-white/5" : "bg-black/[0.03] border-transparent font-medium")}>
                          <span>Batch: <strong className="text-[#0071E3]">{studentDetails.batchName || "N/A"}</strong></span>
                          <span className="opacity-30">|</span>
                          <span>Dept: <strong className="text-purple-500">{studentDetails.departmentName || "N/A"}</strong></span>
                        </div>
                      )
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
                  <div className="xl:col-span-3 space-y-6">
                    {timetableLoading ? (
                      <div className="grid grid-cols-1 md:grid-cols-5 gap-6 animate-pulse">
                        {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((day, idx) => (
                          <div
                            key={idx}
                            className={cn(
                              "flex flex-col space-y-4 p-4 rounded-3xl border min-h-[300px]",
                              darkMode ? "bg-white/[0.02] border-white/5" : "bg-black/[0.01] border-black/[0.03]"
                            )}
                          >
                            <div className={cn("h-4 w-16 rounded-md mb-2", darkMode ? "bg-white/10" : "bg-black/[0.05]")} />
                            <div className="space-y-3 flex-1">
                              {/* 1 or 2 card skeleton placeholders */}
                              {Array.from({ length: idx % 2 === 0 ? 2 : 1 }).map((_, slotIdx) => (
                                <div
                                  key={slotIdx}
                                  className={cn(
                                    "p-3 rounded-2xl border flex flex-col space-y-2",
                                    darkMode ? "bg-white/[0.02] border-white/5" : "bg-black/[0.01] border-black/[0.02]"
                                  )}
                                >
                                  <div className={cn("h-3 w-3/4 rounded-sm", darkMode ? "bg-white/10" : "bg-black/[0.04]")} />
                                  <div className={cn("h-2.5 w-1/2 rounded-xs", darkMode ? "bg-white/5" : "bg-black/[0.02]")} />
                                  <div className={cn("h-2.5 w-1/3 rounded-xs", darkMode ? "bg-white/5" : "bg-black/[0.02]")} />
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
                        {[
                          { val: 1, label: "Monday" },
                          { val: 2, label: "Tuesday" },
                          { val: 3, label: "Wednesday" },
                          { val: 4, label: "Thursday" },
                          { val: 5, label: "Friday" }
                        ].map((dayObj) => {
                          const slotsInDay = timetableSlots
                            .filter(s => s.dayOfWeek === dayObj.val)
                            .sort((a, b) => a.startTime.localeCompare(b.startTime));

                          return (
                            <div
                              key={dayObj.val}
                              className={cn(
                                "rounded-3xl border p-5 space-y-4 min-h-[350px] transition-all",
                                darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03] shadow-xs"
                              )}
                            >
                              <div className="border-b border-black/[0.05] dark:border-white/5 pb-2">
                                <h3 className="font-extrabold text-sm tracking-wide">{dayObj.label}</h3>
                                <span className="text-[10px] text-[#86868B] font-medium">{slotsInDay.length} Class{slotsInDay.length === 1 ? "" : "es"}</span>
                              </div>

                              <div className="space-y-3">
                                {slotsInDay.length === 0 ? (
                                  <div className="text-center py-8 text-xs text-[#86868B]/60 italic font-normal">
                                    No scheduled classes
                                  </div>
                                ) : (
                                  slotsInDay.map((s) => {
                                    const colors = [
                                      { bg: "bg-blue-500/10 border-blue-500/20 text-blue-500", label: "text-blue-500" },
                                      { bg: "bg-purple-500/10 border-purple-500/20 text-purple-500", label: "text-purple-500" },
                                      { bg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-500", label: "text-emerald-500" },
                                      { bg: "bg-amber-500/10 border-amber-500/20 text-amber-500", label: "text-amber-500" },
                                      { bg: "bg-pink-500/10 border-pink-500/20 text-pink-500", label: "text-pink-500" },
                                    ];
                                    const variant = colors[s.id % colors.length];

                                    return (
                                      <div
                                        key={s.id}
                                        className={cn(
                                          "p-3 rounded-2xl border text-left relative group",
                                          variant.bg
                                        )}
                                      >
                                        <div className="flex justify-between items-start">
                                          <div className="text-[10px] font-bold uppercase tracking-wider">{s.courseCode}</div>

                                          {(user.role === "admin" || user.role === "faculty") && (
                                            <button
                                              onClick={() => handleDeleteSlot(s.id)}
                                              className="opacity-0 group-hover:opacity-100 hover:text-red-500 text-[10px] transition-all absolute top-2 right-2 p-1 rounded-md"
                                            >
                                              ✕
                                            </button>
                                          )}
                                        </div>
                                        <div className="font-bold text-xs mt-1 mb-2 tracking-tight truncate max-w-[90%] text-black dark:text-white">{s.courseName}</div>

                                        <div className="space-y-1 text-[10px] text-gray-500 dark:text-gray-400 font-semibold font-mono">
                                          <div className="flex items-center">
                                            <Clock size={10} className="mr-1 inline" />
                                            {s.startTime} - {s.endTime}
                                          </div>
                                          <div className="flex items-center">
                                            <span className="w-1 h-1 rounded-full bg-current mr-1 inline-block"></span>
                                            Room {s.roomNumber}
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="space-y-6">
                    {(user.role === "admin" || user.role === "faculty") ? (
                      <div className={cn(
                        "p-6 rounded-[32px] border space-y-5",
                        darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03] shadow-xs"
                      )}>
                        <div>
                          <h3 className="font-extrabold text-sm tracking-tight">Create Scheduled Slot.</h3>
                          <p className="text-[10px] text-[#86868B]">Deploy class entries with active institutional overlap safety check.</p>
                        </div>

                        <form onSubmit={handleAddSlot} className="space-y-4">
                          <div>
                            <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-1.5">Select Course</label>
                            <select
                              value={slotCourseId}
                              onChange={(e) => setSlotCourseId(e.target.value)}
                              required
                              className={cn(
                                "w-full px-3 py-2.5 rounded-xl border text-xs font-semibold outline-hidden",
                                darkMode ? "bg-black border-white/10 text-white" : "bg-[#F5F5F7] border-transparent"
                              )}
                            >
                              <option value="">-- Choose Course --</option>
                              {coursesList.map(c => (
                                <option key={c.id} value={c.id}>{c.code} - {c.name}</option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-1.5">Day of Week</label>
                            <select
                              value={slotDay}
                              onChange={(e) => setSlotDay(parseInt(e.target.value))}
                              className={cn(
                                "w-full px-3 py-2.5 rounded-xl border text-xs font-semibold outline-hidden",
                                darkMode ? "bg-black border-white/10 text-white" : "bg-[#F5F5F7] border-transparent"
                              )}
                            >
                              <option value={1}>Monday</option>
                              <option value={2}>Tuesday</option>
                              <option value={3}>Wednesday</option>
                              <option value={4}>Thursday</option>
                              <option value={5}>Friday</option>
                            </select>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-1.5">Start (HH:MM)</label>
                              <input
                                type="text"
                                value={slotStartTime}
                                onChange={(e) => setSlotStartTime(e.target.value)}
                                placeholder="09:00"
                                required
                                className={cn(
                                  "w-full px-3 py-2.5 rounded-xl border text-xs font-semibold outline-hidden",
                                  darkMode ? "bg-black border-white/10 text-white" : "bg-[#F5F5F7] border-transparent"
                                )}
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-1.5">End (HH:MM)</label>
                              <input
                                type="text"
                                value={slotEndTime}
                                onChange={(e) => setSlotEndTime(e.target.value)}
                                placeholder="10:30"
                                required
                                className={cn(
                                  "w-full px-3 py-2.5 rounded-xl border text-xs font-semibold outline-hidden",
                                  darkMode ? "bg-black border-white/10 text-white" : "bg-[#F5F5F7] border-transparent"
                                )}
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-[#86868B] uppercase tracking-wider mb-1.5">Room Number</label>
                            <input
                              type="text"
                              value={slotRoom}
                              onChange={(e) => setSlotRoom(e.target.value)}
                              placeholder="Room 401"
                              required
                              className={cn(
                                "w-full px-3 py-2.5 rounded-xl border text-xs font-semibold outline-hidden",
                                darkMode ? "bg-black border-white/10 text-white" : "bg-[#F5F5F7] border-transparent"
                              )}
                            />
                          </div>

                          <button
                            type="submit"
                            disabled={slotSaving}
                            className="w-full py-2.5 rounded-xl bg-[#0071E3] hover:bg-opacity-90 text-white text-xs font-bold transition-all disabled:opacity-45"
                          >
                            {slotSaving ? "Scheduling..." : "Schedule Session"}
                          </button>
                        </form>
                      </div>
                    ) : (
                      <div className={cn(
                        "p-6 rounded-[32px] border space-y-4",
                        darkMode ? "bg-[#1D1D1F] border-white/5" : "bg-white border-black/[0.03] shadow-xs"
                      )}>
                        <h3 className="font-extrabold text-sm tracking-tight">Active Hours.</h3>
                        <p className="text-xs text-[#86868B] leading-relaxed">
                          Your classes are standard 90-minute blocks curated by Deans for optimal cognitive retention.
                        </p>
                        <div className="pt-2 border-t border-black/[0.05] dark:border-white/5 space-y-2 text-[11px] font-medium font-mono text-[#86868B]">
                          <p>• Check classroom numbers on entry</p>
                          <p>• Confirm with professors for make-ups</p>
                          <p>• View attendance logs to preserve credits</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === "examinations" && (
              <motion.div
                key="examinations"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                transition={{ duration: 0.4, ease: [0.24, 0.25, 0.05, 1] }}
                className="max-w-[1400px] mx-auto space-y-8"
              >
                <ExaminationEngine user={user} darkMode={darkMode} showNotify={(msg, type) => toast.addToast(msg, type === "warning" ? "info" : type)} />
              </motion.div>
            )}

            {activeTab !== "dashboard" && activeTab !== "students" && activeTab !== "finance" && activeTab !== "courses" && activeTab !== "intelligence" && activeTab !== "settings" && activeTab !== "attendance" && activeTab !== "analytics" && activeTab !== "timetable" && activeTab !== "grades" && activeTab !== "risk" && activeTab !== "audit_logs" && activeTab !== "event_monitor" && activeTab !== "ai_planner" && activeTab !== "reporting_center" && activeTab !== "examinations" && (
              <motion.div
                key="placeholder"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center min-h-[60vh] text-center"
              >
                <div className={cn(
                  "w-20 h-20 rounded-3xl shadow-xl flex items-center justify-center mb-6 transition-colors duration-500",
                  darkMode ? "bg-[#1D1D1F] border border-white/10" : "bg-white"
                )}>
                  <Clock size={32} className="text-[#0071E3]" />
                </div>
                <h2 className={cn("text-3xl font-bold tracking-tight mb-2 transition-colors", darkMode ? "text-white" : "text-black")}>Build.</h2>
                <p className="text-[#86868B] max-w-sm">
                  We are currently building the {activeTab} module for you. Check back later today.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Persistent Academic Advisor Chat drawer overlay always persistent */}
      <div className="fixed bottom-6 right-6 z-50">
        <button
          onClick={() => setChatOpen(!chatOpen)}
          className="flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-tr from-[#0071E3] to-[#3B82F6] text-white shadow-lg shadow-blue-500/20 hover:scale-105 active:scale-95 transition-all outline-hidden cursor-pointer"
        >
          {chatOpen ? (
            <span className="text-lg font-bold">✕</span>
          ) : (
            <Sparkles className="w-6 h-6 animate-pulse" />
          )}
        </button>

        <AnimatePresence>
          {chatOpen && (
            <motion.div
              initial={{ opacity: 0, y: 50, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 30, scale: 0.95 }}
              transition={{ duration: 0.3, ease: [0.24, 0.25, 0.05, 1] }}
              className={cn(
                "absolute bottom-20 right-0 w-[420px] max-w-[calc(100vw-40px)] h-[550px] rounded-[32px] border shadow-2xl flex flex-col overflow-hidden transition-colors duration-300",
                darkMode ? "bg-[#1C1C1E] border-white/10 text-white" : "bg-white border-black/[0.05] text-black"
              )}
            >
              <div className="p-5 flex items-center justify-between border-b border-black/[0.05] dark:border-white/5 bg-gradient-to-r from-blue-600/10 to-transparent">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold">
                    AI
                  </div>
                  <div>
                    <h4 className="font-bold text-sm tracking-tight">Academic Advisor</h4>
                    <p className="text-[10px] text-[#86868B] flex items-center">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1 inline-block animate-ping"></span> Live Support
                    </p>
                  </div>
                </div>
                <button type="button" onClick={() => setChatOpen(false)} className="text-[#86868B] hover:text-black dark:hover:text-white transition-colors cursor-pointer">
                  ✕
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-4 font-normal">
                {chatHistory.length === 0 ? (
                  <div className="text-center py-8 space-y-4">
                    <p className="text-xs text-[#86868B] max-w-[240px] mx-auto">
                      Welcome to your UniERP Virtual Support Hub. How can your university counselor assist you today?
                    </p>
                    <div className="flex flex-col gap-2 max-w-[280px] mx-auto">
                      {[
                        "🎓 Suggest elective courses",
                        "💰 Tell me about student fee rules",
                        "📅 Explain timetable change rules",
                        "📊 Provide system statistics overview"
                      ].map((preset, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => handleSendPresetMessage(preset)}
                          className={cn(
                            "text-left px-3 py-2.5 rounded-xl border text-[11px] font-semibold transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer",
                            darkMode ? "bg-white/5 border-white/5 hover:bg-white/10 text-white" : "bg-[#F5F5F7] border-transparent hover:bg-black/[0.03] text-black"
                          )}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  chatHistory.map((h, i) => (
                    <div key={i} className={cn("flex", h.role === "user" ? "justify-end" : "justify-start")}>
                      <div className={cn(
                        "max-w-[85%] px-4 py-3 rounded-2xl text-xs leading-relaxed",
                        h.role === "user"
                          ? "bg-[#0071E3] text-white rounded-br-none"
                          : (darkMode ? "bg-white/5 text-white border border-white/10 rounded-bl-none" : "bg-[#F5F5F7] text-black rounded-bl-none")
                      )}>
                        {h.content}
                      </div>
                    </div>
                  ))
                )}
                {chatLoading && (
                  <div className="flex justify-start">
                    <div className={cn(
                      "px-4 py-3 rounded-2xl text-xs rounded-bl-none flex items-center space-x-1.5",
                      darkMode ? "bg-white/5 text-white/50" : "bg-[#F5F5F7] text-black/50"
                    )}>
                      <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" style={{ animationDelay: "0ms" }}></span>
                      <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" style={{ animationDelay: "150ms" }}></span>
                      <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" style={{ animationDelay: "300ms" }}></span>
                    </div>
                  </div>
                )}
              </div>

              <form onSubmit={handleSendChat} className="p-4 border-t border-black/[0.05] dark:border-white/5 bg-transparent flex items-center space-x-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  disabled={chatLoading}
                  placeholder="Type your question..."
                  className={cn(
                    "flex-1 px-4 py-2.5 rounded-xl text-xs font-normal transition-all outline-hidden border focus:ring-1 focus:ring-blue-500",
                    darkMode
                      ? "bg-black border-white/10 text-white focus:border-white/25 placeholder:text-white/20"
                      : "bg-[#F5F5F7] border-transparent text-black focus:border-[#0071E3] focus:bg-white placeholder:text-black/30"
                  )}
                />
                <button
                  type="submit"
                  disabled={chatLoading || !chatInput.trim()}
                  className="h-8 px-3 rounded-xl bg-[#0071E3] hover:bg-[#0071E3]/90 text-white text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                >
                  Send
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating Telemetry Activation Pill */}
        <button
          onClick={() => setShowUxTelemetry(true)}
          className="fixed bottom-6 right-6 z-40 flex items-center space-x-2 bg-gradient-to-r from-violet-600 to-[#0071E3] hover:from-violet-700 hover:to-[#007cd3] text-white px-4 py-2.5 rounded-full shadow-lg hover:shadow-indigo-500/20 hover:scale-[1.04] active:scale-[0.96] transition-all text-xs font-bold leading-none cursor-pointer border border-white/20 select-none animate-bounce"
        >
          <Activity size={12} className="animate-pulse" />
          <span>Live UX Telemetry Suite</span>
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
          </span>
        </button>

        {/* Telemetry Auditing Overlay Screen */}
        <UxTelemetrySuite
          isOpen={showUxTelemetry}
          onClose={() => setShowUxTelemetry(false)}
          telemetryCounts={telemetryCounts}
          uxFeedbackLogs={uxFeedbackLogs}
          onTriggerSimulation={triggerSimulationEvent}
          onAddDirectFeedback={(directFeed) => {
            const newFeed = {
              id: "direct-" + Date.now(),
              timestamp: "Just now",
              role: directFeed.role,
              userName: directFeed.userName,
              mood: directFeed.score >= 9 ? "Delighted" : directFeed.score >= 7 ? "Satisfied" : "Frustrated",
              description: directFeed.description,
              uxScore: directFeed.score,
              featureSelected: directFeed.feature
            };
            setUxFeedbackLogs(prev => {
              const updated = [newFeed, ...prev.slice(0, 19)];
              localStorage.setItem("uni-erp-ux-feedback-logs", JSON.stringify(updated));
              return updated;
            });
            setTelemetryCounts(prev => {
              const u = { ...prev, [directFeed.feature]: (prev[directFeed.feature] || 0) + 1 };
              localStorage.setItem("uni-erp-ux-telemetry2", JSON.stringify(u));
              return u;
            });
            showNotify(`Verified Tester Review on "${directFeed.feature}" committed. Score: ${directFeed.score}/10.`, "success");
          }}
          darkMode={darkMode}
        />
      </div>
    </div>
  );
}

function NavItem({ icon, label, active, onClick, className, darkMode }: any) {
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

function StatCard({ title, value, change, icon, darkMode, loading }: any) {
  if (loading) {
    return (
      <div className={cn(
        "bento-card transition-colors duration-500 animate-pulse flex flex-col justify-between h-44",
        darkMode ? "bg-[#1D1D1F] border-white/5 shadow-none" : "bg-white border-black/[0.03]"
      )}>
        <div>
          <div className={cn(
            "w-10 h-10 rounded-[12px] mb-5 transition-colors",
            darkMode ? "bg-white/10" : "bg-[#F5F5F7]"
          )} />
          <div className={cn(
            "h-3.5 w-16 rounded-md mb-2",
            darkMode ? "bg-white/10" : "bg-black/[0.05]"
          )} />
          <div className={cn(
            "h-7 w-24 rounded-md",
            darkMode ? "bg-white/20" : "bg-black/[0.1]"
          )} />
        </div>
        <div className={cn(
          "h-5 w-20 rounded-full mt-4",
          darkMode ? "bg-white/10" : "bg-black/[0.05]"
        )} />
      </div>
    );
  }

  return (
    <div className={cn(
      "bento-card transition-colors duration-500",
      darkMode ? "bg-[#1D1D1F] border-white/5 shadow-none" : "bg-white border-black/[0.03]"
    )}>
      <div className={cn(
        "w-10 h-10 rounded-[12px] flex items-center justify-center mb-5 transition-colors",
        darkMode ? "bg-white/5" : "bg-[#F5F5F7]"
      )}>{icon}</div>
      <p className="text-[#86868B] text-[13px] font-medium tracking-tight">{title}</p>
      <h4 className={cn(
        "text-3xl font-bold tracking-tight mt-1 transition-colors",
        darkMode ? "text-white" : "text-black"
      )}>{value}</h4>
      <p className={cn(
        "text-[11px] text-[#86868B] mt-2 font-medium w-fit px-2 py-0.5 rounded-full transition-colors",
        darkMode ? "bg-white/5" : "bg-[#F5F5F7]"
      )}>{change}</p>
    </div>
  );
}

function DashboardSkeleton({ darkMode, userRole }: { darkMode: boolean; userRole: string }) {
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

function StudentRowSkeleton({ darkMode, isEven }: any) {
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

function StudentRow({ dbId, isExpanded, onToggleExpand, name, id, email, phone, enrollmentDate, status, gpa, tempPassword, isAdmin, onDownload, onEnroll, isEven, darkMode }: any) {
  const [copied, setCopied] = useState(false);
  const [financeInfo, setFinanceInfo] = useState<any | null>(null);
  const [loadingFinance, setLoadingFinance] = useState(false);
  /**
   * Intentional synchronization effect.
   * Finance details are lazily loaded when the row becomes
   * expanded. `isExpanded` is controlled externally via props,
   * so this component reacts to prop changes rather than owning
   * the expansion event itself.
   */
  useEffect(() => {
    if (!isExpanded || !dbId) return;

    api.get(`/students/${dbId}/finance`)
      .then(res => {
        setFinanceInfo(res.data);
      })
      .catch(err => {
        console.error("Error fetching student finance details:", err);
      });
  }, [isExpanded, dbId]);

  const handleCopy = () => {
    if (tempPassword) {
      navigator.clipboard.writeText(tempPassword);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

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
            {tempPassword ? (
              <div className="flex items-center space-x-2">
                <span className={cn(
                  "font-mono font-medium px-2 py-1 rounded transition-colors",
                  darkMode ? "bg-white/5 text-white/90" : "bg-black/[0.03] text-black/90"
                )}>
                  {tempPassword}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="text-[#0071E3] hover:underline hover:text-blue-700 text-[10px] font-semibold flex items-center"
                  title="Copy Password"
                >
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>
            ) : (
              <span className="text-[#86868B] italic text-xs">No password</span>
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

      {isExpanded && (
        <tr>
          <td colSpan={isAdmin ? 10 : 9} className={cn(
            "p-0 transition-colors border-b border-black/[0.05] dark:border-white/5",
            darkMode ? "bg-white/[0.01]" : "bg-[#F5F5F7]/30"
          )}>
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              className="overflow-hidden"
            >
              <div className="px-8 py-6 space-y-6">
                {loadingFinance ? (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-pulse">
                    {/* Fake Summary pulsing card */}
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
                    {/* Fake Fee components pulsing card */}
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
                    {/* Fake recent transaction pulsing card */}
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
                    {/* Financial Summary Card */}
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

                    {/* Fee Components / Fee Structure Card */}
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

                    {/* Transaction History Card */}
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
    </>
  );
}

function ScheduleItem({ title, time, room, status, darkMode }: any) {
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
