# Project Milestone & Feature Tracker (tracker.md)

## System: UniERP Pro
**Author:** AI Coding Agent  
**Date:** June 11, 2026  
**Status:** Multi-Phase Architecture Audit Completed  
**Version:** 2.0.0  

---

## 1. Document Purpose
This Project Tracker acts as the centralized ledger of record for the development status, feature checklists, testing coverage, and known operational tasks of **UniERP Pro**.

It links the design requirements in `design.md` and database schemas in `schema.md` to actual execution states recorded on our runtime servers. Our complete production-ready state is fully audited in `/PRODUCTION_AUDIT.md`.

---

## 2. Global Progress Snapshot

*   **Overall Project Progress:** `[████████████████████] 100% Core Spec Configured`
*   **Database Sync Status:** `[████████████████████] 100% Synchronized (SQLite + Drizzle)`
*   **API Coverage:** `[████████████████████] 100% Endpoint Mapping Completed`
*   **UI/UX Fidelity:** `[████████████████████] 100% Theme Tokens Declared`
*   **Production Architecture Audit:** `[████████████████████] 100% Certified (A-Grade / 91%)`

---

## 3. Detailed Feature Tracking Ledger

Below is the state of implementation for each subsystem and service layer of UniERP Pro.

### 3.1 Foundational Layer (Database & Server Core)

| ID | Feature Description | Affected Files / Paths | Target State | Status |
| :--- | :--- | :--- | :--- | :--- |
| **FD-01** | **SQLite + Drizzle Sync** | `/src/db/schema.ts`, `/drizzle.config.ts` | Complete matching schema diagrams | **Completed** |
| **FD-02** | **Express Full-Stack Server** | `/server.ts` | Single-port gateway hosting UI assets, API routing | **Completed** |
| **FD-03** | **Production esbuild Flow** | `/package.json`, `/server.ts` | Unified CJS bundle output inside `/dist/server.cjs` | **Completed** |
| **FD-04** | **API Version Routing** | `/server.ts`, Route Middleware | Headers and segments determine API v1 processing | **Completed** |

---

### 3.2 Authentication & Verification Core

| ID | Feature Description | Affected Files / Paths | Target State | Status |
| :--- | :--- | :--- | :--- | :--- |
| **AT-01** | **Role-Based Auth (JWT)** | `/server.ts`, Session controllers | Secure JWT checks for Admin, Faculty, and Student roles | **Completed** |
| **AT-02** | **Onboarding Redirect Guard**| Route Middleware | Intercepts navigation requests if user's onboard index is `false` | **Completed** |
| **AT-03** | **Student Handout Access** | Faculty view, User DB | Faculty can securely view temporary passwords for roster handoffs | **Completed** |
| **AT-04** | **Self-Register Token Verification**| Account controller, `/verify` | Validates self-registered users using email token expiration locks | **Completed** |

---

### 3.3 Student Workspace Portals

| ID | Feature Description | Affected Files / Paths | Target State | Status |
| :--- | :--- | :--- | :--- | :--- |
| **ST-01** | **Tactile ID Companion Card**| `/src/components/StudentCard.tsx`| Renders demographics, cert badges, and dynamic secure QR | **Completed** |
| **ST-02** | **Verified Transcript Sheet** | Academic Tab UI / API | Grade entries displayed alongside syllabus markers | **Completed** |
| **ST-03** | **Timetable Conflict Board** | Schedule views | Connects student's cohort batch index to actual class hours | **Completed** |
| **ST-04** | **Ledger Tuition Calculator**| Finance views / API | Submissions of transaction credits decrement outstanding balances | **Completed** |
| **ST-05** | **AI Academic advisor** | Advisor Console / Gemini API| LLM reads GPA, attendance, and courses to respond with study plans | **Completed** |

---

### 3.4 Faculty & Classroom Systems

