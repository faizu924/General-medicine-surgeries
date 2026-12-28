import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarCheck, Plus, Stethoscope, CheckCircle2, CalendarClock, XCircle, Eye, LayoutGrid, List, Search, X, FileText } from 'lucide-react';
import { useClinicalStore } from '../store/useClinicalStore';
import { TODAY } from '../data/seedData';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { PatientQueueSidebar } from '../components/ui/PatientQueueSidebar';
import { ConsultationModal } from '../components/ConsultationModal';
import type { FollowUp, FollowUpCategory, FollowUpStatus } from '../types/clinical';

const CATEGORIES: FollowUpCategory[] = [
  'Diabetes review', 'Hypertension review', 'Medication review', 'Investigation review',
  'Post-operative review', 'Wound dressing', 'Suture removal', 'Chronic disease monitoring',
];

export const FollowUpsPage: React.FC = () => {
  const navigate = useNavigate();
  const patients = useClinicalStore((s) => s.patients);
  const doctors = useClinicalStore((s) => s.doctors);
  const followUps = useClinicalStore((s) => s.followUps);
  const scheduleFollowUp = useClinicalStore((s) => s.scheduleFollowUp);
  const rescheduleFollowUp = useClinicalStore((s) => s.rescheduleFollowUp);
  const updateFollowUpStatus = useClinicalStore((s) => s.updateFollowUpStatus);
  const setSelectedPatientId = useClinicalStore((s) => s.setSelectedPatientId);
  const pushToast = useClinicalStore((s) => s.pushToast);

  const [statusFilter, setStatusFilter] = useState<'All' | FollowUpStatus>('All');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [selectedSidebarId, setSelectedSidebarId] = useState<string>(followUps[0]?.patientId || '');
  const [expandedId, setExpandedId] = useState<string | null>(followUps[0]?.id || null);
  const [search, setSearch] = useState('');
  const [newOpen, setNewOpen] = useState(false);
  const [reschedTarget, setReschedTarget] = useState<FollowUp | null>(null);
  const [consultPatientId, setConsultPatientId] = useState<string | null>(null);

  const [patientId, setPatientId] = useState(patients[0]?.id || '');
  const [reason, setReason] = useState<FollowUpCategory>('Diabetes review');
  const [scheduledDate, setScheduledDate] = useState('2026-12-28');
  const [doctorId, setDoctorId] = useState(doctors[0]?.id || '');
  const [notes, setNotes] = useState('');
  const [resDate, setResDate] = useState('2026-12-29');

  const filtered = followUps.filter((f) => {
    if (statusFilter !== 'All' && f.status !== statusFilter) return false;
    if (search.trim()) {
      const p = patients.find((pat) => pat.id === f.patientId);
      const q = search.toLowerCase();
      if (!p?.name.toLowerCase().includes(q) && !p?.uhid.toLowerCase().includes(q) && !f.reason.toLowerCase().includes(q) && !f.diagnosis.toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  const sidebarItems = followUps
    .map((f) => {
      const p = patients.find((pat) => pat.id === f.patientId);
      if (!p) return null;
      return { id: p.id, name: p.name, subtitle: `${f.scheduledDate} • ${f.reason}` };
    })
    .filter((x): x is { id: string; name: string; subtitle: string } => x !== null);

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    const p = patients.find((pat) => pat.id === patientId);
    const res = scheduleFollowUp({ patientId, diagnosis: p?.currentDiagnosis || 'Follow-up', previousVisitDate: TODAY, reason, scheduledDate, assignedDoctorId: doctorId, notes: notes.trim() || undefined });
    if (!res.ok) { pushToast('error', res.error || 'Duplicate'); return; }
    setNotes('');
    setNewOpen(false);
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold text-[#172033]">Medical &amp; Surgical Follow-ups</h1>
          <p className="text-[12.5px] text-[#64748B]">Track chronic disease reviews, wound dressings, suture removals &amp; overdue visits</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#BAE6FD] bg-white/90 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all cursor-pointer ${
                viewMode === 'cards' ? 'bg-[#E0F2FE] text-[#0891B2]' : 'text-[#64748B] hover:text-[#0891B2]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all cursor-pointer ${
                viewMode === 'table' ? 'bg-[#E0F2FE] text-[#0891B2]' : 'text-[#64748B] hover:text-[#0891B2]'
              }`}
            >
              <List className="w-3.5 h-3.5" /> Table
            </button>
          </div>
          <button type="button" onClick={() => setNewOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0891B2] hover:bg-[#0E7490] text-white text-[12.5px] font-semibold cursor-pointer">
            <Plus className="w-4 h-4" /> Schedule Follow-up
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(['All', 'Upcoming', 'Overdue', 'Completed', 'Cancelled'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 rounded-xl text-[12.5px] font-semibold border transition-all cursor-pointer ${
              statusFilter === st ? 'bg-[#E0F2FE] text-[#0891B2] border-[#7DD3FC]' : 'bg-white/90 text-[#64748B] border-[#E0F2FE] hover:bg-[#E0F2FE]/50'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <PatientQueueSidebar
          items={sidebarItems}
          selectedId={selectedSidebarId}
          onSelect={(patId) => {
            setSelectedSidebarId(patId);
            const match = followUps.find((f) => f.patientId === patId);
            if (match) {
              if (statusFilter !== 'All' && match.status !== statusFilter) setStatusFilter('All');
              setSearch('');
              setExpandedId(match.id);
              setViewMode('cards');
            }
          }}
        />

        <section className="lg:col-span-9 glass-card rounded-[22px] p-5 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient name, UHID, diagnosis, or follow-up reason..."
              className="w-full pl-10 pr-4 py-2 text-[13px] rounded-xl border border-[#E0F2FE] bg-white/90 focus:outline-none focus:border-[#0891B2]"
            />
          </div>

          {viewMode === 'cards' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 items-start">
              {filtered.map((fu) => {
                const p = patients.find((pat) => pat.id === fu.patientId);
                const doc = doctors.find((d) => d.id === fu.assignedDoctorId);
                if (!p) return null;
                const isExpanded = expandedId === fu.id;
                const priorityLabel = fu.status === 'Overdue' ? 'High' : fu.status === 'Upcoming' ? 'Medium' : 'Low';
                const priorityBadgeStyle =
                  priorityLabel === 'High'
                    ? 'bg-[#FEE2E2] text-[#DC2626]'
                    : priorityLabel === 'Medium'
                      ? 'bg-[#FEF3C7] text-[#D97706]'
                      : 'bg-[#DCFCE7] text-[#15803D]';

                if (isExpanded) {
                  return (
                    <div
                      key={fu.id}
                      className="sm:col-span-2 rounded-2xl border-2 border-[#0EA5E9] bg-white p-4 shadow-[0_8px_24px_rgba(14,165,233,0.12)] transition-all"
                    >
                      <div className="flex flex-col sm:flex-row gap-4">
                        <div className="sm:w-32 shrink-0 flex flex-col items-center text-center">
                          <img
                            src={p.avatar}
                            alt={p.name}
                            className="w-24 h-24 rounded-2xl object-cover border border-[#E0F2FE] bg-[#E0F2FE]/40 shadow-xs"
                          />
                          <p className="text-[13.5px] font-bold text-[#172033] mt-2.5 leading-tight">{p.name}</p>
                          <span className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-semibold">
                            <CalendarCheck className="w-3 h-3" />
                            {fu.reason}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPatientId(p.id);
                              navigate(`/patient-records/${p.id}`);
                            }}
                            className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#0891B2] hover:underline cursor-pointer"
                          >
                            <FileText className="w-3 h-3" />
                            Patient Details
                          </button>
                        </div>

                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#F1F5F9]">
                              <div className="flex flex-wrap items-center gap-2 min-w-0">
                                <h3 className="text-[15px] font-bold text-[#172033] truncate">{p.name}</h3>
                                <StatusBadge status={fu.status} />
                              </div>
                              <button
                                type="button"
                                aria-label="Collapse details"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExpandedId(null);
                                }}
                                className="w-6 h-6 rounded-full bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#64748B] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <dl className="mt-2.5 space-y-1.5 text-[12px]">
                              <div className="flex items-center justify-between gap-3">
                                <dt className="text-[#64748B]">1. Name</dt>
                                <dd className="font-semibold text-[#172033] text-right truncate">{p.name}</dd>
                              </div>
                              <div className="flex items-center justify-between gap-3">
                                <dt className="text-[#64748B]">2. Scheduled Date</dt>
                                <dd className="font-semibold text-[#172033] text-right">{fu.scheduledDate}</dd>
                              </div>
                              <div className="flex items-center justify-between gap-3">
                                <dt className="text-[#64748B]">3. Diagnosis</dt>
                                <dd className="font-semibold text-[#172033] text-right truncate">{fu.diagnosis}</dd>
                              </div>
                              <div className="flex items-center justify-between gap-3">
                                <dt className="text-[#64748B]">4. Doctor</dt>
                                <dd className="font-semibold text-[#172033] text-right truncate">{doc?.name || 'Attending'}</dd>
                              </div>
                              <div className="flex items-center justify-between gap-3">
                                <dt className="text-[#64748B]">5. Status</dt>
                                <dd className="font-semibold text-[#172033] text-right">{fu.status}</dd>
                              </div>
                            </dl>
                          </div>

                          <div className="mt-3.5 pt-2.5 border-t border-[#F1F5F9] flex flex-wrap sm:flex-nowrap items-center gap-1.5">
                            {(fu.status === 'Upcoming' || fu.status === 'Overdue') && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => updateFollowUpStatus(fu.id, 'Completed')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Complete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateFollowUpStatus(fu.id, 'Cancelled')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#FEE2E2] hover:bg-[#FECACA] text-[#DC2626] text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConsultPatientId(p.id)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ml-auto"
                                >
                                  <Stethoscope className="w-3.5 h-3.5" />
                                  Review
                                </button>
                              </>
                            )}
                            {(fu.status === 'Completed' || fu.status === 'Cancelled') && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedPatientId(p.id);
                                  navigate(`/patient-records/${p.id}`);
                                }}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0891B2] hover:bg-[#0E7490] text-white text-[11.5px] font-semibold transition-colors cursor-pointer ml-auto"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                Open EMR
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={fu.id}
                    onClick={() => {
                      setExpandedId(fu.id);
                      setSelectedSidebarId(p.id);
                    }}
                    className="rounded-2xl border border-[#E0F2FE] bg-white/95 p-4 text-center cursor-pointer transition-all hover:bg-[#E0F2FE]/50 hover:border-[#7DD3FC] hover:shadow-[0_8px_24px_rgba(14,165,233,0.12)] hover:-translate-y-0.5 flex flex-col items-center justify-between"
                  >
                    <span className={`px-3 py-0.5 rounded-full text-[11px] font-semibold mb-2.5 ${priorityBadgeStyle}`}>
                      {priorityLabel}
                    </span>
                    <img
                      src={p.avatar}
                      alt={p.name}
                      className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-xs mb-2"
                    />
                    <p className="text-[13.5px] font-bold text-[#172033] truncate w-full">{p.name}</p>
                    <p className="text-[11.5px] text-[#64748B] truncate w-full mt-0.5">{fu.reason}</p>
                    <p className="text-[11px] text-[#64748B] mt-2">{p.age} Y • {p.gender}</p>
                    <p className="text-[11px] font-semibold text-[#172033] mt-0.5">{p.uhid}</p>
                    <div className="w-full pt-3 mt-3 border-t border-[#F1F5F9] flex justify-center">
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#E0F2FE] text-[#0369A1] text-[11px] font-semibold">
                        <CalendarCheck className="w-3 h-3" />
                        {fu.scheduledDate}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F0F9FF]/70 border-b border-[#E0F2FE] text-[11.5px] font-semibold text-[#64748B]">
                    <th className="py-3 px-4">Patient &amp; UHID</th>
                    <th className="py-3 px-3">Diagnosis</th>
                    <th className="py-3 px-3">Follow-up Reason</th>
                    <th className="py-3 px-3">Scheduled Date</th>
                    <th className="py-3 px-3">Assigned Doctor</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] text-[12.5px]">
              {filtered.map((fu) => {
                const p = patients.find((pat) => pat.id === fu.patientId);
                const doc = doctors.find((d) => d.id === fu.assignedDoctorId);
                if (!p) return null;
                return (
                  <tr key={fu.id} className="hover:bg-[#E0F2FE]/40 transition-colors">
                    <td className="py-3 px-4"><p className="font-bold text-[#172033]">{p.name}</p><p className="text-[11px] text-[#64748B]">{p.uhid}</p></td>
                    <td className="py-3 px-3 text-[#475569]">{fu.diagnosis}</td>
                    <td className="py-3 px-3"><span className="font-semibold text-[#172033]">{fu.reason}</span>{fu.notes && <p className="text-[11px] text-[#64748B]">{fu.notes}</p>}</td>
                    <td className="py-3 px-3 font-semibold text-[#172033]">{fu.scheduledDate}</td>
                    <td className="py-3 px-3 text-[#475569]">{doc?.name}</td>
                    <td className="py-3 px-3"><StatusBadge status={fu.status} /></td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button type="button" onClick={() => { setSelectedPatientId(p.id); navigate(`/patient-records/${p.id}`); }} className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#E0F2FE] text-[#475569] cursor-pointer" title="View EMR"><Eye className="w-3.5 h-3.5" /></button>
                        {(fu.status === 'Upcoming' || fu.status === 'Overdue') && (
                          <>
                            <button type="button" onClick={() => setConsultPatientId(p.id)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0369A1] text-[11.5px] font-semibold cursor-pointer"><Stethoscope className="w-3.5 h-3.5" /> Review</button>
                            <button type="button" onClick={() => updateFollowUpStatus(fu.id, 'Completed')} className="p-1.5 rounded-lg bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#15803D] cursor-pointer" title="Complete"><CheckCircle2 className="w-3.5 h-3.5" /></button>
                            <button type="button" onClick={() => { setReschedTarget(fu); setResDate(fu.scheduledDate); }} className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#FEF3C7] text-[#B45309] cursor-pointer" title="Reschedule"><CalendarClock className="w-3.5 h-3.5" /></button>
                            <button type="button" onClick={() => updateFollowUpStatus(fu.id, 'Cancelled')} className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#FEE2E2] text-[#B91C1C] cursor-pointer" title="Cancel"><XCircle className="w-3.5 h-3.5" /></button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="Schedule Follow-up" size="md">
        <form onSubmit={handleSchedule} className="space-y-3 text-[13px]">
          <select value={patientId} onChange={(e) => setPatientId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB]">
            {patients.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.uhid})</option>)}
          </select>
          <select value={reason} onChange={(e) => setReason(e.target.value as FollowUpCategory)} className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB]">
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input type="date" required value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className="px-3 py-2 rounded-xl border border-[#E5E7EB]" />
            <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} className="px-3 py-2 rounded-xl border border-[#E5E7EB]">
              {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <input type="text" placeholder="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB]" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setNewOpen(false)} className="px-4 py-2 rounded-xl text-[#64748B] cursor-pointer">Cancel</button>
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0891B2] text-white font-semibold cursor-pointer"><CalendarCheck className="w-4 h-4" /> Schedule</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!reschedTarget} onClose={() => setReschedTarget(null)} title="Reschedule Follow-up" size="md">
        <form onSubmit={(e) => { e.preventDefault(); if (reschedTarget) rescheduleFollowUp(reschedTarget.id, resDate); setReschedTarget(null); }} className="space-y-3">
          <input type="date" required value={resDate} onChange={(e) => setResDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-[13px]" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReschedTarget(null)} className="px-4 py-2 rounded-xl text-[13px] text-[#64748B] cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-[13px] bg-[#0891B2] text-white font-semibold cursor-pointer">Confirm</button>
          </div>
        </form>
      </Modal>

      {consultPatientId && <ConsultationModal open={!!consultPatientId} onClose={() => setConsultPatientId(null)} patientId={consultPatientId} />}
    </div>
  );
};
