# Product Requirements Document (PRD)

## Project Name: UniERP Pro
**Author:** AI Coding Agent  
**Date:** June 5, 2026  
**Status:** Comprehensive / Baseline Complete  
**Version:** 1.0.0  

---

## 1. Executive Summary & Vision
**UniERP Pro** is a high-fidelity, professional-grade University Enterprise Resource Planning (ERP) platform. Built upon an elegant, minimalist **Apple-inspired aesthetic**, the application combines academic record-keeping, core administrative scheduling, financial processing, and security-first integrations into a cohesive, lightning-fast digital workspace. 

The software empowers educational institutions by streamlining complex processes—such as student onboarding, timetable generation, grading, attendance tracking, and tuition transactions—while utilizing modern AI strategies to provide proactive academic recommendations and predict "at-risk" student behavior.

---

## 2. Key Objectives & Design Philosophy
*   **Aesthetic Distinction:** Replaces typical, cluttered enterprise interfaces with a high-contrast, spacious, layout leveraging refined font pairing (Inter & JetBrains Mono), smooth state transitions (using `motion`), select light-theme canvases, and responsive grid layouts.
*   **Security & Integrity First:** Enforces role-based access control, cryptographic verification tokens for grades and enrollment, sandboxed file uploads with byte-signature executable screening, and robust API version isolation.
*   **Resiliency & Scalability:** Designed as a unified full-stack application (SQLite + Drizzle ORM + Express + React SPA) with minimal cold-start times and strict server-authoritative routing.

---

## 3. User Roles & Access Control Matrix

The platform is strictly bounded by three primary user roles: **Admin**, **Faculty**, and **Student**. Below is the authorization mapping:

| Module / Action | Admin | Faculty | Student | Details / Auth Rules |
| :--- | :---: | :---: | :---: | :--- |
| **System Settings & Seeding** | Yes | No | No | Create baseline system departments, batches, and mock scenarios. |
| **User/Staff Management** | Yes | No | No | Reset user passwords, view and audit system accounts across roles. |
| **Bulk CSV Imports** | Yes | Yes | No | Import list of students and faculty members in bulk via validated uploads. |
| **Course & Timetable Creation** | Yes | Yes | No | Create courses, assign faculty, set rooms, design complex timetables. |
| **Timetable Viewing** | Yes | Yes | Yes | Students view customized cohort timetables; faculty view teaching blocks. |
| **Enrollment Administration** | Yes | Yes | No | View all student enrollments, modify enrollment status, apply final grades. |
| **Student Grading Panel** | Yes | Yes | No | Enter grade records with a generated verification hash for record safety. |
| **Finance & Transactions View** | Yes | Yes | Yes | Student views personal credits/debits; Staff view global transaction audit. |
| **Fee Payment Terminal** | No | No | Yes | Pay outstanding tuition fees online using an interactive transaction desk. |
| **Attendance Verification** | No | Yes | Yes | Faculty submit class registers; Students view cumulative statistics. |
| **AI Academic Advisor** | No | No | Yes | Personalized advice generated via Gemini based on enrolled courses and GPA. |
| **Institutional Analytics** | Yes | Yes | No | Global dashboard stats, At-Risk Student warnings, and Course performance. |

---

## 4. Functional Specifications by Module

### 4.1 Onboarding & Authentication
*   **Two-Phase Registration/Login:** Classic secure login requiring standard email/password authentication.
*   **Student Onboarding Flow:** Any newly registered student accounts are flagged with `isOnboarded: false` and are redirected to a forced onboarding form (requesting Phone number, bio, profile picture upload) before rendering dashboard access.
*   **Cryptographic Account Verification:** Generates an unique hashed verification token for validating student records.

### 4.2 Academic Setup & Multi-Cohort Timetabling
*   **Hierarchy Architecture:** Standardized structure matching `Departments` $\rightarrow$ `Batches` (associated with academic timeline years) $\rightarrow$ `Students` and `Courses`.
*   **Dynamic Interactive Schedules:** Staff specify courses, schedule rooms, and map day-of-week slots. Students enjoy a customized schedule viewer grouped cleanly by day.

