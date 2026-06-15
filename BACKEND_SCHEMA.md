# Backend Database Schema Document

## System: UniERP Pro
**Database Engine:** SQLite (orchestrated via Drizzle ORM)  
**Author:** AI Coding Agent  
**Date:** June 5, 2026  
**Status:** Implemented & Verified  
**Version:** 1.0.0  

---

## 1. Schema Diagram & Relationships

Our database engine defines an relational mapping schema tracking student demographics, academic credentials, course enrollments, grade cryptographics, scheduling, and billing. Below is the relational mapping hierarchy:

```
                            ┌──────────────┐
                            │ departments  │
                            └──────┬───────┘
                     ┌─────────────┴─────────────┐
                     │ (1:Many)                  │ (1:Many)
                     ▼                           ▼
              ┌──────────────┐            ┌──────────────┐
              │   batches    │            │   courses    │
              └──────┬───────┘            └──────┬───────┘
                     │                           │
                     │ (1:Many)                  │ (1:Many)
                     ▼                           ▼
              ┌──────────────┐            ┌──────────────┐
              │   students   ◄────────────┼─ enrollments │
              └──────┬───────┘            │  (Many:Many) │
                     │                    └──┬───────────┘
         ┌───────────┼───────────┐           │
         │ (1:Many)  │ (1:Many)  │           │ (1:Many)
         ▼           ▼           ▼           ▼
  ┌──────────┐┌──────────┐┌──────────┐┌──────────┐
  │transact- ││fee_struc-││timetables││attendance│
  │  ions    ││  tures   ││          ││          │
  └──────────┘└──────────┘└──────────┘└──────────┘
```

---

## 2. Table Schemas & Properties

### 2.1 `departments` Table
Stores institutional departments.
*   **Drizzle Declaration Name:** `departments`
*   **SQL Table Name:** `departments`

| Column Name | SQL Type | Drizzle Modifiers | Key / Constraints | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | None | Primary Key (Auto-Increment) | Unique system department identifier. |
| `name` | `TEXT` | `notNull()` | None | Full department name (e.g., "Computer Science"). |
| `code` | `TEXT` | `notNull().unique()` | Unique Index | Short alphanumeric representation (e.g., "CS", "ME"). |

---

### 2.2 `batches` Table
Tracks distinct cohorts within a department.
*   **Drizzle Declaration Name:** `batches`
*   **SQL Table Name:** `batches`

