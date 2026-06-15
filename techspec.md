# Technical Specification Document (TechSpec)

## System: UniERP Pro
**Author:** AI Coding Agent  
**Date:** June 11, 2026  
**Status:** Approved / Core Architecture Active  
**Version:** 1.0.0  

---

## 1. Document Purpose
This Technical Specification (TechSpec) provides a comprehensive representation of the system design, data integrity guidelines, API architecture, execution isolation policies, and deployment rules for **UniERP Pro**. It serves as an authoritative architectural blueprint for developers, developers auditing the codebase, and operations personnel.

---

## 2. System Architecture & Component Mapping

UniERP Pro is structured around a high-fidelity, unified **Monolithic Full-Stack Pattern (Express + Vite + React SPA + SQLite)** designed to run within containerized ingress pathways.

```
       ┌────────────────────────────────────────────────────────┐
       │                     Client Browser                     │
       │  (React 18 SPA + Vite Assets + Tailwind + Motion UI)   │
       └───────────────────────────┬────────────────────────────┘
                                   │
                                   ▼ [HTTPS / Port 3000 Ingress]
       ┌────────────────────────────────────────────────────────┐
       │                Express.js Gateway Router               │
       │   - Role-Based Authentication & JWT Middleware         │
       │   - Secure Memory-Sandbox File Buffering (2MB Max)     │
       │   - REST Endpoints (v1 Version Negotiation Engine)     │
       └───────┬───────────────────────────────────┬────────────┘
               │                                   │
               ▼                                   ▼
┌──────────────────────────────┐   ┌────────────────────────────┐
│         Drizzle ORM          │   │   Google GenAI SDK Proxy   │
│ (Type-Safe Query/Write API)  │   │  (gemini-2.5 / gemini-2.0)  │
└──────────────┬───────────────┘   └───────────────┬────────────┘
               │                                   │
               ▼                                   ▼
┌──────────────────────────────┐   ┌────────────────────────────┐
│      Local SQLite Engine     │   │     Gemini API Gateway     │
│   (Relational Data Store)    │   │ (Personal Advisor & Risk)  │
└──────────────────────────────┘   └────────────────────────────┘
```

### 2.1 Component Definitions

*   **Frontend Client:** A React 18 single-page application bundled with **Vite**. UI transitions use `motion/react`, layouts use tailwind utility tokens, and icons are cleanly referenced from `lucide-react`.
*   **Backend Server:** An **Express.js** API proxy binding to `0.0.0.0:3000`. It dynamically serves the compiled frontend assets from `/dist` in production, and integrates Vite's native middleware during development to sustain a single-port full-stack architecture.
*   **Database Interface:** **Drizzle ORM** maps SQLite databases using type-safe schema schemas to enforce zero-leak database operations.
*   **AI Analytics Engine:** Renders recommendation prompts using the official `@google/genai` TypeScript SDK referencing the server's securely bound proxy variables, never leaking keys to client inspect tools.

---

## 3. Database Schema & Data Integrity Model

UniERP Pro implements standard relational integrity layers on top of a highly optimized **SQLite** engine. Keys are automatically validated across database tiers.

### 3.1 Entity Relationship Diagram (ERD)

```
                            ┌────────────────┐
                            │     users      │
                            └───────┬────────┘
                                    │ (1:1)
                                    ▼
       ┌───────────┐        ┌────────────────┐        ┌───────────┐
       │departments│◄───────┤    students    ├───────►│  batches  │
       └─────┬─────┘ (M:1)  └───────┬────────┘ (M:1)  └─────┬─────┘
             │                      │                       │
             │ (1:M)                │ (1:M)                 │ (1:M)
             ▼                      ▼                       ▼
       ┌───────────┐        ┌────────────────┐        ┌───────────┐
       │  courses  │◄───────┤  enrollments   ├───────►│timetables │
       └───────────┘ (M:1)  └────────────────┘ (M:1)  └───────────┘
```

### 3.2 Relational Tables Schema Spec

#### 3.2.1 `users`
Tracks general identity and credential indexes.
*   `id` (INTEGER, Primary Key, Auto-Increment)
*   `email` (TEXT, Unique Index, Not Null)
*   `password` (TEXT, Not Null, BCrypt hash representation)
*   `fullName` (TEXT, Not Null)
*   `role` (TEXT Enum: `"admin" | "faculty" | "student"`, Not Null)
*   `verificationHash` (TEXT, UUID Representation, Not Null)
*   `isEmailVerified` (BOOLEAN, Default: `true` for imported, `false` for self-register)
*   `isOnboarded` (BOOLEAN, Default: `false`)

