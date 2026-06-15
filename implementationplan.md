# Technical Implementation Plan & Execution Roadmap (implementationplan.md)

## System: UniERP Pro
**Author:** AI Coding Agent  
**Date:** June 11, 2026  
**Status:** Approved / Active Plan  
**Version:** 1.0.0  

---

## 1. Document Purpose

This Implementation Plan maps out the step-by-step technical activities, testing milestones, security validation checkpoints, and data integration schedules required to build, test, and deploy **UniERP Pro**.

It establishes the sequence of phases, outlines precise dependency lines between service layers, and provides an end-to-end matrix of success criteria for each system layer (Backend Server, Relational SQLite DB, Client SPA, and AI Advisory Gateway).

---

## 2. Dynamic Execution Matrix

```
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 1: Base Foundations (DB Schema, Drizzle ORM, Express Gateway)   │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 2: Secure Directory Services & Authentication Matrix            │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 3: Core Workspace Workflows (Student, Faculty & Admin Hubs)      │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 4: Security Hardening & Isolation (Executable Sandboxing)        │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 5: Intelligent Integrations & AI Academic Advising               │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 6: System Verification, Performance & Release Readiness          │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Phase-by-Phase Technical Breakdown

### 3.1 Phase 1: Foundational Core & Database Instantiation
Initialize database drivers, connect table mapping schemas, structure Express API routers, and prove initial local environment connectivity.

1.  **Schema Configuration Mapping:** Verify physical structures of `/src/db/schema.ts` matching the specification in `schema.md`.
2.  **ORM Initialization:** Run initial Drizzle migration scripts to compile and project raw SQL columns onto local sandbox database files (`/sqlite.db`).
3.  **Core Gateway Framework:** Spin up the standard full-stack Express server wrapper binding to `0.0.0.0:3000`. Set up JSON compression, security header filters, and logging systems.
4.  **Vite Asset Servicing Proxy:** Code path selectors inside `server.ts` to host local Vite assets dynamically for developers in local contexts, and compile static production-ready builds inside `/dist`.

#### Phase 1 Verification Milestones
*   **Database Sync:** Assert sqlite schemas match model fields using CLI verification.
*   **Path Reachability:** Fire HTTP requests against `/api/health` and verify `{"status": "ok"}` response logs safely on dev consoles.

---

### 3.2 Phase 2: Standard Directory Services & Authentication Matrix
Construct relational authentication routes, implement JSON Web Token (JWT) strategies, and secure session management workflows.

1.  **Identity Registry Models:** Construct encryption helpers using Bcrypt to securely hash client-side password inputs during onboarding sequences.
2.  **Access Rules Engine:** Build Express token-parsing middlewares to extract, verify, and parse active JWT payloads inside HTTP cookies or bearer headers.
3.  **Role Verification Gateways:** Implement specific access control logic blocks:
    *   `verifyAdminScope`: Strict checks confirming `role === "admin"`.
    *   `verifyFacultyScope`: Restricted checks confirming `role === "faculty"`.
    *   `verifyOnboardingRequirement`: Evaluates the `isOnboarded` parameter, intercepting state violations and redirecting users to onboarding views.

#### Phase 2 Verification Milestones
*   **Authentication Test:** Force an unauthenticated request to a protected workspace, verifying a `401 Unauthorized` response.
*   **Role Redirect Test:** Prove that logging in with an user profile containing `isOnboarded: false` isolates all navigation menus and holds the browser state on the Profile Onboarding page.

---

### 3.3 Phase 3: Core Academic Workflows (Workspace Portals)
Build high-fidelity view states and data-modifying API routes for the Student, Faculty, and Admin consoles.

1.  **Admin CSV Roster Import:** Build backend routes supporting multi-file student generation. Write database transactional overrides assigning `isEmailVerified: true` for pre-indexed listings.
2.  **Faculty Evaluation Board:**
    *   Create class roster grids supporting inline mark entries.
    *   Integrate SHA-256 string-signing utilities to build unique `verificationHash` signatures when grades are approved.
3.  **Attendance Register Routing:** Build routes allowing faculty to log daily attendance records (`"present" | "absent" | "late"`).
4.  **Student Companion ID Card Canvas:** Complete React frontends for the digital student ID, including automatic calls to the server signature micro-service to yield QR tokens.
5.  **Tuition Ledger & Billing Portal:** Configure calculating utilities comparing student batches with dynamic billing scales, writing atomic record sequences in `transactions` to decrease outstanding tuition balances.

#### Phase 3 Verification Milestones
*   **Hash Test:** Verify that attempting to update an enrollment row's grade directly in the database without recalculating its cryptographic hash triggers integrity indicators.
*   **Financial Balance Logic:** Test a student account with an default balance of `$25,000.00`; complete a payment transaction of `$5,000.00` and assert that outstanding balances calculate in real-time to `$20,000.00`.

---

### 3.4 Phase 4: Security Hardening & Binary Sandboxing
Implement rigorous upload validation systems to isolate candidate imports and block executable uploads.

1.  **Max Dimension Clamping:** Configure incoming file filters to lock max size limits to exactly **2 Megabytes**.
2.  **MIME Header Auditing:** Intercept file upload requests to verify matching content configurations (strictly validating `text/csv`, `text/plain`).
3.  **Binary Signatures Isolation Engine:** Insert buffer scans checking headers for executable magic-bytes (e.g., `[0x4D, 0x5A]` for EXE, `[0x7F, 0x45, 0x4C, 0x46]` for ELF).
4.  **ASCII Byte Content Scans:** Write character scan logic to map non-printable byte counts. Flag and block uploads exceeding **5%** binary noise ratios.

#### Phase 4 Verification Milestones
*   **Sandboxing Verification:** Attempt to upload standard executable files or empty documents over 2MB, verifying the upload fails with a `400 Bad Request` safety alert.

---

### 3.5 Phase 5: Intelligent Integrations & AI Academic Advisor
Integrate Google's modern GenAI SDK on the backend to power student diagnostics.

1.  **AI Engine Security Binding:** Configure server routes to lazy-load the official `@google/genai` client using `process.env.GEMINI_API_KEY`. Keep key parameters hidden within the backend environment.
2.  **Dynamic Grounding Payload Assembler:** Write student context selectors aggregating actual scholastic indexes:
    *   *Current GPA Standings* (e.g., `2.1 / 4.0`).
    *   *Direct Enrolled Classes.*
    *   *System Attendance Ratios* (e.g., `72%`).
3.  **Risk Diagnostic Prompt Generation:** Build structured backend prompts parsing this dynamic data into structured markdown sections: "Diagnostic Analysis", "At-Risk Areas", "Personalized Action Plan", and "Educational Resources".

#### Phase 5 Verification Milestones
*   **AI Leak Test:** Inspect Javascript bundle output to verify that the string `GEMINI_API_KEY` is not exposed in source files.
*   **Markdown Validation:** Engage the personal advisor console tab as a test student and assert that recommendations render in styled markdown containers.

---

## 4. Systems Validation & Launch Criteria

Before signing off on the production package, the build must pass the following criteria:

| Scope | Validation Method | Target State | Pass/Fail Lock |
| :--- | :--- | :--- | :--- |
| **System Compilation** | `npm run build` | Process exits with `status: 0`. Generates self-contained CJS bundle in `/dist/server.cjs`. | CRITICAL |
| **Integrity Checks** | `npm run lint` | High-fidelity TS compiler completes with zero issues. | HIGH |
| **Magic-Byte Safety** | Manual upload tests | Shell/EXE files fail instantly with clear security alerts. | CRITICAL |
| **Dynamic Balance Accounting** | Double-entry audit | Transactions map perfectly and compute outstanding balances in real-time. | HIGH |
| **Contextual AI Grounding**| Integration test | Advisor suggestions match the student's actual GPA and course registration data. | MEDIUM |
