import { db } from "../db/index.ts";
import { 
  users, 
  students, 
  enrollments, 
  transactions, 
  timetables, 
  attendance, 
  feeStructures, 
  auditLogs, 
  notifications, 
  applications, 
  academicSessions,
  courses,
  transcripts,
  transcriptSnapshots,
  graduationStatus,
  departments,
  batches,
  degreeVerifications,
  verificationAuditLogs,
  transcriptVerifications
} from "../db/schema.ts";
import { eq, and, inArray, like, sql } from "drizzle-orm";
import { randomUUID } from "crypto";
import QRCode from "qrcode";
import { eventBus, DomainEvents } from "./eventBus.ts";
import { idempotency } from "./idempotency.ts";
import { generateNewTranscriptVersion, recalculateGraduationEligibility } from "./academicEngine.ts";

/**
 * Helper to write system notification records directly to database
 */
async function localCreateNotification(payload: {
  title: string;
  message: string;
  type: string;
  recipientId?: number | null;
  recipientRole?: string | null;
  createdBy?: number | null;
  severity?: string | null;
}) {
  try {
    let assignedSeverity = payload.severity || "INFORMATIONAL";
    if (!payload.severity) {
      const lowerTitle = payload.title.toLowerCase();
      if (lowerTitle.includes("warning") || lowerTitle.includes("risk") || lowerTitle.includes("unpaid")) {
        assignedSeverity = "WARNING";
      } else if (lowerTitle.includes("critical") || lowerTitle.includes("security")) {
        assignedSeverity = "CRITICAL";
      }
    }
    await db.insert(notifications).values({
      title: payload.title,
      message: payload.message,
      type: payload.type,
      recipientId: payload.recipientId || null,
      recipientRole: payload.recipientRole || null,
      isRead: false,
      severity: assignedSeverity,
      createdAt: new Date(),
      createdBy: payload.createdBy || null
    }).run();
  } catch (err) {
    console.error("[EventBusSubscribers] Failed sending standard notification:", err);
  }
}

/**
 * 1. STUDENT_APPROVED Subscribers
 */
const approvedNotificationSubscriber = async (payload: any) => {
  const { student, finalizedRoll, permanentDefaultTempPassword } = payload;
  const key = idempotency.generateKey("approved-notification", [student.id]);
  if (idempotency.check(key)) {
    idempotency.incrementBlocks();
    console.log(`[EventBus] Blocked duplicate notification for approved student ID ${student.id}`);
    return;
  }
  idempotency.register(key, "processing");
  try {
    const [existingNotif] = await db.select()
      .from(notifications)
      .where(and(
        eq(notifications.recipientId, student.userId),
        eq(notifications.type, "SECURITY"),
        like(notifications.title, "%Account Activated%")
      ))
      .limit(1)
      .all();

    if (existingNotif) {
      idempotency.register(key, "completed");
      idempotency.incrementBlocks();
      return;
    }

    await localCreateNotification({
      title: "UniERP Account Activated!",
      message: `Welcome to the academy! Your student portal has been initialized. Roll Number: ${finalizedRoll}. Reset password using temporal token '${permanentDefaultTempPassword}' to begin course selections.`,
      type: "SECURITY",
      recipientId: student.userId
    });
    idempotency.register(key, "completed");
  } catch (err) {
    idempotency.register(key, "failed");
    throw err;
  }
};

const approvedAuditSubscriber = async (payload: any) => {
  const { student, appRecord, finalizedRoll, dept, adminId } = payload;
  const key = idempotency.generateKey("approved-audit", [student.id]);
  if (idempotency.check(key)) {
    idempotency.incrementBlocks();
    console.log(`[EventBus] Blocked duplicate audit logs for approved student ID ${student.id}`);
    return;
  }
  idempotency.register(key, "processing");
  try {
    const [existingAudit] = await db.select()
      .from(auditLogs)
      .where(and(
        eq(auditLogs.entityId, student.id.toString()),
        eq(auditLogs.action, "admission_approved_enrolled")
      ))
      .limit(1)
      .all();

    if (existingAudit) {
      idempotency.register(key, "completed");
      idempotency.incrementBlocks();
      return;
    }

    await db.insert(auditLogs).values({
      userId: adminId || 1,
      userRole: "admin",
      action: "admission_approved_enrolled",
      details: `Admitted applicant ${appRecord?.fullName || "Student"} into department ${dept?.code || "GEN"} under Roll Number ${finalizedRoll}. Credentials provisioned securely via Event Bus.`,
      entityType: "student",
      entityId: student.id.toString(),
      createdAt: new Date()
    }).run();
    idempotency.register(key, "completed");
  } catch (err) {
    idempotency.register(key, "failed");
    throw err;
  }
};

const approvedActivationSubscriber = async (payload: any) => {
  const { student } = payload;
  const key = idempotency.generateKey("approved-activation", [student.id]);
  if (idempotency.check(key)) {
    idempotency.incrementBlocks();
    return;
  }
  idempotency.register(key, "completed");
  console.log(`[AcademicActivationService] Activating catalog logs for new student ${payload.finalizedRoll}`);
};