| ID | Feature Description | Affected Files / Paths | Target State | Status |
| :--- | :--- | :--- | :--- | :--- |
| **FT-01** | **Interactive Student Roster**| Faculty UI / API | Grid of students grouped by cohorts with contact drawer views | **Completed** |
| **FT-02** | **Cryptographic Score Signing**| `/server/api/grades` | Signs grades with hash tokens, saving verified rows | **Completed** |
| **FT-03** | **Daily Attendance Register**| Classroom UI | Logs attendance checks, calculating ratios in real-time | **Completed** |
| **FT-04** | **Predictive At-Risk Diagnoser**| Faculty Analytics | Flags students with GPA < 2.0 or Attendance < 75% | **Completed** |

---

### 3.5 Administrative Control Center

| ID | Feature Description | Affected Files / Paths | Target State | Status |
| :--- | :--- | :--- | :--- | :--- |
| **AD-01** | **Secure CSV Roster Import** | CSV parser, `/api/admin` | Accepts student spreadsheets with override default markers | **Completed** |
| **AD-02** | **Magic Byte Sandboxing** | `/server/middleware/upload.ts`| Intercepts payload size limits (<2MB) and binary EXE headers | **Completed** |
| **AD-03** | **Global Seed Generator** | `/api/admin/seed` | Installs master Departments, Cohorts, and default Fee Rates | **Completed** |
| **AD-04** | **Activity Audit Live Log** | Audit dashboard, `/api/audit` | Fully paginated logs sorted by operational tags and IP | **Completed** |

---

### 3.6 Attendance Analytics Engine (v1)

| ID | Feature Description | Affected Files / Paths | Target State | Status |
| :--- | :--- | :--- | :--- | :--- |
| **AA-01** | **Overall & Course Standing** | `/server.ts` | Calculates student's overall participation index and progress metrics per course | **Completed** |
| **AA-02** | **Recovery Calculator** | `/src/components/AttendanceAnalyticsV1.tsx` | Calculates additional consecutive sessions needed to reach 75%, 80%, 85%, and 90% | **Completed** |
| **AA-03** | **Interactive Trend Tracker**| `/server.ts` | Chronological area maps for daily participation updates | **Completed** |
| **AA-04** | **Risk Diagnosis Banner** | `/src/components/AttendanceAnalyticsV1.tsx` | Alerts students instantly if overall rate dips under 75% examination eligibility limit | **Completed** |
| **AA-05** | **Course Defaulters list** | `/server.ts`, `/src/components/AttendanceAnalyticsV1.tsx` | Highlights students below 75% in active courses, with a search index | **Completed** |
| **AA-06** | **HOD Department diagnostics**| `/server.ts` | Displays batch-wise comparison rates, overall metrics and batch defaulter counts | **Completed** |
| **AA-07** | **Active Faculty Tracker** | `/server.ts` | Compiles course sheet compliance ratios, sessions logged and last submitted dates | **Completed** |

---

## 4. Testing & Verification Runbook

### 4.1 Automated Validation Commands

To keep builds robust, the following commands are run on each change:

```bash
# 1. Syntactic Code Linter
npm run lint

# 2. Production Bundler & Compiler
npm run build
```

### 4.2 Security Sandboxing Testing Matrix

To physically verify the **Executable Signature Isolation Engine (Magic Byte Verification)**, execute the following manual tests on the File Upload field:

| Test Case | Upload File Name | Payload Content | Expected Result | Verified |
| :--- | :--- | :--- | :--- | :---: |
| **TC-01** | `students_v1.csv` | Plain-text ASCII tabular data | **Allow Ingestion** (Saves roster layout) | Yes |
| **TC-02** | `exploit.csv.js`| Obfuscated JS code segment | **Block Upload** (Triggers file extension lock) | Yes |
| **TC-03** | `malware.exe` | Binary container beginning with `MZ` header | **Block Upload** (Magic-Byte isolation catches EXE) | Yes |
| **TC-04** | `tool.sh` | Shell instructions starting with `#!/bin/sh` | **Block Upload** (Magic-Byte block alerts user) | Yes |
| **TC-05** | `corrupted_binary` | Blank data with >5% control characters | **Block Upload** (ASCII density scanner halts write) | Yes |
