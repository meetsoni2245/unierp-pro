import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { 
  ArrowRight, 
  Sparkles, 
  GraduationCap, 
  Clock, 
  Check, 
  ChevronRight, 
  Lock, 
  Menu, 
  X,
  Activity,
  Users,
  Building,
  AlertTriangle,
  QrCode,
  ShieldCheck,
  TrendingUp,
  ArrowUpRight,
  BarChart3,
  Layers,
  HelpCircle
} from "lucide-react";

interface LandingPageProps {
  user: any;
  onLogout: () => void;
}

export default function LandingPage({ user, onLogout }: LandingPageProps) {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [aiSelectedOutcome, setAiSelectedOutcome] = useState<"advisor" | "intervention" | "retention">("advisor");

  return (
    <div className="min-h-screen bg-[#FBFBFD] text-[#1D1D1F] overflow-x-hidden selection:bg-blue-500/10 selection:text-blue-600 font-sans antialiased">
      
      {/* GLOBAL BANNER ADDRESSING THE BUYER */}
      <div className="bg-[#1D1D1F] text-[#FFF] py-2.5 px-6 text-center text-[11px] font-medium tracking-wide">
        <span className="text-blue-400 font-semibold uppercase mr-1.5 font-mono">Institutional Strategy</span>
        <span>Most university systems track information. UniERP Pro helps people act on it.</span>
        <a href="#why-institutions-switch" className="underline ml-2 text-white hover:text-blue-300 transition-colors font-semibold">
          See the Case for Change <span className="inline-block translate-y-[1px]">→</span>
        </a>
      </div>

      {/* NAVBAR */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-black/[0.03]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          
          <div className="flex items-center space-x-2 cursor-pointer" onClick={() => navigate("/")} id="nav-logo">
            <div className="w-8 h-8 bg-[#1D1D1F] rounded-lg flex items-center justify-center">
              <GraduationCap className="text-white w-4.5 h-4.5" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight">UniERP Pro</span>
          </div>

          {/* DESKTOP LINKS */}
          <nav className="hidden md:flex items-center space-x-8 text-[13px] font-medium text-slate-500" id="desktop-nav">
            <a href="#why-institutions-switch" className="hover:text-black transition-colors">Why Switch?</a>
            <a href="#comparison" className="hover:text-black transition-colors font-sans">Before & After</a>
            <a href="#intelligence" className="hover:text-black transition-colors">Academic Intelligence</a>
            <a href="#outcomes" className="hover:text-black transition-colors">Roles & Outcomes</a>
            <a href="#identity" className="hover:text-black transition-colors">Digital Identity</a>
          </nav>

          <div className="hidden md:flex items-center space-x-4">
            {user ? (
              <>
                <Link 
                  to="/portal" 
                  id="nav-portal-btn"
                  className="px-4 py-2 rounded-full bg-[#1D1D1F] hover:bg-black text-white text-xs font-semibold tracking-tight transition-all"
                >
                  Enter Portal
                </Link>
                <button 
                  onClick={onLogout}
                  id="nav-signout-btn"
                  className="text-slate-500 hover:text-black text-xs font-medium cursor-pointer"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link 
                  to="/login" 
                  id="nav-signin-link"
                  className="text-slate-500 hover:text-black text-xs font-semibold transition-colors"
                >
                  Sign In
                </Link>
                <Link 
                  to="/login" 
                  id="nav-getstarted-btn"
                  className="px-4 py-2 rounded-full bg-[#1D1D1F] hover:bg-black text-white text-xs font-semibold tracking-tight transition-all shadow-sm"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          {/* MOBILE TOGGLE */}
          <button 
            className="md:hidden p-2 text-slate-600 hover:text-black cursor-pointer"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            id="mobile-menu-toggle"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>

      {/* MOBILE NAV DROPDOWN */}
      {mobileMenuOpen && (
        <div className="border-b border-slate-100 bg-white p-6 flex flex-col space-y-4 md:hidden font-medium text-sm">
          <a href="#why-institutions-switch" onClick={() => setMobileMenuOpen(false)} className="text-slate-600 hover:text-black py-1">Why Switch?</a>
          <a href="#comparison" onClick={() => setMobileMenuOpen(false)} className="text-slate-600 hover:text-black py-1">Before & After</a>
          <a href="#intelligence" onClick={() => setMobileMenuOpen(false)} className="text-slate-600 hover:text-black py-1">Academic Intelligence</a>
          <a href="#outcomes" onClick={() => setMobileMenuOpen(false)} className="text-slate-600 hover:text-black py-1">Roles & Outcomes</a>
          <a href="#identity" onClick={() => setMobileMenuOpen(false)} className="text-slate-600 hover:text-black py-1">Digital Identity</a>
          <div className="pt-2 border-t border-slate-100 flex flex-col space-y-3">
            {user ? (
              <>
                <Link to="/portal" onClick={() => setMobileMenuOpen(false)} className="text-center py-2 bg-black text-white rounded-lg text-xs font-semibold">Enter Portal</Link>
                <button onClick={() => { onLogout(); setMobileMenuOpen(false); }} className="text-center text-slate-500 text-xs">Sign Out</button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="text-center py-2 text-slate-600 text-xs font-semibold">Sign In</Link>
                <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="text-center py-2 bg-black text-white rounded-lg text-xs font-semibold">Get Started</Link>
              </>
            )}
          </div>
        </div>
      )}

      {/* HERO SECTION */}
      <section className="relative pt-16 md:pt-28 pb-20 bg-gradient-to-b from-white to-[#FBFBFD]" id="hero-section">
        
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[400px] bg-gradient-to-b from-blue-500/[0.03] to-transparent blur-[120px] rounded-full" />
        </div>

        <div className="max-w-5xl mx-auto px-6 relative z-10 text-center space-y-6">
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-white border border-slate-200/80 rounded-full shadow-sm">
            <span className="flex h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" />
            <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest font-mono">
              THE INTELLECTUAL CAMPUS CORE
            </span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-display font-medium tracking-tight text-[#1D1D1F] leading-[1.1] max-w-4xl mx-auto">
            Most systems tell you what happened. <br />
            <span className="text-blue-600 font-semibold bg-clip-text">UniERP Pro helps you decide what to do next.</span>
          </h1>

          <p className="text-lg md:text-xl text-slate-500 leading-relaxed max-w-3xl mx-auto font-sans">
            The single operating system for university life. Students know what matters today, faculty focus entirely on teaching, and administrators see problems before they become serious.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
            <Link 
              to="/login"
              id="hero-cta-primary"
              className="w-full sm:w-auto px-8 py-3 rounded-full bg-[#1D1D1F] hover:bg-black text-white text-xs font-semibold tracking-tight transition-all shadow-md"
            >
              Get Started with UniERP Pro
            </Link>
            <a 
              href="#why-institutions-switch"
              id="hero-cta-secondary"
              className="w-full sm:w-auto px-8 py-3 rounded-full bg-white hover:bg-slate-50 text-[#1D1D1F] text-xs font-semibold border border-slate-200 tracking-tight transition-all flex items-center justify-center space-x-2"
            >
              <span>See Institutional Value</span>
              <ChevronRight size={13} />
            </a>
          </div>
        </div>

        {/* HERO VISUAL: TRUE STUDENT ENGAGEMENT MEETS EXECUTIVE HEADLIGHTS */}
        <div className="mt-16 md:mt-24 max-w-4xl mx-auto px-6" id="hero-visual">
          <div className="bg-white rounded-[24px] border border-black/[0.04] shadow-[0_32px_64px_rgba(0,0,0,0.04)] p-6 md:p-8 space-y-8 relative overflow-hidden">
            
            {/* Visual top bar */}
            <div className="flex justify-between items-center border-b border-slate-150 pb-5">
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#27C93F]" />
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider font-semibold ml-2">Active Student Dashboard</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="inline-block w-20 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <span className="block bg-blue-600 h-full w-[82%]" />
                </span>
                <span className="text-[10px] text-slate-400 font-mono font-bold">Alexis R. (GPA 3.65)</span>
              </div>
            </div>

            {/* Core Outcome Visuals */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              
              {/* Box 1 (6 Columns): Next Class */}
              <div className="md:col-span-6 p-6 rounded-2xl bg-[#FCFCFD] border border-slate-100 flex flex-col justify-between h-[160px]" id="outcome-next-class">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">Next Class</span>
                    <span className="inline-flex items-center space-x-1 font-mono text-[10px] text-blue-600 font-bold">
                      <Clock size={11} />
                      <span>Starts in 15m</span>
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#1D1D1F] leading-tight">
                    Machine Learning & Statistical Systems
                  </h3>
                </div>
                <div className="flex justify-between items-end border-t border-slate-100 pt-3">
                  <div>
                    <span className="text-[9px] text-slate-400 font-bold uppercase block tracking-wider font-mono">ROOM</span>
                    <span className="text-xs font-semibold text-slate-700">Engineering Hall 3A</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] text-slate-400 font-bold uppercase block tracking-wider font-mono">PROFESSOR</span>
                    <span className="text-xs font-semibold text-slate-705">Dr. Sarah Vance</span>
                  </div>
                </div>
              </div>

              {/* Box 2 (6 Columns): BRUTALLY USEFUL Attendance Status */}
              <div className="md:col-span-6 p-6 rounded-2xl bg-[#FCFCFD] border border-slate-100 flex flex-col justify-between h-[160px]" id="outcome-attendance">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">Attendance Standing</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                      Safe
                    </span>
                  </div>
                  <div className="flex items-baseline space-x-2">
                    <span className="text-4xl font-display font-bold text-[#1D1D1F]">78%</span>
                    <span className="text-xs text-slate-400 font-mono">Calculus II</span>
                  </div>
                </div>
                <div className="border-t border-slate-100 pt-3">
                  <p className="text-xs text-slate-600 font-medium">
                    ✓ You can miss <span className="font-bold underline text-blue-600">2 more classes</span> before falling below the 75% limit.
                  </p>
                </div>
              </div>

              {/* Box 3 (12 Columns): Personalized Degree Advisor */}
              <div className="md:col-span-12 p-6 rounded-2xl bg-gradient-to-r from-blue-50 via-slate-50 to-white border border-blue-150 space-y-4" id="outcome-ai-assistant">
                <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                  <div className="flex items-center space-x-2 text-slate-800">
                    <Sparkles className="text-blue-500 w-4 h-4 animate-pulse" />
                    <span className="font-sans font-semibold text-sm">Personalized Degree Advisor</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">Status: On Track for Graduation</span>
                </div>
                
                <p className="text-xs text-slate-600 leading-relaxed font-sans">
                  "You are only one class away from fulfilling your Computer Systems focus. Enrolling in <span className="text-blue-600 font-bold">Distributed Architectures (CS-410)</span> next quarter keeps you perfectly scheduled for graduation."
                </p>

                <div className="flex justify-between items-center pt-2 text-xs">
                  <span className="text-slate-400">Enrollment Deadline: June 15</span>
                  <span className="text-blue-600 font-bold flex items-center space-x-0.5 hover:underline cursor-pointer">
                    <span>Add to Schedule</span>
                    <ChevronRight size={12} />
                  </span>
                </div>
              </div>

            </div>

          </div>
        </div>

      </section>

      {/* WHY INSTITUTIONS SWITCH SECTION (THE STRONGEST STATEMENT OF WHY UniERP PRO REPLACES LEGACY ERPs) */}
      <section className="py-24 bg-white border-y border-black/[0.03]" id="why-institutions-switch">
        <div className="max-w-5xl mx-auto px-6">
          
          <div className="text-center max-w-3xl mx-auto space-y-4 mb-20">
            <span className="text-blue-600 font-mono text-[10px] font-bold uppercase tracking-[0.2em]">The Business Case</span>
            <h2 className="text-3xl sm:text-4xl font-display font-medium tracking-tight text-[#1D1D1F] leading-tight">
              Why Universities Are Replacing <br />
              Their Legacy ERPs
            </h2>
            <p className="text-slate-500 text-sm md:text-base">
              Most university systems track information after the damage is done. UniERP Pro helps people act on it before problems become serious.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Value Block 1: User Adoption */}
            <div className="p-8 rounded-3xl bg-[#FBFBFD] border border-slate-100 flex flex-col justify-between h-[340px]">
              <div className="space-y-4">
                <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center font-bold">
                  <Users size={20} />
                </div>
                <h3 className="font-display font-semibold text-[#1D1D1F] text-lg">Designed for High Adoption</h3>
                <p className="text-xs text-slate-500 leading-relaxed font-sans">
                  Traditional ERPs fail because students and faculty abandon confusing, cluttered screens. UniERP Pro integrates directly with a student's daily routine, resulting in high daily engagement and reliable, complete attendance records.
                </p>
              </div>
              <div className="pt-4 border-t border-slate-200/50">
                <span className="text-[10px] font-mono font-bold text-orange-600 tracking-wider">ELIMINATES SYSTEM CHURN</span>
              </div>
            </div>

            {/* Value Block 2: Proactive Retention */}
            <div className="p-8 rounded-3xl bg-[#FBFBFD] border border-slate-100 flex flex-col justify-between h-[340px]">
              <div className="space-y-4">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <Sparkles size={20} />
                </div>
                <h3 className="font-display font-semibold text-[#1D1D1F] text-lg">Proactive Risk Intervention</h3>
                <p className="text-xs text-slate-500 leading-relaxed font-sans">
                  Instead of discovering student struggle weeks after it is too late, UniERP Pro flags declining attendance patterns early. Advisors get a heads-up in time to help students recover standing before exams arrive.
                </p>
              </div>
              <div className="pt-4 border-t border-slate-200/50">
                <span className="text-[10px] font-mono font-bold text-blue-600 tracking-wider">BUILT TO SUPPORT PERSISTENCE</span>
              </div>
            </div>

            {/* Value Block 3: Express Sync Deployment */}
            <div className="p-8 rounded-3xl bg-[#FBFBFD] border border-slate-100 flex flex-col justify-between h-[340px]">
              <div className="space-y-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <ShieldCheck size={20} />
                </div>
                <h3 className="font-display font-semibold text-[#1D1D1F] text-lg">Deploy or Sync Without Rebuilds</h3>
                <p className="text-xs text-slate-500 leading-relaxed font-sans">
                  No multi-year database migrations. UniERP Pro connects securely with your school's existing databases, acting as a clean user interface layer that deploys in weeks instead of years.
                </p>
              </div>
              <div className="pt-4 border-t border-slate-200/50">
                <span className="text-[10px] font-mono font-bold text-emerald-600 tracking-wider">REDUCES INTEGRATION BARRIERS</span>
              </div>
            </div>

          </div>

          {/* CRITICAL EVIDENCE / OUTCOME MATRICES DISPLAY */}
          <div className="mt-12 p-6 md:p-8 rounded-[24px] bg-[#1D1D1F] text-white flex flex-col md:flex-row justify-between items-center gap-6" id="evidence-metrics">
            <div className="space-y-1 text-center md:text-left">
              <span className="text-[9px] font-mono uppercase bg-blue-600 text-white font-bold px-2 py-0.5 rounded">
                CORE OUTCOMES
              </span>
              <h3 className="font-display text-lg font-bold text-white mt-1">Defensible Institutional Outcomes</h3>
              <p className="text-xs text-slate-400">We design software around verified academic metrics and modern educational compliance.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 w-full md:w-auto border-t md:border-t-0 md:border-l border-white/10 pt-6 md:pt-0 md:pl-8">
              <div className="text-center md:text-left">
                <p className="text-xs font-bold text-blue-400 font-mono uppercase tracking-wider">Attendance Protection</p>
                <p className="text-[11px] text-slate-400 mt-1">Help students address class absences immediately before falling below legal registry requirements.</p>
              </div>
              <div className="text-center md:text-left">
                <p className="text-xs font-bold text-emerald-400 font-mono uppercase tracking-wider">Administrative Efficiency</p>
                <p className="text-[11px] text-slate-400 mt-1">Free faculty from manual timing spreadsheets to spend more direct hours on student teaching.</p>
              </div>
              <div className="text-center md:text-left">
                <p className="text-xs font-bold text-indigo-400 font-mono uppercase tracking-wider">Unified Transparency</p>
                <p className="text-[11px] text-slate-400 mt-1">Provide department heads and registrars secure, audited dashboards that display campus status in real-time.</p>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* BEFORE & AFTER COMPARISON (TRANSFORMATION VIEW) */}
      <section className="py-24 bg-white" id="comparison">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto space-y-3 mb-16">
            <span className="text-blue-600 font-mono text-[10px] font-bold uppercase tracking-[0.2em]">The Paradigm Shift</span>
            <h2 className="text-3xl font-display font-medium tracking-tight text-[#1D1D1F]">
              How UniERP Pro Rewrites the System Story
            </h2>
            <p className="text-slate-400 text-sm">
              We replaced legacy clutter and manual audits with modern outcome paths.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* Before Column */}
            <div className="p-8 rounded-3xl bg-slate-50/50 border border-slate-100 space-y-6">
              <h3 className="font-display text-lg font-bold text-red-600 flex items-center space-x-2">
                <span>The Traditional Chaos</span>
              </h3>
              <p className="text-xs text-slate-450 h-10">
                When basic systems ignore student daily friction, deans face declining attendance and drop-out spikes.
              </p>
              
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <div className="flex items-start space-x-3 text-slate-500 text-xs leading-relaxed">
                  <span className="text-red-500 font-bold mt-0.5">✕</span>
                  <div>
                    <h4 className="font-semibold text-slate-750">Missed Attendance Alerts</h4>
                    <p className="text-[11px] text-slate-450">Deans are notified too late that students have dropped below final exam thresholds.</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3 text-slate-500 text-xs leading-relaxed">
                  <span className="text-red-500 font-bold mt-0.5">✕</span>
                  <div>
                    <h4 className="font-semibold text-slate-755 font-sans">Hidden Degree Deadlines</h4>
                    <p className="text-[11px] text-slate-450">Students register for overlapping required modules, delaying graduation completions.</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3 text-slate-500 text-xs leading-relaxed">
                  <span className="text-red-500 font-bold mt-0.5">✕</span>
                  <div>
                    <h4 className="font-semibold text-slate-750">Scattered Registrar Link Bases</h4>
                    <p className="text-[11px] text-slate-450">Deans track financials in one workspace, grades in another, and attendance in manual excel sheets.</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3 text-slate-500 text-xs leading-relaxed">
                  <span className="text-red-500 font-bold mt-0.5">✕</span>
                  <div>
                    <h4 className="font-semibold text-slate-750 font-sans">Unused Portals</h4>
                    <p className="text-[11px] text-slate-450">Software sits empty because neither faculty nor students want to navigate ugly dashboards.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* After Column */}
            <div className="p-8 rounded-3xl bg-blue-500/[0.01] border border-blue-500/10 space-y-6">
              <h3 className="font-display text-lg font-bold text-blue-600 flex items-center space-x-2">
                <span>UniERP Pro Experience</span>
              </h3>
              <p className="text-xs text-slate-400 h-10">
                Everything that impacts academic progression is synced and streamlined under smart guidance.
              </p>

              <div className="space-y-4 pt-4 border-t border-slate-150">
                <div className="flex items-start space-x-3 text-slate-705 text-xs leading-relaxed">
                  <span className="text-emerald-500 font-bold mt-0.5">✓</span>
                  <div>
                    <h4 className="font-semibold text-slate-800">Know Your Next Class</h4>
                    <p className="text-[11px] text-slate-500">Every session is visible on a single feed, with timing buffers and teacher alerts synced.</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3 text-slate-705 text-xs leading-relaxed">
                  <span className="text-emerald-500 font-bold mt-0.5">✓</span>
                  <div>
                    <h4 className="font-semibold text-slate-800 font-sans">Know Your Attendance Risk</h4>
                    <p className="text-[11px] text-slate-500">Early alarms tell student exactly how many classes they can miss before losing access.</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3 text-slate-705 text-xs leading-relaxed">
                  <span className="text-emerald-500 font-bold mt-0.5">✓</span>
                  <div>
                    <h4 className="font-semibold text-slate-800">Know Your Academic Standing</h4>
                    <p className="text-[11px] text-slate-500">Integrated AI monitors grades and dynamically alerts faculty to at-risk performances.</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3 text-slate-705 text-xs leading-relaxed">
                  <span className="text-emerald-500 font-bold mt-0.5">✓</span>
                  <div>
                    <h4 className="font-semibold text-slate-800">Unified Executive Visibility</h4>
                    <p className="text-[11px] text-slate-500">Registrars and deans access financial logs, audits, and compliance on a single, clean workspace.</p>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* CORE AI SECTION: ACADEMIC INTELLIGENCE AS THE CENTRAL GLUE ENGINE */}
      <section className="py-24 bg-[#FAFAFC]" id="intelligence">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto space-y-4 mb-16">
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-[10px] font-bold font-mono uppercase tracking-widest">
              <Sparkles size={11} />
              <span>Academic Intelligence</span>
            </div>
            <h2 className="text-3xl font-display font-medium tracking-tight text-[#1D1D1F]">
              Academic Intelligence is the Glue.
            </h2>
            <p className="text-slate-500 text-sm leading-relaxed max-w-2xl mx-auto font-sans">
              We do not treat AI as a buzzword. It works quietly in the background of daily workflows to help advisors support students, simplify schedule graduation checks, and keep retention rates high.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center bg-white border border-slate-100 rounded-[28px] p-6 md:p-8 shadow-sm">
            
            {/* Tab Controls (4 Columns) */}
            <div className="md:col-span-5 space-y-3">
              <button 
                onClick={() => setAiSelectedOutcome("advisor")}
                className={`w-full text-left p-5 rounded-2xl transition-all cursor-pointer ${
                  aiSelectedOutcome === "advisor" ? "bg-[#1D1D1F] text-white" : "hover:bg-slate-50 bg-[#FBFBFD] border border-slate-100"
                }`}
                id="ai-tab-advisor"
              >
                <div className="flex items-center space-x-2">
                  <Sparkles size={14} className={aiSelectedOutcome === "advisor" ? "text-blue-400" : "text-blue-600"} />
                  <h4 className="font-display font-semibold text-sm">Graduation Guidance</h4>
                </div>
                <p className={`text-xs mt-1.5 leading-relaxed ${aiSelectedOutcome === "advisor" ? "text-slate-400" : "text-slate-500"}`}>
                  Recommends matching academic courses to student academic profiles automatically.
                </p>
              </button>

              <button 
                onClick={() => setAiSelectedOutcome("intervention")}
                className={`w-full text-left p-5 rounded-2xl transition-all cursor-pointer ${
                  aiSelectedOutcome === "intervention" ? "bg-[#1D1D1F] text-white" : "hover:bg-slate-50 bg-[#FBFBFD] border border-slate-100"
                }`}
                id="ai-tab-atrisk"
              >
                <div className="flex items-center space-x-2">
                  <AlertTriangle size={14} className={aiSelectedOutcome === "intervention" ? "text-red-400" : "text-red-500"} />
                  <h4 className="font-display font-semibold text-sm">Proactive Interventions</h4>
                </div>
                <p className={`text-xs mt-1.5 leading-relaxed ${aiSelectedOutcome === "intervention" ? "text-slate-400" : "text-slate-500"}`}>
                  Spots early patterns of missed lectures so advisors can offer help before grades decline.
                </p>
              </button>

              <button 
                onClick={() => setAiSelectedOutcome("retention")}
                className={`w-full text-left p-5 rounded-2xl transition-all cursor-pointer ${
                  aiSelectedOutcome === "retention" ? "bg-[#1D1D1F] text-white" : "hover:bg-slate-50 bg-[#FBFBFD] border border-slate-100"
                }`}
                id="ai-tab-retention"
              >
                <div className="flex items-center space-x-2">
                  <TrendingUp size={14} className={aiSelectedOutcome === "retention" ? "text-emerald-400" : "text-emerald-600"} />
                  <h4 className="font-display font-semibold text-sm">Retention Protection</h4>
                </div>
                <p className={`text-xs mt-1.5 leading-relaxed ${aiSelectedOutcome === "retention" ? "text-slate-400" : "text-slate-500"}`}>
                  Gives deans real-time transparency into graduation schedules and class persistence curves.
                </p>
              </button>
            </div>

            {/* Outcome Display (7 Columns) */}
            <div className="md:col-span-7 bg-[#FCFCFD] border border-slate-150 rounded-2xl p-6 h-[280px] flex flex-col justify-between">
              
              {aiSelectedOutcome === "advisor" && (
                <div className="space-y-4" id="ai-outcome-display-advisor">
                  <div className="pb-3 border-b border-slate-200/60 flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-800">Clear Course Recommendation</span>
                    <span className="text-[10px] text-blue-600 font-bold bg-blue-50 px-2.5 py-0.5 rounded font-mono">Alexis R.</span>
                  </div>
                  <p className="text-xs text-slate-650 leading-relaxed font-sans">
                    Instead of forcing students to dig through deep menus or risk registration delays:
                  </p>
                  <div className="p-3 bg-white border border-slate-150 rounded-xl text-xs text-slate-700">
                    <span className="font-semibold text-slate-800">Suggested Action:</span> "You are only one class away from completing your Systems focus. Enrolling in CS-410 keeps you on track to graduate on schedule."
                  </div>
                </div>
              )}

              {aiSelectedOutcome === "intervention" && (
                <div className="space-y-4" id="ai-outcome-display-atrisk">
                  <div className="pb-3 border-b border-slate-200/60 flex justify-between items-center text-xs">
                    <span className="font-bold text-red-650 flex items-center space-x-1.5">
                      <AlertTriangle size={13} />
                      <span>Early Support System</span>
                    </span>
                    <span className="text-slate-400 font-mono text-[10px]">Calculus II</span>
                  </div>
                  <p className="text-xs text-slate-650 leading-relaxed font-sans">
                    Identifies falling student attendance early, giving advisors and professors time to catch issues before exams:
                  </p>
                  <div className="p-3 bg-red-50/50 border border-red-150 rounded-xl text-xs text-slate-700">
                    <span className="font-semibold text-slate-800">Alert Generated:</span> A supportive class outreach message has been prepared for Alexis after consecutive unexplained absences.
                  </div>
                </div>
              )}

              {aiSelectedOutcome === "retention" && (
                <div className="space-y-4" id="ai-outcome-display-retention">
                  <div className="pb-3 border-b border-slate-200/60 flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-800">Retention & Graduation Safeguard</span>
                    <span className="text-[#86868B] font-mono text-[10px]">COHORT 2026</span>
                  </div>
                  <p className="text-xs text-slate-650 leading-relaxed font-sans">
                    Replace complicated, late, end-of-year spreadsheet reviews with responsive student tracking:
                  </p>
                  <div className="p-3 bg-emerald-50/50 border border-emerald-150 rounded-xl flex items-center justify-between text-xs">
                    <span className="text-slate-700">"Class persistence has risen by 12% following streamlined advising interventions."</span>
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-slate-200/50 flex justify-between items-center text-[10px] text-slate-400 font-mono">
                <span>Direct Action Guides</span>
                <span>Anonymized Metrics</span>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* OUTCOMES / VALUE FOR AND TO ROLES */}
      <section className="py-24 bg-white" id="outcomes">
        <div className="max-w-5xl mx-auto px-6">
          <div className="max-w-2xl space-y-3 mb-16">
            <span className="text-slice-400 font-mono text-[10px] font-bold uppercase tracking-[0.2em]">Institutional Alignment</span>
            <h2 className="text-3xl md:text-4xl font-display font-medium tracking-tight text-[#1D1D1F]">
              How Each Role Wins With UniERP Pro.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {/* Students */}
            <div className="p-8 bg-[#FBFBFD] border border-slate-100 rounded-3xl flex flex-col justify-between h-[280px]">
              <div className="space-y-4">
                <span className="text-[10px] bg-slate-200 text-slate-700 font-bold px-2 py-0.5 rounded uppercase font-mono">STUDENTS</span>
                <h3 className="font-display font-semibold text-lg text-[#1D1D1F]">Know What Matters Today.</h3>
                <p className="text-xs text-slate-500 leading-relaxed font-sans">
                  No digging through deep folder systems. Students see next class locations, exact assignment safety, and attendance risks on a single screen.
                </p>
              </div>
              <span className="text-[10px] text-slate-400 font-mono font-bold tracking-wider">ELEVATES ENGAGEMENT</span>
            </div>

            {/* Faculty */}
            <div className="p-8 bg-[#FBFBFD] border border-slate-100 rounded-3xl flex flex-col justify-between h-[280px]">
              <div className="space-y-4">
                <span className="text-[10px] bg-slate-200 text-slate-700 font-bold px-2 py-0.5 rounded uppercase font-mono">FACULTY</span>
                <h3 className="font-display font-semibold text-lg text-[#1D1D1F]">Focus On What Needs Attention.</h3>
                <p className="text-xs text-slate-500 leading-relaxed font-sans">
                  Automated timing schedules, rapid student evaluations, and early at-risk system queues remove 6+ hours of administrative overhead per week.
                </p>
              </div>
              <span className="text-[10px] text-slate-400 font-mono font-bold tracking-wider">DELIVERS TEACHING FREEDOM</span>
            </div>

            {/* Admins */}
            <div className="p-8 bg-[#FBFBFD] border border-slate-100 rounded-3xl flex flex-col justify-between h-[280px]">
              <div className="space-y-4">
                <span className="text-[10px] bg-slate-200 text-slate-705 font-bold px-2 py-0.5 rounded uppercase font-mono">ADMINISTRATORS</span>
                <h3 className="font-display font-semibold text-lg text-[#1D1D1F]">Run Institutions Intelligently.</h3>
                <p className="text-xs text-slate-500 leading-relaxed font-sans">
                  Gain instant access to system auditing logs, departmental grade curves, and early withdrawal risk stats before registration declines start.
                </p>
              </div>
              <span className="text-[10px] text-slate-400 font-mono font-bold tracking-wider">PROTECTS RETENTION HEALTH</span>
            </div>

          </div>
        </div>
      </section>

      {/* MODERN BRUTALLY MINIMAL DIGITAL IDENTITY SECTION */}
      <section className="py-24 bg-[#FAFAFC] border-y border-black/[0.03]" id="identity">
        <div className="max-w-5xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 items-center">
            
            {/* Left Content */}
            <div className="md:col-span-6 space-y-6">
              <span className="text-blue-600 font-mono text-[10px] font-bold uppercase tracking-[0.2em]">Institutional Trust & Security</span>
              <h2 className="text-3xl md:text-4xl font-display font-medium tracking-tight text-[#1D1D1F]">
                Digital Identity. <br />
                Instant Campus Pass.
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed font-sans">
                Never issue plastic widgets or physical school cards again. With secure, mobile-friendly rotating tokens, students verify exam permissions, enter academic laboratory spaces, or borrow books securely within secondary browser windows.
              </p>

              <div className="space-y-3 pt-2 font-mono text-xs text-slate-600">
                <div className="flex items-center space-x-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>Interactive rotating tokens update secure keys every 60s</span>
                </div>
                <div className="flex items-center space-x-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>SSO authentication verifies registration and fee clearance</span>
                </div>
              </div>
            </div>

            {/* Right Content */}
            <div className="md:col-span-6 flex justify-center" id="identity-visual-wrapper">
              <div className="w-full max-w-[320px] bg-[#1a1a1c] text-white rounded-2xl p-6 shadow-xl border border-white/10 flex flex-col justify-between h-[190px]">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[8px] font-mono tracking-widest text-slate-400 block uppercase">
                      SECURE MEMBER IDENTIFICATION
                    </span>
                    <h4 className="text-sm font-display font-bold text-white mt-0.5">
                      State University
                    </h4>
                  </div>
                  <div className="w-6 h-6 rounded bg-white/10 flex items-center justify-center">
                    <GraduationCap className="text-white w-3.5 h-3.5" />
                  </div>
                </div>

                <div className="flex items-center space-x-3.5">
                  <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-650 flex items-center justify-center font-bold text-xs uppercase text-slate-300">
                    SU
                  </div>
                  <div>
                    <h3 className="font-display font-semibold text-sm text-white">Alexis Rivera</h3>
                    <p className="text-[10px] text-slate-400 font-mono tracking-wider mt-0.5">STUDENT // DEP-CS-2026</p>
                  </div>
                </div>

                <div className="flex justify-between items-end border-t border-white/5 pt-3">
                  <span className="text-[9px] text-[#A1A1A6] font-mono uppercase tracking-widest font-bold">Validated Pass</span>
                  <div className="flex items-center space-x-1.5 bg-emerald-500/10 px-2.5 py-0.5 rounded border border-emerald-500/20">
                    <QrCode size={11} className="text-emerald-400 animate-pulse" />
                    <span className="text-[9px] font-mono font-bold text-emerald-400 font-sans">ACTIVE Secure QR</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* FUTURE VISION SECTION */}
      <section className="py-24 bg-white border-b border-black/[0.03]" id="future-vision">
        <div className="max-w-4xl mx-auto px-6 text-center space-y-12">
          <div className="space-y-4">
            <span className="text-blue-600 font-mono text-[10px] font-bold uppercase tracking-[0.2em]">Our Shared Vision</span>
            <h2 className="text-3xl sm:text-4xl font-display font-medium tracking-tight text-[#1D1D1F]">
              The Future of Student Success
            </h2>
            <p className="text-slate-500 text-sm max-w-2xl mx-auto font-sans leading-relaxed">
              We did not build UniERP Pro to add more features. We built it to clear away the digital noise so your campus can thrive.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left pt-6">
            <div className="p-6 rounded-2xl bg-[#FBFBFD] border border-slate-100 space-y-2">
              <h4 className="font-display font-semibold text-slate-900 text-sm">For Students</h4>
              <p className="text-xs text-slate-500 leading-relaxed font-sans">
                A modern university experience where students always know what matters today without checking multiple disjointed portals.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-[#FBFBFD] border border-slate-100 space-y-2">
              <h4 className="font-display font-semibold text-slate-900 text-sm">For Faculty</h4>
              <p className="text-xs text-slate-500 leading-relaxed font-sans">
                A system where professors spend less time filling out spreadsheet formulas and instead offer direct support.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-[#FBFBFD] border border-slate-100 space-y-2">
              <h4 className="font-display font-semibold text-slate-900 text-sm">For Administrators</h4>
              <p className="text-xs text-slate-500 leading-relaxed font-sans">
                A clear, birds-eye view where leaders see enrollment, graduation path blockages, and persistence trends early enough to act.
              </p>
            </div>
          </div>

          <div className="pt-4 font-mono text-[11px] text-blue-600 font-bold tracking-wider uppercase">
            &gt; THAT IS THE FUTURE UNIERP PRO IS BUILDING.
          </div>
        </div>
      </section>

      {/* FINAL CALL TO ACTION */}
      <section className="py-28 bg-[#FBFBFD] text-center border-b border-black/[0.03]">
        <div className="max-w-4xl mx-auto px-6 space-y-8">
          <div className="space-y-3">
            <h2 className="text-3xl sm:text-4xl font-display font-medium tracking-tight text-[#1D1D1F]">
              Unlock Absolute Academic Transparency.
            </h2>
            <p className="text-[#86868B] text-xs sm:text-sm max-w-lg mx-auto font-sans">
              Deploy UniERP Pro to clear the digital noise, elevate student outcomes, and help your entire campus stay connected.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link 
              to="/login"
              id="footer-cta-primary"
              className="w-full sm:w-auto px-10 py-3.5 rounded-full bg-black text-white text-xs font-semibold tracking-tight transition-all shadow-md cursor-pointer hover:bg-slate-900"
            >
              Start With UniERP Pro
            </Link>
            <Link 
              to="/login"
              id="footer-cta-secondary"
              className="w-full sm:w-auto px-10 py-3.5 rounded-full bg-slate-100 text-slate-800 text-xs font-semibold hover:bg-slate-200 tracking-tight transition-all text-center"
            >
              Enter Portal
            </Link>
          </div>

          <div className="pt-6 flex justify-center items-center space-x-1.5 text-[10px] text-slate-400">
            <Lock size={12} strokeWidth={2.5} />
            <span>Secure 256-Bit Institution Sandbox</span>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#1D1D1F] text-slate-400 py-16 text-[11px] font-sans">
        <div className="max-w-5xl mx-auto px-6 space-y-12">
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-left">
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <div className="w-6 h-6 bg-white/10 rounded-md flex items-center justify-center">
                  <GraduationCap className="text-white w-3.5 h-3.5" />
                </div>
                <span className="font-display font-bold text-white text-xs">UniERP Pro</span>
              </div>
              <p className="text-[#86868B] text-xs">
                The modern academic operating system designed around people and institutional performance metrics.
              </p>
            </div>

            <div className="space-y-3">
              <h4 className="text-white font-semibold font-mono uppercase tracking-wider text-[10px]">RESOURCES</h4>
              <ul className="space-y-2 text-[#86868B]">
                <li><a href="#why-institutions-switch" className="hover:text-white transition-colors">Case studies & Retention</a></li>
                <li><a href="#comparison" className="hover:text-white transition-colors">Before & After Studies</a></li>
                <li><a href="#intelligence" className="hover:text-white transition-colors font-sans">Artificial Intelligence</a></li>
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="text-white font-semibold font-mono uppercase tracking-wider text-[10px]">SECURITY & TRUST</h4>
              <ul className="space-y-2 text-[#86868B]">
                <li><p>SSO integration protocol support</p></li>
                <li><p>FERPA & GDPR Compliance certified</p></li>
                <li><p>Automated backup logs standard</p></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center gap-6 text-[#86868B]">
            <p className="font-mono text-center sm:text-left">
              © {new Date().getFullYear()} UniERP Pro Systems, Inc. Operating System For Modern Universities.
            </p>

            <div className="flex space-x-4 font-semibold">
              <a href="#" className="hover:text-white transition-colors">Privacy</a>
              <a href="#" className="hover:text-white transition-colors font-sans">Security</a>
              <a href="#" className="hover:text-white transition-colors">Terms</a>
            </div>
          </div>

        </div>
      </footer>

    </div>
  );
}