const approvedFinanceSubscriber = async (payload: any) => {
  const { student, appRecord } = payload;
  const key = `enrollment-tuition-init-${student.id}`;
  if (idempotency.check(key)) {
    idempotency.incrementBlocks();
    console.log(`[FinanceService] Prevented duplicate execution for enrollment ledger invoice. Key: ${key}`);
    return;
  }
  idempotency.register(key, "processing");
  try {
    const [existingTx] = await db.select()
      .from(transactions)
      .where(and(
        eq(transactions.studentId, student.id),
        eq(transactions.type, "debit"),
        like(transactions.description, "%Tuition Ledger charge%")
      ))
      .limit(1)
      .all();

    if (existingTx) {
      idempotency.register(key, "completed");
      idempotency.incrementBlocks();
      console.log(`[FinanceService] Transaction already exists in DB for student ID ${student.id}. Deduped.`);
      return;
    }

    const structures = await db.select().from(feeStructures).where(eq(feeStructures.batchId, appRecord.batchId)).all();
    const baseBill = structures.reduce((sum, f) => sum + f.amount, 0);

    if (baseBill > 0) {
      await db.insert(transactions).values({
        studentId: student.id,
        amount: baseBill,
        type: "debit",
        status: "success",
        description: `Tuition Ledger charge initialized automatically upon registrar entrance via Event Bus`
      }).run();
      console.log(`[FinanceService] Automatically created entrance ledger invoice of ₹${baseBill} for student ID ${student.id}`);
    }
    idempotency.register(key, "completed");
  } catch (err) {
    idempotency.register(key, "failed");
    throw err;
  }
};


/**
 * 2. STUDENT_ONBOARDED Subscribers
 */
const onboardedEnrollmentSubscriber = async (payload: any) => {
  const { student, userId } = payload;
  try {
    const deptId = student.departmentId;
    const activeCourses = await db.select()
      .from(courses)
      .where(and(eq(courses.departmentId, deptId), eq(courses.isActive, true)))
      .all();

    const enrolledInfoList: any[] = [];
    for (const course of activeCourses) {
      const [existing] = await db.select()
        .from(enrollments)
        .where(and(eq(enrollments.studentId, student.id), eq(enrollments.courseId, course.id)))
        .limit(1)
        .all();

      if (!existing) {
        await db.insert(enrollments).values({
          studentId: student.id,
          courseId: course.id,
          semester: student.currentSemester,
          verificationHash: randomUUID(),
          status: "enrolled"
        }).run();
        
        enrolledInfoList.push(course.code);
      }
    }
    
    // Store enrolled info on payload for next subscriber sharing if needed, or print
    console.log(`[CourseEnrollmentService] Enrolled student ${student.rollNumber} in core lectures: ${enrolledInfoList.join(", ")}`);
    payload.enrolledInfoList = enrolledInfoList;
  } catch (err) {
    console.error("[CourseEnrollmentService] Onboarding enrollment failed:", err);
  }
};

const onboardedNotificationSubscriber = async (payload: any) => {
  const { student, userId, enrolledInfoList } = payload;
  const count = enrolledInfoList?.length || 0;
  await localCreateNotification({
    title: "Course Auto-Enrollment Succeeded",
    message: `Congratulations! You have been automatically enrolled in ${count} courses for Semester ${student.currentSemester}.`,
    type: "ACADEMIC",
    recipientId: userId
  });
};

const onboardedAuditSubscriber = async (payload: any) => {
  const { student, userId, enrolledInfoList } = payload;
  const count = enrolledInfoList?.length || 0;
  await db.insert(auditLogs).values({
    userId: userId,
    userRole: "student",
    action: "auto_enrollment",
    details: `Student ${student.rollNumber} automatically enrolled in ${count} courses upon onboarding completion. Handled via Pub/Sub Event Bus.`,
    entityType: "student",
    entityId: student.id.toString(),
    createdAt: new Date()
  }).run();
};


/**
 * 3. ATTENDANCE_MARKED Subscribers
 */
const attendanceAnalyticsSubscriber = async (payload: any) => {
  const { courseId, date } = payload;
  const formattedDate = date instanceof Date ? date.toISOString().split("T")[0] : String(date).split("T")[0];
  const key = idempotency.generateKey("attendance-analytics", [courseId, formattedDate]);
  if (idempotency.check(key)) {
    idempotency.incrementBlocks();
    console.log(`[AttendanceAnalytics] Duplicate analytics processing blocked for Course: ${courseId} on ${formattedDate}`);
    return;
  }
  idempotency.register(key, "processing");
  try {
    console.log(`[AttendanceAnalytics] Re-calculating batch attendance ratios for Course: ${courseId} on ${formattedDate}`);
    idempotency.register(key, "completed");
  } catch (err) {
    idempotency.register(key, "failed");
    throw err;
  }
};

