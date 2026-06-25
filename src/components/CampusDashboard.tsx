import React, { useState, useEffect } from "react";
import {
  Building,
  Users,
  BookOpen,
  ArrowLeftRight,
  Settings,
  Plus,
  GraduationCap,
  CreditCard,
  ShieldCheck,
  Activity,
  AlertCircle,
  Archive,
  Check,
  Grid
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface Campus {
  id: number;
  name: string;
  code: string;
  status: string;
  mergedIntoId: number | null;
}

interface CampusSettings {
  campusId: number;
  gradingScheme: string;
  attendanceThreshold: number;
}

interface CampusAnalytics {
  campusId: number;
  name: string;
  code: string;
  status: string;
  mergedIntoId: number | null;
  studentsCount: number;
  facultyCount: number;
  coursesCount: number;
  totalRevenue: number;
  avgGpa: number;
  settings: CampusSettings;
}

interface CampusDashboardProps {
  user: {
    id: number;
    email: string;
    role: "admin" | "faculty" | "student";
    campusId?: number | null;
  };
  darkMode: boolean;
  showNotify: (msg: string, type: "success" | "error" | "info" | "warn") => void;
  trackUxClick: (action: string) => void;
}

export default function CampusDashboard({ user, darkMode, showNotify, trackUxClick }: CampusDashboardProps) {
  const [campuses, setCampuses] = useState<Campus[]>([]);
  const [analytics, setAnalytics] = useState<CampusAnalytics[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSuper, setIsSuper] = useState(false);

  // New Campus Form
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newCampusName, setNewCampusName] = useState("");
  const [newCampusCode, setNewCampusCode] = useState("");
  const [newGradingScheme, setNewGradingScheme] = useState("standard");
  const [newThreshold, setNewThreshold] = useState(75);

  // Transfer Forms
  const [activeSubTab, setActiveSubTab] = useState<"overview" | "transfers" | "settings">("overview");

  // Student Transfer State
  const [studentId, setStudentId] = useState("");
  const [selectedStudentTargetCampus, setSelectedStudentTargetCampus] = useState("");
  const [studentTransferReason, setStudentTransferReason] = useState("");
  const [transferringStudent, setTransferringStudent] = useState(false);

  // Faculty Transfer State
  const [facultyId, setFacultyId] = useState("");
  const [selectedFacultyTargetCampus, setSelectedFacultyTargetCampus] = useState("");
  const [facultyTransferReason, setFacultyTransferReason] = useState("");
  const [transferringFaculty, setTransferringFaculty] = useState(false);

  // Campus Settings editing state
  const [selectedSettingCampus, setSelectedSettingCampus] = useState<number | null>(null);
  const [editingGradingScheme, setEditingGradingScheme] = useState("standard");
  const [editingThreshold, setEditingThreshold] = useState(75);
  const [updatingSettings, setUpdatingSettings] = useState(false);

  // Manage Campus State (Edit status/merge)
  const [selectedEditCampus, setSelectedEditCampus] = useState<Campus | null>(null);
  const [editCampusName, setEditCampusName] = useState("");
  const [editCampusStatus, setEditCampusStatus] = useState("active");
  const [editMergedInto, setEditMergedInto] = useState("");
  const [savingEditCampus, setSavingEditCampus] = useState(false);

  const token = localStorage.getItem("token") || "";

  const fetchCampusDetails = async () => {
    setLoading(true);
    try {
      // Fetch analytics (enforces isolation internally on server side!)
      const res = await fetch("/api/analytics/campuses", {
        headers: { "Authorization": `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setAnalytics(data.analytics);
        setIsSuper(data.isSuper);

        // Auto-select settings campus if not super
        if (!data.isSuper && data.analytics.length > 0) {
          const homeCap = data.analytics[0];
          setSelectedSettingCampus(homeCap.campusId);
          setEditingGradingScheme(homeCap.settings.gradingScheme);
          setEditingThreshold(homeCap.settings.attendanceThreshold);
        }
      }

      // Fetch campuses list
      const capRes = await fetch("/api/campuses", {
        headers: { "Authorization": `Bearer ${token}` }
      });
      const capData = await capRes.json();
      if (capData.success) {
        setCampuses(capData.list);
      }
    } catch (err: any) {
      console.error(err);
      showNotify("Failed to fetch campus configurations.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampusDetails();
  }, []);

  const handleCreateCampus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCampusName.trim() || !newCampusCode.trim()) {
      showNotify("Please fill in all required campus parameters.", "error");
      return;
    }

    trackUxClick("Campus: Submit Create Campus Form");
    try {
      const res = await fetch("/api/campuses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          name: newCampusName,
          code: newCampusCode,
          gradingScheme: newGradingScheme,
          attendanceThreshold: newThreshold
        })
      });

      const data = await res.json();
      if (data.success) {
        showNotify(`Campus '${newCampusName}' created successfully!`, "success");
        setShowCreateModal(false);
        setNewCampusName("");
        setNewCampusCode("");
        fetchCampusDetails();
      } else {
        showNotify(data.message || "Failed to create campus.", "error");
      }
    } catch (err: any) {
      showNotify("Error creating campus.", "error");
    }
  };

  const handleUpdateCampus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEditCampus) return;

    setSavingEditCampus(true);
    try {
      const res = await fetch(`/api/campuses/${selectedEditCampus.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          name: editCampusName,
          status: editCampusStatus,
          mergedIntoId: editMergedInto ? Number(editMergedInto) : null
        })
      });

      const data = await res.json();
      if (data.success) {
        showNotify("Campus configuration updated successfully.", "success");
        setSelectedEditCampus(null);
        fetchCampusDetails();
      } else {
        showNotify(data.message || "Failed to update campus parameters.", "error");
      }
    } catch (err) {
      showNotify("Error updating campus parameters.", "error");
    } finally {
      setSavingEditCampus(false);
    }
  };

  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSettingCampus === null) return;

    setUpdatingSettings(true);
    trackUxClick("Campus: Update Settings Form");
    try {
      const res = await fetch(`/api/campuses/${selectedSettingCampus}/settings`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          gradingScheme: editingGradingScheme,
          attendanceThreshold: editingThreshold
        })
      });

      const data = await res.json();
      if (data.success) {
        showNotify("Campus settings updated successfully! Defaulter triggers adjusted.", "success");
        fetchCampusDetails();
      } else {
        showNotify(data.message || "Failed to apply campus rules.", "error");
      }
    } catch (err) {
      showNotify("Error applying campus settings.", "error");
    } finally {
      setUpdatingSettings(false);
    }
  };

  const handleStudentTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId || !selectedStudentTargetCampus) {
      showNotify("Student ID and target campus are required.", "error");
      return;
    }

    setTransferringStudent(true);
    trackUxClick("Campus: Run Student Transfer Engine");
    try {
      const res = await fetch("/api/transfers/student", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          studentId: Number(studentId),
          targetCampusId: Number(selectedStudentTargetCampus),
          transferReason: studentTransferReason
        })
      });

      const data = await res.json();
      if (data.success) {
        showNotify(data.message, "success");
        setStudentId("");
        setSelectedStudentTargetCampus("");
        setStudentTransferReason("");
        fetchCampusDetails();
      } else {
        showNotify(data.message || "Transfer reassignment failed.", "error");
      }
    } catch (err) {
      showNotify("Error processing student transfer.", "error");
    } finally {
      setTransferringStudent(false);
    }
  };

  const handleFacultyTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!facultyId || !selectedFacultyTargetCampus) {
      showNotify("Faculty User ID and target campus are required.", "error");
      return;
    }

    setTransferringFaculty(true);
    trackUxClick("Campus: Run Faculty Transfer Engine");
    try {
      const res = await fetch("/api/transfers/faculty", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          facultyId: Number(facultyId),
          targetCampusId: Number(selectedFacultyTargetCampus),
          transferReason: facultyTransferReason
        })
      });

      const data = await res.json();
      if (data.success) {
        showNotify(data.message, "success");
        setFacultyId("");
        setSelectedFacultyTargetCampus("");
        setFacultyTransferReason("");
        fetchCampusDetails();
      } else {
        showNotify(data.message || "Transfer reassignment failed.", "error");
      }
    } catch (err) {
      showNotify("Error processing faculty transfer.", "error");
    } finally {
      setTransferringFaculty(false);
    }
  };

  const handleArchiveCampus = async (id: number) => {
    if (!window.confirm("Are you absolutely sure you want to archive this campus? This will lock records and prevent new registrations.")) return;

    trackUxClick("Campus: Archive Action");
    try {
      const res = await fetch(`/api/campuses/${id}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        showNotify(`Campus is now archived securely.`, "success");
        fetchCampusDetails();
      } else {
        showNotify(data.message, "error");
      }
    } catch (err) {
      showNotify("Error archiving campus.", "error");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black dark:border-white"></div>
        <p className="mt-4 text-xs font-mono text-[#86868B] uppercase tracking-widest">
          Synchronizing campus nodes...
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto space-y-8" id="campus-dashboard-module">

      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b pb-6 border-gray-200 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-[#F5F5F7] dark:bg-zinc-800 rounded-lg text-black dark:text-white">
              <Building className="w-5 h-5" />
            </span>
            <span className="text-xs font-mono font-bold tracking-wider text-green-500 uppercase">
              {isSuper ? "Multi-Campus Federation" : `Isolated Node: Campus ID ${user.campusId || 1}`}
            </span>
          </div>
          <h1 className="text-3xl font-sans font-semibold tracking-tight text-gray-900 dark:text-white mt-2">
            Multi-Campus Infrastructure
          </h1>
          <p className="text-sm text-[#86868B] mt-1">
            {isSuper
              ? "Super Admin Console: Central management of campuses, network settings, and smart transfer engines."
              : "Campus Administrator: Complete settings isolation, attendance boundaries, local rosters and finances."
            }
          </p>
        </div>

        {isSuper && (
          <button
            type="button"
            onClick={() => { trackUxClick("Campus: Click Create New Campus Modal"); setShowCreateModal(true); }}
            className="mt-4 md:mt-0 px-4 py-2 bg-black hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" /> Create Campus Node
          </button>
        )}
      </div>

      {/* Sub tabs hierarchy */}
      <div className="flex items-center gap-2 border-b border-gray-100 dark:border-zinc-900 pb-2">
        <button
          type="button"
          onClick={() => setActiveSubTab("overview")}
          className={`px-4 py-2 text-xs font-medium rounded-lg transition-all ${activeSubTab === "overview"
            ? "bg-gray-100 dark:bg-zinc-800 text-black dark:text-white font-bold"
            : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
            }`}
        >
          Campuses Network Nodes
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveSubTab("settings");
            // Setup pre-fills
            if (analytics.length > 0) {
              const currentCap = selectedSettingCampus ? analytics.find(a => a.campusId === selectedSettingCampus) : analytics[0];
              if (currentCap) {
                setSelectedSettingCampus(currentCap.campusId);
                setEditingGradingScheme(currentCap.settings.gradingScheme);
                setEditingThreshold(currentCap.settings.attendanceThreshold);
              }
            }
          }}
          className={`px-4 py-2 text-xs font-medium rounded-lg transition-all ${activeSubTab === "settings"
            ? "bg-gray-100 dark:bg-zinc-800 text-black dark:text-white font-bold"
            : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
            }`}
        >
          Campus Rules & Policy Boundaries
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab("transfers")}
          className={`px-4 py-2 text-xs font-medium rounded-lg transition-all ${activeSubTab === "transfers"
            ? "bg-gray-100 dark:bg-zinc-800 text-black dark:text-white font-bold"
            : "text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
            }`}
        >
          Transfer & Reassignment Engine
        </button>
      </div>

      {/* Sub tab contents */}
      <AnimatePresence mode="wait">
        {activeSubTab === "overview" && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* Total summary counters header */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 bg-[#F5F5F7] dark:bg-zinc-900 rounded-xl">
                <span className="text-xs font-mono text-[#86868B] uppercase">Registered Nodes</span>
                <p className="text-2xl font-sans font-bold text-gray-900 dark:text-white mt-1">
                  {campuses.length}
                </p>
                <span className="text-[10px] font-mono text-green-500">Live & Federated</span>
              </div>
              <div className="p-4 bg-[#F5F5F7] dark:bg-zinc-900 rounded-xl">
                <span className="text-xs font-mono text-[#86868B] uppercase">Total Federated Students</span>
                <p className="text-2xl font-sans font-bold text-gray-900 dark:text-white mt-1">
                  {analytics.reduce((sum, item) => sum + item.studentsCount, 0)}
                </p>
                <span className="text-[10px] font-mono text-gray-400">Isolated per campus</span>
              </div>
              <div className="p-4 bg-[#F5F5F7] dark:bg-zinc-900 rounded-xl">
                <span className="text-xs font-mono text-[#86868B] uppercase">Total Active Faculty</span>
                <p className="text-2xl font-sans font-bold text-gray-900 dark:text-white mt-1">
                  {analytics.reduce((sum, item) => sum + item.facultyCount, 0)}
                </p>
                <span className="text-[10px] font-mono text-gray-400">Isolated per campus</span>
              </div>
              <div className="p-4 bg-[#F5F5F7] dark:bg-zinc-900 rounded-xl">
                <span className="text-xs font-mono text-[#86868B] uppercase">Combined Revenue (USD)</span>
                <p className="text-2xl font-sans font-bold text-gray-900 dark:text-white mt-1">
                  ${analytics.reduce((sum, item) => sum + item.totalRevenue, 0).toLocaleString()}
                </p>
                <span className="text-[10px] font-mono text-green-500">Secure transactions</span>
              </div>
            </div>

            {/* Campus individual list */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {analytics.map((node) => (
                <div
                  key={node.campusId}
                  className="p-6 border border-gray-100 dark:border-zinc-800 rounded-2xl bg-white dark:bg-zinc-950 flex flex-col justify-between hover:shadow-md transition-all space-y-4"
                >
                  <div>
                    {/* Title block */}
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-sans font-semibold text-gray-900 dark:text-white">
                            {node.name}
                          </h3>
                          <span className="px-2 py-0.5 bg-gray-100 dark:bg-zinc-800 rounded text-[10px] font-mono font-bold tracking-tight">
                            {node.code}
                          </span>
                        </div>
                        <p className="text-xs font-mono text-[#86868B] mt-1 uppercase">
                          Node ID: {node.campusId} | Status: <span className={`${node.status === "active" ? "text-green-500" : "text-amber-500"} font-bold`}>{node.status}</span>
                        </p>
                      </div>

                      {isSuper && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedEditCampus({
                                id: node.campusId,
                                name: node.name,
                                code: node.code,
                                status: node.status,
                                mergedIntoId: node.mergedIntoId
                              });
                              setEditCampusName(node.name);
                              setEditCampusStatus(node.status);
                              setEditMergedInto(node.mergedIntoId ? String(node.mergedIntoId) : "");
                            }}
                            className="p-1 px-2.5 bg-[#F5F5F7] dark:bg-zinc-900 text-black dark:text-white hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded text-[10px] font-semibold transition-all"
                          >
                            Settings/Merge
                          </button>
                          {node.status !== "archived" && (
                            <button
                              type="button"
                              onClick={() => handleArchiveCampus(node.campusId)}
                              className="p-1 bg-red-50 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-950/40 text-red-600 rounded"
                              title="Archive Campus Node"
                            >
                              <Archive className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Quick stats grid */}
                    <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-gray-100 dark:border-zinc-900">
                      <div>
                        <span className="text-[10px] font-mono text-[#86868B] uppercase tracking-wider block">Students</span>
                        <div className="flex items-center gap-1 mt-1 text-gray-900 dark:text-white">
                          <Users className="w-3.5 h-3.5 text-blue-500" />
                          <span className="text-sm font-semibold">{node.studentsCount}</span>
                        </div>
                      </div>
                      <div>
                        <span className="text-[10px] font-mono text-[#86868B] uppercase tracking-wider block">Faculty</span>
                        <div className="flex items-center gap-1 mt-1 text-gray-900 dark:text-white">
                          <Users className="w-3.5 h-3.5 text-purple-500" />
                          <span className="text-sm font-semibold">{node.facultyCount}</span>
                        </div>
                      </div>
                      <div>
                        <span className="text-[10px] font-mono text-[#86868B] uppercase tracking-wider block">Courses</span>
                        <div className="flex items-center gap-1 mt-1 text-gray-900 dark:text-white">
                          <BookOpen className="w-3.5 h-3.5 text-green-500" />
                          <span className="text-sm font-semibold">{node.coursesCount}</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-gray-50 dark:border-zinc-900/60">
                      <div>
                        <span className="text-[10px] font-mono text-[#86868B] uppercase tracking-wider block">Avg CGPA</span>
                        <div className="flex items-center gap-1 mt-1 text-gray-900 dark:text-white">
                          <GraduationCap className="w-3.5 h-3.5 text-yellow-500" />
                          <span className="text-sm font-semibold">{node.avgGpa || "0.00"}</span>
                        </div>
                      </div>
                      <div>
                        <span className="text-[10px] font-mono text-[#86868B] uppercase tracking-wider block">Revenue</span>
                        <div className="flex items-center gap-1 mt-1 text-[#1D1D1F] dark:text-white">
                          <CreditCard className="w-3.5 h-3.5 text-green-500" />
                          <span className="text-xs font-semibold font-mono">${node.totalRevenue.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Rules status footer */}
                  <div className="p-3 bg-gray-50 dark:bg-zinc-900/40 rounded-xl flex items-center justify-between text-[11px] font-mono">
                    <span className="text-gray-500">Grading Scheme: <b className="text-gray-850 dark:text-gray-300 font-bold uppercase">{node.settings.gradingScheme}</b></span>
                    <span className="text-gray-500">Attendance trigger: <b className="text-gray-850 dark:text-gray-300 font-bold">{node.settings.attendanceThreshold}%</b></span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {activeSubTab === "settings" && (
          <motion.div
            key="settings"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
          >
            {/* Campus Selector column (visible for Super admin) */}
            <div className="md:col-span-1 p-5 border border-gray-100 dark:border-zinc-800 rounded-2xl bg-white dark:bg-zinc-950 space-y-4">
              <h3 className="text-xs font-mono font-bold text-[#86868B] uppercase tracking-wider">
                Select Active Node
              </h3>
              <div className="space-y-2">
                {analytics.map((node) => (
                  <button
                    key={node.campusId}
                    type="button"
                    disabled={!isSuper}
                    onClick={() => {
                      setSelectedSettingCampus(node.campusId);
                      setEditingGradingScheme(node.settings.gradingScheme);
                      setEditingThreshold(node.settings.attendanceThreshold);
                    }}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all text-xs flex items-center justify-between cursor-pointer ${selectedSettingCampus === node.campusId
                      ? "border-black dark:border-white bg-[#F5F5F7] dark:bg-zinc-900 font-semibold"
                      : "border-gray-100 dark:border-zinc-800 hover:bg-gray-50 dark:hover:bg-zinc-900/50"
                      }`}
                  >
                    <div>
                      <p className="font-sans font-medium text-gray-900 dark:text-white">{node.name}</p>
                      <span className="font-mono text-[10px] text-[#86868B]">ID: {node.campusId} | {node.code}</span>
                    </div>
                    {selectedSettingCampus === node.campusId && (
                      <Check className="w-4 h-4 text-green-500" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Editing settings fields panel */}
            <form onSubmit={handleUpdateSettings} className="md:col-span-2 p-6 border border-gray-100 dark:border-zinc-800 rounded-2xl bg-white dark:bg-zinc-950 space-y-6">
              <h3 className="text-base font-sans font-semibold text-gray-900 dark:text-white">
                Configure Attendance & Grading Scheme Rules for Campus ID {selectedSettingCampus || 1}
              </h3>

              <div className="space-y-4 pt-2">
                <div>
                  <label className="block text-xs font-mono font-bold text-gray-700 dark:text-zinc-300 uppercase tracking-wider mb-2">
                    Grading & SGPA Scheme
                  </label>
                  <select
                    value={editingGradingScheme}
                    onChange={(e) => setEditingGradingScheme(e.target.value)}
                    className="w-full text-xs font-mono bg-[#F5F5F7] dark:bg-zinc-900 border-none p-3.5 rounded-xl text-black dark:text-white focus:outline-none"
                  >
                    <option value="standard">Standard: Standard grading & GPA (4.0 Scale)</option>
                    <option value="relative">Relative: Grading calculated with respect to campus mean (Dynamic)</option>
                    <option value="gpa-based">GPA-Based: Grade thresholds mapped directly to scale limits</option>
                  </select>
                  <p className="text-[11px] text-[#86868B] mt-1.5 leading-relaxed">
                    Grading scheme handles SGPA and CGPA aggregation parameters dynamically. Standard forces static boundaries, whereas Relative adjusts to local campus coursework averages.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-gray-700 dark:text-zinc-300 uppercase tracking-wider mb-2">
                    Attendance Defaulter Warning Threshold (%)
                  </label>
                  <div className="flex items-center gap-4">
                    <input
                      type="range"
                      min="50"
                      max="100"
                      step="1"
                      value={editingThreshold}
                      onChange={(e) => setEditingThreshold(Number(e.target.value))}
                      className="flex-1 accent-black dark:accent-white"
                    />
                    <span className="p-2.5 px-4 bg-zinc-100 dark:bg-zinc-900 rounded-lg text-xs font-mono font-bold">
                      {editingThreshold}%
                    </span>
                  </div>
                  <p className="text-[11px] text-[#86868B] mt-1.5">
                    Defaulter threshold determines warnings and restricts student exam scheduling triggers across the courses database.
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 dark:border-zinc-900 flex justify-end">
                <button
                  type="submit"
                  disabled={updatingSettings || selectedSettingCampus === null}
                  className="px-5 py-2.5 bg-black hover:bg-zinc-805 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm"
                >
                  {updatingSettings ? "Executing update..." : "Apply Campus Rules"}
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {activeSubTab === "transfers" && (
          <motion.div
            key="transfers"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-8"
          >
            {/* Student Transfer Panel */}
            <form onSubmit={handleStudentTransfer} className="p-6 border border-gray-100 dark:border-zinc-800 rounded-2xl bg-white dark:bg-zinc-950 space-y-5">
              <div className="flex items-center gap-2">
                <span className="p-1 px-2 bg-blue-50 dark:bg-blue-950/20 text-blue-500 rounded text-[10px] font-mono font-bold uppercase">
                  Students Engine
                </span>
                <h3 className="text-md font-sans font-semibold text-gray-900 dark:text-white">
                  Student Campus Reassigner
                </h3>
              </div>
              <p className="text-xs text-[#86868B]">
                Moves a student`s academic node and authentication profile securely. Historical courses and GPAs are retained under cross-campus integrity regulations.
              </p>

              <div className="space-y-4 pt-2">
                <div>
                  <label className="block text-[11px] font-mono font-bold text-gray-700 dark:text-zinc-300 uppercase mb-1">
                    Student ID
                  </label>
                  <input
                    type="number"
                    required
                    placeholder="Enter Student Database Record ID"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    className="w-full text-xs font-mono bg-[#F5F5F7] dark:bg-zinc-900 border-none p-3.5 rounded-xl text-black dark:text-white focus:outline-none placeholder-gray-400"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-gray-700 dark:text-zinc-300 uppercase mb-1">
                    Target Campus Destination
                  </label>
                  <select
                    required
                    value={selectedStudentTargetCampus}
                    onChange={(e) => setSelectedStudentTargetCampus(e.target.value)}
                    className="w-full text-xs font-mono bg-[#F5F5F7] dark:bg-zinc-900 border-none p-3.5 rounded-xl text-black dark:text-white focus:outline-none"
                  >
                    <option value="">-- Choose Target Campus Node --</option>
                    {campuses.filter(c => c.status !== "closed").map((cap) => (
                      <option key={cap.id} value={cap.id}>{cap.name} ({cap.code})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-gray-700 dark:text-zinc-300 uppercase mb-1">
                    Transfer Statement & Reason
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Provide justification statement..."
                    value={studentTransferReason}
                    onChange={(e) => setStudentTransferReason(e.target.value)}
                    className="w-full text-xs font-mono bg-[#F5F5F7] dark:bg-zinc-900 border-none p-3.5 rounded-xl text-black dark:text-white focus:outline-none placeholder-gray-400 resize-none"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={transferringStudent}
                  className="w-full md:w-auto px-5 py-2.5 bg-black hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-sm"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                  {transferringStudent ? "Executing reassignment..." : "Reassign Student Node"}
                </button>
              </div>
            </form>

            {/* Faculty Transfer Panel */}
            <form onSubmit={handleFacultyTransfer} className="p-6 border border-gray-100 dark:border-zinc-800 rounded-2xl bg-white dark:bg-zinc-950 space-y-5">
              <div className="flex items-center gap-2">
                <span className="p-1 px-2 bg-purple-50 dark:bg-purple-950/20 text-purple-500 rounded text-[10px] font-mono font-bold uppercase">
                  Super Admin Only
                </span>
                <h3 className="text-md font-sans font-semibold text-gray-900 dark:text-white">
                  Faculty Campus Reassigner
                </h3>
              </div>
              <p className="text-xs text-[#86868B]">
                Transfers a faculty member`s node affiliation. Updates courses directories, revokes previous isolated administration access, and generates reassignment notices automatically.
              </p>

              <div className="space-y-4 pt-2">
                <div>
                  <label className="block text-[11px] font-mono font-bold text-gray-700 dark:text-zinc-300 uppercase mb-1">
                    Faculty User ID
                  </label>
                  <input
                    type="number"
                    required
                    placeholder="Enter Faculty User Account ID"
                    value={facultyId}
                    disabled={!isSuper}
                    onChange={(e) => setFacultyId(e.target.value)}
                    className="w-full text-xs font-mono bg-[#F5F5F7] dark:bg-zinc-900 border-none p-3.5 rounded-xl text-black dark:text-white focus:outline-none placeholder-gray-400 disabled:opacity-50"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-gray-700 dark:text-zinc-300 uppercase mb-1">
                    Target Campus Destination
                  </label>
                  <select
                    required
                    value={selectedFacultyTargetCampus}
                    disabled={!isSuper}
                    onChange={(e) => setSelectedFacultyTargetCampus(e.target.value)}
                    className="w-full text-xs font-mono bg-[#F5F5F7] dark:bg-zinc-900 border-none p-3.5 rounded-xl text-black dark:text-white focus:outline-none disabled:opacity-50"
                  >
                    <option value="">-- Choose Target Campus Node --</option>
                    {campuses.filter(c => c.status !== "closed").map((cap) => (
                      <option key={cap.id} value={cap.id}>{cap.name} ({cap.code})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-gray-700 dark:text-zinc-300 uppercase mb-1">
                    Transfer Statement & Reason
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Provide justification statement..."
                    value={facultyTransferReason}
                    disabled={!isSuper}
                    onChange={(e) => setFacultyTransferReason(e.target.value)}
                    className="w-full text-xs font-mono bg-[#F5F5F7] dark:bg-zinc-900 border-none p-3.5 rounded-xl text-black dark:text-white focus:outline-none placeholder-gray-400 resize-none disabled:opacity-50"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={transferringFaculty || !isSuper}
                  className="w-full md:w-auto px-5 py-2.5 bg-black hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-sm disabled:opacity-50"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                  {!isSuper ? "Super Admin Reassignment Only" : transferringFaculty ? "Executing reassignment..." : "Reassign Faculty Node"}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- Edit campus and merges modal --- */}
      {selectedEditCampus && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-md p-6 bg-white dark:bg-zinc-900 rounded-2xl shadow-xl border border-gray-100 dark:border-zinc-800 space-y-4 text-black dark:text-white"
          >
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="text-base font-sans font-bold flex items-center gap-2">
                <Settings className="w-4 h-4 text-green-500" /> Configure Node: {selectedEditCampus.code}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedEditCampus(null)}
                className="text-gray-400 hover:text-black dark:hover:text-white text-sm font-bold font-mono"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateCampus} className="space-y-4">
              <div>
                <label className="block text-[11px] font-mono font-bold uppercase text-gray-500 mb-1">Campus Name</label>
                <input
                  type="text"
                  required
                  value={editCampusName}
                  onChange={(e) => setEditCampusName(e.target.value)}
                  className="w-full text-xs font-mono bg-gray-50 dark:bg-zinc-950 p-3 rounded-lg border-none text-black dark:text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold uppercase text-gray-500 mb-1">Status</label>
                <select
                  value={editCampusStatus}
                  onChange={(e) => setEditCampusStatus(e.target.value)}
                  className="w-full text-xs font-mono bg-gray-50 dark:bg-zinc-950 p-3 rounded-lg border-none text-black dark:text-white focus:outline-none"
                >
                  <option value="active">Active (Full operations & enrollments)</option>
                  <option value="suspended">Suspended (Restricts logins & grade submissions)</option>
                  <option value="closed">Closed (Permanently retired)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold uppercase text-gray-500 mb-1">Mergers (Optional Target Campus)</label>
                <select
                  value={editMergedInto}
                  onChange={(e) => setEditMergedInto(e.target.value)}
                  className="w-full text-xs font-mono bg-gray-50 dark:bg-zinc-950 p-3 rounded-lg border-none text-black dark:text-white focus:outline-none"
                >
                  <option value="">-- No Active Merger --</option>
                  {campuses.filter(c => c.id !== selectedEditCampus.id).map(cap => (
                    <option key={cap.id} value={cap.id}>{cap.name} ({cap.code})</option>
                  ))}
                </select>
                <p className="text-[10px] text-zinc-500 mt-1">
                  Specify if this campus closed or merged, giving a destination where credentials verification references will match.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedEditCampus(null)}
                  className="px-4 py-2 border rounded-xl text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEditCampus}
                  className="px-4 py-2 bg-black dark:bg-white text-white dark:text-black rounded-xl text-xs font-semibold cursor-pointer"
                >
                  {savingEditCampus ? "Saving configuration..." : "Save Configuration"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* --- Create Campus Modal --- */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-md p-6 bg-white dark:bg-zinc-900 rounded-2xl shadow-xl border border-gray-100 dark:border-zinc-800 space-y-4 text-black dark:text-white"
          >
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="text-base font-sans font-bold flex items-center gap-2">
                <Plus className="w-5 h-5 text-green-500" /> Create Campus Node
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-gray-400 hover:text-black dark:hover:text-white text-sm font-bold font-mono"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateCampus} className="space-y-4">
              <div>
                <label className="block text-[11px] font-mono font-bold uppercase text-gray-500 mb-1">Campus Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. London Campus"
                  value={newCampusName}
                  onChange={(e) => setNewCampusName(e.target.value)}
                  className="w-full text-xs font-mono bg-gray-50 dark:bg-zinc-950 p-3 rounded-lg border-none text-black dark:text-white focus:outline-none placeholder-gray-400"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold uppercase text-gray-500 mb-1">Unique Code Prefix</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. LND / MIL"
                  value={newCampusCode}
                  onChange={(e) => setNewCampusCode(e.target.value)}
                  className="w-full text-xs font-mono bg-gray-50 dark:bg-zinc-950 p-3 rounded-lg border-none text-black dark:text-white focus:outline-none placeholder-gray-400"
                />
              </div>

              <div className="p-3 bg-gray-50 dark:bg-zinc-900/60 rounded-xl space-y-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#86868B]">Initial Boundaries Setup</span>

                <div>
                  <label className="block text-[10px] font-mono font-semibold text-gray-550 mb-1">Grading Scheme</label>
                  <select
                    value={newGradingScheme}
                    onChange={(e) => setNewGradingScheme(e.target.value)}
                    className="w-full text-xs font-mono bg-white dark:bg-zinc-900 border-none p-2 rounded"
                  >
                    <option value="standard">Standard: static boundaries (4.0 Scale)</option>
                    <option value="relative">Relative (Dynamic calculation)</option>
                    <option value="gpa-based">GPA-Based Thresholds</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono font-semibold text-gray-550 mb-1">Attendance Threshold (%)</label>
                  <input
                    type="number"
                    min="50"
                    max="100"
                    required
                    value={newThreshold}
                    onChange={(e) => setNewThreshold(Number(e.target.value))}
                    className="w-full text-xs font-mono bg-white dark:bg-zinc-900 border-none p-2 rounded"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-gray-100 dark:border-zinc-900">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border rounded-xl text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-black dark:bg-white text-white dark:text-black rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Create Node
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

    </div>
  );
}
