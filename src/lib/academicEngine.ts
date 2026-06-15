import { db } from "../db/index.ts";
import { 
  students, 
  users, 
  departments, 
  batches, 
  enrollments, 
  courses, 
  exams, 
  examResults, 
  examRegistrations,
  semesterGpa, 
  cumulativeGpa, 
  transcripts, 
  transcriptSnapshots, 
  graduationStatus, 
  transactions,
  notifications,
  auditLogs,
  feeStructures
} from "../db/schema.ts";
import { eq, and, sql } from "drizzle-orm";
import { eventBus, DomainEvents } from "./eventBus.ts";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";

/**
 * 1. Compile the complete structured JSON payload of a student's academic transcript
 */
export async function compileTranscriptData(studentId: number) {
  // Fetch student root information
  const [student] = await db.select({
    id: students.id,
    rollNumber: students.rollNumber,
    fullName: users.fullName,
    email: students.email,
    phone: students.phone,
    departmentName: departments.name,
    departmentCode: departments.code,
    batchName: batches.name,
    startYear: batches.startYear,
    endYear: batches.endYear,
    currentSemester: students.currentSemester,
    feeStatus: students.feeStatus
  })
  .from(students)
  .innerJoin(users, eq(students.userId, users.id))
  .innerJoin(departments, eq(students.departmentId, departments.id))
  .innerJoin(batches, eq(students.batchId, batches.id))
  .where(eq(students.id, studentId))
  .limit(1)
  .all();

  if (!student) {
    throw new Error(`Student record with ID ${studentId} does not exist.`);
  }

  // Fetch all course enrollments for this pupil
  const enrolledCourses = await db.select({
    id: enrollments.id,
    semester: enrollments.semester,
    grade: enrollments.grade,
    gradePoints: enrollments.gradePoints,
    gradeStatus: enrollments.gradeStatus,
    courseId: enrollments.courseId,
    courseCode: courses.code,
    courseName: courses.name,
    courseCredits: courses.credits
  })
  .from(enrollments)
  .innerJoin(courses, eq(enrollments.courseId, courses.id))
  .where(eq(enrollments.studentId, studentId))
  .all();

  // Fetch all exam results for the student
  const allResults = await db.select({
    id: examResults.id,
    obtainedMarks: examResults.obtainedMarks,
    attendanceStatus: examResults.attendanceStatus,
    gradePoints: examResults.gradePoints,
    grade: examResults.grade,
    status: examResults.status,
    passingMarks: exams.passingMarks,
    totalMarks: exams.totalMarks,
    courseId: exams.courseId
  })
  .from(examResults)
  .innerJoin(exams, eq(examResults.examId, exams.id))
  .where(eq(examResults.studentId, studentId))
  .all();

  // Supplementary/latest-high exam result grouping map
  const resultsMap = new Map<number, typeof allResults[0]>();
  for (const res of allResults) {
    const existing = resultsMap.get(res.courseId);
    if (!existing || (res.obtainedMarks || 0) > (existing.obtainedMarks || 0)) {
      resultsMap.set(res.courseId, res);
    }
  }

  // Fetch SGPAs per semester
  const semGpas = await db.select()
    .from(semesterGpa)
    .where(eq(semesterGpa.studentId, studentId))
    .all();

  // Fetch Cumulative stats
  const [cumGpa] = await db.select()
    .from(cumulativeGpa)
    .where(eq(cumulativeGpa.studentId, studentId))
    .limit(1)
    .all();

  // Fetch graduation status
  const [grad] = await db.select()
    .from(graduationStatus)
    .where(eq(graduationStatus.studentId, studentId))
    .limit(1)
    .all();

  // Organize history by semester
  const uniqueSemesters = [...new Set(enrolledCourses.map(c => Number(c.semester)))].sort((a, b) => (a as number) - (b as number));
  const semestersData = uniqueSemesters.map(semNum => {
    const semGpaRecord = semGpas.find(g => g.semesterValue === semNum);
    const semCourses = enrolledCourses.filter(c => c.semester === semNum).map(c => {
      const matchResult = resultsMap.get(c.courseId);
      
      let finalMarks = "-";
      let finalGrade = c.grade || "Incomplete";
      let finalGp = c.gradePoints || 0.0;
      let isPassed = false;

      // Authoritative grade decision matching the recalculateStudentGPA behavior
      if (matchResult && matchResult.status === "verified") {
        finalMarks = matchResult.obtainedMarks !== null ? `${matchResult.obtainedMarks}/${matchResult.totalMarks}` : "-";
        finalGrade = matchResult.grade || "F";
        finalGp = matchResult.gradePoints !== null ? matchResult.gradePoints : 0.0;
        
        if (matchResult.attendanceStatus === "present" && matchResult.obtainedMarks !== null) {
          if (matchResult.obtainedMarks >= matchResult.passingMarks && finalGrade !== "F") {
            isPassed = true;
          }
        }
      } else {
        // Fallback to approved enrollment grade
        if (c.grade && c.grade !== "F") {
          finalGrade = c.grade;
          finalGp = c.gradePoints || 0.0;
          isPassed = true;
        }
      }

      return {
        courseId: c.courseId,
        courseCode: c.courseCode,
        courseName: c.courseName,
        credits: c.courseCredits,
        marks: finalMarks,
        grade: finalGrade,
        gradePoints: finalGp,
        status: isPassed ? "Pass" : "Fail"
      };
    });

    return {
      semesterNumber: semNum,
      sgpa: semGpaRecord?.sgpa || 0.0,
      creditsEarned: semGpaRecord?.earnedCredits || 0.0,
      totalCredits: semGpaRecord?.totalCredits || 0.0,
      standing: semGpaRecord?.academicStanding || "Good Standing",
      classRank: semGpaRecord?.classRank || null,
      courses: semCourses
    };
  });

  return {
    studentInfo: {
      studentId: student.id,
      fullName: student.fullName,
      rollNumber: student.rollNumber,
      email: student.email,
      phone: student.phone,
      department: student.departmentName,
      departmentCode: student.departmentCode,
      batch: student.batchName,
      admissionYear: student.startYear,
      graduationYear: grad?.status === "graduated" ? student.endYear : null
    },
    semesters: semestersData,
    summary: {
      totalCredits: semestersData.reduce((acc, s) => acc + s.totalCredits, 0),
      earnedCredits: cumGpa?.totalCreditsEarned || 0.0,
      cgpa: cumGpa?.cgpa || 0.0,
      classRank: cumGpa?.classRank || null,
      academicStanding: cumGpa?.academicStanding || "Good Standing",
      graduationStatus: grad?.status || "not_eligible"
    }
  };
}

