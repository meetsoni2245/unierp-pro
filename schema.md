# Database Schema & Data Models Specification (schema.md)

## System: UniERP Pro
**Database Engine:** SQLite  
**Object Relational Mapper:** Drizzle ORM  
**Author:** AI Coding Agent  
**Date:** June 11, 2026  
**Status:** Synchronized with `/src/db/schema.ts`  
**Version:** 1.0.0  

---

## 1. Unified Relational Schema Diagram

```
                              ┌─────────────────┐
                              │   departments   │
                              └────────┬────────┘
                    ┌──────────────────┴──────────────────┐
                    │ (one-to-many)                       │ (one-to-many)
                    ▼                                     ▼
         ┌───────────────────┐                 ┌───────────────────┐
         │      batches      │                 │      courses      │
         └─────────┬─────────┘                 └─────────┬─────────┘
                   │                                     │
                   │ (one-to-many)                       │ (one-to-many)
                   ▼                                     ▼
         ┌───────────────────┐                 ┌───────────────────┐
         │     students      ◄─────────────────┤    enrollments    │
         └─────────┬─────────┘   (many-to-many)└─────────┬─────────┘
                   │                                     │
     ┌─────────────┼─────────────┐                       │ (one-to-many)
     │ (one-to-many)             │ (one-to-many)         ▼
     ▼                           ▼             ┌───────────────────┐
┌───────────┐               ┌───────────┐      │    attendance     │
│transactions│              │timetables │      └───────────────────┘
└───────────┘               └───────────┘
```

---

## 2. Table Specifications & Schema Definitions

### 2.1 `departments`
Stores physical departments of the institution.
*   **Drizzle Table Reference:** `departments`
*   **SQL Table Name:** `departments`

| Property | SQL Data Type | Drizzle Modifier | Key/Constraint | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | None | Primary Key (`autoIncrement`) | Unique department identifier. |
| `name` | `TEXT` | `notNull()` | None | Department display name (e.g., "Computer Science"). |
| `code` | `TEXT` | `notNull().unique()` | Unique Constraint | Short code representation (e.g., "CS", "ME"). |

---

### 2.2 `batches`
Represents academic class intakes, separated by departments.
*   **Drizzle Table Reference:** `batches`
*   **SQL Table Name:** `batches`