| Column Name | SQL Type | Drizzle Modifiers | Key / Constraints | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | None | Primary Key (Auto-Increment) | Unique cohort identifier. |
| `name` | `TEXT` | `notNull()` | None | Semester/Year span name (e.g., "2022-2026"). |
| `departmentId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `departments(id)` | Bridges cohort directly to its physical school department. |
| `startYear` | `INTEGER` | `notNull()` | None | Starting year of academic curriculum blocks. |
| `endYear` | `INTEGER` | `notNull()` | None | Ending year of academic curriculum blocks. |

---

### 2.3 `users` Table
Handles core login authentication, identity profiles, and role management.
*   **Drizzle Declaration Name:** `users`
*   **SQL Table Name:** `users`

| Column Name | SQL Type | Drizzle Modifiers | Key / Constraints | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | None | Primary Key (Auto-Increment) | Global system user identification key. |
| `email` | `TEXT` | `notNull().unique()` | Unique Index | Validated account login identifier. |
| `password` | `TEXT` | `notNull()` | None | High-security hash key signature. |
| `fullName` | `TEXT` | `notNull()` | None | Display name of the user. |
| `role` | `TEXT` | `default("student").notNull()` | Enum: `"admin" \| "faculty" \| "student"` | Role level for route authorizations. |
| `verificationHash` | `TEXT` | `unique()` | Unique Index | Cryptographic account validation hash. |
| `isOnboarded` | `INTEGER` | `default(false).notNull()` | Boolean Mode | Controls mandatory profile information collection flows. |
| `profilePicture` | `TEXT` | Optional | None | Base64 profile string or static avatar asset path. |
| `bio` | `TEXT` | Optional | None | Personal, descriptive bio. |
| `createdAt` | `INTEGER` | `default(strftime('%s', 'now'))` | Timestamp Mode | Record insertion timestamp. |

---

### 2.4 `students` Table
Holds detailed academic, billing, and progression records for active students.
*   **Drizzle Declaration Name:** `students`
*   **SQL Table Name:** `students`

| Column Name | SQL Type | Drizzle Modifiers | Key / Constraints | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | None | Primary Key (Auto-Increment) | System student identifier. |
| `userId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `users(id)` | Connects account login credentials. |
| `rollNumber` | `TEXT` | `notNull().unique()` | Unique Index | Format: `DEPT-YEAR-XXX` (e.g., `CS-2022-005`). |
| `batchId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `batches(id)` | Maps student to their academic timeline batch. |
| `departmentId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `departments(id)` | Primary school department association. |
| `email` | `TEXT` | `default("").notNull()` | None | Auxiliary student email records. |
| `phone` | `TEXT` | `default("").notNull()` | None | Verified phone number gathered in onboarding. |
| `enrollmentDate` | `INTEGER` | `default(strftime('%s', 'now'))` | Timestamp Mode | Official enrollment inception timestamp. |
| `gpa` | `REAL` | `default(0.0)` | Numeric Value | GPA (Grade Point Average) (Scale: 0.0 - 4.0). |
| `feeStatus` | `TEXT` | `default("pending").notNull()` | Enum: `"pending" \| "paid"` | Outstanding billing balance marker. |
| `currentSemester` | `INTEGER` | `default(1).notNull()` | Range: 1 - 8 | Active semester academic position. |
| `tempPassword` | `TEXT` | Optional | None | Transient password placeholder during onboarding profiles. |

---

### 2.5 `courses` Table
Maintains catalog details of active credit-granting classes.
*   **Drizzle Declaration Name:** `courses`
*   **SQL Table Name:** `courses`

| Column Name | SQL Type | Drizzle Modifiers | Key / Constraints | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | None | Primary Key (Auto-Increment) | Class course identification key. |
| `code` | `TEXT` | `notNull().unique()` | Unique Index | Short academic identifiers (e.g., `CS-101`). |
| `name` | `TEXT` | `notNull()` | None | Descriptive course name (e.g., "Intro to Algorithms"). |
| `description` | `TEXT` | Optional | None | Core syllabus outline description. |
| `credits` | `INTEGER` | `notNull()` | Range: 1 - 5 | Total academic credits available. |
| `departmentId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `departments(id)` | Owner department. |
| `facultyId` | `INTEGER` | Optional | Foreign Key $\rightarrow$ `users(id)` | Designated instructor. |
| `isActive` | `INTEGER` | `default(true).notNull()` | Boolean Mode | Status of course listing. |

---

### 2.6 `enrollments` Table
Maps students to courses, grade performance ledger, and verification sign-offs.
*   **Drizzle Declaration Name:** `enrollments`
*   **SQL Table Name:** `enrollments`

| Column Name | SQL Type | Drizzle Modifiers | Key / Constraints | Description|
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | None | Primary Key (Auto-Increment) | Individual course registration ID. |
| `studentId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `students(id)` | Student receiving catalog registration. |
| `courseId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `courses(id)` | Selected course ID. |
| `semester` | `INTEGER` | `notNull()` | Range: 1 - 8 | Specific semester when course was taken. |
| `grade` | `TEXT` | Optional | Enum: `"A+" \| "A" \| "B" \| "C" \| "D" \| "F"` | Grade notation. |
| `verificationHash` | `TEXT` | `unique()` | Unique Index | **Cryptographic validation signature** proving authenticity. |
| `status` | `TEXT` | `default("enrolled").notNull()` | Enum: `"enrolled" \| "completed" \| "dropped"` | Active registration status. |
| `enrolledAt` | `INTEGER` | `default(strftime('%s', 'now'))` | Timestamp Mode | Academic registration timestamp. |

---

### 2.7 `fee_structures` Table
Configures baseline financial tuition rates grouped by cohort batch.
*   **Drizzle Declaration Name:** `feeStructures`
*   **SQL Table Name:** `fee_structures`

| Column Name | SQL Type | Drizzle Modifiers | Key / Constraints | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | None | Primary Key (Auto-Increment) | Key identifying structure setup. |
| `name` | `TEXT` | `notNull()` | None | Descriptive fee name (e.g., "Tuition Fee", "Lab Access"). |
| `amount` | `REAL` | `notNull()` | Numeric Value | Monetary volume required. |
| `batchId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `batches(id)` | Direct association with academic batch requirements. |

