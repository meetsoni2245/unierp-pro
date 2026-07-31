import { sqliteTable, text, integer, real, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const campuses = sqliteTable("campuses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  code: text("code").notNull().unique(), // e.g., "MAIN", "WEST", "EAST"
  status: text("status").default("active").notNull(), // 'active', 'suspended', 'closed', 'merged'
  mergedIntoId: integer("merged_into_id"), // self reference references(() => campuses.id)
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export const campusSettings = sqliteTable("campus_settings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  campusId: integer("campus_id").references(() => campuses.id, { onDelete: "cascade" }).notNull().unique(),
  gradingScheme: text("grading_scheme").default("standard").notNull(), // 'standard', 'relative', 'gpa_10'
  attendanceThreshold: real("attendance_threshold").default(75.0).notNull(), // standard threshold (e.g., 75%)
  updatedAt: integer("updated_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export const departments = sqliteTable("departments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  code: text("code").notNull().unique(), // e.g., "CS", "ME"
  campusId: integer("campus_id").references(() => campuses.id).default(1).notNull(),
});

export const batches = sqliteTable("batches", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(), // e.g., "2022-2026"
  departmentId: integer("department_id").references(() => departments.id).notNull(),
  startYear: integer("start_year").notNull(),
  endYear: integer("end_year").notNull(),
  campusId: integer("campus_id").references(() => campuses.id).default(1).notNull(),
});

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  fullName: text("full_name").notNull(),
  role: text("role").default("student").notNull(),
  verificationHash: text("verification_hash").unique(),
  isOnboarded: integer("is_onboarded", { mode: "boolean" }).default(false).notNull(),
  profilePicture: text("profile_picture"),
  bio: text("bio"),
  isEmailVerified: integer("is_email_verified", { mode: "boolean" }).default(false).notNull(),
  emailVerificationToken: text("email_verification_token"),
  emailVerificationTokenExpiresAt: integer("email_verification_token_expires_at", { mode: "timestamp" }),
  passwordResetToken: text("password_reset_token"),
  passwordResetExpiresAt: integer("password_reset_expires_at", { mode: "timestamp" }),
  failedLoginAttempts: integer("failed_login_attempts").default(0).notNull(),
  lockoutUntil: integer("lockout_until", { mode: "timestamp" }),
  campusId: integer("campus_id").references(() => campuses.id), // Nullable for Super Admins
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export const students = sqliteTable("students", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").references(() => users.id).notNull(),
  rollNumber: text("roll_number").notNull().unique(), // Format: DEPT-YEAR-XXX
  batchId: integer("batch_id").references(() => batches.id).notNull(),
  departmentId: integer("department_id").references(() => departments.id).notNull(),
  email: text("email").default("").notNull(),
  phone: text("phone").default("").notNull(),
  enrollmentDate: integer("enrollment_date", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
  gpa: real("gpa").default(0.0),
  feeStatus: text("fee_status").default("pending").notNull(),
  currentSemester: integer("current_semester").default(1).notNull(),
  tempPassword: text("temp_password"),
  campusId: integer("campus_id").references(() => campuses.id).default(1).notNull(),
});

export const courses = sqliteTable("courses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  credits: integer("credits").notNull(),
  departmentId: integer("department_id").references(() => departments.id).notNull(),
  facultyId: integer("faculty_id").references(() => users.id), // Assigned Faculty
  isActive: integer("is_active", { mode: "boolean" }).default(true).notNull(),
  campusId: integer("campus_id").references(() => campuses.id).default(1).notNull(),
});

export const enrollments = sqliteTable("enrollments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  studentId: integer("student_id").references(() => students.id).notNull(),
  courseId: integer("course_id").references(() => courses.id).notNull(),
  semester: integer("semester").notNull(),
  grade: text("grade"),
  verificationHash: text("verification_hash").unique(),
  status: text("status").default("enrolled").notNull(),
  enrolledAt: integer("enrolled_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
  gradePoints: real("grade_points"),
  submittedBy: integer("submitted_by").references(() => users.id),
  approvedBy: integer("approved_by").references(() => users.id),
  submittedAt: integer("submitted_at", { mode: "timestamp" }),
  approvedAt: integer("approved_at", { mode: "timestamp" }),
  gradeStatus: text("grade_status").default("draft").notNull(), // e.g., 'draft', 'submitted', 'approved'
});