| Property | SQL Data Type | Drizzle Modifier | Key/Constraint | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | None | Primary Key (`autoIncrement`) | Unique cohort batch identifier. |
| `name` | `TEXT` | `notNull()` | None | Semester cluster span name (e.g., "2022-2026"). |
| `departmentId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `departments(id)` | Maps the batch to its originating department. |
| `startYear` | `INTEGER` | `notNull()` | None | Commencing year of core curriculum blocks. |
| `endYear` | `INTEGER` | `notNull()` | None | Prescribed year of completion. |

---

### 2.3 `users`
Handles unified master authentication, permission scope roles, and profile settings.
*   **Drizzle Table Reference:** `users`
*   **SQL Table Name:** `users`

| Property | SQL Data Type | Drizzle Modifier | Key/Constraint | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | None | Primary Key (`autoIncrement`) | Global system user identifier. |
| `email` | `TEXT` | `notNull().unique()` | Unique Constraint | Account email login credential identifier. |
| `password` | `TEXT` | `notNull()` | None | Securely hashed user credentials representation. |
| `fullName` | `TEXT` | `notNull()` | None | Full printable display name of the user. |
| `role` | `TEXT` | `default("student").notNull()` | Enum Check: `"admin" \| "faculty" \| "student"` | Core credential access level token. |
| `verificationHash` | `TEXT` | `unique()` | Unique Constraint | Cryptographic verification identifier. |
| `isOnboarded` | `INTEGER` (boolean) | `default(false).notNull()` | Boolean Mode | Direct track state to intercept and enforce onboarding. |
| `profilePicture` | `TEXT` | Optional | None | Base64 avatar preview string or profile path. |
| `bio` | `TEXT` | Optional | None | Personal description. |
| `isEmailVerified`| `INTEGER` (boolean) | `default(false).notNull()` | Boolean Mode | Tracks verified status of student registrations. |
| `emailVerificationToken` | `TEXT` | Optional | None | Temporary verification token. |
| `emailVerificationTokenExpiresAt` | `INTEGER` (timestamp) | Optional | Timestamp Mode | Lifecycle boundary of the verification block. |
| `passwordResetToken` | `TEXT` | Optional | None | Security token for recovery pathways. |
| `passwordResetExpiresAt` | `INTEGER` (timestamp) | Optional | Timestamp Mode | Recovery boundary limit. |
| `failedLoginAttempts` | `INTEGER` | `default(0).notNull()` | None | Account protection tracker. |
| `lockoutUntil` | `INTEGER` (timestamp) | Optional | Timestamp Mode | Cooldown locking boundary. |
| `createdAt` | `INTEGER` (timestamp) | `default(sql)` | Base dynamic timestamp | Datetime metadata registration marker. |

---

### 2.4 `students`
Manages core student demographics, GPA standings, onboarding tracking, and tuition status details.
*   **Drizzle Table Reference:** `students`
*   **SQL Table Name:** `students`

| Property | SQL Data Type | Drizzle Modifier | Key/Constraint | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | None | Primary Key (`autoIncrement`) | Primary index of student records. |
| `userId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `users(id)` | Connects login identity credentials. |
| `rollNumber` | `TEXT` | `notNull().unique()` | Unique Constraint | Standard unique syntax: `DEPT-YEAR-XXX`. |
| `batchId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `batches(id)` | Maps student to their academic cohort. |
| `departmentId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `departments(id)` | Bridges records directly to school departments. |
| `email` | `TEXT` | `default("").notNull()` | None | Secondary or auxiliary contact email. |
| `phone` | `TEXT` | `default("").notNull()` | None | Direct contact phone recorded during onboarding. |
| `enrollmentDate` | `INTEGER` (timestamp) | `default(sql)` | Base dynamic timestamp | Starting record datetime. |
| `gpa` | `REAL` | `default(0.0)` | Scale: `0.0 - 4.0` | Computed Grade Point Average marker. |
| `feeStatus` | `TEXT` | `default("pending").notNull()` | Enum Check: `"pending" \| "paid"` | Dynamic financial standing status. |
| `currentSemester` | `INTEGER` | `default(1).notNull()` | Range: `1 - 8` | Active semester cohort position. |
| `tempPassword` | `TEXT` | Optional | None | Initial passcode for coordinator-led logins. |

---

### 2.5 `courses`
Stores details of institutional course catalogs.
*   **Drizzle Table Reference:** `courses`
*   **SQL Table Name:** `courses`

