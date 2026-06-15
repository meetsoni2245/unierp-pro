import { pgTable, text, integer, real, boolean, timestamp, serial, index } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const campuses = pgTable("campuses", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  code: text("code").notNull().unique(), // e.g., "MAIN", "WEST", "EAST"
  status: text("status").default("active").notNull(), // 'active', 'suspended', 'closed', 'merged'
  mergedIntoId: integer("merged_into_id"), // self reference references(() => campuses.id)
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
});

export const campusSettings = pgTable("campus_settings", {
  id: serial("id").primaryKey(),
  campusId: integer("campus_id").references(() => campuses.id, { onDelete: "cascade" }).notNull().unique(),
  gradingScheme: text("grading_scheme").default("standard").notNull(), // 'standard', 'relative', 'gpa_10'
  attendanceThreshold: real("attendance_threshold").default(75.0).notNull(), // standard threshold (e.g., 75%)
  updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
});

export const departments = pgTable("departments", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  code: text("code").notNull().unique(), // e.g., "CS", "ME"
  campusId: integer("campus_id").references(() => campuses.id).default(1).notNull(),
}, (table) => [
  index("departments_campus_id_idx").on(table.campusId),
]);

export const batches = pgTable("batches", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(), // e.g., "2022-2026"
  departmentId: integer("department_id").references(() => departments.id).notNull(),
  startYear: integer("start_year").notNull(),
  endYear: integer("end_year").notNull(),
  campusId: integer("campus_id").references(() => campuses.id).default(1).notNull(),
}, (table) => [
  index("batches_campus_id_idx").on(table.campusId),
  index("batches_department_id_idx").on(table.departmentId),
]);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  fullName: text("full_name").notNull(),
  role: text("role").default("student").notNull(), 
  verificationHash: text("verification_hash").unique(),
  isOnboarded: boolean("is_onboarded").default(false).notNull(),
  profilePicture: text("profile_picture"),
  bio: text("bio"),
  isEmailVerified: boolean("is_email_verified").default(false).notNull(),
  emailVerificationToken: text("email_verification_token"),
  emailVerificationTokenExpiresAt: timestamp("email_verification_token_expires_at", { mode: "date" }),
  passwordResetToken: text("password_reset_token"),
  passwordResetExpiresAt: timestamp("password_reset_expires_at", { mode: "date" }),
  failedLoginAttempts: integer("failed_login_attempts").default(0).notNull(),
  lockoutUntil: timestamp("lockout_until", { mode: "date" }),
  campusId: integer("campus_id").references(() => campuses.id), // Nullable for Super Admins
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
}, (table) => [
  index("users_role_idx").on(table.role),
  index("users_campus_id_idx").on(table.campusId),
]);

export const students = pgTable("students", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  rollNumber: text("roll_number").notNull().unique(), // Format: DEPT-YEAR-XXX
  batchId: integer("batch_id").references(() => batches.id).notNull(),
  departmentId: integer("department_id").references(() => departments.id).notNull(),
  email: text("email").default("").notNull(),
  phone: text("phone").default("").notNull(),
  enrollmentDate: timestamp("enrollment_date", { mode: "date" }).defaultNow().notNull(),
  gpa: real("gpa").default(0.0),
  feeStatus: text("fee_status").default("pending").notNull(),
  currentSemester: integer("current_semester").default(1).notNull(),
  tempPassword: text("temp_password"),
  campusId: integer("campus_id").references(() => campuses.id).default(1).notNull(),
}, (table) => [
  index("students_user_id_idx").on(table.userId),
  index("students_campus_id_idx").on(table.campusId),
  index("students_department_id_idx").on(table.departmentId),
  index("students_batch_id_idx").on(table.batchId),
]);

export const courses = pgTable("courses", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  credits: integer("credits").notNull(),
  departmentId: integer("department_id").references(() => departments.id).notNull(),
  facultyId: integer("faculty_id").references(() => users.id), // Assigned Faculty
  isActive: boolean("is_active").default(true).notNull(),
  campusId: integer("campus_id").references(() => campuses.id).default(1).notNull(),
}, (table) => [
  index("courses_campus_id_idx").on(table.campusId),
  index("courses_faculty_id_idx").on(table.facultyId),
  index("courses_department_id_idx").on(table.departmentId),
]);