const attendanceDefaulterDetectionSubscriber = async (payload: any) => {
  const { courseId, date, records, userId } = payload;
  const formattedDate = date instanceof Date ? date.toISOString().split("T")[0] : String(date).split("T")[0];
  const key = idempotency.generateKey("attendance-defaulter", [courseId, formattedDate]);
  if (idempotency.check(key)) {
    idempotency.incrementBlocks();
    console.log(`[DefaulterDetection] Duplicate sweep blocked for Course: ${courseId} on ${formattedDate}`);
    return;
  }
  idempotency.register(key, "processing");
  try {
    const [course] = await db.select().from(courses).where(eq(courses.id, courseId)).limit(1).all();
    if (!course) {
      idempotency.register(key, "completed");
      return;
    }

    for (const rec of records) {
      const [enrollment] = await db.select()
        .from(enrollments)
        .where(and(eq(enrollments.studentId, rec.studentId), eq(enrollments.courseId, courseId)))
        .limit(1)
        .all();

      if (!enrollment) continue;

      const logs = await db.select()
        .from(attendance)
        .where(eq(attendance.enrollmentId, enrollment.id))
        .all();

      if (logs.length >= 3) {
        const total = logs.length;
        const attended = logs.filter(l => l.status === "present" || l.status === "late").length;
        const rate = (attended / total) * 100;

        if (rate < 75) {
          const [studentInfo] = await db.select().from(students).where(eq(students.id, rec.studentId)).limit(1).all();
          if (studentInfo) {
            const recentWarning = await db.select()
              .from(notifications)
              .where(
                and(
                  eq(notifications.recipientId, studentInfo.userId),
                  eq(notifications.type, "ATTENDANCE"),
                  like(notifications.title, `%${course.code}%`)
                )
              )
              .limit(1)
              .all();

            if (recentWarning.length === 0) {
              await localCreateNotification({
                title: `Attendance Warning: ${course.code}`,
                message: `Your current attendance rate in ${course.name} is ${rate.toFixed(1)}%, which is below the minimum threshold of 75.0%. Please attend upcoming lectures regularly.`,
                type: "ATTENDANCE",
                recipientId: studentInfo.userId,
                createdBy: userId || null
              });
              console.log(`[DefaulterDetection] Issued low attendance warning warning for Student ID ${rec.studentId} in Course ${course.code} (Rate: ${rate.toFixed(1)}%)`);
            }
          }
        }
      }
    }
    idempotency.register(key, "completed");
  } catch (err) {
    idempotency.register(key, "failed");
    throw err;
  }
};

const attendanceNotificationSubscriber = async (payload: any) => {
  const { courseId, date, records } = payload;
  const formattedDate = date instanceof Date ? date.toISOString().split("T")[0] : String(date).split("T")[0];
  const key = idempotency.generateKey("attendance-notification", [courseId, formattedDate]);
  if (idempotency.check(key)) {
    idempotency.incrementBlocks();
    return;
  }
  idempotency.register(key, "completed");
  console.log(`[NotificationService] Bulk attendance verification registered for ${records.length} pupil codes.`);
};

const attendanceAuditSubscriber = async (payload: any) => {
  const { courseId, date, records, userId } = payload;
  const formattedDate = date instanceof Date ? date.toISOString().split("T")[0] : String(date).split("T")[0];
  const key = idempotency.generateKey("attendance-audit", [courseId, formattedDate]);
  if (idempotency.check(key)) {
    idempotency.incrementBlocks();
    return;
  }
  idempotency.register(key, "processing");
  try {
    // DB verification
    const [existingAudit] = await db.select()
      .from(auditLogs)
      .where(and(
        eq(auditLogs.entityId, courseId.toString()),
        eq(auditLogs.action, "attendance_marked"),
        like(auditLogs.details, `%${formattedDate}%`)
      ))
      .limit(1)
      .all();

    if (existingAudit) {
      idempotency.register(key, "completed");
      idempotency.incrementBlocks();
      return;
    }

    await db.insert(auditLogs).values({
      userId: userId || 1,
      userRole: "faculty",
      action: "attendance_marked",
      details: `Faculty bulk-registered attendance registers for Course ${courseId} on ${formattedDate}. List total: ${records.length} records.`,
      entityType: "attendance",
      entityId: courseId.toString(),
      createdAt: new Date()
    }).run();
    idempotency.register(key, "completed");
  } catch (err) {
    idempotency.register(key, "failed");
    throw err;
  }
};


/**
 * 4. PROMOTION_COMPLETED Subscribers
 */
const promotionFinanceSubscriber = async (payload: any) => {
  const { student, targetSession } = payload;
  const key = idempotency.generateKey("promotion-finance", [student.id, targetSession.id]);
  if (idempotency.check(key)) {
    idempotency.incrementBlocks();
    console.log(`[FinanceService] Duplicate promotion billing blocked for student: ${student.rollNumber}, session: ${targetSession.id}`);
    return;
  }
  idempotency.register(key, "processing");
  try {
    // Database existence check
    const [existingTx] = await db.select()
      .from(transactions)
      .where(and(
        eq(transactions.studentId, student.id),
        eq(transactions.type, "debit"),
        like(transactions.description, `%Semester Tuition invoice generated automatically for ${targetSession.semesterName}%`)
      ))
      .limit(1)
      .all();

    if (existingTx) {
      idempotency.register(key, "completed");
      idempotency.incrementBlocks();
      console.log(`[FinanceService] Promotion bill already registered in DB for student: ${student.rollNumber}. Deduped.`);
      return;
    }

    const tFee = targetSession.totalTuitionFee;
    if (tFee > 0) {
      await db.insert(transactions).values({
        studentId: student.id,
        amount: tFee,
        type: "debit",
        status: "success",
        description: `Semester Tuition invoice generated automatically for ${targetSession.semesterName} via Promotion Subscriber`
      }).run();
      console.log(`[FinanceService] Ledger billing injected ₹${tFee} for promoted student ${student.rollNumber}`);
    }
    idempotency.register(key, "completed");
  } catch (err) {
    idempotency.register(key, "failed");
    throw err;
  }
};

