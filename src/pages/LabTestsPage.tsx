import React, { useState } from 'react';
import {
  FlaskConical,
  Plus,
  Search,
  Eye,
  CheckCircle2,
  Printer,
  Download,
  XCircle,
  Stethoscope,
} from 'lucide-react';
import { useClinicalStore } from '../store/useClinicalStore';
import { TODAY } from '../data/seedData';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { ConsultationModal } from '../components/ConsultationModal';
import { exportLabReportPDF } from '../utils/exportUtils';
import type { LabInvestigationType, LabOrder, PriorityLevel } from '../types/clinical';

const INVESTIGATIONS: LabInvestigationType[] = [
  'Complete Blood Count (CBC)',
  'Liver Function Test (LFT)',
  'Renal Function Test (RFT)',
  'Fasting Blood Sugar',
  'HbA1c',
  'Lipid Profile',
  'Thyroid Function Test',
  'Urine Routine',
  'Serum Electrolytes',
  'CRP and ESR',
  'Blood Culture',
  'PT/INR',
  'Coagulation Profile',
  'Pre-operative Investigations',
];

export const LabTestsPage: React.FC = () => {
  const patients = useClinicalStore((s) => s.patients);
  const doctors = useClinicalStore((s) => s.doctors);
  const currentDoctor = useClinicalStore((s) => s.currentDoctor);
  const selectedPatientId = useClinicalStore((s) => s.selectedPatientId);
  const setSelectedPatientId = useClinicalStore((s) => s.setSelectedPatientId);
  const labOrders = useClinicalStore((s) => s.labOrders);
  const orderLabTest = useClinicalStore((s) => s.orderLabTest);
  const markLabReviewed = useClinicalStore((s) => s.markLabReviewed);
  const cancelLabOrder = useClinicalStore((s) => s.cancelLabOrder);
  const pushToast = useClinicalStore((s) => s.pushToast);

  const [patientSearch, setPatientSearch] = useState('');
  const [testSearch, setTestSearch] = useState('');
  const [statusTab, setStatusTab] = useState('All');
  const [orderOpen, setOrderOpen] = useState(false);
  const [consultOpen, setConsultOpen] = useState(false);
  const [resultTarget, setResultTarget] = useState<LabOrder | null>(null);

  const [investigation, setInvestigation] = useState<LabInvestigationType>('Complete Blood Count (CBC)');
  const [indication, setIndication] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('Routine');
  const [requestedDate, setRequestedDate] = useState(TODAY);
  const [notes, setNotes] = useState('');

  const filteredPatients = patients.filter((p) => {
    const q = patientSearch.toLowerCase();
    return !q || p.name.toLowerCase().includes(q) || p.uhid.toLowerCase().includes(q);
  });

  const activePatient = patients.find((p) => p.id === selectedPatientId) ?? patients[0];
  const patientOrders = labOrders.filter((l) => l.patientId === activePatient?.id);

  const completedCount = patientOrders.filter((l) => l.reportStatus === 'Ready' || l.reportStatus === 'Reviewed').length;
  const inProcessCount = patientOrders.filter((l) => l.reportStatus === 'Pending' || l.reportStatus === 'In Progress').length;
  const abnormalCount = patientOrders.filter((l) => l.results?.some((r) => r.flag !== 'Normal')).length;

  const displayedOrders = patientOrders.filter((l) => {
    if (statusTab === 'Completed' && l.reportStatus !== 'Ready' && l.reportStatus !== 'Reviewed') return false;
    if (statusTab === 'In Process' && l.reportStatus !== 'Pending' && l.reportStatus !== 'In Progress') return false;
    if (statusTab === 'Abnormal' && !l.results?.some((r) => r.flag !== 'Normal')) return false;
    if (testSearch.trim() && !l.investigation.toLowerCase().includes(testSearch.toLowerCase())) return false;
    return true;
  });

  const handleOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePatient || !indication.trim()) {
      pushToast('error', 'Please enter clinical indication.');
      return;
    }
    const res = orderLabTest({
      patientId: activePatient.id,
      orderedById: currentDoctor.id,
      investigation,
      clinicalIndication: indication.trim(),
      priority,
      requestedDate,
      doctorNotes: notes.trim() || undefined,
    });
    if (!res.ok) {
      pushToast('error', res.error || 'Duplicate order.');
      return;
    }
    setIndication('');
    setNotes('');
    setOrderOpen(false);
  };

  return (
    <div className="space-y-4 pb-6">
      <div>
        <h1 className="text-[20px] font-bold text-[#172033]">Lab Tests</h1>
        <p className="text-[12.5px] text-[#64748B]">Order, track and review laboratory investigations for General Medicine &amp; Surgeries</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Patients List */}
        <aside className="lg:col-span-3 glass-card rounded-[22px] p-4 space-y-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={patientSearch}
              onChange={(e) => setPatientSearch(e.target.value)}
              placeholder="Search patient..."
              className="w-full pl-8 pr-3 py-1.5 text-[12.5px] rounded-xl border border-[#E0F2FE] bg-white focus:outline-none focus:border-[#0891B2]"
            />
          </div>
          <p className="text-[12px] font-bold uppercase tracking-wider text-[#64748B] px-1">
            Patient List ({filteredPatients.length})
          </p>
          <div className="space-y-1.5 max-h-[540px] overflow-y-auto pr-0.5">
            {filteredPatients.map((p, idx) => {
              const selected = p.id === activePatient?.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPatientId(p.id)}
                  className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 ${
                    selected
                      ? 'bg-[#DCFCE7]/75 border-[#22C55E] shadow-xs'
                      : 'bg-white/85 border-[#EEF2F6] hover:bg-[#E0F2FE]/50 hover:border-[#BAE6FD]'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                      selected
                        ? 'bg-[#16A34A] text-white'
                        : 'bg-white border border-[#E5E7EB] text-[#475569]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-bold text-[#172033] truncate">{p.name}</p>
                    <p className="text-[11px] text-[#64748B] truncate">{p.uhid} • {p.age}Y/{p.gender[0]}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Lab Workspace */}
        {activePatient && (
          <section className="lg:col-span-9 glass-card rounded-[22px] p-5 space-y-4">
            {/* Patient Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E0F2FE]">
              <div className="flex items-center gap-3">
                <img src={activePatient.avatar} alt={activePatient.name} className="w-12 h-12 rounded-2xl object-cover border border-white shadow-xs" />
                <div>
                  <h2 className="text-[17px] font-bold text-[#172033]">{activePatient.name}</h2>
                  <p className="text-[12px] text-[#64748B]">
                    UHID: {activePatient.uhid} | {activePatient.age} Years, {activePatient.gender}
                  </p>
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-[#E0F2FE] text-[#0369A1] text-[11px] font-semibold">
                    {activePatient.currentDiagnosis}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConsultOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0369A1] text-[12.5px] font-semibold transition-all cursor-pointer"
                >
                  <Stethoscope className="w-4 h-4" /> Start Consultation
                </button>
                <button
                  type="button"
                  onClick={() => setOrderOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#15803D] text-[12.5px] font-semibold transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Request Lab Test
                </button>
              </div>
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#F0F9FF] border border-[#BAE6FD]">
                <p className="text-[11.5px] text-[#64748B]">Total Lab Tests</p>
                <p className="text-[20px] font-bold text-[#172033] mt-0.5">{String(patientOrders.length).padStart(2, '0')}</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#DCFCE7]/70 border border-[#BBF7D0]">
                <p className="text-[11.5px] text-[#15803D]">Completed</p>
                <p className="text-[20px] font-bold text-[#15803D] mt-0.5">{String(completedCount).padStart(2, '0')}</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#E0F2FE]/70 border border-[#BAE6FD]">
                <p className="text-[11.5px] text-[#0369A1]">In Process</p>
                <p className="text-[20px] font-bold text-[#0369A1] mt-0.5">{String(inProcessCount).padStart(2, '0')}</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA]">
                <p className="text-[11.5px] text-[#B91C1C]">Abnormal Results</p>
                <p className="text-[20px] font-bold text-[#B91C1C] mt-0.5">{String(abnormalCount).padStart(2, '0')}</p>
              </div>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {['All', 'Completed', 'In Process', 'Abnormal'].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusTab(tab)}
                    className={`px-3 py-1.5 rounded-xl text-[12px] font-semibold transition-all cursor-pointer ${
                      statusTab === tab
                        ? 'bg-[#E0F2FE] text-[#0891B2] border border-[#7DD3FC]'
                        : 'bg-white border border-[#E5E7EB] text-[#64748B] hover:bg-[#E0F2FE]/40'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <div className="relative w-56">
                <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={testSearch}
                  onChange={(e) => setTestSearch(e.target.value)}
                  placeholder="Search test or profile..."
                  className="w-full pl-8 pr-3 py-1.5 text-[12px] rounded-xl border border-[#E0F2FE] bg-white focus:outline-none focus:border-[#0891B2]"
                />
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12.5px]">
                <thead>
                  <tr className="border-b border-[#E0F2FE] text-[11.5px] font-semibold text-[#64748B]">
                    <th className="py-2.5 pr-3">Order ID</th>
                    <th className="py-2.5 pr-3">Test / Profile</th>
                    <th className="py-2.5 pr-3">Order Date</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 pr-3">Result Flag</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {displayedOrders.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#64748B]">No lab orders for this patient.</td>
                    </tr>
                  ) : (
                    displayedOrders.map((order) => {
                      const doc = doctors.find((d) => d.id === order.orderedById) ?? currentDoctor;
                      const topFlag = order.results?.find((r) => r.flag === 'Critical')?.flag || order.results?.find((r) => r.flag !== 'Normal')?.flag || (order.results ? 'Normal' : 'Pending');
                      return (
                        <tr key={order.id} className="hover:bg-[#E0F2FE]/40 transition-colors">
                          <td className="py-3 pr-3 font-semibold text-[#172033]">{order.orderNumber}</td>
                          <td className="py-3 pr-3">
                            <p className="font-bold text-[#172033]">{order.investigation}</p>
                            <p className="text-[11px] text-[#64748B]">{order.category} • {order.clinicalIndication}</p>
                          </td>
                          <td className="py-3 pr-3 text-[#475569]">{order.requestedDate}</td>
                          <td className="py-3 pr-3"><StatusBadge status={order.reportStatus} /></td>
                          <td className="py-3 pr-3"><StatusBadge status={topFlag} /></td>
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setResultTarget(order)}
                                className="p-1.5 rounded-lg bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0369A1] cursor-pointer"
                                title="View Results"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              {order.reportStatus === 'Ready' && (
                                <button
                                  type="button"
                                  onClick={() => markLabReviewed(order.id)}
                                  className="p-1.5 rounded-lg bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#15803D] cursor-pointer"
                                  title="Mark Reviewed"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => window.print()}
                                className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#E0F2FE] text-[#475569] cursor-pointer"
                                title="Print"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => exportLabReportPDF(order, activePatient, doc)}
                                className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#E0F2FE] text-[#0891B2] cursor-pointer"
                                title="Download PDF"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                              {(order.reportStatus === 'Pending' || order.reportStatus === 'In Progress') && (
                                <button
                                  type="button"
                                  onClick={() => cancelLabOrder(order.id)}
                                  className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#FEE2E2] text-[#B91C1C] cursor-pointer"
                                  title="Cancel Order"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      {/* Order Lab Test Modal */}
      <Modal open={orderOpen} onClose={() => setOrderOpen(false)} title="Request Laboratory Investigation" size="md">
        <form onSubmit={handleOrder} className="space-y-3.5">
          <div>
            <label className="block text-[12px] font-medium text-[#64748B] mb-1">Investigation *</label>
            <select value={investigation} onChange={(e) => setInvestigation(e.target.value as LabInvestigationType)} className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]">
              {INVESTIGATIONS.map((inv) => (
                <option key={inv} value={inv}>{inv}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#64748B] mb-1">Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as PriorityLevel)} className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]">
                <option value="Routine">Routine</option>
                <option value="Urgent">Urgent</option>
                <option value="Emergency">Emergency</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#64748B] mb-1">Requested Date</label>
              <input type="date" value={requestedDate} onChange={(e) => setRequestedDate(e.target.value)} className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]" />
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#64748B] mb-1">Clinical Indication *</label>
            <input type="text" required value={indication} onChange={(e) => setIndication(e.target.value)} className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]" />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#64748B] mb-1">Doctor Notes</label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOrderOpen(false)} className="px-4 py-2 rounded-xl text-[13px] text-[#64748B] cursor-pointer">Cancel</button>
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-semibold bg-[#0891B2] text-white hover:bg-[#0E7490] cursor-pointer">
              <FlaskConical className="w-4 h-4" /> Submit Order
            </button>
          </div>
        </form>
      </Modal>

      {/* Lab Result Parameter Cards Modal */}
      <Modal
        open={!!resultTarget}
        onClose={() => setResultTarget(null)}
        title={`Laboratory Test – ${resultTarget?.investigation}`}
        subtitle={`${activePatient?.name} (${activePatient?.uhid}) • Report Date: ${resultTarget?.reportedAt ?? 'Pending'}`}
        size="lg"
      >
        {resultTarget && (
          <div className="space-y-4">
            {resultTarget.results && resultTarget.results.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {resultTarget.results.map((r, i) => (
                  <div
                    key={i}
                    className={`p-3.5 rounded-2xl border ${
                      r.flag === 'Critical' || r.flag === 'High'
                        ? 'bg-[#FEF2F2] border-[#FECACA]'
                        : r.flag === 'Low'
                          ? 'bg-[#FFFBEB] border-[#FDE68A]'
                          : 'bg-white border-[#E5E7EB]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-[#172033]">{r.parameter}</span>
                      <StatusBadge status={r.flag} />
                    </div>
                    <p className="text-[20px] font-bold text-[#172033] mt-1.5">
                      {r.value} <span className="text-[11.5px] font-normal text-[#64748B]">{r.unit}</span>
                    </p>
                    <p className="text-[11px] text-[#64748B] mt-1">Ref: {r.referenceRange}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[13px] text-[#64748B] py-6 text-center">Results are pending processing.</p>
            )}
          </div>
        )}
      </Modal>

      {activePatient && <ConsultationModal open={consultOpen} onClose={() => setConsultOpen(false)} patientId={activePatient.id} />}
    </div>
  );
};