#### 3.2.2 `departments`
*   `id` (INTEGER, Primary Key, Auto-Increment)
*   `name` (TEXT, Not Null, Unique)
*   `code` (TEXT, Not Null, Unique, e.g., `"CS"`, `"ME"`)

#### 3.2.3 `batches`
Academic cohort timelines grouped by start and target completion metrics.
*   `id` (INTEGER, Primary Key, Auto-Increment)
*   `name` (TEXT, Not Null)
*   `departmentId` (INTEGER, ForeignKey -> `departments.id`, OnDelete Cascade)
*   `startYear` (INTEGER, Not Null)
*   `endYear` (INTEGER, Not Null)

#### 3.2.4 `students`
Provides academic demographics and tracks balance milestones.
*   `id` (INTEGER, Primary Key, Auto-Increment)
*   `userId` (INTEGER, ForeignKey -> `users.id`, OnDelete Cascade)
*   `rollNumber` (TEXT, Not Null, Unique Index, eg. `CS-2024-001`)
*   `departmentId` (INTEGER, ForeignKey -> `departments.id`)
*   `batchId` (INTEGER, ForeignKey -> `batches.id`)
*   `email` (TEXT, Not Null)
*   `phone` (TEXT, Not Null)
*   `enrollmentDate` (INTEGER/Date, Default: Current timestamp)
*   `feeStatus` (TEXT: `"pending" | "partial" | "paid"`, Default: `"pending"`)
*   `tempPassword` (TEXT, Optional, used during onboarding handoff)
*   `gpa` (REAL, Default: `0.0`)
*   `attendanceRatio` (REAL, Default: `1.0`)

#### 3.2.5 `courses`
*   `id` (INTEGER, Primary Key, Auto-Increment)
*   `name` (TEXT, Not Null)
*   `code` (TEXT, Not Null, Unique, e.g., `"CS-101"`)
*   `departmentId` (INTEGER, ForeignKey -> `departments.id`)
*   `credits` (INTEGER, Default: `3`)
*   `syllabusMilestone` (INTEGER, Default: `0` representing ongoing milestones)

#### 3.2.6 `enrollments`
Links academic performance to student rosters.
*   `id` (INTEGER, Primary Key, Auto-Increment)
*   `studentId` (INTEGER, ForeignKey -> `students.id`, OnDelete Cascade)
*   `courseId` (INTEGER, ForeignKey -> `courses.id`, OnDelete Cascade)
*   `grade` (TEXT)
*   `gradeStatus` (TEXT Enum: `"draft" | "submitted" | "approved"`, Default: `"draft"`)
*   `gradeVerificationHash` (TEXT, Cryptographic Hex signature)

#### 3.2.7 `transactions`
Provides secure and auditable double-entry accounting records.
*   `id` (INTEGER, Primary Key, Auto-Increment)
*   `studentId` (INTEGER, ForeignKey -> `students.id`)
*   `amount` (REAL, Positive Numeric Value)
*   `type` (TEXT Enum: `"credit" | "debit"`, Not Null)
*   `status` (TEXT Enum: `"pending" | "completed"`, Default: `"completed"`)
*   `timestamp` (INTEGER/Date, Default: Current timestamp)
*   `description` (TEXT)

#### 3.2.8 `attendances`
Tracks course participation levels.
*   `id` (INTEGER, Primary Key, Auto-Increment)
*   `enrollmentId` (INTEGER, ForeignKey -> `enrollments.id`, OnDelete Cascade)
*   `date` (INTEGER/Date, Not Null)
*   `status` (TEXT Enum: `"present" | "absent" | "excused"`, Not Null)

---

## 4. API Interface & Versioning Specifications

All api pathways interface behind a smart routing middleware ensuring zero-downtime api version migrations.

### 4.1 Header & Parameter Precedence Parsing Matrix

The route negotiation engine dynamically parses in-flight queries following these priority tiers:
1.  **URI Matching Segment:** Pathnames containing `/api/(v[0-9]+)/` are intercepted, mapped internally, and processed.
2.  **Explicit Version Headers:** Parses headers matching `X-API-Version` (eg. `"v1"` or `"1"`).
3.  **Accept Negotation Headers:** Inspects headers matching standard academic media types: `Accept: application/vnd.unierp.v1+json`.