const promotionNotificationSubscriber = async (payload: any) => {
  const { student, newSemester, targetSession } = payload;
  const key = idempotency.generateKey("promotion-notification", [student.id, newSemester]);
  if (idempotency.check(key)) {
    idempotency.incrementBlocks();
    console.log(`[NotificationService] Duplicate promotion notification blocked for student ID: ${student.id} to Sem ${newSemester}`);
    return;
  }
  idempotency.register(key, "processing");
  try {
    const [existingNotif] = await db.select()
      .from(notifications)
      .where(and(
        eq(notifications.recipientId, student.userId),
        eq(notifications.type, "ACADEMIC"),
        like(notifications.title, `Promoted to Semester ${newSemester}%`)
      ))
      .limit(1)
      .all();

    if (existingNotif) {
      idempotency.register(key, "completed");
      idempotency.incrementBlocks();
      return;
    }

    const tFee = targetSession.totalTuitionFee;
    await localCreateNotification({
      title: `Promoted to Semester ${newSemester}!`,
      message: `Congratulations! Your credentials folder transitioned to ${targetSession.semesterName}. A tuition invoice of $${tFee} has been posted.`,
      type: "ACADEMIC",
      recipientId: student.userId
    });
    idempotency.register(key, "completed");
  } catch (err) {
    idempotency.register(key, "failed");
    throw err;
  }
};

const promotionAuditSubscriber = async (payload: any) => {
  const { student, oldSemester, newSemester, targetSession, adminId } = payload;
  const key = idempotency.generateKey("promotion-audit", [student.id, newSemester]);
  if (idempotency.check(key)) {
    idempotency.incrementBlocks();
    return;
  }
  idempotency.register(key, "processing");
  try {
    const [existingAudit] = await db.select()
      .from(auditLogs)
      .where(and(
        eq(auditLogs.entityId, student.id.toString()),
        eq(auditLogs.action, "student_cohort_promotion"),
        like(auditLogs.newValue, `Semester ${newSemester}`)
      ))
      .limit(1)
      .all();

    if (existingAudit) {
      idempotency.register(key, "completed");
      idempotency.incrementBlocks();
      return;
    }

    await db.insert(auditLogs).values({
      userId: adminId || 1,
      userRole: "admin",
      action: "student_cohort_promotion",
      details: `Promoted Student Roll Number ${student.rollNumber} from Sem ${oldSemester} -> Sem ${newSemester} in Session ${targetSession.semesterName} via Event Bus`,
      entityType: "student",
      entityId: student.id.toString(),
      previousValue: `Semester ${oldSemester}`,
      newValue: `Semester ${newSemester}`,
      createdAt: new Date()
    }).run();
    idempotency.register(key, "completed");
  } catch (err) {
    idempotency.register(key, "failed");
    throw err;
  }
};

const promotionEnrollmentSubscriber = async (payload: any) => {
  const { student, newSemester } = payload;
  const key = idempotency.generateKey("promotion-enrollment", [student.id, newSemester]);
  if (idempotency.check(key)) {
    idempotency.incrementBlocks();
    return;
  }
  idempotency.register(key, "completed");
  console.log(`[EnrollmentService] Prepared registration sheets for Student ID ${student.id} for term ${newSemester}`);
};


/**
 * 5. FEE_PAID Subscribers
 */
const feePaidNotificationSubscriber = async (payload: any) => {
  const { student, amount } = payload;
  await localCreateNotification({
    title: "Payment Successful",
    message: `Your payment of ₹${amount.toLocaleString()} was successfully posted. Outstandings and risk triggers have been recalculated.`,
    type: "INBOX",
    recipientId: student.userId
  });
};

const feePaidDashboardSubscriber = async (payload: any) => {
  console.log(`[StudentDashboardService] Clearing outstanding administrative billing blocks for Student ${payload.student.rollNumber}`);
};

const feePaidAuditSubscriber = async (payload: any) => {
  const { student, amount, userId } = payload;
  await db.insert(auditLogs).values({
    userId: userId || student.userId,
    userRole: userId ? "admin" : "student",
    action: "fee_payment",
    details: `Tuition payment of ₹${amount.toLocaleString()} completed for student roll #${student.rollNumber} via Event Bus`,
    entityType: "fee",
    entityId: student.id.toString(),
    newValue: amount.toString(),
    createdAt: new Date()
  }).run();
};


/**
 * 6. SESSION_ACTIVATED Subscribers
 */
const sessionAttendanceSubscriber = async (payload: any) => {
  console.log(`[AttendanceService] Generating baseline checklists for new term session: ${payload.session.semesterName}`);
};

const sessionTimetableSubscriber = async (payload: any) => {
  console.log(`[TimetableService] Warming block allocations for session: ${payload.session.semesterName}`);
};

const sessionReportingSubscriber = async (payload: any) => {
  console.log(`[ReportingService] Flushing obsolete system caching parameters for session: ${payload.session.id}`);
};

const sessionNotificationSubscriber = async (payload: any) => {
  const { session, userId } = payload;
  await localCreateNotification({
    title: `Academic Term Active: ${session.semesterName}`,
    message: `Academic Session: ${session.semesterName} (Year ${session.academicYear}) has been set active. Attendance registries are now open.`,
    type: "SYSTEM",
    recipientRole: "student",
    createdBy: userId || null
  });
};

