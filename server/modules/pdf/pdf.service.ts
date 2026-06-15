/**
 * Service to handle PDF layout creation and rendering geometries.
 * Decouples drawing coordinates and stylesheets from individual Express routes.
 */

/**
 * Draws the high-fidelity Apple Minimalist Marksheet.
 * Writes text, lines, and an integrated QR verification code into the document instance.
 */
export function drawMarksheetPdf(
  doc: any,
  fullName: string,
  rollNumber: string,
  gpa: number,
  qrBuffer: Buffer,
  studentEnrollments: { courseId: number; semester: number; grade: string | null; status: string }[]
): void {
  // Design: Apple Minimalist Marksheet
  doc.fontSize(24).font("Helvetica-Bold").text("UniERP Pro", { align: "right" });
  doc.fontSize(10).font("Helvetica").text("ACADEMIC PERFORMANCE SHEET", { align: "right" });
  
  // QR Code Integration
  doc.image(qrBuffer, 50, 40, { width: 60 });
  doc.fontSize(6).font("Helvetica").text("Scan to Verify", 50, 105);

  doc.moveDown(2);

  doc.fontSize(16).text(`Student Name: ${fullName}`);
  doc.fontSize(12).text(`Roll Number: ${rollNumber}`);
  doc.text(`Current GPA: ${gpa}`);
  doc.moveDown(2);

  doc.fontSize(14).font("Helvetica-Bold").text("Course Details");
  doc.moveDown();

  // Table Header Drawing
  doc.fontSize(10).text("Course Code", 50, 250);
  doc.text("Semester", 150, 250);
  doc.text("Grade", 250, 250);
  doc.text("Status", 350, 250);
  doc.moveTo(50, 265).lineTo(550, 265).stroke();

  // Table rows
  let y = 280;
  studentEnrollments.forEach(e => {
    doc.text(`CRS-${e.courseId}`, 50, y);
    doc.text(`${e.semester}`, 150, y);
    doc.text(`${e.grade || "N/A"}`, 250, y);
    doc.text(`${e.status}`, 350, y);
    y += 20;
  });
}

/**
 * Draws the modular, official digital student ID Card with dark styling.
 * Configured in landscape dimensions, featuring user details and a verification QR code.
 */
export function drawIdCardPdf(
  doc: any,
  fullName: string,
  rollNumber: string,
  qrBuffer: Buffer
): void {
  // ID Card Design
  doc.rect(0, 0, 242, 153).fill("#1D1D1F");
  
  // QR Code Integration (Small, in the corner)
  doc.image(qrBuffer, 190, 10, { width: 40 });

  doc.fillColor("white");
  doc.circle(40, 50, 25).fill("#F5F5F7");
  doc.fillColor("#1D1D1F").fontSize(10).text(fullName.substring(0, 1) || "", 37, 46);

  doc.fillColor("white");
  doc.fontSize(12).font("Helvetica-Bold").text("UniERP Pro", 75, 30);
  doc.fontSize(8).font("Helvetica").text(fullName || "", 75, 50);
  doc.text(`ID: ${rollNumber}`, 75, 62);
  doc.text(`Dept: CS`, 75, 74); // CS Department is default for ID layouts

  doc.fontSize(6).text("OFFICIAL STUDENT IDENTIFICATION", 75, 130);
}