### 4.2 Dynamic Debug Tracking Headers
Every API response returned to active client dashboards automatically populates tracking parameters:
*   `X-API-Version`: Currently resolved active version (e.g., `v1`).
*   `X-API-Supported-Versions`: Array representation of currently running versions: `["v1"]`.
*   `X-API-Deprecated-Versions`: Active warnings highlighting deprecated engines scheduled for sunset.

---

## 5. Security & Isolation Controls

### 5.1 Sandbox File Ingestion Rules
Bulk processing pathways (e.g. `/api/admin/bulk-import`) handle file drops within structured memory-safe environments:
*   **Memory Bound Verification:** Upload boundaries enforce strict 2 Megabytes configurations (`fileSize: 2097152`) restricted to single-file buffers.
*   **Payload Extension Audit:** Direct blocks trigger if file payloads contain multiple period indicators (e.g. `roster.csv.js`).
*   **MIME/Type Checks:** Filename suffix must match `.csv` while matching actual HTTP Content-Type tags (`text/csv`, `text/plain`, `application/vnd.ms-excel`).

### 5.2 Executable Signature Isolation Engine (Magic Byte Verification)
Prior to processing, files are scanned for standard binary signatures:

| Target Context | Hex Signature | Action |
| :--- | :--- | :--- |
| **Windows Executables** | `[0x4D, 0x5A]` ("MZ") | Block Upload |
| **Linux Executables** | `[0x7F, 0x45, 0x4C, 0x46]` ("ELF") | Block Upload |
| **Compiled Java bytecode** | `[0xCA, 0xFE, 0xBA, 0xBE]` ("CAFEBABE") | Block Upload |
| **Shell wrappers** | `[0x23, 0x21]` ("#!") | Block Upload |
| **macOS Executables** | `0xFEEDFACE` / `0xFEEDFACF` ("Mach-O") | Block Upload |

Additionally, if non-printable control characters exceed **5%** of the scanned buffer block, the platform flags the file as an obfuscated binary vector and cancels ingestion instantly.

---

## 6. Key Application Workflows

### 6.1 Interactive Onboarding
1.  **Ingestion:** Upon bulk user creation or first self-registration, the student record contains `isOnboarded: false`.
2.  **Route Locking:** Route middlewares block dashboard queries and redirect the browser viewport instantly to an Onboarding Form.
3.  **Data Capture & QR Generation:** The student inputs a phone number, bio, and uploads a profile image. On submission:
    *   The system generates a high-definition **Digital ID Card** matching the user profile.
    *   It renders an encrypted, server-side generated **QR Code** mapping the unique institutional student ID key.
    *   `isOnboarded` is toggled to `true`.

### 6.2 AI Academic Recommendation Engine
*   **Integrative Client Interface:** Students access a dedicated Advisor Tab requesting personalized support.
*   **Server Processing Pipeline:** The Express proxy wraps the secure `GEMINI_API_KEY` and passes the student's dynamic dataset (enrolled courses, milestone achievements, current weighted GPA, and attendance percentages) to Google's Gemini LLM.
*   **Strict Security Isolation:** The Gemini API key is *never* exposed to the client-side bundles; the API router translates prompt instructions on the Node runtime layer, delivering pure JSON recommendations back to the client interface.

### 6.3 Financial Double-Ledger Engine
*   **Balance Instantiation:** Real-time bills compare dynamic student profiles against batch tuition configurations. If no structural configurations are identified, the system defaults to a baseline balance of `$25,000.00`.
*   **Atomic Credit / Debit Routing:** When students submit fee transactions via the interactive transaction panel:
    *   An atomic, signed transaction log is committed inside the `transactions` table.
    *   The student's `feeStatus` updates dynamically from `"pending"` -> `"partial"` -> `"paid"` based on whether cumulative transactions cover outstanding bills, preventing double-payment duplicates.

---

## 7. Build, Packaging, & Deployment Specifications

### 7.1 Compiler Requirements
The compiled container payload builds using twin build steps:
```bash
npm run build
```
This single command automates:
1.  **Frontend Bundling:** Vite compiles CSS variables and builds optimization graphs inside `/dist`.
2.  **Backend Bundling:** `esbuild` bundles TypeScript server files, maps relative path declarations, and compiles a single standalone CJS file: `/dist/server.cjs`.

### 7.2 Run Command Environment
In production environments, the container initializes via:
```bash
node dist/server.cjs
```
This approach completely avoids Node ESM relative directory limits, reduces runtime filesystem lookups, and simplifies performance profiling.