const resultPublishedNotificationSubscriber = async (payload: any) => {
  const { examId, courseId, totalPublished, userId } = payload;
  
  // Find course details
  const [courseRow] = await db.select().from(courses).where(eq(courses.id, courseId)).limit(1).all();
  const courseName = courseRow ? `${courseRow.name} (${courseRow.code})` : `Course ID ${courseId}`;

  // Create unified notification details
  await localCreateNotification({
    title: `Results Published: ${courseRow?.code || "Exam results"}`,
    message: `Official term examination results for "${courseName}" have been processed and approved. Check your grades console for verified points.`,
    type: "GRADE",
    recipientRole: "student",
    severity: "CONFIRMATION",
    createdBy: userId || null
  });
};

const resultPublishedAuditSubscriber = async (payload: any) => {
  const { examId, courseId, totalPublished, userId } = payload;
  try {
    await db.insert(auditLogs).values({
      userId: userId || 1,
      userRole: "admin",
      action: "result_publication_pipeline",
      details: `Published term results for Exam ID ${examId}, Course ID ${courseId}. Total verified records updated: ${totalPublished}.`,
      entityType: "exam_result",
      entityId: examId.toString(),
      newValue: JSON.stringify({ courseId, totalPublished, timestamp: new Date() }),
      createdAt: new Date()
    }).run();
  } catch (err) {
    console.error("[EventBusSubscribers] Failed result published audit logging:", err);
  }
};


/**
 * 7. GLOBAL AuditEventSubscriber & Failed Handler Watcher
 */
const AuditEventSubscriber = async (payload: any) => {
  // Can be used to general log outputs or structured file exports if desired.
  console.log(`[AuditEventSubscriber] Registered domain action tracking across active services.`);
};

/**
 * 8. Transcript & Graduation Subscribers
 */
const transcriptUpdatedSubscriber = async (payload: any) => {
  const { studentId, userId } = payload;
  if (!studentId) return;
  const key = idempotency.generateKey("transcript-auto-snapshot-autogen", [studentId]);
  if (idempotency.check(key)) {
    idempotency.incrementBlocks();
    return;
  }
  idempotency.register(key, "processing");
  try {
    await generateNewTranscriptVersion(studentId, userId || 1, "official");
    idempotency.register(key, "completed");
  } catch (err) {
    idempotency.register(key, "failed");
    throw err;
  }
};

const graduationEligibilityUpdatedSubscriber = async (payload: any) => {
  const { studentId, userId } = payload;
  if (!studentId) return;
  const key = idempotency.generateKey("graduation-auto-evaluate-autogen", [studentId]);
  if (idempotency.check(key)) {
    idempotency.incrementBlocks();
    return;
  }
  idempotency.register(key, "processing");
  try {
    await recalculateGraduationEligibility(studentId, userId || 1);
    idempotency.register(key, "completed");
  } catch (err) {
    idempotency.register(key, "failed");
    throw err;
  }
};


/**
 * Register and bind all subscribers to the Event Bus on startup
 */
