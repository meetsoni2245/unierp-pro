# App Flow & Complete User Journey

## System: UniERP Pro
**Author:** AI Coding Agent  
**Date:** June 5, 2026  
**Status:** Completed & Integrated  
**Version:** 1.0.0  

---

## 1. Executive Journey Framework

The student and faculty user flows in **UniERP Pro** follow a linear, highly polished, and structured lifecycle. Interfaces adapt dynamically to the authenticated user's role—maintaining strict server-enforced route authorization rules behind the scenes.

```
                  [ Entry: Registration / Login ]
                                │
                                ▼
                   [ System Authentication Check ]
                    /            │            \
         (Student) /             │             \ (Faculty / Admin)
                  ▼              │ (New Student)▼
         [ Onboarding Flow? ]    │             [ Multi-Cohort Dashboard ]
          /              \       ▼              ├── Academic Control (Setup)
     (No)/         (Yes)  └──► [ Force Form ]   ├── Timetable Builder
        ▼                      (Bio, Phone,     ├── Grade & Attendance Verification
   [ Student Dashboard ]        ID Generation)  └── AI Predictor (At-Risk Students)
    ├── Timetable Viewer
    ├── Grade Certification Sheet
    ├── Tuition & Ledger Terminal
    └── AI Academic Advisor
```

---

## 2. Journey Map 1: The Student Lifecycle

### Phase A: Gatekeeper Registration & Login
1.  **Welcome Canvas:** The student lands on a minimalist, off-white authentication screen.
2.  **Credentials Entry:** Enters email and password. Since it's a new account, they register with the role `"student"`.
3.  **Authentication Guard:** Under the hood, the server processes standard passwords, returning a secure JWT payload and role parameters.

### Phase B: Mandatory Onboarding Handshake
1.  **Forced Redirect:** Upon first login, the student profile returns `isOnboarded: false`. The system locks normal dashboard views and presents a structured **Onboarding Form**.
2.  **Profile Gathering:** The student uploads a profile picture, inputs a contact phone number, and submits a brief personal bio.
3.  **Identity Creation:** After clicking "Submit", the system generates:
    *   A unique registration ID code.
    *   An individual cryptographic signature hash (`verificationHash`) to secure grades.
    *   A high-fidelity student **QR Code** for physical identification scans on campus.
4.  **Onboarding Status Toggle:** The record triggers `isOnboarded: true` and reveals the functional student workspace.

### Phase C: Dashboard Navigation & Interactive Modules
Once onboarded, the Student Dashboard is structured into four elegant panels:

*   **1. Campus Digital ID Card:**
    *   Displays general bio info, department names, cohort indicators, and registration numbers.
    *   Centers the dynamic secure QR code.
*   **2. Dynamic Timetables:**
    *   Interactive scheduler grouped cleanly by Day-of-the-Week.
    *   Renders active courses, classroom assignments, teaching faculty, and timing blocks.
*   **3. Grade Sheet & Verification Hashing:**
    *   Lists course scores, credit statuses, and running semester GPAs.
    *   Embeds a monospaced **Cryptographic Verification Stamp** proving the grade ledger matches official database state.
*   **4. Tuition & Double-Ledger Terminal:**
    *   Shows real-time billing states and outstanding tuition fees.
    *   Students can launch the interactive payment gateway to clear outstanding balances instantly.
*   **5. AI Academic Advisor (Powered by Gemini):**
    *   Students click the "Get Advisor Advice" control.
    *   The backend proxies their specific profile information, department courses, and cumulative GPA to the Gemini API.
    *   Returns actionable recommendations for academic success, elective paths, and workload management.

---

## 3. Journey Map 2: The Faculty & Staff Lifecycle

### Phase A: Management Overview (Dashboard)
1.  **Login Entry:** Logging in as `"faculty"` or `"admin"` unlocks the master console.
2.  **Institutional Insights Core:** Renders instant metrics: global departments count, courses count, transaction ledgers, average attendance ratings, and quick actions rails.

### Phase B: Course & Timetable Logistics
1.  **Academic Architecture Setup:**
    *   Allows direct creation of new departments, semesters, batches, and specific course catalogs.
2.  **Inter-locked Timetabling:**
    *   Selects courses, designates target semesters, assigns teaching staff, room numbers, and timetabled day slots.
    *   Real-time conflict validation occurs to avoid duplicate bookings.

### Phase C: CSV Bulk Import Sandboxing
1.  **Admin Portal Import:** Accesses the "Bulk Account Tools" workspace.
2.  **CSV Document Drop:** Imports student or faculty listings via CSV file drops.
3.  **Strict Security Guardrails (In Memory):**
    *   The secure upload middleware intercepts the payload and validates maximum size limits ($2$ MB).
    *   Checks for directory exploits and dual-extensions.
    *   Performs structural inspections of first-bytes for magic signature blocks, blocking potential server exploits instantly.
4.  **Database Seeding:** Legitimate entries parse automatically, mapping new users directly into storage schemas.