/**
 * 2. Generate a new high-integrity Transcript version in the ledger (Admin Only)
 */
export async function generateNewTranscriptVersion(studentId: number, adminId: number, statusValue: string = "draft") {
  // Query existing transcripts to compute the next incremental version number
  const existingTranscripts = await db.select()
    .from(transcripts)
    .where(eq(transcripts.studentId, studentId))
    .all();

  const nextVersion = existingTranscripts.length > 0 
    ? Math.max(...existingTranscripts.map(t => t.version)) + 1 
    : 1;

  // Mark all previous versions as superseded
  if (existingTranscripts.length > 0) {
    for (const old of existingTranscripts) {
      await db.update(transcripts)
        .set({ status: "superseded" })
        .where(eq(transcripts.id, old.id))
        .run();
    }
  }

  // Compile current academic values
  const payload = await compileTranscriptData(studentId);

  // Insert main transcript ledger entry
  const [newTranscript] = await db.insert(transcripts).values({
    studentId,
    generatedBy: adminId,
    version: nextVersion,
    status: statusValue,
    generatedAt: new Date()
  })
  .returning()
  .all();

  // Save the immutable database snapshot of all current courses
  await db.insert(transcriptSnapshots).values({
    transcriptId: newTranscript.id,
    studentId,
    cgpa: payload.summary.cgpa,
    totalCredits: payload.summary.totalCredits,
    earnedCredits: payload.summary.earnedCredits,
    completedSemesters: payload.semesters.length,
    academicStanding: payload.summary.academicStanding,
    payloadJson: JSON.stringify(payload),
    createdAt: new Date()
  }).run();

  // Log to audit log
  await db.insert(auditLogs).values({
    userId: adminId,
    userRole: "admin",
    action: "transcript_generated",
    details: `Generated transcript version ${nextVersion} (ID: ${newTranscript.id}) for student ID ${studentId}. Previous versions declared superseded.`,
    entityType: "transcript",
    entityId: newTranscript.id.toString(),
    newValue: JSON.stringify({ version: nextVersion, status: statusValue }),
    createdAt: new Date()
  }).run();

  // Publish event
  await eventBus.publish(DomainEvents.TRANSCRIPT_GENERATED, {
    studentId,
    transcriptId: newTranscript.id,
    version: nextVersion,
    userId: adminId
  });

  // Notify student
  const [studentRow] = await db.select().from(students).where(eq(students.id, studentId)).limit(1).all();
  if (studentRow) {
    await db.insert(notifications).values({
      title: "New Official Transcript Draft Issued",
      message: `An updated draft version ${nextVersion} of your academic transcript has been prepared by the administration.`,
      type: "ACADEMIC",
      recipientId: studentRow.userId,
      severity: "INFORMATIONAL",
      createdAt: new Date()
    }).run();
  }

  return newTranscript;
}