export function registerAllEventBusSubscribers(): void {
  console.log("[EventBusSubscribers] Bootstrapping institutional subscriber maps...");

  // DomainEvents.TRANSCRIPT_UPDATED & GRADUATION_ELIGIBILITY_UPDATED
  eventBus.subscribe(DomainEvents.TRANSCRIPT_UPDATED, transcriptUpdatedSubscriber);
  eventBus.subscribe(DomainEvents.GRADUATION_ELIGIBILITY_UPDATED, graduationEligibilityUpdatedSubscriber);

  // DomainEvents.STUDENT_APPROVED
  eventBus.subscribe(DomainEvents.STUDENT_APPROVED, approvedNotificationSubscriber);
  eventBus.subscribe(DomainEvents.STUDENT_APPROVED, approvedAuditSubscriber);
  eventBus.subscribe(DomainEvents.STUDENT_APPROVED, approvedActivationSubscriber);
  eventBus.subscribe(DomainEvents.STUDENT_APPROVED, approvedFinanceSubscriber);

  // DomainEvents.STUDENT_ONBOARDED
  eventBus.subscribe(DomainEvents.STUDENT_ONBOARDED, onboardedEnrollmentSubscriber);
  eventBus.subscribe(DomainEvents.STUDENT_ONBOARDED, onboardedNotificationSubscriber);
  eventBus.subscribe(DomainEvents.STUDENT_ONBOARDED, onboardedAuditSubscriber);

  // DomainEvents.ATTENDANCE_MARKED
  eventBus.subscribe(DomainEvents.ATTENDANCE_MARKED, attendanceAnalyticsSubscriber);
  eventBus.subscribe(DomainEvents.ATTENDANCE_MARKED, attendanceDefaulterDetectionSubscriber);
  eventBus.subscribe(DomainEvents.ATTENDANCE_MARKED, attendanceNotificationSubscriber);
  eventBus.subscribe(DomainEvents.ATTENDANCE_MARKED, attendanceAuditSubscriber);

  // DomainEvents.PROMOTION_COMPLETED
  eventBus.subscribe(DomainEvents.PROMOTION_COMPLETED, promotionFinanceSubscriber);
  eventBus.subscribe(DomainEvents.PROMOTION_COMPLETED, promotionNotificationSubscriber);
  eventBus.subscribe(DomainEvents.PROMOTION_COMPLETED, promotionAuditSubscriber);
  eventBus.subscribe(DomainEvents.PROMOTION_COMPLETED, promotionEnrollmentSubscriber);

  // DomainEvents.FEE_PAID
  eventBus.subscribe(DomainEvents.FEE_PAID, feePaidNotificationSubscriber);
  eventBus.subscribe(DomainEvents.FEE_PAID, feePaidDashboardSubscriber);
  eventBus.subscribe(DomainEvents.FEE_PAID, feePaidAuditSubscriber);

  // DomainEvents.SESSION_ACTIVATED
  eventBus.subscribe(DomainEvents.SESSION_ACTIVATED, sessionAttendanceSubscriber);
  eventBus.subscribe(DomainEvents.SESSION_ACTIVATED, sessionTimetableSubscriber);
  eventBus.subscribe(DomainEvents.SESSION_ACTIVATED, sessionReportingSubscriber);
  eventBus.subscribe(DomainEvents.SESSION_ACTIVATED, sessionNotificationSubscriber);

  // DomainEvents.RESULT_PUBLISHED
  eventBus.subscribe(DomainEvents.RESULT_PUBLISHED, resultPublishedNotificationSubscriber);
  eventBus.subscribe(DomainEvents.RESULT_PUBLISHED, resultPublishedAuditSubscriber);

  // Subscribe Global Auditor to ALL major domain events
  const majorEvents = [
    DomainEvents.STUDENT_APPROVED,
    DomainEvents.STUDENT_ONBOARDED,
    DomainEvents.ATTENDANCE_MARKED,
    DomainEvents.PROMOTION_COMPLETED,
    DomainEvents.FEE_PAID,
    DomainEvents.SESSION_ACTIVATED,
    DomainEvents.RESULT_PUBLISHED
  ];
  for (const ev of majorEvents) {
    eventBus.subscribe(ev, AuditEventSubscriber);
  }

  // S7 Public Degree & Transcript Verifications Domain Events
  eventBus.subscribe(DomainEvents.GRADUATION_APPROVED, degreeApprovedVerificationSubscriber);
  eventBus.subscribe(DomainEvents.GRADUATION_REVOKED, degreeRevokedVerificationSubscriber);
  eventBus.subscribe(DomainEvents.TRANSCRIPT_GENERATED, transcriptGeneratedVerificationSubscriber);

  eventBus.subscribe(DomainEvents.DEGREE_VERIFICATION_CREATED, verificationNotificationSubscriber);
  eventBus.subscribe(DomainEvents.DEGREE_VERIFICATION_CREATED, verificationAuditSubscriber);

  eventBus.subscribe(DomainEvents.DEGREE_VERIFICATION_REVOKED, verificationNotificationSubscriber);
  eventBus.subscribe(DomainEvents.DEGREE_VERIFICATION_REVOKED, verificationAuditSubscriber);

  eventBus.subscribe(DomainEvents.TRANSCRIPT_VERIFICATION_CREATED, verificationNotificationSubscriber);
  eventBus.subscribe(DomainEvents.TRANSCRIPT_VERIFICATION_CREATED, verificationAuditSubscriber);

  // S8 Multi-Campus Event Registrations
  eventBus.subscribe(DomainEvents.CAMPUS_CREATED, campusCreatedSubscriber);
  eventBus.subscribe(DomainEvents.CAMPUS_UPDATED, campusUpdatedSubscriber);
  eventBus.subscribe(DomainEvents.CAMPUS_ARCHIVED, campusArchivedSubscriber);
  eventBus.subscribe(DomainEvents.CAMPUS_SETTINGS_UPDATED, campusSettingsUpdatedSubscriber);
  eventBus.subscribe(DomainEvents.STUDENT_TRANSFERRED, studentTransferredSubscriber);
  eventBus.subscribe(DomainEvents.FACULTY_TRANSFERRED, facultyTransferredSubscriber);

  console.log("[EventBusSubscribers] Successfully wired in-process subscribers.");
}

/**
 * ==========================================
 * S7 PUBLIC VERIFICATION SUBSCRIBERS
 * ==========================================
 */