### 4.3 Secure Storage & File Upload Engine
*   **2MB Strict Upload Ceiling:** Restricts bulk student/faculty imports or academic profile document sizes to under `2MB` per request.
*   **Double-Extension and Filename Sanitization:** Mitigates namespace attacks and folder traversals by filtering multi-period filenames (`.csv.exe`, `..`) and stripping malicious path operators (`/`, `\`).
*   **Isolate Executable Binary Headers:** Runs a pre-parse buffer verification scanning files for binary magic numbers:
    *   `MZ` (Windows executables)
    *   `ELF` (Linux executable files)
    *   `CAFEBEBE` (Java compiled class files)
    *   `#!` (Bash/Scripting shebangs)
    *   `FEEDFACE` / `FEEDFACF` (macOS Mach-O binaries)
    *   *High-density unprintable character check (>5% binary controls)*
*   **MIME Alignment:** Validates incoming requests to ensure file headers exactly align with true `.csv` MIME-types (`text/csv`, `text/plain`, `application/vnd.ms-excel`).

### 4.4 Academic Performance & Digital Identity
*   **Dynamic Identity Card Generator:** Instantly renders a modular, digital institutional ID Card for students, equipped with a live, server-side generated secure registration **QR Code** utilizing the student's unique enrollment profile.
*   **Official Digital Marksheets:** Compiles and displays student semester GPAs alongside dynamic table outputs of completed classes, grades, and certification hash badges.

### 4.5 Financial Transaction System
*   **Credit/Debit Double-Audit:** All transactions are logged inside a static ledger linking directly to student profiles. 
*   **Direct Fee Resolution:** Real-time billing system tracks tuition balances. Students pay down outstanding charges directly inside the portal, automatically reflecting on global ledger balances.

### 4.6 AI Personal Academic Advisor & Risk Engine
*   **Gemini AI Recommendations:** Seamless backend proxy integrating with the Google Gemini API to analyze current course selections and cumulative GPA. It returns curated advice on workload limits, subject selection, and career pathways.
*   **Predictive "At-Risk" Diagnostics:** Faculty and Admins can query an analytics interface highlighting students with soft parameters (low GPAs combined with poor attendance ratios) to prevent failures before midterm thresholds.

### 4.7 Operational Actionability & "Next-Action" Ergonomics (v1.1 Updates)
*   **Optional Syllabus Pace Incrementer:** Integrates the Attendance and Syllabus subsystems without forcing assumptions. When submitting session registers, Faculty can toggle the checkpoint checkbox: `"Advance course milestone pace with this session (+1 Lecture Milestone)"`. If unchecked, attendance is registered without shifting course milestone metrics prematurely (ideal for guest lectures, assessment blocks, or review labs).
*   **Categorized Registrar Clearance Tabs:** Avoids "Everything Queue" fatigue by grouping and classifying incoming overrides, exemptions, and clearance locks into four clear administrative lanes: *All Clearances*, *Academic & Overloads*, *Finance & Waivers*, and *Medical & Attendance*. Grouping allows admins to process items in batches according to their functional division.
*   **Cohort Attention Triggers (Faculty Homepage):** Moves past static spreadsheet lists to represent students on the brink of risk. Surfaces exact indicators (e.g., *Attendance Declining*, *Grades falling below threshold*, or *Idle LMS Engagement*) coupled with rapid actions like `"Issue Alert"`, `"Recommend Tutoring"`, and `"Request Override"`.
*   **Executive Priority Focus Hero:** Replaces passive "wallpaper density counters" or generic statistics cards at the top of the Admin dashboard with a bold, high-contrast, single-source operational focal point highlighting the day's highest-cost failure vector (such as an active *$44,200 clearing deficit* audit block within the Department of Engineering).

---

## 5. Non-Functional & System Architecture Requirements

### 5.1 Technology Stack
*   **Client Interface:** React 18+ (SPA) managed by the Vite development environment. Fully styled using Tailwind CSS and utility primitives.
*   **Backend Server:** Express.js serving as the robust HTTP REST API proxy host on port `3000`.
*   **Relational Storage Mapping:** SQLite Engine interfaced directly with Drizzle ORM to ensure complete type safety, automated migrations, and seed automation.

### 5.2 API Architecture & Versioning Specification
*   **Accept and Header Negotiation System:** Implements an automated version negotiator parsing inbound incoming client calls.
*   **Version Precedence Rules:** 
    1.  *URI Prefix:* Inspects path names matching `/api/(v[0-9]+)/...` to rewrite internally.
    2.  *Custom Headers:* Examposes `X-API-Version: v1`.
    3.  *Accept Header Standards:* Utilizes academic content typing, matching `Accept: application/vnd.unierp.v1+json`.
*   **Internal Rewriter:** Modulates requested versioned routes internally to avoid breaking backend path configurations.
*   **Deprecation Policy:** Outputs active debugging headers (`X-API-Version`, `X-API-Supported-Versions`) warning clients of current status and planned End-of-Life parameters (`2028-12-31`).

### 5.3 CI/CD & Scan Automations
*   **Dependabot Maintenance:** Configured daily package-ecosystem tracking checks across root files to prevent downstream security breaches from obsolete packages.
*   **Automated Continuous Audit Scheduler:** A weekly continuous integration pipeline executing `npm audit --audit-level=high` and executing dynamic security checks on active GitHub pull requests.