/**
 * 3. Evaluate and update Graduation eligibility based on all standard rules
 */
export async function recalculateGraduationEligibility(studentId: number, adminId: number) {
  const [student] = await db.select().from(students).where(eq(students.id, studentId)).limit(1).all();
  if (!student) {
    throw new Error(`Student record with ID ${studentId} does not exist.`);
  }

  // 1. Fetch cumulative stats
  const [cumGpa] = await db.select().from(cumulativeGpa).where(eq(cumulativeGpa.studentId, studentId)).limit(1).all();
  const cgpaVal = cumGpa?.cgpa || 0.0;
  const earnedCreditsVal = cumGpa?.totalCreditsEarned || 0.0;

  // 2. Completed semesters: count unique semesters in semester_gpa
  const semGpas = await db.select().from(semesterGpa).where(eq(semesterGpa.studentId, studentId)).all();
  const completedSemestersVal = semGpas.length;

  // 3. Failed core courses: look for grade "F" across all enrollments and exam results
  const enrollRows = await db.select({
    courseId: enrollments.courseId,
    grade: enrollments.grade
  })
  .from(enrollments)
  .where(eq(enrollments.studentId, studentId))
  .all();

  const allExamResults = await db.select({
    courseId: exams.courseId,
    obtainedMarks: examResults.obtainedMarks,
    grade: examResults.grade,
    status: examResults.status
  })
  .from(examResults)
  .innerJoin(exams, eq(examResults.examId, exams.id))
  .where(eq(examResults.studentId, studentId))
  .all();

  // Build high-integrity course status map
  const courseGradeMap = new Map<number, string>();
  for (const enroll of enrollRows) {
    courseGradeMap.set(enroll.courseId, enroll.grade || "F");
  }
  for (const res of allExamResults) {
    if (res.status === "verified" || res.status === "submitted") {
      courseGradeMap.set(res.courseId, res.grade || "F");
    }
  }

  let hasFailedCoreCourses = false;
  for (const grade of courseGradeMap.values()) {
    if (grade === "F") {
      hasFailedCoreCourses = true;
      break;
    }
  }

  // 4. Pending supplementaries: checks if there is any 'registered' examRegistration where results are still pending or missing
  const regs = await db.select({
    id: examRegistrations.id,
    examId: examRegistrations.examId
  })
  .from(examRegistrations)
  .where(and(
    eq(examRegistrations.studentId, studentId),
    eq(examRegistrations.status, "registered")
  ))
  .all();

  let hasPendingSupplementaries = false;
  for (const reg of regs) {
    const [res] = await db.select()
      .from(examResults)
      .where(and(
        eq(examResults.examId, reg.examId),
        eq(examResults.studentId, studentId)
      ))
      .limit(1)
      .all();
    if (!res || (res.status !== "verified" && res.status !== "submitted")) {
      hasPendingSupplementaries = true;
      break;
    }
  }

  // 5. Active financial hold: check outstanding transaction dues vs. payments
  const fees = await db.select().from(feeStructures).where(eq(feeStructures.batchId, student.batchId)).all();
  let baseCharges = fees.reduce((sum, f) => sum + (f.amount || 0), 0);
  if (baseCharges === 0) {
    baseCharges = 25000.0; // default total tuition charge
  }

  const txns = await db.select().from(transactions).where(and(eq(transactions.studentId, studentId), eq(transactions.status, "success"))).all();
  const manualDebits = txns.filter(t => t.type === "debit").reduce((s, t) => s + t.amount, 0);
  const totalCharges = baseCharges + manualDebits;

  const totalPayments = txns.filter(t => t.type === "credit").reduce((s, t) => s + t.amount, 0);
  const totalScholarships = txns.filter(t => t.type === "scholarship").reduce((s, t) => s + t.amount, 0);
  const totalRefunds = txns.filter(t => t.type === "refund").reduce((s, t) => s + t.amount, 0);

  const outstandingBalance = Math.max(0, (totalCharges + totalRefunds) - (totalPayments + totalScholarships));
  const hasFinancialHold = outstandingBalance > 0 || student.feeStatus === "pending" || student.feeStatus === "unpaid" || student.feeStatus === "barred_fees_unpaid";

  // 6. Disciplinary hold: fetch existing, default to false
  const [existingGrad] = await db.select().from(graduationStatus).where(eq(graduationStatus.studentId, studentId)).limit(1).all();
  const hasDisciplinaryHold = existingGrad?.hasDisciplinaryHold || false;

  // Rules checks:
  const requiredCreditsCompleted = earnedCreditsVal >= 20;
  const requiredCGPACleared = cgpaVal >= 2.0;
  const requiredSemestersCompleted = completedSemestersVal >= 2;

  let status: string = "not_eligible";

  const matchesAllAcademicAndAdminRules = 
    requiredCreditsCompleted && 
    requiredCGPACleared && 
    !hasFailedCoreCourses && 
    !hasPendingSupplementaries && 
    !hasFinancialHold && 
    !hasDisciplinaryHold && 
    requiredSemestersCompleted;

  if (existingGrad && existingGrad.status === "graduated") {
    status = "graduated";
  } else if (matchesAllAcademicAndAdminRules) {
    status = "eligible";
  } else {
    // If they pass academic requirements but have active blocks (financial / discipline), they are placed "on_hold"
    const academicPasses = requiredCreditsCompleted && requiredCGPACleared && !hasFailedCoreCourses && !hasPendingSupplementaries && requiredSemestersCompleted;
    if (academicPasses && (hasFinancialHold || hasDisciplinaryHold)) {
      status = "on_hold";
    } else {
      status = "not_eligible";
    }
  }

  // Insert or update graduation status log
  if (existingGrad) {
    await db.update(graduationStatus)
      .set({
        cgpa: cgpaVal,
        totalCredits: semGpas.reduce((s, g) => s + g.totalCredits, 0),
        earnedCredits: earnedCreditsVal,
        completedSemesters: completedSemestersVal,
        hasFinancialHold,
        hasFailedCoreCourses,
        hasPendingSupplementaries,
        hasDisciplinaryHold,
        status,
        evaluatedAt: new Date()
      })
      .where(eq(graduationStatus.id, existingGrad.id))
      .run();
  } else {
    await db.insert(graduationStatus).values({
      studentId,
      cgpa: cgpaVal,
      totalCredits: semGpas.reduce((s, g) => s + g.totalCredits, 0),
      earnedCredits: earnedCreditsVal,
      completedSemesters: completedSemestersVal,
      hasFinancialHold,
      hasFailedCoreCourses,
      hasPendingSupplementaries,
      hasDisciplinaryHold,
      status,
      evaluatedAt: new Date()
    }).run();
  }

  // Log in Audit ledger
  await db.insert(auditLogs).values({
    userId: adminId,
    userRole: "admin",
    action: "graduation_evaluated",
    details: `Evaluated graduation status for student roll #${student.rollNumber}. Current Standing: ${status}. Credits: ${earnedCreditsVal}. CGPA: ${cgpaVal}`,
    entityType: "graduation_status",
    entityId: studentId.toString(),
    newValue: status,
    createdAt: new Date()
  }).run();

  // Publish event matching status
  await eventBus.publish(DomainEvents.GRADUATION_EVALUATED, {
    studentId,
    status,
    cgpa: cgpaVal,
    earnedCredits: earnedCreditsVal,
    userId: adminId
  });

  if (status === "eligible") {
    await eventBus.publish(DomainEvents.GRADUATION_ELIGIBLE, { studentId, userId: adminId });
    await db.insert(notifications).values({
      title: "Graduation Eligibility Status Approved!",
      message: "You have completed all institutional degree conditions! You are now eligible for graduation.",
      type: "ACADEMIC",
      recipientId: student.userId,
      severity: "INFORMATIONAL",
      createdAt: new Date()
    }).run();
  } else if (status === "on_hold") {
    await eventBus.publish(DomainEvents.GRADUATION_ON_HOLD, { studentId, userId: adminId });
    await db.insert(notifications).values({
      title: "Graduation On Hold",
      message: "Your academic requirements are fulfilled, but you have active administrative holds (fees/dues). Clear outstandings to restore status.",
      type: "ACADEMIC",
      recipientId: student.userId,
      severity: "WARNING",
      createdAt: new Date()
    }).run();
  } else if (status === "not_eligible") {
    await db.insert(notifications).values({
      title: "Graduation Ineligibility Status Evaluated",
      message: "Your graduation review was completed. You do not currently meet all academic criteria (Credits / CGPA / Failed Courses).",
      type: "ACADEMIC",
      recipientId: student.userId,
      severity: "WARNING",
      createdAt: new Date()
    }).run();
  }

  return status;
}

