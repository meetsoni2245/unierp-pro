import { db } from "../db/index.ts";
import { 
  guardians, 
  studentGuardians, 
  notifications, 
  auditLogs, 
  students, 
  enrollments, 
  attendance, 
  examRegistrations,
  users
} from "../db/schema.ts";
import { eventBus, DomainEvents } from "./eventBus.ts";
import { eq, and, inArray } from "drizzle-orm";

/**
 * Dispatch notification to all linked parents of a student who have notifications enabled
 */
export async function notifyParentsOfStudent(
  studentId: number, 
  title: string, 
  message: string, 
  type: string, 
  severity: string = "INFORMATIONAL"
) {
  try {
    const parentLinks = await db.select()
      .from(studentGuardians)
      .innerJoin(guardians, eq(studentGuardians.guardianId, guardians.id))
      .where(and(
        eq(studentGuardians.studentId, studentId),
        eq(studentGuardians.canReceiveNotifications, true)
      ))
      .all();

    for (const link of parentLinks) {
      if (link.guardians.userId) {
        const [newNotif] = await db.insert(notifications).values({
          title,
          message,
          type,
          recipientId: link.guardians.userId,
          recipientRole: "parent",
          isRead: false,
          severity,
          createdAt: new Date()
        }).returning().all();

        // Publish event for tracking and analytical propagation
        await eventBus.publish(DomainEvents.PARENT_NOTIFICATION_CREATED, {
          notificationId: (newNotif as any)?.id || 0,
          guardianId: link.guardians.id,
          studentId,
          type,
          title
        });
      }
    }
  } catch (err: any) {
    console.error("[ParentNotificationError] Failed to dispatch parent alert:", err.message);
  }
}

// 1. ATTENDANCE_MARKED Subscriber
const parentAttendanceSubscriber = async (payload: any) => {
  try {
    const { courseId, date, records } = payload;
    if (!records || !Array.isArray(records)) return;

    for (const rec of records) {
      const studentId = rec.studentId;
      if (!studentId) continue;

      const [student] = await db.select().from(students).where(eq(students.id, studentId)).limit(1).all();
      if (!student) continue;

      const [stuUser] = await db.select().from(users).where(eq(users.id, student.userId)).limit(1).all();
      const studentName = stuUser?.fullName || "Student";

      if (rec.status === "absent") {
        // Dispatch Absent alert
        await notifyParentsOfStudent(
          studentId,
          "Attendance Alert: Absent",
          `Your child ${studentName} was marked ABSENT today (${date}) for Course Ref #${courseId}.`,
          "ATTENDANCE",
          "WARNING"
        );

        // Check Low Attendance overall
        const enrolls = await db.select().from(enrollments).where(eq(enrollments.studentId, studentId)).all();
        const enrollIds = enrolls.map(e => e.id);
        if (enrollIds.length > 0) {
          const atts = await db.select().from(attendance).where(inArray(attendance.enrollmentId, enrollIds)).all();
          const total = atts.length;
          if (total >= 3) { // Trigger warning only after minimal session records exist
            const presents = atts.filter(a => a.status === "present").length;
            const pct = (presents / total) * 100;
            if (pct < 75) {
              await notifyParentsOfStudent(
                studentId,
                "Low Attendance Warning",
                `Your child ${studentName}'s cumulative attendance in enrolled subjects has dropped to ${pct.toFixed(1)}%, which is below the required 75% bar.`,
                "ATTENDANCE",
                "CRITICAL"
              );
            }
          }
        }
      }
    }
  } catch (err: any) {
    console.error("[ParentAttendanceSubscriberError]:", err.message);
  }
};

// 2. RESULT_PUBLISHED Subscriber
const parentResultSubscriber = async (payload: any) => {
  try {
    const { examId, courseId, semester } = payload;
    if (!examId) return;

    // Fetch all student ids linked to exam registrations
    const regs = await db.select().from(examRegistrations).where(eq(examRegistrations.examId, examId)).all();
    for (const reg of regs) {
      const studentId = reg.studentId;
      const [student] = await db.select().from(students).where(eq(students.id, studentId)).limit(1).all();
      if (student) {
        await notifyParentsOfStudent(
          studentId,
          "Exam Result Published",
          `Semester evaluation marks for Course #${courseId} (Semester ${semester}) have been officially verified and published to the portal.`,
          "GRADE",
          "INFORMATIONAL"
        );
      }
    }
  } catch (err: any) {
    console.error("[ParentResultSubscriberError]:", err.message);
  }
};

// 3. FEE_PAID (PAYMENT_RECEIVED) Subscriber
const parentFeePaidSubscriber = async (payload: any) => {
  try {
    const { student, amount } = payload;
    if (!student || !student.id) return;

    await notifyParentsOfStudent(
      student.id,
      "Payment Confirmation",
      `The University Treasury has received and processed a transaction of ₹${amount.toLocaleString()} for student roll #${student.rollNumber}.`,
      "FINANCE",
      "INFORMATIONAL"
    );
  } catch (err: any) {
    console.error("[ParentFeePaidSubscriberError]:", err.message);
  }
};