export const enrollments = pgTable("enrollments", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").references(() => students.id).notNull(),
  courseId: integer("course_id").references(() => courses.id).notNull(),
  semester: integer("semester").notNull(),
  grade: text("grade"),
  verificationHash: text("verification_hash").unique(),
  status: text("status").default("enrolled").notNull(),
  enrolledAt: timestamp("enrolled_at", { mode: "date" }).defaultNow().notNull(),
  gradePoints: real("grade_points"),
  submittedBy: integer("submitted_by").references(() => users.id),
  approvedBy: integer("approved_by").references(() => users.id),
  submittedAt: timestamp("submitted_at", { mode: "date" }),
  approvedAt: timestamp("approved_at", { mode: "date" }),
  gradeStatus: text("grade_status").default("draft").notNull(), // e.g., 'draft', 'submitted', 'approved'
}, (table) => [
  index("enrollments_student_id_idx").on(table.studentId),
  index("enrollments_course_id_idx").on(table.courseId),
  index("enrollments_student_semester_idx").on(table.studentId, table.semester),
]);

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  userRole: text("user_role"),
  action: text("action").notNull(), // e.g., "grade_change", "student_record_modified", "login"
  details: text("details").default("").notNull(),
  entityType: text("entity_type"), // e.g. "grade", "attendance", "fee", "student", "course", "notification"
  entityId: text("entity_id"),
  previousValue: text("previous_value"),
  newValue: text("new_value"),
  ipAddress: text("ip_address"),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
}, (table) => [
  index("audit_logs_user_id_idx").on(table.userId),
  index("audit_logs_action_idx").on(table.action),
  index("audit_logs_entity_type_idx").on(table.entityType),
]);

export const feeStructures = pgTable("fee_structures", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(), // e.g., "Tuition Fee", "Lab Fee"
  amount: real("amount").notNull(),
  batchId: integer("batch_id").references(() => batches.id).notNull(),
});

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").references(() => students.id).notNull(),
  amount: real("amount").notNull(),
  type: text("type").notNull(), // credit = payment, debit = charge
  status: text("status").default("success").notNull(),
  description: text("description"),
  campusId: integer("campus_id").references(() => campuses.id).default(1).notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
}, (table) => [
  index("transactions_student_id_idx").on(table.studentId),
  index("transactions_campus_id_idx").on(table.campusId),
]);

export const attendance = pgTable("attendance", {
  id: serial("id").primaryKey(),
  enrollmentId: integer("enrollment_id").references(() => enrollments.id).notNull(),
  date: timestamp("date", { mode: "date" }).notNull(),
  status: text("status").notNull(),
  campusId: integer("campus_id").references(() => campuses.id).default(1).notNull(),
}, (table) => [
  index("attendance_enrollment_id_idx").on(table.enrollmentId),
  index("attendance_campus_id_idx").on(table.campusId),
  index("attendance_enrollment_date_idx").on(table.enrollmentId, table.date),
]);

export const timetables = pgTable("timetables", {
  id: serial("id").primaryKey(),
  courseId: integer("course_id").references(() => courses.id).notNull(),
  batchId: integer("batch_id").references(() => batches.id).notNull(),
  dayOfWeek: integer("day_of_week").notNull(), // 0-6
  startTime: text("start_time").notNull(), // HH:MM
  endTime: text("end_time").notNull(), // HH:MM
  roomNumber: text("room_number").notNull(),
});

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  type: text("type").notNull(), // ACADEMIC, FINANCE, ATTENDANCE, GRADE, SYSTEM, SECURITY
  recipientId: integer("recipient_id").references(() => users.id), // null for global/role-based
  recipientRole: text("recipient_role"), // e.g. "student", "faculty", "admin" or null for all
  isRead: boolean("is_read").default(false).notNull(),
  severity: text("severity").default("INFORMATIONAL").notNull(),
  campusId: integer("campus_id").references(() => campuses.id).default(1).notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  createdBy: integer("created_by").references(() => users.id),
}, (table) => [
  index("notifications_recipient_id_idx").on(table.recipientId),
  index("notifications_campus_id_idx").on(table.campusId),
]);

export const applications = pgTable("applications", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  fullName: text("full_name").notNull(),
  phone: text("phone").notNull(),
  departmentId: integer("department_id").references(() => departments.id).notNull(),
  batchId: integer("batch_id").references(() => batches.id).notNull(),
  status: text("status").default("submitted").notNull(), // 'submitted', 'reviewing', 'approved', 'rejected', 'fee_pending', 'enrolled'
  paymentStatus: text("payment_status").default("unpaid").notNull(), // 'unpaid', 'paid'
  paymentTxnId: text("payment_txn_id"),
  amountPaid: real("amount_paid"),
  admissionFee: real("admission_fee").default(500.0).notNull(),
  reviewNotes: text("review_notes"),
  rollNumberGenerated: text("roll_number_generated"),
  campusId: integer("campus_id").references(() => campuses.id).default(1).notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  verifiedAt: timestamp("verified_at", { mode: "date" }),
}, (table) => [
  index("applications_campus_id_idx").on(table.campusId),
  index("applications_status_idx").on(table.status),
  index("applications_email_idx").on(table.email),
]);