export const degreeApprovedVerificationSubscriber = async (payload: any) => {
  const { studentId, userId } = payload;
  const key = idempotency.generateKey("degree-verification-create", [studentId]);
  if (idempotency.check(key)) {
    idempotency.incrementBlocks();
    return;
  }
  idempotency.register(key, "processing");

  try {
    const [existing] = await db.select()
      .from(degreeVerifications)
      .where(eq(degreeVerifications.studentId, studentId))
      .limit(1)
      .all();

    if (existing) {
      idempotency.register(key, "completed");
      return;
    }

    const [student] = await db.select().from(students).where(eq(students.id, studentId)).limit(1).all();
    if (!student) {
      throw new Error(`Student specified not found: ${studentId}`);
    }

    const [dept] = await db.select().from(departments).where(eq(departments.id, student.departmentId)).limit(1).all();
    const [batchRow] = await db.select().from(batches).where(eq(batches.id, student.batchId)).limit(1).all();

    const deptCode = dept?.code || "UNIV";
    const startYear = batchRow?.startYear || new Date().getFullYear() - 4;
    const endYear = batchRow?.endYear || new Date().getFullYear();

    const certNum = `CERT-${deptCode}-${startYear}-${endYear}-${String(studentId).padStart(4, "0")}`;

    const [existingCert] = await db.select()
      .from(degreeVerifications)
      .where(eq(degreeVerifications.certificateNumber, certNum))
      .limit(1)
      .all();
    if (existingCert) {
      throw new Error(`Duplicate certificate number conflict: ${certNum}`);
    }

    const verificationId = randomUUID().replace(/-/g, "");
    const verificationToken = randomUUID().replace(/-/g, "");

    const appUrl = process.env.APP_URL || "http://localhost:3000";
    const verifyUrl = `${appUrl}/verify/degree/${verificationId}`;
    const qrCodeDataUrl = await QRCode.toDataURL(verifyUrl, { margin: 1, width: 250 });

    await db.insert(degreeVerifications).values({
      studentId,
      verificationId,
      certificateNumber: certNum,
      verificationToken,
      qrCodeData: qrCodeDataUrl,
      status: "active",
      generatedAt: new Date(),
      verifiedCount: 0,
    }).run();

    await eventBus.publish(DomainEvents.DEGREE_VERIFICATION_CREATED, {
      studentId,
      verificationId,
      certificateNumber: certNum,
      userId
    });

    idempotency.register(key, "completed");
  } catch (err: any) {
    console.error("[DegreeVerificationSubscriber] Failure:", err);
    idempotency.register(key, "failed");
    throw err;
  }
};

export const degreeRevokedVerificationSubscriber = async (payload: any) => {
  const { studentId, reason, userId } = payload;
  try {
    const records = await db.select()
      .from(degreeVerifications)
      .where(eq(degreeVerifications.studentId, studentId))
      .all();

    for (const rec of records) {
      await db.update(degreeVerifications)
        .set({
          status: "revoked",
          revocationReason: reason || "Administrative Withdrawal"
        })
        .where(eq(degreeVerifications.id, rec.id))
        .run();

      await eventBus.publish(DomainEvents.DEGREE_VERIFICATION_REVOKED, {
        verificationId: rec.verificationId,
        studentId,
        reason: reason || "Administrative Withdrawal",
        userId
      });
    }
  } catch (err) {
    console.error("[DegreeRevokedSubscriber] Failure:", err);
  }
};

export const transcriptGeneratedVerificationSubscriber = async (payload: any) => {
  const { studentId, transcriptId, version, userId } = payload;
  const key = idempotency.generateKey("transcript-verification-create", [transcriptId]);
  if (idempotency.check(key)) {
    idempotency.incrementBlocks();
    return;
  }
  idempotency.register(key, "processing");

  try {
    const studentTranscripts = await db.select()
      .from(transcripts)
      .where(eq(transcripts.studentId, studentId))
      .all();
    const tIds = studentTranscripts.map((t) => t.id).filter((id) => id !== transcriptId);

    if (tIds.length > 0) {
      await db.update(transcriptVerifications)
        .set({ status: "superseded" })
        .where(inArray(transcriptVerifications.transcriptId, tIds))
        .run();
    }

    const verificationId = randomUUID().replace(/-/g, "");
    const appUrl = process.env.APP_URL || "http://localhost:3000";
    const verifyUrl = `${appUrl}/verify/transcript/${verificationId}`;
    const qrCodeDataUrl = await QRCode.toDataURL(verifyUrl, { margin: 1, width: 250 });

    await db.insert(transcriptVerifications).values({
      transcriptId,
      verificationId,
      qrCodeData: qrCodeDataUrl,
      status: "active",
      generatedAt: new Date(),
      verifiedCount: 0,
    }).run();

    await eventBus.publish(DomainEvents.TRANSCRIPT_VERIFICATION_CREATED, {
      studentId,
      transcriptId,
      verificationId,
      version,
      userId
    });

    idempotency.register(key, "completed");
  } catch (err: any) {
    console.error("[TranscriptVerificationSubscriber] Failure:", err);
    idempotency.register(key, "failed");
    throw err;
  }
};

const verificationNotificationSubscriber = async (payload: any) => {
  try {
    if (payload.studentId) {
      const [student] = await db.select().from(students).where(eq(students.id, payload.studentId)).limit(1).all();
      if (student) {
        let msg = "";
        let title = "";
        let severity = "INFORMATIONAL";

        if (payload.certificateNumber) {
          title = "Degree Verification Public Record Created";
          msg = `A secure public degree verification link and QR code have been compiled for your degree (Cert #${payload.certificateNumber}). Employers can verify your status instantly.`;
          severity = "CONFIRMATION";
        } else if (payload.version) {
          title = "Transcript Verification Link Ready";
          msg = `An official third-party transcript verification link (Version ${payload.version}) is now public and cryptographically secure.`;
        } else if (payload.reason) {
          title = "Degree Verification Access Revoked";
          msg = `ALERT: Your public degree verification record has been revoked. Reason code: ${payload.reason}`;
          severity = "CRITICAL";
        }

        if (title) {
          await localCreateNotification({
            title,
            message: msg,
            type: "ACADEMIC",
            recipientId: student.userId,
            severity
          });
        }
      }
    }
  } catch (err) {
    console.error("[VerificationNotificationSubscriber] Error:", err);
  }
};