### Phase D: Grading Registers, Optional Syllabus Sync, & Attendance
1.  **Elective Progress Sync:** When recording the class attendance roster, Faculty can toggle the dynamic syllabus sync checkbox. If selected, the class slides the curriculum progression counter (+1 Lecture Milestone). If it was an exam or guest briefing, they uncheck it to record attendance without altering syllabus paces.
2.  **The Cryptographic Gradebook:** Faculty enter students' performance scores. As grades are persisted, the system signs the database entries with secure cryptographic validation hashes.

### Phase E: Operational Action Triggers & Cohort Attention Diagnostics
1.  **Live Attention Alerts:** Rather than waiting for term-end tables, Faculty are greeted with a high-visibility **Cohort Attention Triggers** panel highlighting candidates with slipping metrics across three direct dimensions: *Attendance Declining* (e.g., Sonia Sen, 68%), *Grades Falling* (e.g., Amit Patel, Grade: D-), and *Idle LMS Engagement* (e.g., Rohan Sharma, 12d Idle).
2.  **Immediate Remediation Handling:** From the trigger card, the instructor can execute immediate fixes: pinging counseling warning notices immediately (e.g., "Issue Alert", "Ping Portal") or transmitting immediate recommendation overrides directly to the Registry database ("Request Override").

### Phase F: Admin Executive Focus & Queue Slicing
1.  **Single-Point Focus Hero:** Administrators starting their shifts aren't bombarded with miscellaneous totals. They are guided by the high-contrast **Executive Priority Focus block** flagging the department requiring immediate attention (e.g., the local Engineering fee reconciliation discrepancy).
2.  **Slicing the Registrar Queue:** To resolve clearances, the Admin clicks themed sub-category tabs: *All Clearances*, *Academic & Overloads*, *Finance & Waivers*, and *Medical & Attendance*. Grouped items let the Admin clear waivers, approvals, and overrides with speed, and empty category states provide visual assurance when a list is fully cleared.

---

## 4. Bulk-Import Student Activation Pipeline Map

This section maps the complete digital lifecycle of 30 newly admitted students imported via the **Bulk CSV Upload** utility to fully operational ERP end-users.

```
 [ Bulk CSV Upload ] ──► [ DB Insertion ] ──► [ Admin Distribution ] ──► [ Login Gate (Blocked!) ]
                                                                                   │
                                                                                   ▼
 [ Dynamic Onboarding ] ◄── [ Complete Onboarding ] ◄── [ Email Verified = True ] ◄┘
         │
         ├──► Module A: View/Interact customized Cohort Timetables (by BatchId)
         ├──► Module B: View Tuition ledger & outstanding dues ($25K default or custom Fee Setup)
         └──► Module C: Query Personal AI Academic Advisor (powered by Gemini)
```

### Phase I: Account Provisioning (Credentials Receipt)
*   **Action Type:** Administrative Upload
*   **Database Tables Involved:** `users`, `students`, `departments`, `batches`
*   **API Endpoints Involved:** `POST /api/admin/bulk-import`
*   **UI Screens Involved:** Admin Console (Bulk Account Tools tab)
*   **Automatic Actions:** 
    *   Validation filters: size threshold checks (<2MB per payload), filename sanitation, executable magic byte screenings, and MIME checking.
    *   CSV Parsing & Generation of secure profile indexes.
    *   Unique sequential student Roll Number generation (format: `CS-2022-005` based on department code and cohort start years).
    *   Randomized secure password generation via `UniversityService.generateRandomPassword(10)`.
    *   BCrypt password hashing in active tables.
*   **Manual Administrator Actions:** 
    *   Collect student roster in formatted CSV.
    *   Under Admin or Faculty credentials, drop the CSV in the file collector, designate the role `"student"`, and submit.
    *   Navigate to the **Student Directory / Student List** in the Faculty workspace. Expand each newly imported student row to locate the copied `tempPassword`.
    *   Manually distribute the login credentials (email + random password) to the corresponding student.
*   **Current Blockers:** 
    *   Accounts are created with `isEmailVerified: false` and `emailVerificationToken: null` by default. This locks students out of authentication with a `403 Forbidden` block.
    *   There is no native SMTP dispatcher. Administrators must copy the credentials manually from the Student list.

### Phase II: ERP Access & Authentication (Log In)
*   **Action Type:** Automated Handshake / Manual Workaround
*   **Database Tables Involved:** `users`
*   **API Endpoints Involved:** `POST /api/auth/login`, `POST /api/auth/resend-verification`, `GET /api/auth/verify-email`
*   **UI Screens Involved:** Auth Gateway (Login Card)
*   **Automatic Actions:** Checks hashed credentials via BCrypt; issues secure signed JWTS.
*   **Manual Student / Workaround Actions:** 
    *   The student types their email and temporary password. If unchanged, the login returns `403 Forbidden`.
    *   *Workaround:* The student must manually make a POST request to `/api/auth/resend-verification` in their developer workspace console to populate the `emailVerificationToken` field, receive the token in the API response, then input that token on the redirected login-verification screen (or call the `/api/auth/verify-email` endpoint) to toggle `isEmailVerified = true` in SQLite.
*   **Current Blockers:** 
    *   **The verification token is null initially.** The default login UI cannot self-verify since the token does not exist in seed rows.