---

### 2.8 `transactions` Table
Maintains ledger transactions tracking payments and billing.
*   **Drizzle Declaration Name:** `transactions`
*   **SQL Table Name:** `transactions`

| Column Name | SQL Type | Drizzle Modifiers | Key / Constraints | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | None | Primary Key (Auto-Increment) | Transaction record key. |
| `studentId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `students(id)` | Payer/Recipient student entity. |
| `amount` | `REAL` | `notNull()` | Numeric Value | Financial transaction amount. |
| `type` | `TEXT` | `notNull()` | Enum: `"credit" \| "debit"` | Transaction direct ledger impact: `credit` (payment), `debit` (charge). |
| `status` | `TEXT` | `default("success").notNull()` | Enum: `"success" \| "failed" \| "pending"` | Ledger transaction status. |
| `description` | `TEXT` | Optional | None | Ledger detail reference (e.g., "Paid Fee ID: Tuition"). |
| `createdAt` | `INTEGER` | `default(strftime('%s', 'now'))` | Timestamp Mode | Final transaction settlement timestamp. |

---

### 2.9 `attendance` Table
Tracks daily student class participation.
*   **Drizzle Declaration Name:** `attendance`
*   **SQL Table Name:** `attendance`

| Column Name | SQL Type | Drizzle Modifiers | Key / Constraints | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | None | Primary Key (Auto-Increment) | Attendance record key. |
| `enrollmentId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `enrollments(id)` | Maps directly to a student's active course catalog registry. |
| `date` | `INTEGER` | `notNull()` | Timestamp Mode | Academic roll call date. |
| `status` | `TEXT` | `notNull()` | Enum: `"present" \| "absent" \| "late"` | Roll call result. |

---

### 2.10 `timetables` Table
Manages academic scheduling across batches and classrooms.
*   **Drizzle Declaration Name:** `timetables`
*   **SQL Table Name:** `timetables`

| Column Name | SQL Type | Drizzle Modifiers | Key / Constraints | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | None | Primary Key (Auto-Increment) | Unique calendar block ID. |
| `courseId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `courses(id)` | Planned course block. |
| `batchId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `batches(id)` | Student cohort batch targeted. |
| `dayOfWeek` | `INTEGER` | `notNull()` | Integer Range: 0 (Sun) - 6 (Sat) | Weekly target day-slot. |
| `startTime` | `TEXT` | `notNull()` | Format: `HH:MM` | Period start hour. |
| `endTime` | `TEXT` | `notNull()` | Format: `HH:MM` | Period end hour. |
| `roomNumber` | `TEXT` | `notNull()` | None | Physical campus lecture room number. |

---

## 3. Data Integrity & Authorization Strategies

1.  **Strict Cascade Controls:**
    *   Integrity is enforced. If a core `users` record is deleted, Cascade conditions clean parent rows in `students` rows automatically.
2.  **Unique Natural Key Constraints:**
    *   System keys such as Student Roll Numbers (`DEPT-YEAR-XXX`) and Course Catalog Codes (`CS-101`) enforce strict `unique()` rules to prevent duplication.
3.  **Cryptographic Sign-Off Hashes:**
    *   The `enrollments.verificationHash` uses SHA-256 strings based on combination parameters (`studentId`, `courseId`, `grade`, `JWT_SECRET`) to ensure grade validation records are fully tamper-proof.