/**
 * 4. Generate and Stream a high-integrity styled Academic Transcript PDF with QR Validation
 */
export async function generateTranscriptPDF(studentId: number, resResponseStream: any, protocolHost: string) {
  const data = await compileTranscriptData(studentId);
  const [student] = await db.select().from(students).where(eq(students.id, studentId)).limit(1).all();
  const [userRow] = await db.select().from(users).where(eq(users.id, student.userId)).limit(1).all();
  
  let vHash = userRow?.verificationHash;
  if (!vHash) {
    const crypto = await import("crypto");
    vHash = crypto.randomUUID();
    await db.update(users).set({ verificationHash: vHash }).where(eq(users.id, userRow.id)).run();
  }

  const verifyUrl = `${protocolHost}/verify/${vHash}`;
  const qrBuffer = await QRCode.toBuffer(verifyUrl, { margin: 1, width: 70 });

  const doc = new PDFDocument({ margin: 40, size: "A4" });
  doc.pipe(resResponseStream);

  // --- Theme Colors ---
  const PRIMARY_COLOR = "#0f172a"; // Deep Slate
  const SECONDARY_COLOR = "#475569"; // Slate Accent
  const LIGHT_BG = "#f8fafc"; // Soft Slate BG
  const BORDER_COLOR = "#cbd5e1"; // Border Gray

  // --- Draw Layout ---
  // Page Border
  doc.rect(20, 20, 555, 800).lineWidth(1).strokeColor(BORDER_COLOR).stroke();

  // Header Title
  doc.fontSize(20).fillColor(PRIMARY_COLOR).font("Helvetica-Bold").text("UniERP ACADEMIC TRANSCRIPT", 40, 40);
  doc.fontSize(9).fillColor(SECONDARY_COLOR).font("Helvetica").text("OFFICIAL ACADEMIC RECORD", 40, 65);

  // Decorative divider line
  doc.moveTo(40, 80).lineTo(555, 80).lineWidth(2).strokeColor(PRIMARY_COLOR).stroke();

  // Student Meta Block (Two Column Grid)
  doc.rect(40, 95, 515, 80).fillColor(LIGHT_BG).fill();
  doc.rect(40, 95, 515, 80).lineWidth(1).strokeColor(BORDER_COLOR).stroke();

  doc.fillColor(PRIMARY_COLOR);
  doc.font("Helvetica-Bold").fontSize(10).text("STUDENT PROFILE", 50, 105);
  
  // Left Column
  doc.font("Helvetica-Bold").fontSize(8).text("Name:", 50, 122);
  doc.font("Helvetica").text(data.studentInfo.fullName, 120, 122);
  
  doc.font("Helvetica-Bold").text("Roll Number:", 50, 137);
  doc.font("Helvetica").text(data.studentInfo.rollNumber, 120, 137);
  
  doc.font("Helvetica-Bold").text("Department:", 50, 152);
  doc.font("Helvetica").text(data.studentInfo.department, 120, 152);

  // Right Column
  doc.font("Helvetica-Bold").text("Batch:", 320, 122);
  doc.font("Helvetica").text(data.studentInfo.batch, 410, 122);

  doc.font("Helvetica-Bold").text("Admission Year:", 320, 137);
  doc.font("Helvetica").text(data.studentInfo.admissionYear.toString(), 410, 137);

  doc.font("Helvetica-Bold").text("Graduation Status:", 320, 152);
  const gradText = data.summary.graduationStatus.toUpperCase().replace("_", " ");
  doc.font("Helvetica-Bold").fillColor(data.summary.graduationStatus === "graduated" || data.summary.graduationStatus === "eligible" ? "#15803d" : "#b91c1c").text(gradText, 410, 152);

  doc.fillColor(PRIMARY_COLOR); // Reset color

  // Semesters loop
  let currentY = 190;
  for (const sem of data.semesters) {
    if (currentY > 630) {
      doc.addPage();
      doc.rect(20, 20, 555, 800).lineWidth(1).strokeColor(BORDER_COLOR).stroke();
      currentY = 40;
    }

    doc.font("Helvetica-Bold").fontSize(10).fillColor(PRIMARY_COLOR).text(`SEMESTER ${sem.semesterNumber}`, 40, currentY);
    doc.font("Helvetica").fontSize(8).fillColor(SECONDARY_COLOR).text(`SGPA: ${sem.sgpa.toFixed(2)}  |  Credits: ${sem.creditsEarned}/${sem.totalCredits}  |  Standing: ${sem.standing}`, 40, currentY + 12);
    
    currentY += 28;

    // Table Headers
    doc.rect(40, currentY, 515, 16).fillColor(PRIMARY_COLOR).fill();
    doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(8);
    doc.text("CODE", 45, currentY + 4, { width: 60 });
    doc.text("COURSE TITLE", 110, currentY + 4, { width: 180 });
    doc.text("CREDITS", 310, currentY + 4, { width: 50, align: "center" });
    doc.text("MARKS", 370, currentY + 4, { width: 60, align: "center" });
    doc.text("GRADE", 440, currentY + 4, { width: 45, align: "center" });
    doc.text("STATUS", 495, currentY + 4, { width: 50, align: "center" });

    currentY += 16;

    // Course Rows
    doc.fillColor(PRIMARY_COLOR).font("Helvetica").fontSize(8);
    let altRow = false;
    for (const course of sem.courses) {
      if (altRow) {
        doc.rect(40, currentY, 515, 14).fillColor(LIGHT_BG).fill();
      }
      doc.fillColor(PRIMARY_COLOR);
      doc.text(course.courseCode, 45, currentY + 3, { width: 60 });
      doc.text(course.courseName, 110, currentY + 3, { width: 190, height: 10, ellipsis: true });
      doc.text(course.credits.toString(), 310, currentY + 3, { width: 50, align: "center" });
      doc.text(course.marks, 370, currentY + 3, { width: 60, align: "center" });
      doc.text(course.grade, 440, currentY + 3, { width: 45, align: "center" });
      
      doc.font("Helvetica-Bold").fillColor(course.status === "Pass" ? "#16a34a" : "#dc2626");
      doc.text(course.status, 495, currentY + 3, { width: 50, align: "center" });
      doc.font("Helvetica");

      currentY += 14;
      altRow = !altRow;
    }

    doc.moveTo(40, currentY).lineTo(555, currentY).lineWidth(1).strokeColor(BORDER_COLOR).stroke();
    currentY += 14;
  }

  // Summary and Verification Footer Block
  if (currentY > 580) {
    doc.addPage();
    doc.rect(20, 20, 555, 800).lineWidth(1).strokeColor(BORDER_COLOR).stroke();
    currentY = 40;
  }

  currentY += 5;
  doc.rect(40, currentY, 515, 85).lineWidth(1).strokeColor(PRIMARY_COLOR).stroke();

  // Left Section (Summary Stats)
  doc.fillColor(PRIMARY_COLOR);
  doc.font("Helvetica-Bold").fontSize(10).text("ACADEMIC PERFORMANCE SUMMARY", 50, currentY + 8);
  
  doc.font("Helvetica-Bold").fontSize(8).text("Cumulative GPA (CGPA):", 50, currentY + 24);
  doc.font("Helvetica-Bold").fontSize(9).fillColor("#1e3a8a").text(data.summary.cgpa.toFixed(2), 180, currentY + 23);
  doc.fillColor(PRIMARY_COLOR);

  doc.font("Helvetica-Bold").fontSize(8).text("Total Earned Credits:", 50, currentY + 38);
  doc.font("Helvetica").text(`${data.summary.earnedCredits} Credits`, 180, currentY + 38);

  doc.font("Helvetica-Bold").text("Academic Standing:", 50, currentY + 52);
  doc.font("Helvetica").text(data.summary.academicStanding, 180, currentY + 52);

  doc.font("Helvetica-Bold").text("Degree Award Status:", 50, currentY + 66);
  doc.font("Helvetica-Bold").fillColor(data.summary.graduationStatus === "graduated" ? "#16a34a" : "#dc2626").text(data.summary.graduationStatus.toUpperCase(), 180, currentY + 66);

  // Right Section (QR and Seal Signature)
  doc.image(qrBuffer, 480, currentY + 6, { width: 62, height: 62 });
  doc.fillColor(SECONDARY_COLOR).font("Helvetica").fontSize(5).text("Scan to Verify Record", 480, currentY + 71, { width: 62, align: "center" });

  currentY += 105;

  // Registrar signature line
  doc.moveTo(350, currentY + 22).lineTo(540, currentY + 22).lineWidth(1).strokeColor(SECONDARY_COLOR).stroke();
  doc.fillColor(SECONDARY_COLOR).font("Helvetica-Bold").fontSize(8).text("OFFICE OF THE REGISTRAR", 350, currentY + 26, { width: 190, align: "center" });

  doc.end();
}