const verificationAuditSubscriber = async (payload: any) => {
  try {
    let details = "";
    let action = "";
    let entityId = "";
    let entityType = "";

    if (payload.certificateNumber) {
      action = "degree_verification_created";
      details = `Created secure degree verification record with Certificate Number ${payload.certificateNumber} for student id ${payload.studentId}`;
      entityId = payload.verificationId;
      entityType = "degree_verification";
    } else if (payload.version) {
      action = "transcript_verification_created";
      details = `Issued transcript verification ID ${payload.verificationId} (for Transcript ID ${payload.transcriptId}) of student id ${payload.studentId}`;
      entityId = payload.verificationId;
      entityType = "transcript_verification";
    } else if (payload.reason) {
      action = "degree_verification_revoked";
      details = `Degree verification record ${payload.verificationId} set to revoked. Reason: ${payload.reason}`;
      entityId = payload.verificationId;
      entityType = "degree_verification";
    }

    if (action) {
      await db.insert(auditLogs).values({
        userId: payload.userId || 1,
        userRole: "admin",
        action,
        details,
        entityType,
        entityId,
        createdAt: new Date()
      }).run();
    }
  } catch (err) {
    console.error("[VerificationAuditSubscriber] Error:", err);
  }
};

/**
 * ==========================================
 * S8 MULTI-CAMPUS EVENT SUBSCRIBERS
 * ==========================================
 */
export const campusCreatedSubscriber = async (payload: any) => {
  try {
    console.log(`[CampusSubscriber] CAMPUS_CREATED: ${payload.name} (${payload.code})`);
    await localCreateNotification({
      title: "New Campus Registered",
      message: `Campus '${payload.name}' (${payload.code}) has been successfully integrated into the UniERP Multi-Campus Federation.`,
      type: "SYSTEM",
      recipientRole: "admin",
      createdBy: payload.userId,
      severity: "INFORMATIONAL"
    });
  } catch (err) {
    console.error("[campusCreatedSubscriber] Error:", err);
  }
};

export const campusUpdatedSubscriber = async (payload: any) => {
  try {
    console.log(`[CampusSubscriber] CAMPUS_UPDATED: ID ${payload.id}`);
    await localCreateNotification({
      title: "Campus Configuration Modified",
      message: `The campus '${payload.name}' has been updated to '${payload.status}' status.`,
      type: "SYSTEM",
      recipientRole: "admin",
      createdBy: payload.userId,
      severity: "INFORMATIONAL"
    });
  } catch (err) {
    console.error("[campusUpdatedSubscriber] Error:", err);
  }
};

export const campusArchivedSubscriber = async (payload: any) => {
  try {
    console.log(`[CampusSubscriber] CAMPUS_ARCHIVED: ID ${payload.id}`);
    await localCreateNotification({
      title: "Campus Archived",
      message: `Campus ID ${payload.id} has been set to archived. Data isolation has been secured.`,
      type: "SYSTEM",
      recipientRole: "admin",
      createdBy: payload.userId,
      severity: "WARNING"
    });
  } catch (err) {
    console.error("[campusArchivedSubscriber] Error:", err);
  }
};

export const campusSettingsUpdatedSubscriber = async (payload: any) => {
  try {
    console.log(`[CampusSubscriber] CAMPUS_SETTINGS_UPDATED: Campus ID ${payload.campusId}`);
    await localCreateNotification({
      title: "Campus Rules Altered",
      message: `Campus ID ${payload.campusId} settings altered: Scheme to '${payload.gradingScheme}', Threshold to ${payload.attendanceThreshold}%.`,
      type: "SYSTEM",
      recipientRole: "admin",
      createdBy: payload.userId,
      severity: "INFORMATIONAL"
    });
  } catch (err) {
    console.error("[campusSettingsUpdatedSubscriber] Error:", err);
  }
};

export const studentTransferredSubscriber = async (payload: any) => {
  try {
    console.log(`[CampusSubscriber] STUDENT_TRANSFERRED: Student ID ${payload.studentId} from ${payload.previousCampusId} to ${payload.newCampusId}`);
    await localCreateNotification({
      title: "Student Transferred",
      message: `Student ID ${payload.studentId} reassigned from Campus ID ${payload.previousCampusId} to Campus ID ${payload.newCampusId}.`,
      type: "SYSTEM",
      recipientRole: "admin",
      createdBy: payload.userId,
      severity: "WARNING"
    });
  } catch (err) {
    console.error("[studentTransferredSubscriber] Error:", err);
  }
};

export const facultyTransferredSubscriber = async (payload: any) => {
  try {
    console.log(`[CampusSubscriber] FACULTY_TRANSFERRED: Faculty User ID ${payload.facultyId} from ${payload.previousCampusId} to ${payload.newCampusId}`);
    await localCreateNotification({
      title: "Faculty Transferred",
      message: `Faculty member ID ${payload.facultyId} reassigned from Campus ID ${payload.previousCampusId} to Campus ID ${payload.newCampusId}.`,
      type: "SYSTEM",
      recipientRole: "admin",
      createdBy: payload.userId,
      severity: "WARNING"
    });
  } catch (err) {
    console.error("[facultyTransferredSubscriber] Error:", err);
  }
};
