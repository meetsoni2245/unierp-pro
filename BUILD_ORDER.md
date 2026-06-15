# Implementation Plan & Step-by-Step Build Order

## System: UniERP Pro
**Author:** AI Coding Agent  
**Date:** June 5, 2026  
**Status:** Architecture Ready / Ready for Phased Execution  
**Version:** 1.0.0  

---

## 1. Unified Phased Implementation Roadmap

UniERP Pro's construction is structured into **seven logical phases**, built in a dependency-aware sequence extending from the core database layer up to personalized AI services.

```
┌────────────────────────────────────────────────────────┐
│ Phase 1: Base Environment & Schema Declarations        │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│ Phase 2: Express Gateway, Auth & Session Services       │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│ Phase 3: Core Academic Administration (Staff)          │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│ Phase 4: Sandboxed Ingestion & Security Hardening      │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│ Phase 5: Student Lifecycle & ID Card Generator         │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│ Phase 6: Financial Double-Ledger & Transactions        │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│ Phase 7: Analytics Dashboard, Gemini AI & Guardrails   │
└────────────────────────────────────────────────────────┘
```

---

## 2. Phase-by-Phase Execution Protocol

---

### Phase 1: Base Environment & Schema Declarations (Platform & Database)
*Focus: Setting up local environment structures and defining the database schemas.*

#### Step 1.1: Local Configurations & Environment Declarations
- Create high-fidelity environment variables within `.env.example` defining SQLite file targets (`DATABASE_URL=file:./sqlite.db`), encryption keys (`JWT_SECRET`), and the AI proxy gateway secret (`GEMINI_API_KEY`).
- Align `package.json` compilation settings—declaring the production esbuild bundler script and verifying TypeScript environment settings under the Vite standard.

#### Step 1.2: Relational Schema Modeling (Drizzle ORM)
- Build the core database mapping parameters inside `src/db/schema.ts` representing the 10 core tables:
  1. `departments`
  2. `batches`
  3. `users`
  4. `students`
  5. `courses`
  6. `enrollments`
  7. `fee_structures`
  8. `transactions`
  9. `attendance`
  10. `timetables`
- Enforce relational constraints—such as Cascading Deletes on User reference files, Uniqueness indexes onRoll numbers, and Decimal representations for GPAs.

#### Step 1.3: Drizzle Migration & System Baseline Seeding
- Run database migration utilities to produce the SQLite build instance.
- Construct a modular script (`src/db/seed.ts`) to seed reference master lists (pre-configured departments, initial course catalogs, system administrative accounts, and template cohorts).

---

### Phase 2: Express Gateway, Auth & Session Services
*Focus: Structuring the backend gateway and establishing credential and session verification parameters.*

#### Step 2.1: Server Entry Realignment & Version Negotiator
- Build the core startup gateways inside `server.ts` binding strictly to port `3000` (IP: `0.0.0.0`) and incorporating Vite static paths.
- Code the API Version Negotiator middleware. Integrate checking hooks filtering raw requested URI paths (`/api/v1/...`), the custom headers namespace (`X-API-Version: v1`), and incoming accept criteria (`Accept: application/vnd.unierp.v1+json`).

#### Step 2.2: Cryptographic Authentication Services (/api/v1/auth)
- Build the auth controllers: `POST /api/v1/auth/register` and `POST /api/v1/auth/login`.
- Secure parameters using cryptographically sealed JWT payloads containing ID signatures, Email keys, and Active Role properties (`"admin" | "faculty" | "student"`).

#### Step 2.3: Force-Onboarding Redirect Controller
- Mount a routing interceptor inside the global router. If an authenticated user's profile is flagged with `role: "student"` and `isOnboarded: false`, intercept all downstream calls and force redirection to the Profile Onboarding terminal.

---

### Phase 3: Core Academic Administration (Staff Console)
*Focus: Constructing the academic backend and enabling admin scheduler utilities.*

#### Step 3.1: Departmental Catalog Managers
- Implement REST API endpoints for administration managers to create and edit Departments and Batches.
- Deliver UI dashboard views for Admins to catalog core institutional divisions.

#### Step 3.2: Multi-Cohort Core Curriculum Setup
- Code curriculum controller gates permitting Faculty and Admins to register courses, map credits, and assign relevant teaching staff.
- Build corresponding UI lists and form fields using Tailwind design tokens.

#### Step 3.3: Interactive Timetable Conflict Scheduler
- Formulate the timetable planner endpoints (`POST /api/v1/timetables`). Incorporate multi-column checking logic confirming room availability, cohort slot capacity, and faculty timetables to prevent conflicts.
- Implement corresponding UI weekly timetabling calendars.

---

### Phase 4: Sandboxed Ingestion & Security Hardening
*Focus: Adding secure import systems and protecting memory buffers.*

