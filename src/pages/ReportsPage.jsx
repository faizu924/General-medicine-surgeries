import React, { useMemo, useState } from 'react';
import { BarChart3, Download, Printer, RotateCcw, Filter } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { useClinicalStore } from '../store/useClinicalStore';
import { exportReportPDF, exportToCSV } from '../utils/exportUtils';
const REPORT_TYPES = [
    'Daily OPD consultation report',
    'General medicine patient report',
    'Diagnosis distribution report',
    'Surgery schedule report',
    'Completed surgery report',
    'Surgical cancellation report',
    'Inpatient report',
    'Admission and discharge report',
    'Laboratory investigation report',
    'Follow-up report',
    'Post-operative complication report',
    'Department performance report',
];
const COLORS = ['#0891B2', '#10B981', '#38BDF8', '#0284C7', '#14B8A6'];
export const ReportsPage = () => {
    const patients = useClinicalStore((s) => s.patients);
    const doctors = useClinicalStore((s) => s.doctors);
    const appointments = useClinicalStore((s) => s.appointments);
    const surgeries = useClinicalStore((s) => s.surgeries);
    const inpatients = useClinicalStore((s) => s.inpatients);
    const labOrders = useClinicalStore((s) => s.labOrders);
    const followUps = useClinicalStore((s) => s.followUps);
    const [reportType, setReportType] = useState('Daily OPD consultation report');
    const [dateFrom, setDateFrom] = useState('2026-12-01');
    const [dateTo, setDateTo] = useState('2026-12-31');
    const [doctorFilter, setDoctorFilter] = useState('All');
    const [patientFilter, setPatientFilter] = useState('All');
    const resetFilters = () => {
        setDateFrom('2026-12-01');
        setDateTo('2026-12-31');
        setDoctorFilter('All');
        setPatientFilter('All');
    };
    const reportData = useMemo(() => {
        const getPatient = (id) => patients.find((p) => p.id === id);
        const getDoc = (id) => doctors.find((d) => d.id === id);
        switch (reportType) {
            case 'Daily OPD consultation report': {
                const list = appointments.filter((a) => a.date >= dateFrom && a.date <= dateTo && (doctorFilter === 'All' || a.doctorId === doctorFilter) && (patientFilter === 'All' || a.patientId === patientFilter));
                return {
                    columns: ['Date', 'Time', 'Patient', 'UHID', 'Doctor', 'Department', 'Status'],
                    rows: list.map((a) => [a.date, a.time, getPatient(a.patientId)?.name || '', getPatient(a.patientId)?.uhid || '', getDoc(a.doctorId)?.name || '', a.department, a.status]),
                    totals: ['Total', '', `${list.length} consultations`, '', '', '', ''],
                };
            }
            case 'Surgery schedule report':
            case 'Completed surgery report':
            case 'Surgical cancellation report':
            case 'Post-operative complication report': {
                const list = surgeries.filter((s) => {
                    if (s.scheduledDate < dateFrom || s.scheduledDate > dateTo)
                        return false;
                    if (doctorFilter !== 'All' && s.surgeonId !== doctorFilter)
                        return false;
                    if (patientFilter !== 'All' && s.patientId !== patientFilter)
                        return false;
                    if (reportType === 'Completed surgery report' && s.status !== 'Completed' && s.status !== 'Post-op Care')
                        return false;
                    if (reportType === 'Surgical cancellation report' && s.status !== 'Cancelled')
                        return false;
                    if (reportType === 'Post-operative complication report' && (!s.postOp.recorded || !s.postOp.complications || s.postOp.complications === 'None'))
                        return false;
                    return true;
                });
                return {
                    columns: ['Code', 'Date', 'Patient', 'Procedure', 'Surgeon', 'OT', 'Status'],
                    rows: list.map((s) => [s.surgeryCode, s.scheduledDate, getPatient(s.patientId)?.name || '', s.procedureName, getDoc(s.surgeonId)?.name || '', s.operatingTheatre, s.status]),
                    totals: ['Total', '', `${list.length} procedures`, '', '', '', ''],
                };
            }
            case 'Inpatient report':
            case 'Admission and discharge report': {
                const list = inpatients.filter((ip) => (doctorFilter === 'All' || ip.assignedDoctorId === doctorFilter) && (patientFilter === 'All' || ip.patientId === patientFilter));
                return {
                    columns: ['Ward / Bed', 'Patient', 'UHID', 'Admission Date', 'Diagnosis', 'Condition', 'Status'],
                    rows: list.map((ip) => [`${ip.ward} (${ip.bedNumber})`, getPatient(ip.patientId)?.name || '', getPatient(ip.patientId)?.uhid || '', ip.admissionDate, ip.diagnosis, ip.currentCondition, ip.status]),
                    totals: ['Total', `${list.length} inpatients`, '', '', '', '', ''],
                };
            }
            case 'Laboratory investigation report': {
                const list = labOrders.filter((l) => l.requestedDate >= dateFrom && l.requestedDate <= dateTo && (doctorFilter === 'All' || l.orderedById === doctorFilter) && (patientFilter === 'All' || l.patientId === patientFilter));
                return {
                    columns: ['Order ID', 'Date', 'Patient', 'Investigation', 'Priority', 'Sample', 'Report Status'],
                    rows: list.map((l) => [l.orderNumber, l.requestedDate, getPatient(l.patientId)?.name || '', l.investigation, l.priority, l.sampleStatus, l.reportStatus]),
                    totals: ['Total', '', `${list.length} lab orders`, '', '', '', ''],
                };
            }
            case 'Follow-up report': {
                const list = followUps.filter((f) => (doctorFilter === 'All' || f.assignedDoctorId === doctorFilter) && (patientFilter === 'All' || f.patientId === patientFilter));
                return {
                    columns: ['Patient', 'UHID', 'Reason', 'Scheduled Date', 'Doctor', 'Status'],
                    rows: list.map((f) => [getPatient(f.patientId)?.name || '', getPatient(f.patientId)?.uhid || '', f.reason, f.scheduledDate, getDoc(f.assignedDoctorId)?.name || '', f.status]),
                    totals: ['Total', `${list.length} follow-ups`, '', '', '', ''],
                };
            }
            default: {
                const list = patients.filter((p) => patientFilter === 'All' || p.id === patientFilter);
                return {
                    columns: ['UHID', 'Patient Name', 'Age/Gender', 'Diagnosis', 'Care Status', 'Allergies'],
                    rows: list.map((p) => [p.uhid, p.name, `${p.age}Y / ${p.gender}`, p.currentDiagnosis, p.status, p.allergies.join(', ')]),
                    totals: ['Total', `${list.length} patients`, '', '', '', ''],
                };
            }
        }
    }, [reportType, dateFrom, dateTo, doctorFilter, patientFilter, patients, doctors, appointments, surgeries, inpatients, labOrders, followUps]);
    const deptChartData = [
        { name: 'OPD Visits', count: appointments.length },
        { name: 'Surgeries', count: surgeries.length },
        { name: 'IPD Admitted', count: inpatients.length },
        { name: 'Lab Orders', count: labOrders.length },
        { name: 'Follow-ups', count: followUps.length },
    ];
    const statusDistribution = [
        { name: 'OPD', value: patients.filter((p) => p.status === 'OPD').length },
        { name: 'IPD', value: patients.filter((p) => p.status === 'IPD').length },
        { name: 'Post-Op', value: patients.filter((p) => p.status === 'Post-Op').length },
    ];
    const filterSummary = `Period: ${dateFrom} to ${dateTo} | Doctor: ${doctorFilter === 'All' ? 'All' : doctors.find((d) => d.id === doctorFilter)?.name}`;
    return (<div className="space-y-4 pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-[20px] font-bold text-[#172033]">Department Reports &amp; Analytics</h1>
          <p className="text-[12.5px] text-[#64748B]">Live clinical metrics, A4 PDF report generation &amp; CSV exports</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => exportToCSV(reportType.toLowerCase().replace(/\s+/g, '_'), reportData.columns, reportData.rows)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#BAE6FD] bg-white hover:bg-[#E0F2FE] text-[12.5px] font-medium cursor-pointer">
            <Download className="w-4 h-4"/> Export CSV
          </button>
          <button type="button" onClick={() => exportReportPDF(reportType, filterSummary, reportData.columns, reportData.rows, reportData.totals)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0891B2] hover:bg-[#0E7490] text-white text-[12.5px] font-semibold cursor-pointer">
            <Download className="w-4 h-4"/> Download A4 PDF
          </button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#E0F2FE] text-[12.5px] font-medium cursor-pointer">
            <Printer className="w-4 h-4"/> Print
          </button>
        </div>
      </div>

      <div className="glass-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5 no-print">
        <select value={reportType} onChange={(e) => setReportType(e.target.value)} className="lg:col-span-2 px-3 py-1.5 text-[12.5px] rounded-xl border border-[#E0F2FE] bg-white font-semibold">
          {REPORT_TYPES.map((rt) => <option key={rt} value={rt}>{rt}</option>)}
        </select>
        <select value={patientFilter} onChange={(e) => setPatientFilter(e.target.value)} className="px-3 py-1.5 text-[12.5px] rounded-xl border border-[#E0F2FE] bg-white">
          <option value="All">All Patients</option>
          {patients.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.uhid})</option>)}
        </select>
        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-1.5 text-[12.5px] rounded-xl border border-[#E0F2FE] bg-white"/>
        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-1.5 text-[12.5px] rounded-xl border border-[#E0F2FE] bg-white"/>
        <select value={doctorFilter} onChange={(e) => setDoctorFilter(e.target.value)} className="px-3 py-1.5 text-[12.5px] rounded-xl border border-[#E0F2FE] bg-white">
          <option value="All">All Doctors</option>
          {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <button type="button" onClick={resetFilters} className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#E0F2FE] text-[12.5px] text-[#64748B] cursor-pointer">
          <RotateCcw className="w-3.5 h-3.5"/> Reset
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 no-print">
        <div className="lg:col-span-2 glass-card rounded-[22px] p-5 h-64">
          <h2 className="text-[14px] font-bold text-[#172033] mb-2 flex items-center gap-1.5"><BarChart3 className="w-4 h-4 text-[#0891B2]"/> Department Workload Overview</h2>
          <ResponsiveContainer width="100%" height="85%">
            <BarChart data={deptChartData}><CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB"/><XAxis dataKey="name" tick={{ fontSize: 11.5 }}/><YAxis allowDecimals={false} tick={{ fontSize: 11.5 }}/><Tooltip /><Bar dataKey="count" fill="#0891B2" radius={[8, 8, 0, 0]}/></BarChart>
          </ResponsiveContainer>
        </div>
        <div className="glass-card rounded-[22px] p-5 h-64">
          <h2 className="text-[14px] font-bold text-[#172033] mb-2 flex items-center gap-1.5"><Filter className="w-4 h-4 text-[#10B981]"/> Patient Care Distribution</h2>
          <ResponsiveContainer width="100%" height="85%">
            <PieChart><Pie data={statusDistribution} dataKey="value" nameKey="name" innerRadius={42} outerRadius={68} paddingAngle={3}>{statusDistribution.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]}/>)}</Pie><Tooltip /></PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="glass-card rounded-[22px] p-5">
        <div className="flex justify-between items-center pb-3 mb-3 border-b border-[#E0F2FE]">
          <div><h2 className="text-[16px] font-bold text-[#172033]">{reportType}</h2><p className="text-[11.5px] text-[#64748B]">{filterSummary}</p></div>
          <span className="text-[11.5px] text-[#64748B]">BloomLife Hospital • General Medicine &amp; Surgeries</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12.5px]">
            <thead><tr className="bg-[#F0F9FF] border-b border-[#E0F2FE] text-[#64748B] font-semibold">{reportData.columns.map((c) => <th key={c} className="py-2.5 px-3">{c}</th>)}</tr></thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {reportData.rows.map((row, rIdx) => <tr key={rIdx} className="hover:bg-[#E0F2FE]/40">{row.map((cell, cIdx) => <td key={cIdx} className="py-2.5 px-3 text-[#172033]">{cell}</td>)}</tr>)}
            </tbody>
            <tfoot><tr className="bg-[#F0F9FF] font-bold text-[#0891B2] border-t border-[#BAE6FD]">{reportData.totals.map((t, idx) => <td key={idx} className="py-2.5 px-3">{t}</td>)}</tr></tfoot>
          </table>
        </div>
      </div>
    </div>);
};