export const academicSessions = pgTable("academic_sessions", {
  id: serial("id").primaryKey(),
  academicYear: text("academic_year").notNull(), // e.g., "2025-2026"
  semesterName: text("semester_name").notNull(), // e.g., "Fall 2025", "Spring 2026", "Semester 1", "Semester 2"
  semesterValue: integer("semester_value").notNull(), // numeric semester identifier (e.g. 1, 2)
  status: text("status").default("upcoming").notNull(), // 'active', 'archived', 'upcoming'
  startDate: timestamp("start_date", { mode: "date" }),
  endDate: timestamp("end_date", { mode: "date" }),
  totalTuitionFee: real("total_tuition_fee").default(2500.0).notNull(), // tuition fee to bill for this session
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
});

export const exams = pgTable("exams", {
  id: serial("id").primaryKey(),
  courseId: integer("course_id").references(() => courses.id).notNull(),
  name: text("name").notNull(), // e.g. "Final Theory Examination", "Mid-Term Eval"
  examType: text("exam_type").notNull(), // "final", "midterm", "quiz", "practical"
  examDate: text("exam_date").notNull(), // YYYY-MM-DD
  startTime: text("start_time").notNull(), // HH:MM
  endTime: text("end_time").notNull(), // HH:MM
  roomNumber: text("room_number").notNull(),
  totalMarks: integer("total_marks").default(100).notNull(),
  passingMarks: integer("passing_marks").default(40).notNull(),
  semester: integer("semester").notNull(),
  campusId: integer("campus_id").references(() => campuses.id).default(1).notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
}, (table) => [
  index("exams_course_id_idx").on(table.courseId),
  index("exams_campus_id_idx").on(table.campusId),
]);

export const examRegistrations = pgTable("exam_registrations", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").references(() => students.id).notNull(),
  examId: integer("exam_id").references(() => exams.id).notNull(),
  status: text("status").default("eligible").notNull(), // "eligible", "registered", "barred_low_attendance", "barred_fees_unpaid"
  admitCardNumber: text("admit_card_number"), // Unique barcode/card string e.g. AC-CS-2026-0043
  registeredAt: timestamp("registered_at", { mode: "date" }).defaultNow().notNull(),
}, (table) => [
  index("exam_registrations_student_id_idx").on(table.studentId),
  index("exam_registrations_exam_id_idx").on(table.examId),
]);

export const examSeating = pgTable("exam_seating", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").references(() => students.id).notNull(),
  examId: integer("exam_id").references(() => exams.id).notNull(),
  hallName: text("hall_name").notNull(), // e.g. "Exam Hall Alpha"
  rowNumber: integer("row_number").notNull(),
  columnNumber: integer("column_number").notNull(),
  deskCode: text("desk_code").notNull(), // e.g. "R3-C4"
  invigilatorName: text("invigilator_name"), // supervisor name
}, (table) => [
  index("exam_seating_student_id_idx").on(table.studentId),
  index("exam_seating_exam_id_idx").on(table.examId),
]);

export const examResults = pgTable("exam_results", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").references(() => students.id).notNull(),
  examId: integer("exam_id").references(() => exams.id).notNull(),
  obtainedMarks: real("obtained_marks"),
  attendanceStatus: text("attendance_status").default("present").notNull(), // "present", "absent", "malpractice"
  gradePoints: real("grade_points"),
  grade: text("grade"), // A+, A, B, C, D, F
  status: text("status").default("draft").notNull(), // "draft", "submitted", "verified"
  verifiedBy: integer("verified_by").references(() => users.id),
  verifiedAt: timestamp("verified_at", { mode: "date" }),
  campusId: integer("campus_id").references(() => campuses.id).default(1).notNull(),
}, (table) => [
  index("exam_results_student_id_idx").on(table.studentId),
  index("exam_results_exam_id_idx").on(table.examId),
  index("exam_results_campus_id_idx").on(table.campusId),
  index("exam_results_student_exam_idx").on(table.studentId, table.examId),
]);

export const gradeScales = pgTable("grade_scales", {
  id: serial("id").primaryKey(),
  grade: text("grade").notNull(),
  minPercentage: real("min_percentage").notNull(),
  maxPercentage: real("max_percentage").notNull(),
  gradePoints: real("grade_points").notNull(),
  description: text("description"),
  isActive: boolean("is_active").default(true).notNull(),
});