export const auditLogs = sqliteTable("audit_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").references(() => users.id).notNull(),
  userRole: text("user_role"),
  action: text("action").notNull(), // e.g., "grade_change", "student_record_modified", "login"
  details: text("details").default("").notNull(),
  entityType: text("entity_type"), // e.g. "grade", "attendance", "fee", "student", "course", "notification"
  entityId: text("entity_id"),
  previousValue: text("previous_value"),
  newValue: text("new_value"),
  ipAddress: text("ip_address"),
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export const feeStructures = sqliteTable("fee_structures", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(), // e.g., "Tuition Fee", "Lab Fee"
  amount: real("amount").notNull(),
  batchId: integer("batch_id").references(() => batches.id).notNull(),
});

export const transactions = sqliteTable("transactions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  studentId: integer("student_id").references(() => students.id).notNull(),
  amount: real("amount").notNull(),
  type: text("type").notNull(), // credit = payment, debit = charge
  status: text("status").default("success").notNull(),
  description: text("description"),
  campusId: integer("campus_id").references(() => campuses.id).default(1).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export const attendance = sqliteTable("attendance", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  enrollmentId: integer("enrollment_id").references(() => enrollments.id).notNull(),
  date: integer("date", { mode: "timestamp" }).notNull(),
  status: text("status").notNull(),
  campusId: integer("campus_id").references(() => campuses.id).default(1).notNull(),
});

export const timetables = sqliteTable("timetables", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  courseId: integer("course_id").references(() => courses.id).notNull(),
  batchId: integer("batch_id").references(() => batches.id).notNull(),
  dayOfWeek: integer("day_of_week").notNull(), // 0-6
  startTime: text("start_time").notNull(), // HH:MM
  endTime: text("end_time").notNull(), // HH:MM
  roomNumber: text("room_number").notNull(),
});

export const notifications = sqliteTable("notifications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  message: text("message").notNull(),
  type: text("type").notNull(), // ACADEMIC, FINANCE, ATTENDANCE, GRADE, SYSTEM, SECURITY
  recipientId: integer("recipient_id").references(() => users.id), // null for global/role-based
  recipientRole: text("recipient_role"), // e.g. "student", "faculty", "admin" or null for all
  isRead: integer("is_read", { mode: "boolean" }).default(false).notNull(),
  severity: text("severity").default("INFORMATIONAL").notNull(),
  campusId: integer("campus_id").references(() => campuses.id).default(1).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
  createdBy: integer("created_by").references(() => users.id),
});

export const applications = sqliteTable("applications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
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
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
  verifiedAt: integer("verified_at", { mode: "timestamp" }),
});