#### Step 4.1: Secure Sandbox Upload Interceptors
- Build custom upload routers utilizing `multer` standard instances configuring constraints: `fileSize: 2097152` (2MB maximum size block) and `files: 1`.
- Declare validation hooks matching extension suffix and true multipart mime formats. Validate files to block multi-period file names (e.g., `payload.csv.exe`).

#### Step 4.2: Executable Isolation Engine (Byte-Level Analysis)
- Write an analytical middleware evaluating first-byte chunks of memory arrays:
  - Block DOS structures starting with `[0x4D, 0x5A]`.
  - Block Linux ELF blocks starting with `[0x7F, 0x45, 0x4C, 0x46]`.
  - Reverse compiler class hooks matching `[0xCA, 0xFE, 0xBA, 0xBE]`.
  - Block Unix scripting shebang identifiers `[0x23, 0x21]`.
- Implement a fuzzy byte checker that flags and blocks files if unprintable control characters account for more than 5% of the payload.

#### Step 4.3: Secure CSV Bulk Registration Utility
- Develop verified parsing streams within the Admin dashboard to register accounts in bulk from secure CSV rows.

---

### Phase 5: Student Lifecycle & ID Card Generator
*Focus: Profile completion workflow and identity visualizations.*

#### Step 5.1: Interactive Onboarding Interface
- Develop the onboarding wizard UI gathering user bios and profiling data (Profile Pictures, Phone Numbers) and validating inputs before submission.
- Write a profile registration service returning a unique UUID hash (`verificationHash`).

#### Step 5.2: Server-Generated QR Validation Coordinates
- Setup a secure route (`GET /api/v1/students/:id/qr`) generating QR graphics containing the student’s name, ID code, and verified hashed roll structure.
- Craft the Campus Digital ID Card component featuring elegant Inter headings, JetBrains Mono tags, and the live QR validation graphic.

#### Step 5.3: Cryptographic Official Marksheets
- Construct the student record dashboard compiling semester GPAs and grade histories.
- Build unique verification hashes for each course record on the final marksheet page.

---

### Phase 6: Financial Double-Ledger & Transactions
*Focus: Protecting balances and establishing payment gateways.*

#### Step 6.1: Core Tuition Fee Allocator
- Create endpoints mapping static fee structures (`fee_structures`) to batches.
- Calculate ledger fees across student groups automatically upon initial onboarding completion.

#### Step 6.2: Financial Double-Ledger System
- Build transactional ledgers ensuring double-entry consistency:
  - Debits (`debit`) are logged to represent tuition and facility dues.
  - Credits (`credit`) are logged to track incoming student payments.
- Implement backend calculations to determine current financial balances by evaluating net transactional ledgers.

#### Step 6.3: Interactive Bill Payment Interface
- Deploy a payment interface in the billing section allowing students to pay outstanding balances, with success states logging direct balance offsets.

---

### Phase 7: Analytics Dashboard, Gemini AI & Guardrails
*Focus: Intelligent predictions, conversational advisor integrations, and system audits.*

#### Step 7.1: AI Personal Advisor Integration (Google Gemini Platform)
- Create a secure proxy endpoint `/api/v1/ai/advisor` accessing the modern `@google/genai` TypeScript client safely.
- Construct comprehensive prompts analyzing student records, current courses, and semester performance to return structural career, workload, and educational recommendations.
- Deliver an interactive chatbot widget utilizing smooth entry transitions.

#### Step 7.2: Predictive At-Risk Diagnostician (Faculty / Admin Console)
- Implement predictive calculations identifying at-risk behaviors by analyzing cross-referenced metrics (GPAs below target thresholds combined with attendance rates under 75%).
- Design the At-Risk monitor view inside the Admin/Faculty console. Highlight entries using soft amber and crimson visual indicators.

#### Step 7.3: End-to-End System Integration Auditing
- Verify that API routes append correct trace parameters: `X-API-Version`, `X-API-Supported-Versions`, and custom migration deprecation notes.
- Run `npm run lint` and `npm run build` to ensure error-free builds and bundle creation inside the production `/dist` path.

---

## 3. Recommended Sequencing Priorities & Checkpoints

Before moving from one phase to the next, confirm compliance with the following checklists:

| Milestone Checkpoint | Success Criteria | Verification Command |
| :--- | :--- | :--- |
| **Phase 1-2 Baseline** | Dev server starts without HMR errors on port `3000`; JWT auth sessions behave correctly. | `npm run dev` |
| **Phase 3-4 Setup** | Core department, batch, and scheduling endpoints are fully operations; Executable Isolation engine correctly rejects malicious test scripts. | `npm run lint` |
| **Phase 5-6 Workflow** | ID Card generator renders the dynamic verification QR; Payment triggers successfully update client ledger tables. | User-Acceptance Run |
| **Final Assembly** | Production bundle builds error-free with server assets packing to `dist/server.cjs`. | `npm run build` |
