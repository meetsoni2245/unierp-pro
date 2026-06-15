import { drizzle as drizzleSqlite } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { drizzle as drizzlePostgres } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as dotenv from "dotenv";
import * as sqliteSchema from "../src/db/schema-sqlite.ts";
import * as postgresSchema from "../src/db/schema.ts";

dotenv.config();

const { Pool } = pg;

async function runMigration() {
  console.log("====================================================");
  console.log("   UniERP sqlite -> PostgreSQL Data Migration Engine   ");
  console.log("====================================================");

  const sqliteDbPath = "sqlite.db";
  if (!Database || !sqliteDbPath) {
    console.warn("SQLite client not initialized.");
    return;
  }

  // 1. Connect to SQLite
  console.log(`[1/5] Connecting to SQLite at ${sqliteDbPath}...`);
  const sqliteConn = new Database(sqliteDbPath);
  const sqliteDb = drizzleSqlite(sqliteConn, { schema: sqliteSchema });

  // 2. Connect to PostgreSQL
  console.log("[2/5] Connecting to PostgreSQL database...");
  const host = process.env.POSTGRES_HOST || process.env.SQL_HOST || "localhost";
  const port = process.env.POSTGRES_PORT ? parseInt(process.env.POSTGRES_PORT, 10) : 5432;
  const databaseName = process.env.POSTGRES_DB || process.env.SQL_DB_NAME || "unierp";
  const user = process.env.POSTGRES_USER || process.env.SQL_USER || "postgres";
  const password = process.env.POSTGRES_PASSWORD || process.env.SQL_PASSWORD || "postgres";
  const connectionString = process.env.DATABASE_URL;

  const pgPool = new Pool(
    connectionString && connectionString.startsWith("postgres")
      ? { connectionString }
      : { host, port, database: databaseName, user, password }
  );

  const pgDb = drizzlePostgres(pgPool, { schema: postgresSchema });
  console.log("[3/5] Connected safely to target PostgreSQL container.");

  const migrationReport: { table: string; count: number; durationMs: number; status: string }[] = [];

  // Migration Helper
  async function migrateTable<TSqlite extends { _: any }, TPostgres extends { _: any }>(
    name: string,
    sqliteTable: TSqlite,
    postgresTable: TPostgres,
    transformRecord: (rec: any) => any = (r) => r
  ) {
    const startTime = Date.now();
    try {
      console.log(` -> Migrating table [${name}]...`);
      const srcRecords = sqliteConn.prepare(`SELECT * FROM ${name}`).all() as any[];
      
      let insertedCount = 0;
      if (srcRecords.length > 0) {
        // Clear target table first to ensure zero duplicates
        try {
          await pgDb.delete(postgresTable as any);
        } catch (err: any) {
          console.warn(`    Warning on clearing ${name}: ${err.message}`);
        }

        // Insert in batches of 100 for safety and performance
        const transformed = srcRecords.map(transformRecord);
        const batchSize = 100;
        for (let i = 0; i < transformed.length; i += batchSize) {
          const chunk = transformed.slice(i, i + batchSize);
          await pgDb.insert(postgresTable as any).values(chunk);
        }
        insertedCount = transformed.length;
      }

      const duration = Date.now() - startTime;
      console.log(`    Successfully migrated ${insertedCount} records to [${name}] in ${duration}ms.`);
      migrationReport.push({ table: name, count: insertedCount, durationMs: duration, status: "SUCCESS" });
    } catch (error: any) {
      console.error(` ❌ Error migrating table [${name}]:`, error.message);
      migrationReport.push({ table: name, count: 0, durationMs: Date.now() - startTime, status: `FAILED: ${error.message}` });
    }
  }

  // 4. Migration Execution (Topological Order)
  console.log("[4/5] Initiating high-fidelity data transfer...");

  // 1. campuses
  await migrateTable("campuses", sqliteSchema.campuses, postgresSchema.campuses, (r) => ({
    ...r,
    createdAt: r.created_at ? new Date(r.created_at * 1000) : new Date(),
  }));

  // 2. campus_settings
  await migrateTable("campus_settings", sqliteSchema.campusSettings, postgresSchema.campusSettings, (r) => ({
    ...r,
    campusId: r.campus_id,
    gradingScheme: r.grading_scheme,
    attendanceThreshold: r.attendance_threshold,
    updatedAt: r.updated_at ? new Date(r.updated_at * 1000) : new Date(),
  }));

  // 3. departments
  await migrateTable("departments", sqliteSchema.departments, postgresSchema.departments, (r) => ({
    ...r,
    campusId: r.campus_id,
  }));

  // 4. batches
  await migrateTable("batches", sqliteSchema.batches, postgresSchema.batches, (r) => ({
    ...r,
    departmentId: r.department_id,
    startYear: r.start_year,
    endYear: r.end_year,
    campusId: r.campus_id,
  }));

  // 5. users
  await migrateTable("users", sqliteSchema.users, postgresSchema.users, (r) => ({
    ...r,
    fullName: r.full_name,
    verificationHash: r.verification_hash,
    isOnboarded: r.is_onboarded === 1 || r.is_onboarded === true,
    profilePicture: r.profile_picture,
    isEmailVerified: r.is_email_verified === 1 || r.is_email_verified === true,
    emailVerificationToken: r.email_verification_token,
    emailVerificationTokenExpiresAt: r.email_verification_token_expires_at ? new Date(r.email_verification_token_expires_at * 1000) : null,
    passwordResetToken: r.password_reset_token,
    passwordResetExpiresAt: r.password_reset_expires_at ? new Date(r.password_reset_expires_at * 1000) : null,
    failedLoginAttempts: r.failed_login_attempts || 0,
    lockoutUntil: r.lockout_until ? new Date(r.lockout_until * 1000) : null,
    campusId: r.campus_id,
    createdAt: r.created_at ? new Date(r.created_at * 1000) : new Date(),
  }));

  // 6. students
  await migrateTable("students", sqliteSchema.students, postgresSchema.students, (r) => ({
    ...r,
    userId: r.user_id,
    rollNumber: r.roll_number,
    batchId: r.batch_id,
    departmentId: r.department_id,
    enrollmentDate: r.enrollment_date ? new Date(r.enrollment_date * 1000) : new Date(),
    feeStatus: r.fee_status,
    currentSemester: r.current_semester,
    tempPassword: r.temp_password,
    campusId: r.campus_id,
  }));

  // 7. courses
  await migrateTable("courses", sqliteSchema.courses, postgresSchema.courses, (r) => ({
    ...r,
    departmentId: r.department_id,
    facultyId: r.faculty_id,
    isActive: r.is_active === 1 || r.is_active === true,
    campusId: r.campus_id,
  }));

  // 8. enrollments
  await migrateTable("enrollments", sqliteSchema.enrollments, postgresSchema.enrollments, (r) => ({
    ...r,
    studentId: r.student_id,
    courseId: r.course_id,
    verificationHash: r.verification_hash,
    enrolledAt: r.enrolled_at ? new Date(r.enrolled_at * 1000) : new Date(),
    gradePoints: r.grade_points,
    submittedBy: r.submitted_by,
    approvedBy: r.approvedBy,
    submittedAt: r.submitted_at ? new Date(r.submitted_at * 1000) : null,
    approvedAt: r.approved_at ? new Date(r.approved_at * 1000) : null,
    gradeStatus: r.grade_status,
  }));

  // 9. audit_logs
  await migrateTable("audit_logs", sqliteSchema.auditLogs, postgresSchema.auditLogs, (r) => ({
    ...r,
    userId: r.user_id,
    userRole: r.user_role,
    entityType: r.entity_type,
    entityId: r.entity_id,
    previousValue: r.previous_value,
    newValue: r.new_value,
    ipAddress: r.ip_address,
    createdAt: r.created_at ? new Date(r.created_at * 1000) : new Date(),
  }));

  // 10. fee_structures
  await migrateTable("fee_structures", sqliteSchema.feeStructures, postgresSchema.feeStructures, (r) => ({
    ...r,
    batchId: r.batch_id,
  }));

  // 11. transactions
  await migrateTable("transactions", sqliteSchema.transactions, postgresSchema.transactions, (r) => ({
    ...r,
    studentId: r.student_id,
    campusId: r.campus_id,
    createdAt: r.created_at ? new Date(r.created_at * 1000) : new Date(),
  }));

  // 12. attendance
  await migrateTable("attendance", sqliteSchema.attendance, postgresSchema.attendance, (r) => ({
    ...r,
    enrollmentId: r.enrollment_id,
    date: r.date ? new Date(r.date) : new Date(),
    campusId: r.campus_id,
  }));

  // 13. timetables
  await migrateTable("timetables", sqliteSchema.timetables, postgresSchema.timetables, (r) => ({
    ...r,
    courseId: r.course_id,
    batchId: r.batch_id,
    dayOfWeek: r.day_of_week,
    startTime: r.start_time,
    endTime: r.end_time,
    roomNumber: r.room_number,
  }));

  // 14. notifications
  await migrateTable("notifications", sqliteSchema.notifications, postgresSchema.notifications, (r) => ({
    ...r,
    recipientId: r.recipient_id,
    recipientRole: r.recipient_role,
    isRead: r.is_read === 1 || r.is_read === true,
    campusId: r.campus_id,
    createdAt: r.created_at ? new Date(r.created_at * 1000) : new Date(),
    createdBy: r.created_by,
  }));

  // 15. applications
  await migrateTable("applications", sqliteSchema.applications, postgresSchema.applications, (r) => ({
    ...r,
    fullName: r.full_name,
    departmentId: r.department_id,
    batchId: r.batch_id,
    paymentStatus: r.payment_status,
    paymentTxnId: r.payment_txn_id,
    amountPaid: r.amount_paid,
    admissionFee: r.admission_fee,
    reviewNotes: r.review_notes,
    rollNumberGenerated: r.roll_number_generated,
    campusId: r.campus_id,
    createdAt: r.created_at ? new Date(r.created_at * 1000) : new Date(),
    verifiedAt: r.verified_at ? new Date(r.verified_at * 1000) : null,
  }));

  // 16. academic_sessions
  await migrateTable("academic_sessions", sqliteSchema.academicSessions, postgresSchema.academicSessions, (r) => ({
    ...r,
    academicYear: r.academic_year,
    semesterName: r.semester_name,
    semesterValue: r.semester_value,
    startDate: r.start_date ? new Date(r.start_date) : null,
    endDate: r.end_date ? new Date(r.end_date) : null,
    totalTuitionFee: r.total_tuition_fee,
    createdAt: r.created_at ? new Date(r.created_at * 1000) : new Date(),
  }));

  // 17. exams
  await migrateTable("exams", sqliteSchema.exams, postgresSchema.exams, (r) => ({
    ...r,
    courseId: r.course_id,
    examType: r.exam_type,
    examDate: r.exam_date,
    startTime: r.start_time,
    endTime: r.end_time,
    roomNumber: r.room_number,
    totalMarks: r.total_marks,
    passingMarks: r.passing_marks,
    campusId: r.campus_id,
    createdAt: r.created_at ? new Date(r.created_at * 1000) : new Date(),
  }));

  // 18. exam_registrations
  await migrateTable("exam_registrations", sqliteSchema.examRegistrations, postgresSchema.examRegistrations, (r) => ({
    ...r,
    studentId: r.student_id,
    examId: r.exam_id,
    admitCardNumber: r.admit_card_number,
    registeredAt: r.registered_at ? new Date(r.registered_at * 1000) : new Date(),
  }));

  // 19. exam_seating
  await migrateTable("exam_seating", sqliteSchema.examSeating, postgresSchema.examSeating, (r) => ({
    ...r,
    studentId: r.student_id,
    examId: r.exam_id,
    hallName: r.hall_name,
    rowNumber: r.row_number,
    columnNumber: r.column_number,
    deskCode: r.desk_code,
    invigilatorName: r.invigilator_name,
  }));

  // 20. exam_results
  await migrateTable("exam_results", sqliteSchema.examResults, postgresSchema.examResults, (r) => ({
    ...r,
    studentId: r.student_id,
    examId: r.exam_id,
    obtainedMarks: r.obtained_marks,
    attendanceStatus: r.attendance_status,
    gradePoints: r.grade_points,
    verifiedBy: r.verified_by,
    verifiedAt: r.verified_at ? new Date(r.verified_at * 1000) : null,
    campusId: r.campus_id,
  }));

  // 21. grade_scales
  await migrateTable("grade_scales", sqliteSchema.gradeScales, postgresSchema.gradeScales, (r) => ({
    ...r,
    minPercentage: r.min_percentage,
    maxPercentage: r.max_percentage,
    gradePoints: r.grade_points,
    isActive: r.is_active === 1 || r.is_active === true,
  }));

  // 22. result_revisions
  await migrateTable("result_revisions", sqliteSchema.resultRevisions, postgresSchema.resultRevisions, (r) => ({
    ...r,
    examResultId: r.exam_result_id,
    previousMarks: r.previous_marks,
    newMarks: r.new_marks,
    previousGrade: r.previous_grade,
    newGrade: r.new_grade,
    revisedBy: r.revised_by,
    revisedAt: r.revised_at ? new Date(r.revised_at * 1000) : new Date(),
  }));

  // 23. semester_gpa
  await migrateTable("semester_gpa", sqliteSchema.semesterGpa, postgresSchema.semesterGpa, (r) => ({
    ...r,
    studentId: r.student_id,
    academicSessionId: r.academic_session_id,
    semesterValue: r.semester_value,
    totalCredits: r.total_credits,
    earnedCredits: r.earned_credits,
    academicStanding: r.academic_standing,
    classRank: r.class_rank,
    calculatedAt: r.calculated_at ? new Date(r.calculated_at * 1000) : new Date(),
  }));

  // 24. cumulative_gpa
  await migrateTable("cumulative_gpa", sqliteSchema.cumulativeGpa, postgresSchema.cumulativeGpa, (r) => ({
    ...r,
    studentId: r.student_id,
    totalCreditsEarned: r.total_credits_earned,
    classRank: r.class_rank,
    academicStanding: r.academic_standing,
    lastUpdated: r.last_updated ? new Date(r.last_updated * 1000) : new Date(),
  }));

  // 25. transcripts
  await migrateTable("transcripts", sqliteSchema.transcripts, postgresSchema.transcripts, (r) => ({
    ...r,
    studentId: r.student_id,
    generatedAt: r.generated_at ? new Date(r.generated_at * 1000) : new Date(),
    generatedBy: r.generated_by,
    campusId: r.campus_id,
  }));

  // 26. transcript_snapshots
  await migrateTable("transcript_snapshots", sqliteSchema.transcriptSnapshots, postgresSchema.transcriptSnapshots, (r) => ({
    ...r,
    transcriptId: r.transcript_id,
    studentId: r.student_id,
    totalCredits: r.total_credits,
    earnedCredits: r.earned_credits,
    completedSemesters: r.completed_semesters,
    academicStanding: r.academic_standing,
    payloadJson: r.payload_json,
    createdAt: r.created_at ? new Date(r.created_at * 1000) : new Date(),
  }));

  // 27. graduation_status
  await migrateTable("graduation_status", sqliteSchema.graduationStatus, postgresSchema.graduationStatus, (r) => ({
    ...r,
    studentId: r.student_id,
    totalCredits: r.total_credits,
    earnedCredits: r.earned_credits,
    completedSemesters: r.completed_semesters,
    hasFinancialHold: r.has_financial_hold === 1 || r.has_financial_hold === true,
    hasFailedCoreCourses: r.has_failed_core_courses === 1 || r.has_failed_core_courses === true,
    hasPendingSupplementaries: r.has_pending_supplementaries === 1 || r.has_pending_supplementaries === true,
    hasDisciplinaryHold: r.has_disciplinary_hold === 1 || r.has_disciplinary_hold === true,
    evaluatedAt: r.evaluated_at ? new Date(r.evaluated_at * 1000) : new Date(),
    approvedBy: r.approved_by,
    campusId: r.campus_id,
  }));

  // 28. guardians
  await migrateTable("guardians", sqliteSchema.guardians, postgresSchema.guardians, (r) => ({
    ...r,
    userId: r.user_id,
    fullName: r.full_name,
    createdAt: r.created_at ? new Date(r.created_at * 1000) : new Date(),
    updatedAt: r.updated_at ? new Date(r.updated_at * 1000) : new Date(),
  }));

  // 29. student_guardians
  await migrateTable("student_guardians", sqliteSchema.studentGuardians, postgresSchema.studentGuardians, (r) => ({
    ...r,
    studentId: r.student_id,
    guardianId: r.guardian_id,
    isPrimary: r.is_primary === 1 || r.is_primary === true,
    canViewAttendance: r.can_view_attendance === 1 || r.can_view_attendance === true,
    canViewResults: r.can_view_results === 1 || r.can_view_results === true,
    canViewFinance: r.can_view_finance === 1 || r.can_view_finance === true,
    canViewExaminations: r.can_view_examinations === 1 || r.can_view_examinations === true,
    canViewGraduation: r.can_view_graduation === 1 || r.can_view_graduation === true,
    canReceiveNotifications: r.can_receive_notifications === 1 || r.can_receive_notifications === true,
    createdAt: r.created_at ? new Date(r.created_at * 1000) : new Date(),
    updatedAt: r.updated_at ? new Date(r.updated_at * 1000) : new Date(),
  }));

  // 30. degree_verifications
  await migrateTable("degree_verifications", sqliteSchema.degreeVerifications, postgresSchema.degreeVerifications, (r) => ({
    ...r,
    studentId: r.student_id,
    verificationId: r.verification_id,
    certificateNumber: r.certificate_number,
    verificationToken: r.verification_token,
    qrCodeData: r.qr_code_data,
    revocationReason: r.revocation_reason,
    generatedAt: r.generated_at ? new Date(r.generated_at * 1000) : new Date(),
    expiresAt: r.expires_at ? new Date(r.expires_at * 1000) : null,
    verifiedCount: r.verified_count || 0,
    lastVerifiedAt: r.last_verified_at ? new Date(r.last_verified_at * 1000) : null,
  }));

  // 31. verification_audit_logs
  await migrateTable("verification_audit_logs", sqliteSchema.verificationAuditLogs, postgresSchema.verificationAuditLogs, (r) => ({
    ...r,
    verificationId: r.verification_id,
    userAgent: r.user_agent,
    lookupMethod: r.lookup_method,
    createdAt: r.created_at ? new Date(r.created_at * 1000) : new Date(),
  }));

  // 32. transcript_verifications
  await migrateTable("transcript_verifications", sqliteSchema.transcriptVerifications, postgresSchema.transcriptVerifications, (r) => ({
    ...r,
    transcriptId: r.transcript_id,
    verificationId: r.verification_id,
    qrCodeData: r.qr_code_data,
    revocationReason: r.revocation_reason,
    generatedAt: r.generated_at ? new Date(r.generated_at * 1000) : new Date(),
    verifiedCount: r.verified_count || 0,
    lastVerifiedAt: r.last_verified_at ? new Date(r.last_verified_at * 1000) : null,
  }));

  // 5. Build report
  console.log("\n[5/5] Migration finished. Closing connections.");
  sqliteConn.close();
  await pgPool.end();

  console.log("\n====================================================");
  console.log("            SQLITE -> POSTGRES MIGRATION REPORT      ");
  console.log("====================================================");
  console.table(migrationReport);
  console.log("Migration sequence completed.");
}

runMigration().catch((err) => {
  console.error("FATAL: SQLite to PostgreSQL migration failed:", err);
});