| Property | SQL Data Type | Drizzle Modifier | Key/Constraint | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | None | Primary Key (`autoIncrement`) | Internal course mapping identifier. |
| `code` | `TEXT` | `notNull().unique()` | Unique Constraint | Alphanumeric representation code (e.g., `CS-101`). |
| `name` | `TEXT` | `notNull()` | None | Complete course display name. |
| `description` | `TEXT` | Optional | None | Syllabus description and requirements. |
| `credits` | `INTEGER` | `notNull()` | Range: `1 - 5` | Number of course credit values. |
| `departmentId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `departments(id)` | Owning department. |
| `facultyId` | `INTEGER` | Optional | Foreign Key $\rightarrow$ `users(id)` | Target assigned primary instructor. |
| `isActive` | `INTEGER` (boolean) | `default(true).notNull()`| Boolean Mode | Catalog status of course listing. |

---

### 2.6 `enrollments`
Bridges students to courses, managing course standings, grade sign-offs, and integrity validation hashes.
*   **Drizzle Table Reference:** `enrollments`
*   **SQL Table Name:** `enrollments`

| Property | SQL Data Type | Drizzle Modifier | Key/Constraint | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | None | Primary Key (`autoIncrement`) | Course registration index. |
| `studentId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `students(id)` | Registered student identifier. |
| `courseId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `courses(id)` | Selected course identifier. |
| `semester` | `INTEGER` | `notNull()` | Range: `1 - 8` | Academic term index. |
| `grade` | `TEXT` | Optional | Enum: `"A+" \| "A" \| "B" \| "C" \| "D" \| "F"` | Earned alphabetic grade. |
| `verificationHash` | `TEXT` | `unique()` | Unique Constraint | **Tamper-proof cryptographic signature** for security. |
| `status` | `TEXT` | `default("enrolled").notNull()`| Enum: `"enrolled" \| "completed" \| "dropped"` | Active registration state. |
| `enrolledAt` | `INTEGER` (timestamp) | `default(sql)` | Base dynamic timestamp | Registration date context. |
| `gradePoints` | `REAL` | Optional | Scale: `0.0 - 4.0` | Weight points used inside GPA calculations. |
| `submittedBy` | `INTEGER` | Optional | Foreign Key $\rightarrow$ `users(id)` | Grade entry faculty submitter. |
| `approvedBy` | `INTEGER` | Optional | Foreign Key $\rightarrow$ `users(id)` | Approving administrator validator. |
| `submittedAt` | `INTEGER` (timestamp) | Optional | Timestamp Mode | Grading submission timestamp metadata. |
| `approvedAt` | `INTEGER` (timestamp) | Optional | Timestamp Mode | Grading approval validation timestamp metadata. |
| `gradeStatus` | `TEXT` | `default("draft").notNull()` | Enum Check: `"draft" \| "submitted" \| "approved"` | Security lifecycle of grade items. |

---

### 2.7 `audit_logs`
Tracks and archives important system events, authentication adjustments, and grade edits.
*   **Drizzle Table Reference:** `auditLogs`
*   **SQL Table Name:** `audit_logs`

| Property | SQL Data Type | Drizzle Modifier | Key/Constraint | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | None | Primary Key (`autoIncrement`) | Internal log record key. |
| `userId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `users(id)` | Originating user. |
| `userRole` | `TEXT` | Optional | None | Submitter role contextual tag. |
| `action` | `TEXT` | `notNull()` | None | Log type categorizer (e.g. `"grade_change"`). |
| `details` | `TEXT` | `default("")` | None | High-level action summary. |
| `entityType` | `TEXT` | Optional | None | Tracked model (e.g. `"grade"`, `"student"`, `"fee"`). |
| `entityId` | `TEXT` | Optional | None | Primary key representation of modified row. |
| `previousValue` | `TEXT` | Optional | None | JSON representation of state before write. |
| `newValue` | `TEXT` | Optional | None | JSON representation of state after write. |
| `ipAddress` | `TEXT` | Optional | None | Client IP address tracking tags. |
| `createdAt` | `INTEGER` (timestamp) | `default(sql)` | Base dynamic timestamp | Entry datetime. |

---

### 2.8 `fee_structures`
Defines tuition structures tied to student batches.
*   **Drizzle Table Reference:** `feeStructures`
*   **SQL Table Name:** `fee_structures`

| Property | SQL Data Type | Drizzle Modifier | Key/Constraint | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | None | Primary Key (`autoIncrement`) | Fee structure mapping identifier. |
| `name` | `TEXT` | `notNull()` | None | Fee categorizer display (e.g., "Library Access Fee"). |
| `amount` | `REAL` | `notNull()` | None | Outstanding price metric. |
| `batchId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `batches(id)` | Cohort batch linked to tuition values. |

---

### 2.9 `transactions`
Double-entry bookkeeping record ledger.
*   **Drizzle Table Reference:** `transactions`
*   **SQL Table Name:** `transactions`

| Property | SQL Data Type | Drizzle Modifier | Key/Constraint | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | None | Primary Key (`autoIncrement`) | Ledger receipt index. |
| `studentId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `students(id)` | Target paying student profile. |
| `amount` | `REAL` | `notNull()` | None | Value increment. |
| `type` | `TEXT` | `notNull()` | Enum Check: `"credit" \| "debit"` | Transaction type. |
| `status` | `TEXT` | `default("success").notNull()`| Enum Check: `"success" \| "failed" \| "pending"` | Core status of transaction settlement. |
| `description` | `TEXT` | Optional | None | Details summary (e.g. "Onboard processing tuition payment"). |
| `createdAt` | `INTEGER` (timestamp) | `default(sql)` | Base dynamic timestamp | Settlement datetime. |

