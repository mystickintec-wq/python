export interface CertificatePdfInput {
  studentName: string;
  courseTitle: string;
  certificateNumber: string;
  issuedDateLabel: string;
  verificationUrl: string;
  verificationHash?: string;
}

/**
 * Generates and downloads a professionally formatted landscape PDF Certificate
 * directly in the browser without requiring server-side headless browsers.
 * Lazily loads jsPDF only when a learner clicks Download PDF.
 */
export async function downloadCertificatePdf(input: CertificatePdfInput): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
  });

  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const cx = width / 2;

  // Deep Navy Background
  doc.setFillColor(8, 20, 43);
  doc.rect(0, 0, width, height, 'F');

  // Outer Gold Border
  doc.setDrawColor(212, 168, 75);
  doc.setLineWidth(4);
  doc.rect(24, 24, width - 48, height - 48);

  // Inner Subtle Gold Frame
  doc.setDrawColor(180, 132, 37);
  doc.setLineWidth(1);
  doc.rect(36, 36, width - 72, height - 72);

  // Corner Emerald Accents
  doc.setDrawColor(95, 255, 168);
  doc.setLineWidth(2);
  doc.line(48, 56, 98, 56);
  doc.line(width - 98, 56, width - 48, 56);
  doc.line(48, height - 56, 98, height - 56);
  doc.line(width - 98, height - 56, width - 48, height - 56);

  // Eyebrow Label
  doc.setTextColor(95, 255, 168);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('CERTIFICATE OF ACHIEVEMENT', cx, 98, { align: 'center' });

  // Academy Title
  doc.setTextColor(228, 186, 94);
  doc.setFont('times', 'bold');
  doc.setFontSize(30);
  doc.text(input.courseTitle || '30 Days of Python — Code Quest', cx, 138, { align: 'center' });

  doc.setTextColor(190, 204, 224);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text('CODE QUEST PYTHON ACADEMY · LEARN. CODE. LEVEL UP.', cx, 160, { align: 'center' });

  // Presentation Line
  doc.setTextColor(203, 213, 225);
  doc.setFontSize(13);
  doc.text('This official credential certifies that', cx, 212, { align: 'center' });

  // Recipient Name
  doc.setTextColor(255, 255, 255);
  doc.setFont('times', 'bold');
  doc.setFontSize(36);
  doc.text(input.studentName || 'Python Explorer', cx, 260, { align: 'center' });

  // Gold Underline under Name
  doc.setDrawColor(212, 168, 75);
  doc.setLineWidth(1.5);
  doc.line(cx - 190, 276, cx + 190, 276);

  // Achievement Description
  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  const bodyLines = doc.splitTextToSize(
    'has demonstrated verified proficiency across the CODE QUEST Python curriculum — encompassing core syntax, data structures, functional programming, object-oriented design, data analytics, automated testing, and the server-verified Capstone Project.',
    width - 190
  );
  doc.text(bodyLines, cx, 314, { align: 'center', lineHeightFactor: 1.45 });

  // Divider above metadata footer
  doc.setDrawColor(51, 65, 85);
  doc.setLineWidth(1);
  doc.line(70, 412, width - 70, 412);

  // 3-Column Metadata Row
  const colLeft = 155;
  const colRight = width - 155;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184);
  doc.text('CERTIFICATE ID', colLeft, 438, { align: 'center' });
  doc.text('DATE OF ISSUE', cx, 438, { align: 'center' });
  doc.text('DIGITAL SEAL', colRight, 438, { align: 'center' });

  doc.setFont('courier', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(228, 186, 94);
  doc.text(input.certificateNumber, colLeft, 460, { align: 'center' });

  doc.setTextColor(95, 255, 168);
  doc.text(input.issuedDateLabel, cx, 460, { align: 'center' });

  doc.setTextColor(226, 232, 240);
  const sealFingerprint = input.verificationHash
    ? `HMAC-${input.verificationHash.slice(0, 14).toUpperCase()}`
    : 'VERIFIED-RECORD';
  doc.text(sealFingerprint, colRight, 460, { align: 'center' });

  // Verification URL Footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(148, 163, 184);
  doc.text(`Verify authenticity online: ${input.verificationUrl}`, cx, 520, { align: 'center' });

  const safeFilename = `CODE_QUEST_${input.certificateNumber.replace(/[^A-Z0-9-]/gi, '')}.pdf`;
  doc.save(safeFilename);
}
