import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  List,
  Plus,
  Search,
  Stethoscope,
  CalendarClock,
  CheckCircle2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useClinicalStore } from '../store/useClinicalStore';
import { TODAY } from '../data/seedData';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { ConsultationModal } from '../components/ConsultationModal';
import type { Appointment, AppointmentStatus, PriorityLevel, VisitType } from '../types/clinical';

export const AppointmentsPage: React.FC = () => {
  const navigate = useNavigate();
  const patients = useClinicalStore((s) => s.patients);
  const doctors = useClinicalStore((s) => s.doctors);
  const appointments = useClinicalStore((s) => s.appointments);
  const addAppointment = useClinicalStore((s) => s.addAppointment);
  const updateAppointmentStatus = useClinicalStore((s) => s.updateAppointmentStatus);
  const rescheduleAppointment = useClinicalStore((s) => s.rescheduleAppointment);
  const setSelectedPatientId = useClinicalStore((s) => s.setSelectedPatientId);
  const pushToast = useClinicalStore((s) => s.pushToast);

  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [selectedSidebarId, setSelectedSidebarId] = useState<string>(patients[0]?.id || '');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  const [newOpen, setNewOpen] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [consultTarget, setConsultTarget] = useState<{ patientId: string; appointmentId: string } | null>(null);

  const [formPatientId, setFormPatientId] = useState(patients[0]?.id || '');
  const [formDoctorId, setFormDoctorId] = useState(doctors[0]?.id || '');
  const [formDept, setFormDept] = useState<'General Medicine' | 'General Surgery'>('General Medicine');
  const [formDate, setFormDate] = useState(TODAY);
  const [formTime, setFormTime] = useState('11:00');
  const [formType, setFormType] = useState<VisitType>('New Consultation');
  const [formPriority, setFormPriority] = useState<PriorityLevel>('Routine');
  const [formReason, setFormReason] = useState('');

  const [resDate, setResDate] = useState(TODAY);
  const [resTime, setResTime] = useState('12:00');

  const filtered = appointments.filter((a) => {
    if (statusFilter !== 'All' && a.status !== statusFilter) return false;
    if (search.trim()) {
      const p = patients.find((pat) => pat.id === a.patientId);
      const q = search.toLowerCase();
      if (!p?.name.toLowerCase().includes(q) && !p?.uhid.toLowerCase().includes(q) && !a.reason.toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  const openPatientEMR = (patientId: string) => {
    setSelectedPatientId(patientId);
    navigate(`/patient-records/${patientId}`);
  };

  const handleCreateAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formReason.trim()) {
      pushToast('error', 'Please enter a reason for visit.');
      return;
    }
    const res = addAppointment({
      patientId: formPatientId,
      doctorId: formDoctorId,
      department: formDept,
      date: formDate,
      time: formTime,
      reason: formReason.trim(),
      visitType: formType,
      priority: formPriority,
    });
    if (!res.ok) {
      pushToast('error', res.error || 'Failed to schedule.');
      return;
    }
    setFormReason('');
    setNewOpen(false);
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold text-[#172033]">Appointments List</h1>
          <p className="text-[12.5px] text-[#64748B]">Click any patient card or details to open their complete EMR</p>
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
          <button
            type="button"
            onClick={() => setNewOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0891B2] text-white text-[12.5px] font-semibold hover:bg-[#0E7490] hover:shadow-md transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" /> New Appointment
          </button>
        </div>
      </div>

      {/* Main Split: Left Patient List + Right Appointments */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Patient List Sidebar */}
        <aside className="lg:col-span-3 glass-card rounded-[22px] p-4 space-y-2.5">
          <h2 className="text-[14px] font-bold text-[#172033] px-1">Patient List</h2>
          <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-0.5">
            {patients.map((p, idx) => {
              const active = p.id === selectedSidebarId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelectedSidebarId(p.id);
                    openPatientEMR(p.id);
                  }}
                  className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 ${
                    active
                      ? 'bg-[#DCFCE7]/75 border-[#86EFAC] shadow-xs'
                      : 'bg-white/80 border-[#EEF2F6] hover:bg-[#E0F2FE]/60 hover:border-[#7DD3FC]'
                  }`}
                >
                  <span className="w-6 h-6 rounded-full bg-white border border-[#E5E7EB] text-[11px] font-bold text-[#475569] flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-[#172033] truncate">{p.name}</p>
                    <p className="text-[11px] text-[#64748B] truncate">{p.currentDiagnosis}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Appointments Area */}
        <section className="lg:col-span-9 glass-card rounded-[22px] p-5 space-y-4">
          {/* Search + Status Filter */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search patient name, UHID, or visit reason..."
                className="w-full pl-10 pr-4 py-2 text-[13px] rounded-xl border border-[#E0F2FE] bg-white/90 focus:outline-none focus:border-[#0891B2]"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 text-[13px] rounded-xl border border-[#E0F2FE] bg-white/90 focus:outline-none focus:border-[#0891B2]"
            >
              <option value="All">All Status</option>
              {(['Scheduled', 'Arrived', 'In Progress', 'Completed', 'Cancelled'] as AppointmentStatus[]).map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>

          {viewMode === 'cards' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
              {filtered.map((apt) => {
                const p = patients.find((pat) => pat.id === apt.patientId);
                if (!p) return null;
                const priorityLabel =
                  apt.priority === 'Emergency' || apt.priority === 'Urgent'
                    ? 'High'
                    : apt.visitType === 'Follow-up'
                      ? 'Low'
                      : 'Medium';
                const priorityColor =
                  priorityLabel === 'High'
                    ? 'bg-[#EF4444] text-white'
                    : priorityLabel === 'Medium'
                      ? 'bg-[#F59E0B] text-white'
                      : 'bg-[#22C55E] text-white';

                return (
                  <div key={apt.id} className="flex flex-col items-center">
                    <span className={`px-3 py-0.5 rounded-full text-[11px] font-semibold mb-1.5 ${priorityColor}`}>
                      {priorityLabel}
                    </span>

                    <div
                      onClick={() => openPatientEMR(p.id)}
                      className="w-full rounded-2xl border border-[#E0F2FE] bg-white/90 p-4 text-center cursor-pointer transition-all hover:bg-[#E0F2FE]/60 hover:border-[#7DD3FC] hover:shadow-[0_8px_24px_rgba(14,165,233,0.12)] hover:-translate-y-0.5 flex flex-col items-center"
                    >
                      <img
                        src={p.avatar}
                        alt={p.name}
                        className="w-14 h-14 rounded-full object-cover border-2 border-white shadow-xs mb-2.5"
                      />
                      <p className="text-[13.5px] font-bold text-[#172033] truncate w-full">{p.name}</p>
                      <p className="text-[11.5px] text-[#64748B] truncate w-full mt-0.5">{apt.reason}</p>
                      <p className="text-[11px] text-[#64748B] mt-2">
                        Age : {p.age}/{p.gender}
                      </p>
                      <p className="text-[11px] text-[#94A3B8]">{p.uhid}</p>

                      <div className="mt-3 flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => openPatientEMR(p.id)}
                          className="px-3 py-1 rounded-full bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#15803D] text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          Patient Details
                        </button>
                        {apt.status !== 'Completed' && apt.status !== 'Cancelled' && (
                          <button
                            type="button"
                            onClick={() => {
                              updateAppointmentStatus(apt.id, 'In Progress');
                              setConsultTarget({ patientId: p.id, appointmentId: apt.id });
                            }}
                            className="px-2.5 py-1 rounded-full bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0369A1] text-[11px] font-semibold transition-colors cursor-pointer"
                          >
                            Consult
                          </button>
                        )}
                      </div>
                    </div>

                    <span className="text-[11.5px] font-medium text-[#0891B2] mt-1.5">
                      {apt.status === 'In Progress' ? 'Ongoing' : `${apt.time} (${apt.status})`}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12.5px]">
                <thead>
                  <tr className="border-b border-[#E0F2FE] text-[11.5px] font-semibold text-[#64748B]">
                    <th className="py-2.5 pr-3">Time</th>
                    <th className="py-2.5 pr-3">Patient &amp; UHID</th>
                    <th className="py-2.5 pr-3">Reason</th>
                    <th className="py-2.5 pr-3">Doctor</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {filtered.map((apt) => {
                    const p = patients.find((pat) => pat.id === apt.patientId);
                    const doc = doctors.find((d) => d.id === apt.doctorId);
                    if (!p) return null;
                    return (
                      <tr key={apt.id} className="hover:bg-[#E0F2FE]/40 transition-colors">
                        <td className="py-2.5 pr-3 font-semibold whitespace-nowrap">{apt.date} {apt.time}</td>
                        <td className="py-2.5 pr-3">
                          <button type="button" onClick={() => openPatientEMR(p.id)} className="text-left hover:text-[#0891B2] cursor-pointer">
                            <p className="font-bold text-[#172033] hover:underline">{p.name}</p>
                            <p className="text-[11px] text-[#64748B]">{p.uhid} • {p.age}Y/{p.gender}</p>
                          </button>
                        </td>
                        <td className="py-2.5 pr-3 text-[#475569]">{apt.reason}</td>
                        <td className="py-2.5 pr-3 text-[#64748B]">{doc?.name}</td>
                        <td className="py-2.5 pr-3"><StatusBadge status={apt.status} /></td>
                        <td className="py-2.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openPatientEMR(p.id)}
                              className="px-2.5 py-1 rounded-lg bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0369A1] text-[11.5px] font-semibold cursor-pointer"
                            >
                              EMR
                            </button>
                            {apt.status !== 'Completed' && apt.status !== 'Cancelled' && (
                              <>
                                <button
                                  type="button"
                                  title="Start Consultation"
                                  onClick={() => {
                                    updateAppointmentStatus(apt.id, 'In Progress');
                                    setConsultTarget({ patientId: p.id, appointmentId: apt.id });
                                  }}
                                  className="p-1.5 rounded-lg bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#15803D] cursor-pointer"
                                >
                                  <Stethoscope className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  title="Mark Arrived"
                                  onClick={() => updateAppointmentStatus(apt.id, 'Arrived')}
                                  className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#E0F2FE] text-[#0369A1] cursor-pointer"
                                >
                                  <UserCheck className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  title="Mark Completed"
                                  onClick={() => updateAppointmentStatus(apt.id, 'Completed')}
                                  className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#DCFCE7] text-[#15803D] cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  title="Reschedule"
                                  onClick={() => {
                                    setRescheduleTarget(apt);
                                    setResDate(apt.date);
                                    setResTime(apt.time);
                                  }}
                                  className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#FEF3C7] text-[#B45309] cursor-pointer"
                                >
                                  <CalendarClock className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  title="Cancel"
                                  onClick={() => setCancelTarget(apt)}
                                  className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#FEE2E2] text-[#B91C1C] cursor-pointer"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                </button>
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

      {/* New Appointment Modal */}
      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="Schedule New OPD Appointment" size="md">
        <form onSubmit={handleCreateAppointment} className="space-y-3.5">
          <div>
            <label className="block text-[12px] font-medium text-[#64748B] mb-1">Patient *</label>
            <select value={formPatientId} onChange={(e) => setFormPatientId(e.target.value)} className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]">
              {patients.map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.uhid})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#64748B] mb-1">Department</label>
              <select value={formDept} onChange={(e) => setFormDept(e.target.value as 'General Medicine' | 'General Surgery')} className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]">
                <option value="General Medicine">General Medicine</option>
                <option value="General Surgery">General Surgery</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#64748B] mb-1">Doctor</label>
              <select value={formDoctorId} onChange={(e) => setFormDoctorId(e.target.value)} className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]">
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#64748B] mb-1">Date *</label>
              <input type="date" required value={formDate} onChange={(e) => setFormDate(e.target.value)} className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]" />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#64748B] mb-1">Time *</label>
              <input type="time" required value={formTime} onChange={(e) => setFormTime(e.target.value)} className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#64748B] mb-1">Visit Type</label>
              <select value={formType} onChange={(e) => setFormType(e.target.value as VisitType)} className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]">
                <option value="New Consultation">New Consultation</option>
                <option value="Follow-up">Follow-up</option>
                <option value="Pre-op Review">Pre-op Review</option>
                <option value="Post-op Review">Post-op Review</option>
                <option value="Emergency">Emergency</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#64748B] mb-1">Priority</label>
              <select value={formPriority} onChange={(e) => setFormPriority(e.target.value as PriorityLevel)} className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]">
                <option value="Routine">Routine</option>
                <option value="Urgent">Urgent</option>
                <option value="Emergency">Emergency</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#64748B] mb-1">Reason for Visit *</label>
            <textarea rows={2} required value={formReason} onChange={(e) => setFormReason(e.target.value)} className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setNewOpen(false)} className="px-4 py-2 rounded-xl text-[13px] text-[#64748B] hover:bg-[#F1F5F9] cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-[13px] font-semibold bg-[#0891B2] text-white hover:bg-[#0E7490] cursor-pointer">Book Appointment</button>
          </div>
        </form>
      </Modal>

      {/* Reschedule Modal */}
      <Modal open={!!rescheduleTarget} onClose={() => setRescheduleTarget(null)} title="Reschedule Appointment" size="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (rescheduleTarget) rescheduleAppointment(rescheduleTarget.id, resDate, resTime);
            setRescheduleTarget(null);
          }}
          className="space-y-3.5"
        >
          <div className="grid grid-cols-2 gap-3">
            <input type="date" required value={resDate} onChange={(e) => setResDate(e.target.value)} className="px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]" />
            <input type="time" required value={resTime} onChange={(e) => setResTime(e.target.value)} className="px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRescheduleTarget(null)} className="px-4 py-2 rounded-xl text-[13px] text-[#64748B] cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-[13px] font-semibold bg-[#0891B2] text-white cursor-pointer">Confirm</button>
          </div>
        </form>
      </Modal>

      {/* Cancel Modal */}
      <Modal open={!!cancelTarget} onClose={() => setCancelTarget(null)} title="Cancel Appointment" size="md">
        <p className="text-[13px] text-[#475569] mb-4">Are you sure you want to cancel this OPD appointment?</p>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setCancelTarget(null)} className="px-4 py-2 rounded-xl text-[13px] text-[#64748B] cursor-pointer">Keep</button>
          <button
            type="button"
            onClick={() => {
              if (cancelTarget) updateAppointmentStatus(cancelTarget.id, 'Cancelled');
              setCancelTarget(null);
            }}
            className="px-4 py-2 rounded-xl text-[13px] font-semibold bg-[#EF4444] text-white cursor-pointer"
          >
            Yes, Cancel
          </button>
        </div>
      </Modal>

      {consultTarget && (
        <ConsultationModal open={!!consultTarget} onClose={() => setConsultTarget(null)} patientId={consultTarget.patientId} appointmentId={consultTarget.appointmentId} />
      )}
    </div>
  );
};