---

### 2.10 `attendance`
Tracks daily attendance registers across active enrollments.
*   **Drizzle Table Reference:** `attendance`
*   **SQL Table Name:** `attendance`

| Property | SQL Data Type | Drizzle Modifier | Key/Constraint | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | None | Primary Key (`autoIncrement`) | Single roll record index. |
| `enrollmentId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `enrollments(id)` | Registered course syllabus mapping. |
| `date` | `INTEGER` (timestamp) | `notNull()` | Timestamp Mode | Daily date marker of physical check. |
| `status` | `TEXT` | `notNull()` | Enum Check: `"present" \| "absent" \| "late"` | Outcome roll results indicator. |

---

### 2.11 `timetables`
Stores class scheduling details across courses.
*   **Drizzle Table Reference:** `timetables`
*   **SQL Table Name:** `timetables`

| Property | SQL Data Type | Drizzle Modifier | Key/Constraint | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | None | Primary Key (`autoIncrement`) | Session schedule tracker. |
| `courseId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `courses(id)` | Target class subject assignment. |
| `batchId` | `INTEGER` | `notNull()` | Foreign Key $\rightarrow$ `batches(id)` | Cohort batch assigned to classes. |
| `dayOfWeek` | `INTEGER` | `notNull()` | Index Range: `0 (Sun) - 6 (Sat)` | Weekly day identifier. |
| `startTime` | `TEXT` | `notNull()` | Format: `HH:MM` | Period start details. |
| `endTime` | `TEXT` | `notNull()` | Format: `HH:MM` | Period end details. |
| `roomNumber` | `TEXT` | `notNull()` | None | Number corresponding to lecture room map. |

---

### 2.12 `notifications`
Powers structural alerts, announcements, audit traces, and custom action messaging.
*   **Drizzle Table Reference:** `notifications`
*   **SQL Table Name:** `notifications`

| Property | SQL Data Type | Drizzle Modifier | Key/Constraint | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | None | Primary Key (`autoIncrement`) | Global notification metadata index. |
| `title` | `TEXT` | `notNull()` | None | Primary text heading. |
| `message` | `TEXT` | `notNull()` | None | Complete notification body detail. |
| `type` | `TEXT` | `notNull()` | Enum: `ACADEMIC \| FINANCE \| ATTENDANCE \| GRADE \| SYSTEM \| SECURITY` | Notification categorizer. |
| `recipientId` | `INTEGER` | Optional | Foreign Key $\rightarrow$ `users(id)` | Targeted recipient user entity. |
| `recipientRole` | `TEXT` | Optional | Enum: `"student" \| "faculty" \| "admin"` | Targeted role layer. |
| `isRead` | `INTEGER` (boolean) | `default(false).notNull()`| Boolean Mode | Read tracking index state. |
| `severity` | `TEXT` | `default("INFORMATIONAL").notNull()`| Enum: `"INFORMATIONAL" \| "WARNING" \| "CRITICAL"` | Severity weighting level. |
| `createdAt` | `INTEGER` (timestamp) | `default(sql)` | Base dynamic timestamp | Insertion date tracking context. |
| `createdBy` | `INTEGER` | Optional | Foreign Key $\rightarrow$ `users(id)` | Trigger or audit operator user. |

---

## 3. Security & Integrity Specifications

1.  **Strict Constraint Integrity**: Foreign keys enforce referential actions (e.g., `.references(() => users.id)`) across SQLite tables to prevent orphan accounts, broken profiles, or phantom grades.
2.  **Hashing Protocol**: Dynamic cryptographic parameters are evaluated over `enrollments.verificationHash` with components like `studentId`, `courseId`, `grade`, and the system environment key to prevent modifications outside authorized workflows.
3.  **Audit Logs & Security Traces**: The `audit_logs` model captures structural records of operations, including old and newly replaced parameter matrices, system IP labels, and action metadata.