// 4. FINANCIAL_HOLD_APPLIED Subscriber
const parentFinancialHoldSubscriber = async (payload: any) => {
  try {
    const { studentId, outstandingBalance } = payload;
    if (!studentId) return;

    const [student] = await db.select().from(students).where(eq(students.id, studentId)).limit(1).all();
    if (!student) return;

    const [stuUser] = await db.select().from(users).where(eq(users.id, student.userId)).limit(1).all();
    const studentName = stuUser?.fullName || "Student";

    await notifyParentsOfStudent(
      studentId,
      "Fee Due Alert",
      `An active financial hold has been reviewed for student ${studentName} due to an outstanding treasury balance of ₹${outstandingBalance.toLocaleString()}.`,
      "FINANCE",
      "CRITICAL"
    );
  } catch (err: any) {
    console.error("[ParentFinancialHoldSubscriberError]:", err.message);
  }
};

// 5. GRADUATION_ELIGIBLE Subscriber
const parentGraduationEligibleSubscriber = async (payload: any) => {
  try {
    const { studentId } = payload;
    if (!studentId) return;

    const [student] = await db.select().from(students).where(eq(students.id, studentId)).limit(1).all();
    if (!student) return;

    const [stuUser] = await db.select().from(users).where(eq(users.id, student.userId)).limit(1).all();
    const studentName = stuUser?.fullName || "Student";

    await notifyParentsOfStudent(
      studentId,
      "Graduation Eligibility Notification",
      `Congratulations! ${studentName} has cleared all degrees parameters, financial dues, and disciplinary boards and is certified ELIGIBLE to graduate.`,
      "ACADEMIC",
      "INFORMATIONAL"
    );
  } catch (err: any) {
    console.error("[ParentGraduationSubscriberError]:", err.message);
  }
};

// 6. GRADUATION_APPROVED (DEGREE_CONFERRED) Subscriber
const parentDegreeConferredSubscriber = async (payload: any) => {
  try {
    const { studentId } = payload;
    if (!studentId) return;

    const [student] = await db.select().from(students).where(eq(students.id, studentId)).limit(1).all();
    if (!student) return;

    const [stuUser] = await db.select().from(users).where(eq(users.id, student.userId)).limit(1).all();
    const studentName = stuUser?.fullName || "Student";

    await notifyParentsOfStudent(
      studentId,
      "Degree Award Notification",
      `Congratulations! The University Board of Trustees has officially APPROVED the conferment of graduation upon ${studentName}.`,
      "ACADEMIC",
      "INFORMATIONAL"
    );
  } catch (err: any) {
    console.error("[ParentDegreeSubscriberError]:", err.message);
  }
};

// Audit and analytics subscribers for custom parent events
const parentAuditSubscriber = async (payload: any) => {
  try {
    const { eventName, details, userId, userRole, entityType, entityId } = payload;
    await db.insert(auditLogs).values({
      userId: userId || 1,
      userRole: userRole || "system",
      action: eventName,
      details: details || `Parent Portal secure lifecycle update: ${eventName}`,
      entityType: entityType || "guardian",
      entityId: entityId ? String(entityId) : null,
      createdAt: new Date()
    }).run();
  } catch (err: any) {
    console.error("[ParentAuditSubscriberError]:", err.message);
  }
};

// Bootstrapper for S6 sprint parent portal subscribers
export function registerAllParentSubscribers() {
  console.log("[ParentSubscribers] Binding Parent and Guardian event flows...");

  eventBus.subscribe(DomainEvents.ATTENDANCE_MARKED, parentAttendanceSubscriber);
  eventBus.subscribe(DomainEvents.RESULT_PUBLISHED, parentResultSubscriber);
  eventBus.subscribe(DomainEvents.FEE_PAID, parentFeePaidSubscriber);
  eventBus.subscribe(DomainEvents.FINANCIAL_HOLD_APPLIED, parentFinancialHoldSubscriber);
  eventBus.subscribe(DomainEvents.GRADUATION_ELIGIBLE, parentGraduationEligibleSubscriber);
  eventBus.subscribe(DomainEvents.GRADUATION_APPROVED, parentDegreeConferredSubscriber);

  // Bind custom parent events to administrative tracking and audits
  const parentEvents = [
    DomainEvents.GUARDIAN_LINKED,
    DomainEvents.GUARDIAN_UNLINKED,
    DomainEvents.PARENT_ACCOUNT_CREATED,
    DomainEvents.PARENT_NOTIFICATION_CREATED
  ];

  for (const ev of parentEvents) {
    eventBus.subscribe(ev, async (payload: any) => {
      // Direct logging via our auditor
      await parentAuditSubscriber({
        eventName: String(ev),
        details: payload.details || `Domain action ${ev} was successfully published across UniERP.`,
        userId: payload.userId || 1,
        userRole: payload.userRole || "system",
        entityType: payload.entityType || "guardian",
        entityId: payload.entityId || payload.guardianId || payload.id
      });
    });
  }
}