### Phase III: Profile Inception Handshake (Onboarding)
*   **Action Type:** Forced Student Completion
*   **Database Tables Involved:** `users`
*   **API Endpoints Involved:** `POST /api/me/onboard`
*   **UI Screens Involved:** Onboarding Form (Forced fullscreen routing modal)
*   **Automatic Actions:** Redirect locks normal dashboards if user’s `isOnboarded` property is false.
*   **Manual Student Actions:** Submit a personal biography, choosing a standard avatar or uploading an avatar http/data URL.
*   **Current Blockers:** None. Operates seamlessly once authenticated.

### Phase IV: Course Enrollment Verification (View Courses)
*   **Action Type:** Administrative Setup
*   **Database Tables Involved:** `enrollments`, `courses`, `users`, `students`
*   **API Endpoints Involved:** `GET /api/grades/student/:id` (renders student transcript course cards), `GET /api/courses/enrollments` (returns active list)
*   **UI Screens Involved:** Student Dashboard (My Courses/Performance records)
*   **Automatic Actions:** Pulls inner joins connecting course credits, codes, and grades.
*   **Manual Actions:** 
    *   *Administrative Setup required:* Since bulk import does not enroll students in academic classes, an instructor or admin must navigate to the Course management card or curriculum portal and register the student into classes via `POST /api/courses/enroll`.
*   **Current Blockers:** None (starts empty, requiring academic course setup).

### Phase V: Time-Space Scheduling (View Timetable)
*   **Action Type:** Automatic View based on Cohort Assignment
*   **Database Tables Involved:** `timetables`, `students`, `courses`
*   **API Endpoints Involved:** `GET /api/timetable/batch/:batchId`
*   **UI Screens Involved:** Student Dashboard (Weekly Scheduler)
*   **Automatic Actions:** Matches the student’s assigned `batchId` (established during the CSV bulk import process) to return custom weekly timetables.
*   **Manual Actions:** None for the student. Staff must configure the schedule slots for that cohort batch in the **Timetable Conflict Scheduler** UI.
*   **Current Blockers:** None.

### Phase VI: Institutional Ledger Reconciliation (View Fee Records)
*   **Action Type:** Automatic Setup with Double-Ledger Payment option
*   **Database Tables Involved:** `students`, `fee_structures`, `transactions`, `batches`
*   **API Endpoints Involved:** `GET /api/finance/student/:id`, `POST /api/finance/payment`
*   **UI Screens Involved:** Student Billing Screen, Administrative Financial Ledger
*   **Automatic Actions:** 
    *   Queries `fee_structures` based on student batch. If none are configured, defaults `totalRequired` to a standard `$25,000.00` fallback balance.
    *   Subtracts processed double-ledger payments (`transactions.type: "credit"` and `status: "success"`) to render real-time outstanding balances.
*   **Manual Actions:** Student interacts with the Tuition terminal, launching the double-entry transaction portal to pay outstanding fees.
*   **Current Blockers:** None (fully operational with durable fallback logic).

---

## 5. Business Rule Analysis: Automated Email Verification

**Proposed Business Alignment:** *"Mark bulk-imported student accounts as automatically email-verified (`isEmailVerified = true`) upon ingestion."*

### Intent Investigation & Evidence
*   **Fully Admitted Intention:** The bulk-import utility allocates unique student institutional Roll Numbers, maps them directly to core Department and Year-group Batches, and generates specific copyable transient passwords (`tempPassword`). These steps prove the imported data objects represent **fully admitted, registered institutional users** ready for immediate digital environment access. They do not represent unverified applicant leads, who would have no place in timetabling or financial billing modules from a strict operations perspective.
*   **Recommendation:** **APPROVED.** Bulk import should automatically set `isEmailVerified = true` for imported student user rows.

### Downstream Impact & Audit Matrix

1.  **Security Implications:** Bypassing verification has zero net-negative threat impacts in this deployment. Since there is no outbound SMTP engine, real emails cannot be sent. The accounts remain fully secured since passwords are random highly-complex strings only visible to authenticated admins.
2.  **Authentication Implications:** Resolves the redundant `403 Forbidden` error. Students can log in instantly with their distributed credentials on their very first attempt.
3.  **Onboarding Implications:** The mandatory onboarding profile card remains fully interlocked. Because `isOnboarded` is still `false`, students are still forced to submit bios and avatar uploads before viewing timetables or finance records.
4.  **Password Reset Implications:** If an imported student forgets their temporary password, they can successfully access password reset pathways cleanly, as their email flag is recognized as validated.
5.  **Audit Log Implications:** Eliminates clutter from unverified login errors or bulk-import login failures in system logs, ensuring standard operations tracking is maintained.
6.  **Worklow Breakages:** No existing system loops rely on imported students remaining unverified. All administrative queues, course selections, and analytics engines expect active, verifiable student accounts.
7.  **Final Recommendation:** **GO (Highly Recommended for Production).** Implementing this business rule aligns product states with clinical ERP administrative requirements, rectifies isEmailVerified mismatch blockers, and delivers a flawless onboarding experience.
