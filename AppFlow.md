# Application Flow & Navigation Blueprint (AppFlow)

## System: UniERP Pro
**Author:** AI Coding Agent  
**Date:** June 11, 2026  
**Status:** Approved / Active Navigation Specification  
**Version:** 1.0.0  

---

## 1. Document Purpose
This AppFlow document maps the complete client-side routing, view states, navigation hierarchy, interactive user paths, and integration touchpoints for **UniERP Pro**.

It ensures that both developers and automated QA utilities can trace the comprehensive state graph for all authenticated roles (**Admin**, **Faculty**, and **Student**) from first boot to active workspaces.

---

## 2. Global State & Router Interlock

UniERP Pro uses a security-hardened, state-controlled router that checks both roles and onboarding status dynamically on every transition.

```
                   ┌──────────────────────────────────┐
                   │        Unauthenticated UI        │
                   │        [Login / Register]        │
                   └─────────────────┬────────────────┘
                                     │
                                     ▼ (JWT Issued)
                    ┌────────────────────────────────┐
                    │     Onboarding State Check     │
                    └──────┬──────────────────┬──────┘
                           │                  │
            [isOnboarded === false]    [isOnboarded === true]
                           │                  │
                           ▼                  ▼
                ┌──────────────────┐  ┌────────────────────────────────┐
                │ Forced Onboarding│  │       Role Router Gateway      │
                │     Form UI      │  └──────┬───────┬────────┬────────┘
                └──────────────────┘         │       │        │
                                             │       │        │
                                    [student]│       │[faculty]│[admin]
                                             ▼       ▼        ▼
                                       ┌──────────┬────────┬──────────┐
                                       │ Student  │Faculty │  Admin   │
                                       │Dashboard │ Portal │ Console  │
                                       └──────────┴────────┴──────────┘
```

---

## 3. View Architecture & Interaction Specs

### 3.1 Unauthenticated Space (Auth Canvas)
*   **Default Landing (Login Component):** A minimalist, light-background authentication layout centered with precise negative space. Supports quick-swap tabs for role guidance.
*   **Registration Portal:** Allows manual enrollment of new user accounts.
    *   *System Guard:* Self-registered student accounts initialize with `isEmailVerified = false` and `isOnboarded = false`. They are blocked with an immediate registration validation wall directing them to process local verification tokens.
    *   *Default System Seed Exception:* High-speed seeded rosters or bulk imported candidates are automatically set to `isEmailVerified = true` to facilitate instant handoff, but remain locked inside the Onboarding Sandbox if `isOnboarded = false`.

### 3.2 Forced Onboarding Sandboxing
*   **Interactive Onboarding View:** If the authenticated profile returns `isOnboarded: false`, all main navigation rails are locked. The client renders an immersive workspace gathering:
    *   *Dynamic Upload Dropper:* Interactive Drag-and-Drop frame supporting manual selection. Enforces an in-app `< 2MB` image preview limit.
    *   *Emergency Phone Number field & Academic Biography input.*
*   **Activation Trigger:** On successful POST to `/api/users/onboard`, the server returns a dynamic success envelope, commits the record to sqlite, triggers `isOnboarded = true` on the context profile, and unlocks standard workspace routing smoothly.

---

## 4. Role-Based Navigation Flows

### 4.1 Student Workspace (Single-View Tabbed Dashboard)

The Student dashboard utilizes a responsive header with a continuous sub-navigation tab-rail. It hosts the following active views:

#### Tab 1: Comprehensive Profile & Institutional ID Card
*   **The Digital ID Card:** Interactive Card that acts as a physical digital companion. Renders student demographics, roll number, department indicators, and a live secure registration **QR Code** (generated dynamically using server-side signatures to avoid client manipulation).
*   **Academic Badges:** Showcases completed certification hash badges representing validated integrity.

#### Tab 2: Academic Marksheets & Transcript Ledger
*   **The Cryptographic Gradebook View:** Dynamic tabular grid displaying completed classes, semester marks, credit calculations, and total GPA metrics.
*   **Syllabus Trackers:** Interactive visual meters highlighting syllabus milestones (percentage indicators populated from real database tracking layers).

#### Tab 3: Personalized Weekly Timetable Conflict Scheduler
*   **Cohort Tracker:** Automatically matches the student's bound `batchId` to serve their active classroom timetable.
*   **Interactive Highlights:** Colors current courses dynamically, tracking ongoing day markers based on the client's current timezone.

#### Tab 4: Financial Double-Ledger & Tuition Center
*   **Real-time Billing metrics:** Displays custom outstanding balances computed against their respective batch profiles (defaulting to `$25,000.00` if no pre-sets match).
*   **The Double-Entry Transaction Ledger:** Renders historical credits and debits completed to clear balances.
*   **Secure Payment Portal:** Simulates an secure, atomic card verification panel that completes payment and transitions `feeStatus` dynamically.