export const resultRevisions = pgTable("result_revisions", {
  id: serial("id").primaryKey(),
  examResultId: integer("exam_result_id").references(() => examResults.id).notNull(),
  previousMarks: real("previous_marks").notNull(),
  newMarks: real("new_marks").notNull(),
  previousGrade: text("previous_grade"),
  newGrade: text("new_grade"),
  reason: text("reason").notNull(),
  revisedBy: integer("revised_by").references(() => users.id).notNull(),
  revisedAt: timestamp("revised_at", { mode: "date" }).defaultNow().notNull(),
  status: text("status").default("pending").notNull(), // "pending", "approved", "rejected"
}, (table) => [
  index("result_revisions_exam_result_id_idx").on(table.examResultId),
]);

export const semesterGpa = pgTable("semester_gpa", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").references(() => students.id).notNull(),
  academicSessionId: integer("academic_session_id").references(() => academicSessions.id).notNull(),
  semesterValue: integer("semester_value").notNull(),
  sgpa: real("sgpa").notNull(),
  totalCredits: real("total_credits").notNull(),
  earnedCredits: real("earned_credits").notNull(),
  academicStanding: text("academic_standing").default("Good Standing").notNull(), // "Good Standing", "Academic Probation", "Suspended"
  classRank: integer("class_rank"),
  calculatedAt: timestamp("calculated_at", { mode: "date" }).defaultNow().notNull(),
}, (table) => [
  index("semester_gpa_student_id_idx").on(table.studentId),
  index("semester_gpa_session_id_idx").on(table.academicSessionId),
  index("semester_gpa_student_semester_idx").on(table.studentId, table.semesterValue),
]);

export const cumulativeGpa = pgTable("cumulative_gpa", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").references(() => students.id).notNull(),
  cgpa: real("cgpa").notNull(),
  totalCreditsEarned: real("total_credits_earned").notNull(),
  classRank: integer("class_rank"),
  academicStanding: text("academic_standing").default("Good Standing").notNull(),
  lastUpdated: timestamp("last_updated", { mode: "date" }).defaultNow().notNull(),
}, (table) => [
  index("cumulative_gpa_student_id_idx").on(table.studentId),
]);

export const transcripts = pgTable("transcripts", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").references(() => students.id).notNull(),
  generatedAt: timestamp("generated_at", { mode: "date" }).defaultNow().notNull(),
  generatedBy: integer("generated_by").references(() => users.id).notNull(),
  version: integer("version").default(1).notNull(),
  status: text("status").default("draft").notNull(), // "draft", "official", "superseded", "archived"
  campusId: integer("campus_id").references(() => campuses.id).default(1).notNull(),
}, (table) => [
  index("transcripts_student_id_idx").on(table.studentId),
  index("transcripts_campus_id_idx").on(table.campusId),
]);

export const transcriptSnapshots = pgTable("transcript_snapshots", {
  id: serial("id").primaryKey(),
  transcriptId: integer("transcript_id").references(() => transcripts.id).notNull(),
  studentId: integer("student_id").references(() => students.id).notNull(),
  cgpa: real("cgpa").notNull(),
  totalCredits: real("total_credits").notNull(),
  earnedCredits: real("earned_credits").notNull(),
  completedSemesters: integer("completed_semesters").notNull(),
  academicStanding: text("academic_standing").notNull(),
  payloadJson: text("payload_json").notNull(), // Full JSON serialization of the transcript courses and info
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
}, (table) => [
  index("transcript_snapshots_transcript_id_idx").on(table.transcriptId),
  index("transcript_snapshots_student_id_idx").on(table.studentId),
]);

export const graduationStatus = pgTable("graduation_status", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").references(() => students.id).notNull(),
  cgpa: real("cgpa").notNull(),
  totalCredits: real("total_credits").notNull(),
  earnedCredits: real("earned_credits").notNull(),
  completedSemesters: integer("completed_semesters").notNull(),
  hasFinancialHold: boolean("has_financial_hold").default(false).notNull(),
  hasFailedCoreCourses: boolean("has_failed_core_courses").default(false).notNull(),
  hasPendingSupplementaries: boolean("has_pending_supplementaries").default(false).notNull(),
  hasDisciplinaryHold: boolean("has_disciplinary_hold").default(false).notNull(),
  status: text("status").default("not_eligible").notNull(), // "eligible", "provisional", "on_hold", "not_eligible", "graduated"
  evaluatedAt: timestamp("evaluated_at", { mode: "date" }).defaultNow().notNull(),
  approvedBy: integer("approved_by").references(() => users.id),
  campusId: integer("campus_id").references(() => campuses.id).default(1).notNull(),
}, (table) => [
  index("graduation_status_student_id_idx").on(table.studentId),
  index("graduation_status_campus_id_idx").on(table.campusId),
]);

