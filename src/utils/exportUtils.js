import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
function addBloomLifeHeader(doc, title, subtitle) {
    doc.setFillColor(240, 249, 255);
    doc.rect(0, 0, 210, 30, 'F');
    doc.setTextColor(8, 145, 178);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('BloomLife Hospital', 14, 13);
    doc.setTextColor(23, 32, 51);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    doc.text('Department of General Medicine & General Surgeries', 14, 19);
    doc.text('Bengaluru, Karnataka | Clinical Care & Surgical Excellence', 14, 24);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(23, 32, 51);
    doc.text(title, 196, 14, { align: 'right' });
    if (subtitle) {
        doc.setFontSize(8.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 116, 139);
        doc.text(subtitle, 196, 20, { align: 'right' });
    }
    doc.setDrawColor(229, 231, 235);
    doc.line(14, 30, 196, 30);
}
function addPageNumbers(doc) {
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(`Generated on ${new Date().toLocaleString()} | BloomLife Hospital Electronic Medical Record`, 14, 288);
        doc.text(`Page ${i} of ${pageCount}`, 196, 288, { align: 'right' });
    }
}
export function exportPrescriptionPDF(rx, patient, doctor) {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    addBloomLifeHeader(doc, 'DIGITAL PRESCRIPTION', `Rx No: ${rx.rxNumber} | ${rx.status}`);
    doc.setFontSize(10);
    doc.setTextColor(23, 32, 51);
    doc.setFont('helvetica', 'bold');
    doc.text('Patient Details', 14, 38);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(`Name: ${patient.name} (${patient.age}Y / ${patient.gender})`, 14, 44);
    doc.text(`UHID: ${patient.uhid} | Mobile: ${patient.mobile}`, 14, 49);
    doc.text(`Allergies: ${patient.allergies.join(', ') || 'None recorded'}`, 14, 54);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Prescribing Clinician', 120, 38);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(`${doctor.name}`, 120, 44);
    doc.text(`${doctor.qualification}`, 120, 49);
    doc.text(`Reg No: ${doctor.regNumber} | Date: ${rx.date}`, 120, 54);
    doc.setDrawColor(229, 231, 235);
    doc.line(14, 59, 196, 59);
    doc.setFont('helvetica', 'bold');
    doc.text(`Diagnosis: `, 14, 66);
    doc.setFont('helvetica', 'normal');
    doc.text(rx.diagnosis, 36, 66);
    autoTable(doc, {
        startY: 72,
        head: [['#', 'Medicine', 'Strength', 'Dosage & Route', 'Frequency', 'Duration', 'Qty', 'Instructions']],
        body: rx.items.map((item, idx) => [
            String(idx + 1),
            item.name,
            item.strength,
            `${item.dosage} (${item.route})`,
            item.frequency,
            item.duration,
            item.quantity,
            item.instructions,
        ]),
        styles: { fontSize: 8.5, cellPadding: 2.5 },
        headStyles: { fillColor: [8, 145, 178], textColor: 255 },
        alternateRowStyles: { fillColor: [248, 250, 252] },
    });
    const finalY = doc.lastAutoTable?.finalY ?? 130;
    let y = finalY + 10;
    if (rx.doctorNotes) {
        doc.setFont('helvetica', 'bold');
        doc.text('Doctor Notes / Advice:', 14, y);
        doc.setFont('helvetica', 'normal');
        doc.text(rx.doctorNotes, 14, y + 5, { maxWidth: 180 });
        y += 14;
    }
    if (rx.followUpDate) {
        doc.setFont('helvetica', 'bold');
        doc.text(`Follow-up Date: ${rx.followUpDate}`, 14, y);
        y += 10;
    }
    doc.setFont('helvetica', 'bold');
    doc.text(`${doctor.name}`, 196, Math.max(y + 12, 245), { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(rx.status === 'Signed' ? `Digitally Signed (${rx.signedAt ?? rx.date})` : 'DRAFT - NOT SIGNED', 196, Math.max(y + 17, 250), { align: 'right' });
    addPageNumbers(doc);
    doc.save(`${rx.rxNumber}_${patient.uhid}.pdf`);
}
export function exportLabReportPDF(order, patient, doctor) {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    addBloomLifeHeader(doc, 'LABORATORY REPORT', `Order: ${order.orderNumber}`);
    doc.setFontSize(9.5);
    doc.text(`Patient: ${patient.name} (${patient.age}Y/${patient.gender}) | UHID: ${patient.uhid}`, 14, 38);
    doc.text(`Ordered By: ${doctor.name} | Date: ${order.requestedDate}`, 14, 44);
    doc.text(`Investigation: ${order.investigation} | Priority: ${order.priority}`, 14, 50);
    doc.text(`Clinical Indication: ${order.clinicalIndication}`, 14, 56);
    if (order.results && order.results.length > 0) {
        autoTable(doc, {
            startY: 64,
            head: [['Parameter', 'Observed Value', 'Unit', 'Reference Range', 'Flag']],
            body: order.results.map((r) => [r.parameter, r.value, r.unit, r.referenceRange, r.flag]),
            styles: { fontSize: 9, cellPadding: 3 },
            headStyles: { fillColor: [8, 145, 178], textColor: 255 },
        });
    }
    else {
        doc.text('Results are currently pending processing.', 14, 68);
    }
    addPageNumbers(doc);
    doc.save(`${order.orderNumber}_${patient.uhid}.pdf`);
}
export function exportSurgicalSummaryPDF(surgery, patient, surgeon) {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    addBloomLifeHeader(doc, 'SURGICAL SUMMARY', `Code: ${surgery.surgeryCode}`);
    doc.setFontSize(9.5);
    doc.text(`Patient: ${patient.name} (${patient.age}Y/${patient.gender}) | UHID: ${patient.uhid}`, 14, 38);
    doc.text(`Procedure: ${surgery.procedureName} | Diagnosis: ${surgery.diagnosis}`, 14, 44);
    doc.text(`Surgeon: ${surgeon.name} | Anaesthesiologist: ${surgery.anaesthesiologist}`, 14, 50);
    doc.text(`OT: ${surgery.operatingTheatre} | Date: ${surgery.scheduledDate} ${surgery.scheduledTime} | Status: ${surgery.status}`, 14, 56);
    autoTable(doc, {
        startY: 64,
        head: [['Section', 'Clinical Details']],
        body: [
            ['Pre-Op Assessment', `ASA: ${surgery.preOp.asaClass} | Fasting: ${surgery.preOp.fastingStatus} | Clearance: ${surgery.preOp.preOpClearance ? 'Cleared' : 'Pending'}`],
            ['Intra-Op Findings', surgery.intraOp.recorded ? surgery.intraOp.operativeFindings : 'Not yet recorded'],
            ['Estimated Blood Loss', surgery.intraOp.recorded ? `${surgery.intraOp.estimatedBloodLossMl} mL` : '-'],
            ['Operative Notes', surgery.intraOp.recorded ? surgery.intraOp.operativeNotes : '-'],
            ['Post-Op Status', surgery.postOp.recorded ? `${surgery.postOp.recoveryStatus} | Pain: ${surgery.postOp.painScore}/10 | Wound: ${surgery.postOp.woundCondition}` : 'Not yet recorded'],
            ['Follow-up Plan', surgery.postOp.recorded ? surgery.postOp.followUpPlan : '-'],
        ],
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [8, 145, 178], textColor: 255 },
        columnStyles: { 0: { cellWidth: 45, fontStyle: 'bold' } },
    });
    addPageNumbers(doc);
    doc.save(`${surgery.surgeryCode}_${patient.uhid}.pdf`);
}
export function exportReportPDF(reportTitle, filterSummary, columns, rows, totalsRow) {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    addBloomLifeHeader(doc, reportTitle.toUpperCase(), 'Departmental Clinical Report');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Filters Applied: ${filterSummary}`, 14, 37, { maxWidth: 182 });
    const bodyRows = totalsRow ? [...rows, totalsRow] : rows;
    autoTable(doc, {
        startY: 44,
        head: [columns],
        body: bodyRows.map((row) => row.map(String)),
        styles: { fontSize: 8.5, cellPadding: 2.5 },
        headStyles: { fillColor: [8, 145, 178], textColor: 255 },
        alternateRowStyles: { fillColor: [248, 250, 252] },
    });
    addPageNumbers(doc);
    doc.save(`${reportTitle.toLowerCase().replace(/\s+/g, '_')}_report.pdf`);
}
export function exportToCSV(filename, headers, rows) {
    const escape = (val) => {
        const str = String(val ?? '');
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
    };
    const csvContent = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}