export const academicSessions = sqliteTable("academic_sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  academicYear: text("academic_year").notNull(), // e.g., "2025-2026"
  semesterName: text("semester_name").notNull(), // e.g., "Fall 2025", "Spring 2026", "Semester 1", "Semester 2"
  semesterValue: integer("semester_value").notNull(), // numeric semester identifier (e.g. 1, 2)
  status: text("status").default("upcoming").notNull(), // 'active', 'archived', 'upcoming'
  startDate: integer("start_date", { mode: "timestamp" }),
  endDate: integer("end_date", { mode: "timestamp" }),
  totalTuitionFee: real("total_tuition_fee").default(2500.0).notNull(), // tuition fee to bill for this session
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export const exams = sqliteTable("exams", {
  id: integer("id").primaryKey({ autoIncrement: true }),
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
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export const examRegistrations = sqliteTable("exam_registrations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  studentId: integer("student_id").references(() => students.id).notNull(),
  examId: integer("exam_id").references(() => exams.id).notNull(),
  status: text("status").default("eligible").notNull(), // "eligible", "registered", "barred_low_attendance", "barred_fees_unpaid"
  admitCardNumber: text("admit_card_number"), // Unique barcode/card string e.g. AC-CS-2026-0043
  registeredAt: integer("registered_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export const examSeating = sqliteTable("exam_seating", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  studentId: integer("student_id").references(() => students.id).notNull(),
  examId: integer("exam_id").references(() => exams.id).notNull(),
  hallName: text("hall_name").notNull(), // e.g. "Exam Hall Alpha"
  rowNumber: integer("row_number").notNull(),
  columnNumber: integer("column_number").notNull(),
  deskCode: text("desk_code").notNull(), // e.g. "R3-C4"
  invigilatorName: text("invigilator_name"), // supervisor name
});

export const examResults = sqliteTable("exam_results", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  studentId: integer("student_id").references(() => students.id).notNull(),
  examId: integer("exam_id").references(() => exams.id).notNull(),
  obtainedMarks: real("obtained_marks"),
  attendanceStatus: text("attendance_status").default("present").notNull(), // "present", "absent", "malpractice"
  gradePoints: real("grade_points"),
  grade: text("grade"), // A+, A, B, C, D, F
  status: text("status").default("draft").notNull(), // "draft", "submitted", "verified"
  verifiedBy: integer("verified_by").references(() => users.id),
  verifiedAt: integer("verified_at", { mode: "timestamp" }),
  campusId: integer("campus_id").references(() => campuses.id).default(1).notNull(),
});

export const gradeScales = sqliteTable("grade_scales", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  grade: text("grade").notNull(),
  minPercentage: real("min_percentage").notNull(),
  maxPercentage: real("max_percentage").notNull(),
  gradePoints: real("grade_points").notNull(),
  description: text("description"),
  isActive: integer("is_active", { mode: "boolean" }).default(true).notNull(),
});

export const resultRevisions = sqliteTable("result_revisions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  examResultId: integer("exam_result_id").references(() => examResults.id).notNull(),
  previousMarks: real("previous_marks").notNull(),
  newMarks: real("new_marks").notNull(),
  previousGrade: text("previous_grade"),
  newGrade: text("new_grade"),
  reason: text("reason").notNull(),
  revisedBy: integer("revised_by").references(() => users.id).notNull(),
  revisedAt: integer("revised_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
  status: text("status").default("pending").notNull(), // "pending", "approved", "rejected"
});

export const semesterGpa = sqliteTable("semester_gpa", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  studentId: integer("student_id").references(() => students.id).notNull(),
  academicSessionId: integer("academic_session_id").references(() => academicSessions.id).notNull(),
  semesterValue: integer("semester_value").notNull(),
  sgpa: real("sgpa").notNull(),
  totalCredits: real("total_credits").notNull(),
  earnedCredits: real("earned_credits").notNull(),
  academicStanding: text("academic_standing").default("Good Standing").notNull(), // "Good Standing", "Academic Probation", "Suspended"
  classRank: integer("class_rank"),
  calculatedAt: integer("calculated_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export const cumulativeGpa = sqliteTable("cumulative_gpa", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  studentId: integer("student_id").references(() => students.id).notNull(),
  cgpa: real("cgpa").notNull(),
  totalCreditsEarned: real("total_credits_earned").notNull(),
  classRank: integer("class_rank"),
  academicStanding: text("academic_standing").default("Good Standing").notNull(),
  lastUpdated: integer("last_updated", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export const transcripts = sqliteTable("transcripts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  studentId: integer("student_id").references(() => students.id).notNull(),
  generatedAt: integer("generated_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
  generatedBy: integer("generated_by").references(() => users.id).notNull(),
  version: integer("version").default(1).notNull(),
  status: text("status").default("draft").notNull(), // "draft", "official", "superseded", "archived"
  campusId: integer("campus_id").references(() => campuses.id).default(1).notNull(),
});

export const transcriptSnapshots = sqliteTable("transcript_snapshots", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  transcriptId: integer("transcript_id").references(() => transcripts.id).notNull(),
  studentId: integer("student_id").references(() => students.id).notNull(),
  cgpa: real("cgpa").notNull(),
  totalCredits: real("total_credits").notNull(),
  earnedCredits: real("earned_credits").notNull(),
  completedSemesters: integer("completed_semesters").notNull(),
  academicStanding: text("academic_standing").notNull(),
  payloadJson: text("payload_json").notNull(), // Full JSON serialization of the transcript courses and info
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export const graduationStatus = sqliteTable("graduation_status", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  studentId: integer("student_id").references(() => students.id).notNull(),
  cgpa: real("cgpa").notNull(),
  totalCredits: real("total_credits").notNull(),
  earnedCredits: real("earned_credits").notNull(),
  completedSemesters: integer("completed_semesters").notNull(),
  hasFinancialHold: integer("has_financial_hold", { mode: "boolean" }).default(false).notNull(),
  hasFailedCoreCourses: integer("has_failed_core_courses", { mode: "boolean" }).default(false).notNull(),
  hasPendingSupplementaries: integer("has_pending_supplementaries", { mode: "boolean" }).default(false).notNull(),
  hasDisciplinaryHold: integer("has_disciplinary_hold", { mode: "boolean" }).default(false).notNull(),
  status: text("status").default("not_eligible").notNull(), // "eligible", "provisional", "on_hold", "not_eligible", "graduated"
  evaluatedAt: integer("evaluated_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
  approvedBy: integer("approved_by").references(() => users.id),
  campusId: integer("campus_id").references(() => campuses.id).default(1).notNull(),
});

export const guardians = sqliteTable("guardians", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").references(() => users.id), // Links to authenticating parent user
  fullName: text("full_name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  relationship: text("relationship"), // "Father", "Mother", "Guardian", "Sponsor", "Other"
  occupation: text("occupation"),
  address: text("address"),
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export const studentGuardians = sqliteTable("student_guardians", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  studentId: integer("student_id").references(() => students.id).notNull(),
  guardianId: integer("guardian_id").references(() => guardians.id).notNull(),
  isPrimary: integer("is_primary", { mode: "boolean" }).default(false).notNull(),
  canViewAttendance: integer("can_view_attendance", { mode: "boolean" }).default(true).notNull(),
  canViewResults: integer("can_view_results", { mode: "boolean" }).default(true).notNull(),
  canViewFinance: integer("can_view_finance", { mode: "boolean" }).default(true).notNull(),
  canViewExaminations: integer("can_view_examinations", { mode: "boolean" }).default(true).notNull(),
  canViewGraduation: integer("can_view_graduation", { mode: "boolean" }).default(true).notNull(),
  canReceiveNotifications: integer("can_receive_notifications", { mode: "boolean" }).default(true).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export const degreeVerifications = sqliteTable("degree_verifications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  studentId: integer("student_id").references(() => students.id).notNull(),
  verificationId: text("verification_id").notNull().unique(), // UUID or 32-character string
  certificateNumber: text("certificate_number").notNull().unique(), // UNIV-DEPT-BATCH-XXXX or cert num
  verificationToken: text("verification_token").notNull().unique(),
  qrCodeData: text("qr_code_data").notNull(),
  status: text("status").default("active").notNull(), // 'active', 'revoked', 'expired', 'superseded'
  revocationReason: text("revocation_reason"),
  generatedAt: integer("generated_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp" }),
  verifiedCount: integer("verified_count").default(0).notNull(),
  lastVerifiedAt: integer("last_verified_at", { mode: "timestamp" }),
});

export const verificationAuditLogs = sqliteTable("verification_audit_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  verificationId: text("verification_id").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  lookupMethod: text("lookup_method").notNull(), // 'id', 'certificate', 'roll_year', 'qr'
  result: text("result").notNull(), // 'success', 'failed', 'revoked', 'expired'
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export const transcriptVerifications = sqliteTable("transcript_verifications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  transcriptId: integer("transcript_id").references(() => transcripts.id).notNull(),
  verificationId: text("verification_id").notNull().unique(), // UUID or 32-character string
  qrCodeData: text("qr_code_data").notNull(),
  status: text("status").default("active").notNull(), // 'active', 'revoked', 'expired', 'superseded'
  revocationReason: text("revocation_reason"),
  generatedAt: integer("generated_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
  verifiedCount: integer("verified_count").default(0).notNull(),
  lastVerifiedAt: integer("last_verified_at", { mode: "timestamp" }),
});

export const eventLogs = sqliteTable("event_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  traceId: text("trace_id").notNull(),
  eventName: text("event_name").notNull(),
  payload: text("payload").notNull(),
  status: text("status").notNull(),
  duration: integer("duration"),
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
}, (table) => [
  index("event_logs_trace_id_idx").on(table.traceId),
  index("event_logs_name_idx").on(table.eventName),
  index("event_logs_status_idx").on(table.status),
]);