#### Tab 5: Personal AI Academic Advisor
*   **Advisor Console:** Simple, clean interaction box that proxies context dynamically to the server's Gemini-powered LLM.
*   **Data Grounding:** Compiles active GPA, attendance ratio, and current course records into a contextual payload.
*   **Result Delivery:** Renders optimized study recommendations, skill gap diagnostic pathways, and schedule recommendations in fully styled markdown containers.

---

### 4.2 Faculty Portal (Academic Workspace)

The Faculty workspace specializes in class coordination, direct evaluation, and predictive diagnostic tracking.

#### Section 1: Interactive Student Roster & Directory
*   **Demographic Grid:** Lists students clustered by departments or active cohorts. Includes quick actions to review emergency phone numbers and onboarding records.
*   **Credentials Drawer:** Secure panel allowing faculty to retrieve individual student usernames and raw temporary passwords (`tempPassword`) to coordinate login handoffs for newly imported student rosters.

#### Section 2: Safe Grade Entry & Cryptographic Sign-Off
*   **Active Ledger:** Tabular grid with inline-edit modules for course marks.
*   **Cryptographic Vault Signing:** On grade submission, the system triggers SHA-256 integrity checks across the input cells, appends a secure hex-signature token to avoid post-audit data tampering, and fires live, server-side system notifications directly to the target student's dashboard.

#### Section 3: Predictive At-Risk Cohort Diagnoser
*   **Real-time Analytics Feed:** Renders graphical and tabular breakdowns indicating students trending toward failure based on custom threshold bounds:
    *   *Low Attendance Ratio:* Under `75%`.
    *   *Low GPA Metrics:* Under `2.0`.
*   **Faculty Immediate Action Triggers:** Dynamic trigger modules permitting one-click interactions:
    *   `Issue Alert` -> Fires real-time push-notifications to student dashboard consoles.
    *   `Recommend Tutoring` -> Automatically schedules supplemental instructional links.
    *   `Request Override` -> Submits a secure override proposal to the System Administrator.

---

### 4.3 Administrator Command Console

The highest authorization layer, focusing on global schema seed workflows, external bulk ingestion, and security tracing.

#### Section 1: Bulk CSV Candidate Onboarder
*   **Drag-Drop Parser:** Custom bulk reader that accepts student list spreadsheets.
*   **Magic Byte Scan Monitor:** Prompts structural warning elements on the file drag layout. Any file violating binary signature checks (e.g. `roster.csv.exe` containing binary indicators) fails to upload with a secure modal popup.
*   **Immediate Seeding Override:** Automatically marks active CSV records with `isEmailVerified: true` so faculty can seamlessly coordinate offline roster setup.

#### Section 2: Global Seeding & Infrastructure Verification
*   **Environment Status Panel:** Displays database table integrity maps.
*   **"Seed System" Engine:** One-click baseline seed utility that checks and populates Master Departments, Cohort Batches, foundational Course syllabus codes, and baseline transactional billing rates on fresh installations.

#### Section 3: Relational Live Audit Trace
*   **Paginated Audit Grid:** Renders real-time actions logged by the global Express logging middlewares.
*   **Search and Filter Matrix:** Lets Admins query traces sorted by exact user IDs, entity types (e.g., `grades`, `user_auth`), and action types (`write`, `delete`, `auth_error`).

---

## 5. Typical Navigation End-to-End Scenarios

### Scenario A: The Newly Imported Student Onboarding Experience
1.  **Faculty Handout:** The student receives their `tempPassword` ("student123") and institutional login email ("student@university.edu") from their course counselor.
2.  **Authentication:** The student inputs these details on the login platform.
3.  **Onboarding Intercept:** Since `isOnboarded: false`, the router blocks standard views and renders the Onboarding Profile page.
4.  **Submission:** The student uploads a lightweight avatar image (`< 2MB`), inputs their contact details, and clicks submit.
5.  **Dashboard Load:** The UI re-evaluates variables, unlocks the dashboard, and presents the fully functional student control center showing their digital ID card with its unique secure QR verification code.

### Scenario B: Grade Evaluation & Integrity Flow
1.  **Faculty Entry:** An instructor opens their classroom listing and enters `A` for an enrolled student.
2.  **Cryptographic Signature:** The client fires a POST command, the server executes encryption validations, and records the signed block inside sqlite.
3.  **Student Notification:** A live system notification is pushed to the student's dashboard feed.
4.  **Transcript Update:** The student switches to their Academic tab, observes the verified mark alongside the secure certification badge, and reviews their updated GPA.
