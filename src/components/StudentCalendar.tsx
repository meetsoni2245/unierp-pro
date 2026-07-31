import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  BookOpen,
  AlertCircle,
  CheckCircle2,
  Filter,
  Layers,
  Sparkles,
  Info,
  Bell,
  Check,
  Plus
} from "lucide-react";
import { cn } from "../lib/utils.ts";
import { useToast } from "../context/ToastContext.tsx";

interface EventItem {
  id: string;
  title: string;
  courseCode: string;
  courseName: string;
  instructor: string;
  type: "lecture" | "assignment" | "lab" | "exam";
  time?: string; // Time of day e.g., "09:00 - 10:30"
  room?: string;
  dateTime: Date; // Specific exact date
  description: string;
  status?: "active" | "completed" | "urgent";
}

interface StudentCalendarProps {
  darkMode: boolean;
  coursesData?: any[];
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const EMPTY_COURSES_DATA: any[] = [];

export function StudentCalendar({ darkMode, coursesData = EMPTY_COURSES_DATA }: StudentCalendarProps) {
  const toast = useToast();

  // Current active date context: we center around June 4, 2026 (based on meta-context local time)
  const [currentDate, setCurrentDate] = useState<Date>(new Date(2026, 5, 4)); // June is index 5
  const [selectedDate, setSelectedDate] = useState<Date>(new Date(2026, 5, 4));
  const [activeTab, setActiveTab] = useState<"month" | "week">("month");
  const [filterType, setFilterType] = useState<"all" | "lecture" | "assignment" | "lab">("all");
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  // High fidelity pre-populated events across June 2026
  const [events, setEvents] = useState<EventItem[]>([
    {
      id: "ev-1",
      title: "Turing Machines & Decidability Lecture",
      courseCode: "CS-401",
      courseName: "Computational Theory",
      instructor: "Prof. Alan Sipser",
      type: "lecture",
      time: "09:00 - 10:30",
      room: "Lecture Hall 2",
      dateTime: new Date(2026, 5, 4), // June 4
      description: "Comprehensive study of Turing Machine architectures, halting problem proofs, and undecidability concepts.",
      status: "active"
    },
    {
      id: "ev-2",
      title: "UX Wireframing & Prototyping Lab",
      courseCode: "DS-310",
      courseName: "UX Design Principles",
      instructor: "Dr. Sarah Norman",
      type: "lab",
      time: "11:00 - 12:30",
      room: "Design Lab B",
      dateTime: new Date(2026, 5, 4), // June 4
      description: "Interactive laboratory session practicing low and high fidelity interface wireframing using collaborative grids.",
      status: "active"
    },
    {
      id: "ev-3",
      title: "Homework 3 Close: Theoretical Proofs",
      courseCode: "CS-401",
      courseName: "Computational Theory",
      instructor: "Prof. Alan Sipser",
      type: "assignment",
      time: "23:59 Due",
      dateTime: new Date(2026, 5, 5), // June 5
      description: "Submit all mathematical proof files regarding context-free grammar conversion and state machine equivalences.",
      status: "urgent"
    },
    {
      id: "ev-4",
      title: "Wave Reflection & Refraction Lecture",
      courseCode: "PH-204",
      courseName: "Physics Foundations",
      instructor: "Dr. Richard Feynman",
      type: "lecture",
      time: "14:00 - 15:30",
      room: "Physics Hub 1",
      dateTime: new Date(2026, 5, 4), // June 4
      description: "Foundational laws of wave propagation across heterogeneous mediums and mathematical boundaries.",
      status: "active"
    },
    {
      id: "ev-5",
      title: "Practical Usability Evaluation Study",
      courseCode: "DS-310",
      courseName: "UX Design Principles",
      instructor: "Dr. Sarah Norman",
      type: "lecture",
      time: "10:00 - 11:30",
      room: "Design Lab A",
      dateTime: new Date(2026, 5, 8), // June 8
      description: "Theoretical frameworks of responsive usability audit mechanisms.",
      status: "active"
    },
    {
      id: "ev-6",
      title: "Physics Lab Exam: Acoustic Resonance",
      courseCode: "PH-204",
      courseName: "Physics Foundations",
      instructor: "Dr. Richard Feynman",
      type: "exam",
      time: "09:00 - 11:30",
      room: "Acoustics Lab 3",
      dateTime: new Date(2026, 5, 10), // June 10
      description: "Hands-on evaluation of string acoustics, frequency monitoring, and amplitude measurements.",
      status: "active"
    },
    {
      id: "ev-7",
      title: "User Journey Maps & Low-Fi Prototypes",
      courseCode: "DS-310",
      courseName: "UX Design Principles",
      instructor: "Dr. Sarah Norman",
      type: "assignment",
      time: "18:00 Due",
      dateTime: new Date(2026, 5, 9), // June 9
      description: "Submission of detailed user journey flowcharts and low fidelity paper mockups for verified student personas.",
      status: "active"
    },
    {
      id: "ev-8",
      title: "NP-Completeness Theory Session",
      courseCode: "CS-401",
      courseName: "Computational Theory",
      instructor: "Prof. Alan Sipser",
      type: "lecture",
      time: "09:00 - 10:30",
      room: "Lecture Hall 2",
      dateTime: new Date(2026, 5, 11), // June 11
      description: "Exploration of Cook-Levin complexity theorems, reductions, and polynomially bounds constraints.",
      status: "active"
    },
    {
      id: "ev-9",
      title: "Physics Homework 4: Sound Waves",
      courseCode: "PH-204",
      courseName: "Physics Foundations",
      instructor: "Dr. Richard Feynman",
      type: "assignment",
      time: "23:59 Due",
      dateTime: new Date(2026, 5, 12), // June 12
      description: "Problem set solutions answering sound pitch metrics, doppler shifts, and resonance dynamics equations.",
      status: "active"
    }
  ]);

  // --- Dynamic New Custom Milestone Creation ---
  const [isAddingEvent, setIsAddingEvent] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCourse, setNewCourse] = useState("CS-401");
  const [newType, setNewType] = useState<"lecture" | "assignment" | "lab">("lecture");
  const [newTime, setNewTime] = useState("12:00 - 13:30");
  const [newDesc, setNewDesc] = useState("");

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      toast.error("Please provide a valid milestone description.");
      return;
    }

    const createdEvent: EventItem = {
      id: `custom-ev-${Date.now()}`,
      title: newTitle.trim(),
      courseCode: newCourse,
      courseName: newCourse === "CS-401" ? "Computational Theory" : (newCourse === "DS-310" ? "UX Design Principles" : "Physics Foundations"),
      instructor: "Self Scheduled",
      type: newType,
      time: newTime,
      room: newType === "lecture" ? "Seminar Room A" : (newType === "lab" ? "Faculty Labs" : "Online Submission Portal"),
      dateTime: new Date(selectedDate),
      description: newDesc.trim() || "User custom simulated task created inside local interactive calendar workflow.",
      status: "active"
    };

    setEvents(prev => [...prev, createdEvent]);
    toast.success(`Milestone scheduled successfully for June ${selectedDate.getDate()}!`);

    // reset form
    setNewTitle("");
    setNewDesc("");
    setIsAddingEvent(false);
  };

  // Month details
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();



  // Logic to build month days calendar grid (including leading/trailing padding days from nearby months)
  const calendarDays = useMemo(() => {
    const firstDayIndex = new Date(year, month, 1).getDay(); // Weekday starting index: 0 is Sun, 1 is Mon...
    const totalDaysInMonth = new Date(year, month + 1, 0).getDate(); // days count for June is 30

    const days: (Date | null)[] = [];

    // Padding from previous month
    for (let i = 0; i < firstDayIndex; i++) {
      days.push(null);
    }

    // Current month days
    for (let d = 1; d <= totalDaysInMonth; d++) {
      days.push(new Date(year, month, d));
    }

    return days;
  }, [year, month]);

  // Handle Month transitions
  const handlePrevMonth = () => {
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  // Filter events based on active category filters
  const filteredEvents = useMemo(() => {
    return events.filter(evt => {
      if (filterType !== "all" && evt.type !== filterType) return false;
      return true;
    });
  }, [events, filterType]);

  // Extract events occurring specifically on the currently selected date
  const eventsOnSelectedDate = useMemo(() => {
    return filteredEvents.filter(evt => {
      return (
        evt.dateTime.getFullYear() === selectedDate.getFullYear() &&
        evt.dateTime.getMonth() === selectedDate.getMonth() &&
        evt.dateTime.getDate() === selectedDate.getDate()
      );
    });
  }, [filteredEvents, selectedDate]);

  // Check if a specific date in month grid has events
  const hasEventsOnDate = (date: Date) => {
    return filteredEvents.some(evt => (
      evt.dateTime.getFullYear() === date.getFullYear() &&
      evt.dateTime.getMonth() === date.getMonth() &&
      evt.dateTime.getDate() === date.getDate()
    ));
  };

  // Categories helper
  const getEventTagStyle = (type: string) => {
    switch (type) {
      case "lecture":
        return "bg-blue-500/10 text-blue-500 border-blue-500/20";
      case "assignment":
        return "bg-amber-500/10 text-amber-500 border-amber-500/20";
      case "lab":
        return "bg-purple-500/10 text-purple-500 border-purple-500/20";
      case "exam":
        return "bg-red-500/10 text-red-500 border-red-500/20";
      default:
        return "bg-gray-500/10 text-gray-500 border-gray-500/20";
    }
  };

  const currentDayFormatted = selectedDate.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric"
  });

  return (
    <div className={cn(
      "p-6 rounded-[32px] border transition-all duration-500 space-y-6",
      darkMode ? "bg-[#1E1E1F] border-white/5" : "bg-white border-black/[0.03] shadow-sm"
    )}>
      {/* Header and Filter Control Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 mb-1.5">
            <span className="p-1 px-2.5 bg-purple-500/10 text-purple-600 dark:text-purple-400 rounded-full font-bold text-[10px] uppercase tracking-wider">
              Interactive Planner
            </span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight">Academic Scheduling Calendar.</h2>
          <p className="text-xs text-[#86868B] mt-0.5">
            Track daily lectures, upcoming assignment deadlines, and laboratory assessments seamlessly.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setFilterType("all")}
            type="button"
            className={cn(
              "px-3 py-1.5 rounded-full text-xs font-bold transition-all border",
              filterType === "all"
                ? "bg-blue-500 text-white border-blue-500"
                : (darkMode ? "bg-white/5 border-white/5 text-[#86868B] hover:bg-white/10" : "bg-gray-50 border-black/[0.04] text-gray-600 hover:bg-gray-100")
            )}
          >
            All Milestones
          </button>
          <button
            onClick={() => setFilterType("lecture")}
            type="button"
            className={cn(
              "px-3 py-1.5 rounded-full text-xs font-bold transition-all border flex items-center space-x-1.5",
              filterType === "lecture"
                ? "bg-blue-500 text-white border-blue-500"
                : (darkMode ? "bg-white/5 border-white/5 text-[#86868B] hover:bg-white/10" : "bg-gray-50 border-black/[0.04] text-blue-600 hover:bg-gray-100")
            )}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            <span>Lectures</span>
          </button>
          <button
            onClick={() => setFilterType("assignment")}
            type="button"
            className={cn(
              "px-3 py-1.5 rounded-full text-xs font-bold transition-all border flex items-center space-x-1.5",
              filterType === "assignment"
                ? "bg-amber-500 text-white border-amber-500"
                : (darkMode ? "bg-white/5 border-white/5 text-[#86868B] hover:bg-white/10" : "bg-gray-50 border-black/[0.04] text-amber-500 hover:bg-gray-100")
            )}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            <span>Deadlines</span>
          </button>
          <button
            onClick={() => setFilterType("lab")}
            type="button"
            className={cn(
              "px-3 py-1.5 rounded-full text-xs font-bold transition-all border flex items-center space-x-1.5",
              filterType === "lab"
                ? "bg-purple-500 text-white border-purple-500"
                : (darkMode ? "bg-white/5 border-white/5 text-[#86868B] hover:bg-white/10" : "bg-gray-50 border-black/[0.04] text-purple-600 hover:bg-gray-100")
            )}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
            <span>Labs</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Calendar left, dynamic selections sidebar right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* Left Side: Calendar Grid */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CalendarIcon size={18} className="text-blue-500" />
              <h3 className="font-bold text-base">
                {MONTH_NAMES[month]} {year}
              </h3>
            </div>

            {/* Nav Arrows */}
            <div className="flex items-center space-x-1">
              <button
                onClick={handlePrevMonth}
                type="button"
                className={cn(
                  "p-2 rounded-xl border transition-all cursor-pointer",
                  darkMode ? "bg-white/5 border-white/5 hover:bg-white/10 text-white" : "bg-white border-black/[0.05] hover:bg-gray-50 text-gray-700"
                )}
              >
                <ChevronLeft size={14} />
              </button>
              <button
                onClick={handleNextMonth}
                type="button"
                className={cn(
                  "p-2 rounded-xl border transition-all cursor-pointer",
                  darkMode ? "bg-white/5 border-white/5 hover:bg-white/10 text-white" : "bg-white border-black/[0.05] hover:bg-gray-50 text-gray-700"
                )}
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          {/* Weekdays Labels Header */}
          <div className="grid grid-cols-7 gap-2 text-center">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
              <span key={day} className="text-[10px] font-bold text-[#86868B] uppercase tracking-wider py-1">
                {day}
              </span>
            ))}
          </div>

          {/* Monthly Days Cells Matrix */}
          <div className="grid grid-cols-7 gap-2">
            {calendarDays.map((date, idx) => {
              if (date === null) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className={cn(
                      "aspect-square rounded-2xl opacity-10",
                      darkMode ? "bg-white/[0.01]" : "bg-black/[0.01]"
                    )}
                  />
                );
              }

              const isSelected = (
                date.getFullYear() === selectedDate.getFullYear() &&
                date.getMonth() === selectedDate.getMonth() &&
                date.getDate() === selectedDate.getDate()
              );

              const isCurrentDay = (
                date.getFullYear() === 2026 &&
                date.getMonth() === 5 &&
                date.getDate() === 4
              );

              const hasEvents = hasEventsOnDate(date);

              return (
                <button
                  key={date.toISOString()}
                  onClick={() => {
                    setSelectedDate(date);
                    setSelectedEvent(null);
                  }}
                  type="button"
                  className={cn(
                    "aspect-square rounded-2xl flex flex-col items-center justify-between p-2 relative group border transition-all duration-300 cursor-pointer",
                    isSelected
                      ? "bg-blue-500 border-blue-500 text-white shadow-md shadow-blue-500/10 scale-105"
                      : (isCurrentDay
                        ? (darkMode ? "bg-white/10 border-white/20 text-blue-400 font-bold" : "bg-blue-50/70 border-blue-100 text-blue-600 font-bold")
                        : (darkMode ? "bg-white/[0.02] border-white/5 text-white/90 hover:bg-white/5 hover:border-white/10" : "bg-[#FBFBFD] border-black/[0.02] text-[#1D1D1F] hover:bg-gray-50 hover:border-black/[0.05]")),
                  )}
                >
                  <span className="text-xs font-bold">{date.getDate()}</span>

                  {/* Indicators for associated events */}
                  {hasEvents && (
                    <div className="flex gap-1 justify-center items-center mt-auto pb-0.5">
                      <span className={cn(
                        "w-1.5 h-1.5 rounded-full transition-colors",
                        isSelected ? "bg-white" : "bg-blue-500"
                      )} />
                      <span className={cn(
                        "w-1.5 h-1.5 rounded-full transition-colors",
                        isSelected ? "bg-white" : "bg-amber-500"
                      )} />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Side: Specific day events details or scheduling overlay */}
        <div className="lg:col-span-5 flex flex-col justify-between min-h-[350px]">

          <AnimatePresence mode="wait">
            {!selectedEvent && !isAddingEvent && (
              <motion.div
                key="list-view"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4 flex-1 flex flex-col"
              >
                {/* Header */}
                <div className="flex justify-between items-center pb-2 border-b border-black/[0.04] dark:border-white/5">
                  <div>
                    <h4 className="font-bold text-xs text-[#86868B] uppercase tracking-wider">Schedule for</h4>
                    <p className="font-black text-sm">{currentDayFormatted}</p>
                  </div>

                  <button
                    onClick={() => setIsAddingEvent(true)}
                    type="button"
                    className="p-1.5 px-3 bg-blue-500 hover:bg-blue-600 text-white text-[11px] font-bold rounded-xl flex items-center space-x-1 cursor-pointer transition-colors"
                  >
                    <Plus size={12} />
                    <span>Schedule</span>
                  </button>
                </div>

                {/* Day events roster */}
                <div className="space-y-3 flex-1 overflow-y-auto max-h-[280px] pr-1">
                  {eventsOnSelectedDate.length === 0 ? (
                    <div className="py-12 text-center text-[#86868B]">
                      <CalendarIcon size={24} className="mx-auto mb-2 opacity-15" />
                      <p className="text-xs font-bold leading-relaxed">No lectures or deadlines.</p>
                      <p className="text-[10px] mt-0.5">Enjoy a study-focused day.</p>
                    </div>
                  ) : (
                    eventsOnSelectedDate.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => setSelectedEvent(item)}
                        className={cn(
                          "p-3.5 rounded-2xl border flex items-start gap-3 transition-all duration-300 cursor-pointer group hover:scale-[1.01] hover:shadow-sm",
                          darkMode ? "bg-white/[0.01] border-white/5 hover:bg-white/[0.03]" : "bg-[#FBFBFD] border-black/[0.02] hover:bg-gray-50"
                        )}
                      >
                        <div className={cn(
                          "w-1.5 self-stretch rounded-full shrink-0",
                          item.type === "lecture" ? "bg-blue-500" : (item.type === "lab" ? "bg-purple-500" : "bg-amber-500")
                        )} />

                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-center gap-1">
                            <span className="text-[9px] uppercase font-bold tracking-widest text-[#86868B]">
                              {item.courseCode} • {item.type}
                            </span>
                            {item.time && (
                              <span className="text-[9px] font-mono text-[#86868B] font-medium flex items-center space-x-0.5 shrink-0">
                                <Clock size={10} />
                                <span>{item.time.split(" ")[0]}</span>
                              </span>
                            )}
                          </div>

                          <h5 className={cn("text-xs font-bold mt-1 leading-tight transition-colors group-hover:text-blue-500", darkMode ? "text-white" : "text-[#1D1D1F]")}>
                            {item.title}
                          </h5>

                          {item.room && (
                            <div className="flex items-center space-x-1 mt-2 text-[10px] text-[#86868B]">
                              <MapPin size={10} />
                              <span>{item.room}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            )}

            {/* Event Specific detailed modal-bento */}
            {selectedEvent && (
              <motion.div
                key="detail-view"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className={cn(
                  "p-5 rounded-2xl border flex-1 flex flex-col justify-between space-y-4",
                  darkMode ? "bg-white/[0.01] border-white/5" : "bg-gray-50 border-black/[0.02]"
                )}
              >
                <div>
                  <div className="flex justify-between items-center gap-2">
                    <span className={cn("p-1 px-2.5 border rounded-full text-[9px] font-bold uppercase tracking-wider", getEventTagStyle(selectedEvent.type))}>
                      {selectedEvent.type}
                    </span>
                    <button
                      onClick={() => setSelectedEvent(null)}
                      type="button"
                      className={cn("text-[10px] font-bold py-1 px-2.5 rounded-lg border cursor-pointer transition-colors", darkMode ? "hover:bg-white/5 text-[#86868B] border-white/5" : "hover:bg-black/5 text-gray-500 border-black/[0.04]")}
                    >
                      Back
                    </button>
                  </div>

                  <div className="mt-4">
                    <span className="text-[9px] font-bold uppercase tracking-widest text-[#86868B]">
                      {selectedEvent.courseCode} • {selectedEvent.courseName}
                    </span>
                    <h4 className={cn("text-base font-black mt-1 leading-snug", darkMode ? "text-white" : "text-[#1D1D1F]")}>
                      {selectedEvent.title}
                    </h4>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-black/[0.04] dark:border-white/5 text-[11px] leading-relaxed text-[#86868B]">
                    <p>{selectedEvent.description}</p>

                    <div className="grid grid-cols-2 gap-2 pt-2">
                      <div className="flex items-center space-x-1.5">
                        <Clock size={12} className="text-gray-400 shrink-0" />
                        <span>{selectedEvent.time || "All Day Event"}</span>
                      </div>
                      {selectedEvent.room && (
                        <div className="flex items-center space-x-1.5">
                          <MapPin size={12} className="text-gray-400 shrink-0" />
                          <span className="truncate">{selectedEvent.room}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-black/[0.04] dark:border-white/5 flex gap-2">
                  <button
                    onClick={() => {
                      toast.success(`Alarm successfully scheduled for: "${selectedEvent.title}"!`);
                      setSelectedEvent(null);
                    }}
                    type="button"
                    className="flex-1 p-2 rounded-xl text-xs font-bold bg-blue-500 hover:bg-blue-600 text-white transition-colors flex items-center justify-center space-x-1 cursor-pointer"
                  >
                    <Bell size={12} />
                    <span>Alarm Alert</span>
                  </button>
                  {selectedEvent.type === "assignment" && (
                    <button
                      onClick={() => {
                        toast.success("Successfully marked homework progress as verified.");
                        setSelectedEvent(null);
                      }}
                      type="button"
                      className={cn(
                        "p-2 px-3 rounded-xl text-xs font-bold transition-colors border cursor-pointer",
                        darkMode ? "bg-white/5 hover:bg-white/10 text-white border-white/5" : "bg-white hover:bg-gray-100 text-[#1D1D1F] border-black/[0.08]"
                      )}
                    >
                      Mark Done
                    </button>
                  )}
                </div>
              </motion.div>
            )}

            {/* Custom event creation form */}
            {isAddingEvent && (
              <motion.form
                key="create-view"
                onSubmit={handleCreateEvent}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className={cn(
                  "p-5 rounded-2xl border flex-1 flex flex-col justify-between space-y-4 text-xs",
                  darkMode ? "bg-white/[0.01] border-white/5" : "bg-gray-50 border-black/[0.02]"
                )}
              >
                <div className="space-y-3">
                  <div className="flex justify-between items-center pb-1 border-b border-black/[0.04] dark:border-white/5">
                    <h4 className="font-bold">Add Custom Milestone</h4>
                    <button
                      type="button"
                      onClick={() => setIsAddingEvent(false)}
                      className="text-gray-400 hover:text-red-500 font-bold"
                    >
                      Cancel
                    </button>
                  </div>

                  {/* Title */}
                  <div className="space-y-1">
                    <label className="font-bold text-[#86868B] text-[10px] uppercase">Event Description</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Surprise Quiz Preparation"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      className={cn(
                        "w-full p-2.5 rounded-xl border outline-none font-semibold",
                        darkMode
                          ? "bg-[#252526] text-white border-white/10 focus:border-blue-500"
                          : "bg-white text-black border-black/[0.08] focus:border-blue-500"
                      )}
                    />
                  </div>

                  {/* Course & Type Grid */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="font-bold text-[#86868B] text-[10px] uppercase">Course</label>
                      <select
                        value={newCourse}
                        onChange={(e) => setNewCourse(e.target.value)}
                        className={cn(
                          "w-full p-2 rounded-xl border outline-none font-semibold cursor-pointer",
                          darkMode ? "bg-[#252526] text-white border-white/10" : "bg-white text-black border-[#EBEBEB]"
                        )}
                      >
                        <option value="CS-401">CS-401 Theory</option>
                        <option value="DS-310">DS-310 Design</option>
                        <option value="PH-204">PH-204 Physics</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-[#86868B] text-[10px] uppercase">Category</label>
                      <select
                        value={newType}
                        onChange={(e) => setNewType(e.target.value as any)}
                        className={cn(
                          "w-full p-2 rounded-xl border outline-none font-semibold cursor-pointer",
                          darkMode ? "bg-[#252526] text-white border-white/10" : "bg-white text-black border-[#EBEBEB]"
                        )}
                      >
                        <option value="lecture">Lecture</option>
                        <option value="assignment">Assignment</option>
                        <option value="lab">Laboratory</option>
                      </select>
                    </div>
                  </div>

                  {/* Time and details */}
                  <div className="space-y-1">
                    <label className="font-bold text-[#86868B] text-[10px] uppercase">Scheduled Time</label>
                    <input
                      type="text"
                      placeholder="e.g., 14:00 - 15:30"
                      value={newTime}
                      onChange={(e) => setNewTime(e.target.value)}
                      className={cn(
                        "w-full p-2 rounded-xl border outline-none font-semibold",
                        darkMode
                          ? "bg-[#252526] text-white border-white/10 focus:border-blue-500"
                          : "bg-white text-black border-black/[0.08] focus:border-blue-500"
                      )}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full p-2.5 bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center space-x-1.5"
                >
                  <Check size={14} />
                  <span>Confirm Event</span>
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

      </div>
    </div>
  );
}