export const guardians = pgTable("guardians", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id), // Links to authenticating parent user
  fullName: text("full_name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  relationship: text("relationship"), // "Father", "Mother", "Guardian", "Sponsor", "Other"
  occupation: text("occupation"),
  address: text("address"),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
}, (table) => [
  index("guardians_email_idx").on(table.email),
]);

export const studentGuardians = pgTable("student_guardians", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").references(() => students.id).notNull(),
  guardianId: integer("guardian_id").references(() => guardians.id).notNull(),
  isPrimary: boolean("is_primary").default(false).notNull(),
  canViewAttendance: boolean("can_view_attendance").default(true).notNull(),
  canViewResults: boolean("can_view_results").default(true).notNull(),
  canViewFinance: boolean("can_view_finance").default(true).notNull(),
  canViewExaminations: boolean("can_view_examinations").default(true).notNull(),
  canViewGraduation: boolean("can_view_graduation").default(true).notNull(),
  canReceiveNotifications: boolean("can_receive_notifications").default(true).notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
}, (table) => [
  index("student_guardians_student_id_idx").on(table.studentId),
  index("student_guardians_guardian_id_idx").on(table.guardianId),
]);

export const degreeVerifications = pgTable("degree_verifications", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").references(() => students.id).notNull(),
  verificationId: text("verification_id").notNull().unique(), // UUID or 32-character string
  certificateNumber: text("certificate_number").notNull().unique(), // UNIV-DEPT-BATCH-XXXX or cert num
  verificationToken: text("verification_token").notNull().unique(),
  qrCodeData: text("qr_code_data").notNull(),
  status: text("status").default("active").notNull(), // 'active', 'revoked', 'expired', 'superseded'
  revocationReason: text("revocation_reason"),
  generatedAt: timestamp("generated_at", { mode: "date" }).defaultNow().notNull(),
  expiresAt: timestamp("expires_at", { mode: "date" }),
  verifiedCount: integer("verified_count").default(0).notNull(),
  lastVerifiedAt: timestamp("last_verified_at", { mode: "date" }),
}, (table) => [
  index("degree_verifications_student_id_idx").on(table.studentId),
  index("degree_verifications_token_idx").on(table.verificationToken),
]);

export const verificationAuditLogs = pgTable("verification_audit_logs", {
  id: serial("id").primaryKey(),
  verificationId: text("verification_id").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  lookupMethod: text("lookup_method").notNull(), // 'id', 'certificate', 'roll_year', 'qr'
  result: text("result").notNull(), // 'success', 'failed', 'revoked', 'expired'
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
}, (table) => [
  index("verification_audit_logs_id_idx").on(table.verificationId),
]);

export const transcriptVerifications = pgTable("transcript_verifications", {
  id: serial("id").primaryKey(),
  transcriptId: integer("transcript_id").references(() => transcripts.id).notNull(),
  verificationId: text("verification_id").notNull().unique(), // UUID or 32-character string
  qrCodeData: text("qr_code_data").notNull(),
  status: text("status").default("active").notNull(), // 'active', 'revoked', 'expired', 'superseded'
  revocationReason: text("revocation_reason"),
  generatedAt: timestamp("generated_at", { mode: "date" }).defaultNow().notNull(),
  verifiedCount: integer("verified_count").default(0).notNull(),
  lastVerifiedAt: timestamp("last_verified_at", { mode: "date" }),
}, (table) => [
  index("transcript_verifications_transcript_id_idx").on(table.transcriptId),
  index("transcript_verifications_verification_id_idx").on(table.verificationId),
]);

export const eventLogs = pgTable("event_logs", {
  id: serial("id").primaryKey(),
  traceId: text("trace_id").notNull(),
  eventName: text("event_name").notNull(),
  payload: text("payload").notNull(), // text representation of JSON payload
  status: text("status").notNull(), // e.g., 'published', 'failed', 'processed'
  duration: integer("duration"), // execution time in ms
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
}, (table) => [
  index("event_logs_trace_id_idx").on(table.traceId),
  index("event_logs_name_idx").on(table.eventName),
  index("event_logs_status_idx").on(table.status),
]);
