import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarCheck, Plus, Stethoscope, CheckCircle2, CalendarClock, XCircle, Eye } from 'lucide-react';
import { useClinicalStore } from '../store/useClinicalStore';
import { TODAY } from '../data/seedData';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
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
  const [newOpen, setNewOpen] = useState(false);
  const [reschedTarget, setReschedTarget] = useState<FollowUp | null>(null);
  const [consultPatientId, setConsultPatientId] = useState<string | null>(null);

  const [patientId, setPatientId] = useState(patients[0]?.id || '');
  const [reason, setReason] = useState<FollowUpCategory>('Diabetes review');
  const [scheduledDate, setScheduledDate] = useState('2026-12-28');
  const [doctorId, setDoctorId] = useState(doctors[0]?.id || '');
  const [notes, setNotes] = useState('');
  const [resDate, setResDate] = useState('2026-12-29');

  const filtered = followUps.filter((f) => statusFilter === 'All' || f.status === statusFilter);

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
        <button type="button" onClick={() => setNewOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0891B2] hover:bg-[#0E7490] text-white text-[12.5px] font-semibold cursor-pointer">
          <Plus className="w-4 h-4" /> Schedule Follow-up
        </button>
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

      <div className="glass-card rounded-[22px] overflow-hidden">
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
