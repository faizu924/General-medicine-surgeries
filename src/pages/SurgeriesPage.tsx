import React, { useState } from 'react';
import { Scissors, Plus, ClipboardCheck, Play, FileText, CheckCircle2, HeartPulse, Download, CalendarClock, Eye, LayoutGrid, List, Search, X } from 'lucide-react';
import { useClinicalStore } from '../store/useClinicalStore';
import { TODAY } from '../data/seedData';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { PatientQueueSidebar } from '../components/ui/PatientQueueSidebar';
import { exportSurgicalSummaryPDF } from '../utils/exportUtils';
import type { ASAClass, IntraOpRecord, PostOpRecord, PreOpAssessment, PriorityLevel, Surgery } from '../types/clinical';

type SurgeryTab = 'Scheduled Surgeries' | 'Pre-operative Assessment' | 'Intra-operative Records' | 'Post-operative Care' | 'Completed Surgeries';

export const SurgeriesPage: React.FC = () => {
  const patients = useClinicalStore((s) => s.patients);
  const doctors = useClinicalStore((s) => s.doctors);
  const surgeries = useClinicalStore((s) => s.surgeries);
  const scheduleSurgery = useClinicalStore((s) => s.scheduleSurgery);
  const rescheduleSurgery = useClinicalStore((s) => s.rescheduleSurgery);
  const savePreOpAssessment = useClinicalStore((s) => s.savePreOpAssessment);
  const startSurgery = useClinicalStore((s) => s.startSurgery);
  const recordIntraOp = useClinicalStore((s) => s.recordIntraOp);
  const completeSurgery = useClinicalStore((s) => s.completeSurgery);
  const savePostOpCare = useClinicalStore((s) => s.savePostOpCare);
  const pushToast = useClinicalStore((s) => s.pushToast);

  const [activeTab, setActiveTab] = useState<SurgeryTab>('Scheduled Surgeries');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [selectedSidebarId, setSelectedSidebarId] = useState<string>(surgeries[0]?.patientId || '');
  const [expandedId, setExpandedId] = useState<string | null>(surgeries[0]?.id || null);
  const [search, setSearch] = useState('');
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [detailTarget, setDetailTarget] = useState<Surgery | null>(null);
  const [preOpTarget, setPreOpTarget] = useState<Surgery | null>(null);
  const [intraOpTarget, setIntraOpTarget] = useState<Surgery | null>(null);
  const [postOpTarget, setPostOpTarget] = useState<Surgery | null>(null);
  const [reschedTarget, setReschedTarget] = useState<Surgery | null>(null);

  const [sPatientId, setSPatientId] = useState(patients[0]?.id || '');
  const [sProcedure, setSProcedure] = useState('');
  const [sDiagnosis, setSDiagnosis] = useState('');
  const [sType, setSType] = useState<Surgery['surgeryType']>('Elective');
  const [sSurgeonId, setSSurgeonId] = useState(doctors[1]?.id || doctors[0]?.id || '');
  const [sAnaesthDoc, setSAnaesthDoc] = useState('Dr. Karthik Reddy');
  const [sAnaesthType, setSAnaesthType] = useState<Surgery['anaesthesiaType']>('General');
  const [sOT, setSOT] = useState<Surgery['operatingTheatre']>('OT-1');
  const [sDate, setSDate] = useState(TODAY);
  const [sTime, setSTime] = useState('14:00');
  const [sDuration, setSDuration] = useState('60');
  const [sPriority, setSPriority] = useState<PriorityLevel>('Routine');
  const [sInstructions, setSInstructions] = useState('');

  const [rDate, setRDate] = useState(TODAY);
  const [rTime, setRTime] = useState('14:00');
  const [rOT, setROT] = useState<Surgery['operatingTheatre']>('OT-1');

  const [preOpForm, setPreOpForm] = useState<PreOpAssessment | null>(null);
  const [intraForm, setIntraForm] = useState<IntraOpRecord | null>(null);
  const [postForm, setPostForm] = useState<PostOpRecord | null>(null);

  const TABS: SurgeryTab[] = ['Scheduled Surgeries', 'Pre-operative Assessment', 'Intra-operative Records', 'Post-operative Care', 'Completed Surgeries'];

  const tabSurgeries = surgeries.filter((s) => {
    if (activeTab === 'Scheduled Surgeries' && (s.status === 'Completed' || s.status === 'Cancelled')) return false;
    if (activeTab === 'Pre-operative Assessment' && s.status !== 'Scheduled' && s.status !== 'Pre-op Pending' && s.status !== 'Cleared for Surgery') return false;
    if (activeTab === 'Intra-operative Records' && s.status !== 'Cleared for Surgery' && s.status !== 'In Progress' && !s.intraOp.recorded) return false;
    if (activeTab === 'Post-operative Care' && s.status !== 'Post-op Care' && !s.postOp.recorded) return false;
    if (activeTab === 'Completed Surgeries' && s.status !== 'Completed') return false;
    if (search.trim()) {
      const p = patients.find((pat) => pat.id === s.patientId);
      const q = search.toLowerCase();
      if (!p?.name.toLowerCase().includes(q) && !p?.uhid.toLowerCase().includes(q) && !s.procedureName.toLowerCase().includes(q) && !s.surgeryCode.toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  const sidebarItems = surgeries
    .map((s) => {
      const p = patients.find((pat) => pat.id === s.patientId);
      if (!p) return null;
      return { id: p.id, name: p.name, subtitle: `${s.operatingTheatre} • ${s.procedureName}` };
    })
    .filter((x): x is { id: string; name: string; subtitle: string } => x !== null);

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sProcedure.trim() || !sDiagnosis.trim()) {
      pushToast('error', 'Procedure name and indication are required.');
      return;
    }
    const res = scheduleSurgery({
      patientId: sPatientId,
      procedureName: sProcedure.trim(),
      diagnosis: sDiagnosis.trim(),
      surgeryType: sType,
      surgeonId: sSurgeonId,
      anaesthesiologist: sAnaesthDoc,
      anaesthesiaType: sAnaesthType,
      operatingTheatre: sOT,
      scheduledDate: sDate,
      scheduledTime: sTime,
      estimatedDurationMins: Number(sDuration) || 60,
      priority: sPriority,
      instructions: sInstructions.trim() || undefined,
    });
    if (!res.ok) {
      pushToast('error', res.error || 'Booking conflict.');
      return;
    }
    setSProcedure('');
    setSDiagnosis('');
    setSInstructions('');
    setScheduleOpen(false);
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold text-[#172033]">Surgeries &amp; Operating Theatre</h1>
          <p className="text-[12.5px] text-[#64748B]">OT scheduling, clinician pre-op clearance, intra-op records &amp; post-op care</p>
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
            onClick={() => setScheduleOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0891B2] text-white text-[12.5px] font-semibold hover:bg-[#0E7490] hover:shadow-md transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Schedule Surgery
          </button>
        </div>
      </div>

      <div className="glass-card rounded-2xl p-2 flex items-center gap-1 overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`px-3.5 py-2 rounded-xl text-[12.5px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === tab ? 'bg-[#E0F2FE] text-[#0891B2]' : 'text-[#64748B] hover:bg-[#E0F2FE]/50 hover:text-[#0891B2]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <PatientQueueSidebar
          items={sidebarItems}
          selectedId={selectedSidebarId}
          onSelect={(patId) => {
            setSelectedSidebarId(patId);
            const match = surgeries.find((s) => s.patientId === patId);
            if (match) {
              if (match.status === 'Completed') setActiveTab('Completed Surgeries');
              else setActiveTab('Scheduled Surgeries');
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
              placeholder="Search patient name, UHID, surgery code, or procedure..."
              className="w-full pl-10 pr-4 py-2 text-[13px] rounded-xl border border-[#E0F2FE] bg-white/90 focus:outline-none focus:border-[#0891B2]"
            />
          </div>

          {viewMode === 'cards' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 items-start">
              {tabSurgeries.map((s) => {
                const p = patients.find((pat) => pat.id === s.patientId);
                const surgeon = doctors.find((d) => d.id === s.surgeonId) ?? doctors[0];
                if (!p) return null;
                const isExpanded = expandedId === s.id;
                const priorityLabel = s.priority === 'Emergency' || s.priority === 'Urgent' ? 'High' : s.surgeryType === 'Day Care' ? 'Low' : 'Medium';
                const priorityBadgeStyle =
                  priorityLabel === 'High'
                    ? 'bg-[#FEE2E2] text-[#DC2626]'
                    : priorityLabel === 'Medium'
                      ? 'bg-[#FEF3C7] text-[#D97706]'
                      : 'bg-[#DCFCE7] text-[#15803D]';

                if (isExpanded) {
                  return (
                    <div
                      key={s.id}
                      className="sm:col-span-2 rounded-2xl border-2 border-[#0EA5E9] bg-white p-4 shadow-[0_8px_24px_rgba(14,165,233,0.12)] transition-all"
                    >
                      <div className="flex flex-col sm:flex-row gap-4">
                        <div className="sm:w-36 shrink-0 flex flex-col items-center text-center">
                          <img
                            src={p.avatar}
                            alt={p.name}
                            className="w-28 h-28 rounded-2xl object-cover border border-[#E0F2FE] bg-[#E0F2FE]/40 shadow-xs"
                          />
                          <p className="text-[13.5px] font-bold text-[#172033] mt-2.5 leading-tight">{p.name}</p>
                          <span className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E0F2FE] text-[#0369A1] text-[11px] font-semibold">
                            <Scissors className="w-3 h-3" />
                            {s.operatingTheatre}
                          </span>
                          <button
                            type="button"
                            onClick={() => setDetailTarget(s)}
                            className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#0891B2] hover:underline cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            Surgery Details
                          </button>
                        </div>

                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#F1F5F9]">
                              <div className="flex flex-wrap items-center gap-2 min-w-0">
                                <h3 className="text-[15px] font-bold text-[#172033] truncate">{p.name}</h3>
                                <StatusBadge status={s.status} />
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
                                <dt className="text-[#64748B]">1. Procedure</dt>
                                <dd className="font-semibold text-[#172033] text-right truncate">{s.procedureName}</dd>
                              </div>
                              <div className="flex items-center justify-between gap-3">
                                <dt className="text-[#64748B]">2. Schedule</dt>
                                <dd className="font-semibold text-[#172033] text-right">{s.scheduledDate} • {s.scheduledTime}</dd>
                              </div>
                              <div className="flex items-center justify-between gap-3">
                                <dt className="text-[#64748B]">3. Surgeon</dt>
                                <dd className="font-semibold text-[#172033] text-right truncate">{surgeon.name}</dd>
                              </div>
                              <div className="flex items-center justify-between gap-3">
                                <dt className="text-[#64748B]">4. Anaesthesia</dt>
                                <dd className="font-semibold text-[#172033] text-right">{s.anaesthesiaType}</dd>
                              </div>
                              <div className="flex items-center justify-between gap-3">
                                <dt className="text-[#64748B]">5. Status</dt>
                                <dd className="font-semibold text-[#172033] text-right">{s.status}</dd>
                              </div>
                            </dl>
                          </div>

                          <div className="mt-3.5 pt-2.5 border-t border-[#F1F5F9] flex flex-wrap items-center gap-2">
                            {(s.status === 'Scheduled' || s.status === 'Pre-op Pending' || s.status === 'Cleared for Surgery') && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPreOpTarget(s);
                                  setPreOpForm({ ...s.preOp });
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#B45309] text-[11.5px] font-semibold cursor-pointer"
                              >
                                <ClipboardCheck className="w-3.5 h-3.5" /> Pre-Op
                              </button>
                            )}
                            {s.status === 'Cleared for Surgery' && (
                              <button
                                type="button"
                                onClick={() => {
                                  const res = startSurgery(s.id);
                                  if (!res.ok) pushToast('error', res.error || 'Blocked');
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white text-[11.5px] font-semibold cursor-pointer"
                              >
                                <Play className="w-3.5 h-3.5" /> Start
                              </button>
                            )}
                            {(s.status === 'In Progress' || s.status === 'Cleared for Surgery') && (
                              <button
                                type="button"
                                onClick={() => {
                                  setIntraOpTarget(s);
                                  setIntraForm({ ...s.intraOp, procedurePerformed: s.intraOp.procedurePerformed || s.procedureName, surgicalTeam: s.intraOp.surgicalTeam || `${surgeon.name}, ${s.anaesthesiologist}`, startTime: s.intraOp.startTime || s.scheduledTime });
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0369A1] text-[11.5px] font-semibold cursor-pointer"
                              >
                                <FileText className="w-3.5 h-3.5" /> Intra-Op
                              </button>
                            )}
                            {s.status === 'In Progress' && (
                              <button
                                type="button"
                                onClick={() => {
                                  const res = completeSurgery(s.id);
                                  if (!res.ok) pushToast('error', res.error || 'Record intra-op notes first.');
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white text-[11.5px] font-semibold cursor-pointer ml-auto"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                              </button>
                            )}
                            {(s.status === 'Post-op Care' || s.status === 'Completed') && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPostOpTarget(s);
                                  setPostForm({ ...s.postOp });
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#15803D] text-[11.5px] font-semibold cursor-pointer ml-auto"
                              >
                                <HeartPulse className="w-3.5 h-3.5" /> Post-Op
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
                    key={s.id}
                    onClick={() => {
                      setExpandedId(s.id);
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
                    <p className="text-[11.5px] text-[#64748B] truncate w-full mt-0.5">{s.procedureName}</p>
                    <p className="text-[11px] text-[#64748B] mt-2">{p.age} Y • {p.gender}</p>
                    <p className="text-[11px] font-semibold text-[#172033] mt-0.5">{s.surgeryCode}</p>
                    <div className="w-full pt-3 mt-3 border-t border-[#F1F5F9] flex justify-center">
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#E0F2FE] text-[#0369A1] text-[11px] font-semibold">
                        <Scissors className="w-3 h-3" />
                        {s.operatingTheatre} • {s.scheduledTime}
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
                    <th className="py-3 px-4">Surgery ID</th>
                    <th className="py-3 px-3">Patient &amp; UHID</th>
                    <th className="py-3 px-3">Procedure &amp; Diagnosis</th>
                    <th className="py-3 px-3">Team</th>
                    <th className="py-3 px-3">OT &amp; Schedule</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4 text-right">Workflow Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] text-[12.5px]">
              {tabSurgeries.map((s) => {
                const p = patients.find((pat) => pat.id === s.patientId);
                const surgeon = doctors.find((d) => d.id === s.surgeonId) ?? doctors[0];
                return (
                  <tr key={s.id} className="hover:bg-[#E0F2FE]/40 transition-colors">
                    <td className="py-3 px-4 font-semibold text-[#172033] whitespace-nowrap">{s.surgeryCode}</td>
                    <td className="py-3 px-3">
                      <p className="font-bold text-[#172033]">{p?.name}</p>
                      <p className="text-[11px] text-[#64748B]">{p?.uhid}</p>
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-semibold text-[#172033]">{s.procedureName}</p>
                      <p className="text-[11px] text-[#64748B]">{s.diagnosis}</p>
                    </td>
                    <td className="py-3 px-3 text-[12px]">
                      <p className="font-medium text-[#172033]">{surgeon.name}</p>
                      <p className="text-[#64748B]">{s.anaesthesiologist}</p>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md bg-[#E0F2FE] text-[#0369A1] text-[11px] font-semibold">{s.operatingTheatre}</span>
                      <p className="text-[11.5px] text-[#475569] mt-0.5">{s.scheduledDate} • {s.scheduledTime}</p>
                    </td>
                    <td className="py-3 px-3"><StatusBadge status={s.status} /></td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap items-center justify-end gap-1">
                        <button type="button" onClick={() => setDetailTarget(s)} className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#E0F2FE] text-[#475569] cursor-pointer" title="Details">
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {(s.status === 'Scheduled' || s.status === 'Pre-op Pending' || s.status === 'Cleared for Surgery') && (
                          <button
                            type="button"
                            onClick={() => {
                              setPreOpTarget(s);
                              setPreOpForm({ ...s.preOp });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#B45309] text-[11.5px] font-semibold cursor-pointer"
                          >
                            <ClipboardCheck className="w-3.5 h-3.5" /> Pre-Op
                          </button>
                        )}
                        {s.status === 'Cleared for Surgery' && (
                          <button
                            type="button"
                            onClick={() => {
                              const res = startSurgery(s.id);
                              if (!res.ok) pushToast('error', res.error || 'Blocked');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0369A1] text-[11.5px] font-semibold cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5" /> Start
                          </button>
                        )}
                        {(s.status === 'In Progress' || s.status === 'Cleared for Surgery') && (
                          <button
                            type="button"
                            onClick={() => {
                              setIntraOpTarget(s);
                              setIntraForm({ ...s.intraOp, procedurePerformed: s.intraOp.procedurePerformed || s.procedureName, surgicalTeam: s.intraOp.surgicalTeam || `${surgeon.name}, ${s.anaesthesiologist}`, startTime: s.intraOp.startTime || s.scheduledTime });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0891B2] text-[11.5px] font-semibold cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" /> Intra-Op
                          </button>
                        )}
                        {s.status === 'In Progress' && (
                          <button
                            type="button"
                            onClick={() => {
                              const res = completeSurgery(s.id);
                              if (!res.ok) pushToast('error', res.error || 'Record intra-op notes first.');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#15803D] text-[11.5px] font-semibold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                          </button>
                        )}
                        {(s.status === 'Post-op Care' || s.status === 'Completed') && (
                          <button
                            type="button"
                            onClick={() => {
                              setPostOpTarget(s);
                              setPostForm({ ...s.postOp });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#15803D] text-[11.5px] font-semibold cursor-pointer"
                          >
                            <HeartPulse className="w-3.5 h-3.5" /> Post-Op
                          </button>
                        )}
                        {s.status !== 'Completed' && s.status !== 'Cancelled' && (
                          <button
                            type="button"
                            onClick={() => {
                              setReschedTarget(s);
                              setRDate(s.scheduledDate);
                              setRTime(s.scheduledTime);
                              setROT(s.operatingTheatre);
                            }}
                            className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#E0F2FE] text-[#64748B] cursor-pointer"
                          >
                            <CalendarClock className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {p && (
                          <button type="button" onClick={() => exportSurgicalSummaryPDF(s, p, surgeon)} className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#E0F2FE] text-[#0891B2] cursor-pointer" title="Surgical Summary PDF">
                            <Download className="w-3.5 h-3.5" />
                          </button>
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

      {/* Schedule Surgery Modal */}
      <Modal open={scheduleOpen} onClose={() => setScheduleOpen(false)} title="Schedule Surgery" size="lg">
        <form onSubmit={handleSchedule} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select value={sPatientId} onChange={(e) => setSPatientId(e.target.value)} className="px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]">
              {patients.map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.uhid})</option>
              ))}
            </select>
            <input type="text" required placeholder="Procedure Name *" value={sProcedure} onChange={(e) => setSProcedure(e.target.value)} className="px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input type="text" required placeholder="Clinical Indication *" value={sDiagnosis} onChange={(e) => setSDiagnosis(e.target.value)} className="px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]" />
            <select value={sType} onChange={(e) => setSType(e.target.value as Surgery['surgeryType'])} className="px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]">
              <option value="Elective">Elective</option>
              <option value="Emergency">Emergency</option>
              <option value="Day Care">Day Care</option>
            </select>
            <select value={sPriority} onChange={(e) => setSPriority(e.target.value as PriorityLevel)} className="px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]">
              <option value="Routine">Routine</option>
              <option value="Urgent">Urgent</option>
              <option value="Emergency">Emergency</option>
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select value={sSurgeonId} onChange={(e) => setSSurgeonId(e.target.value)} className="px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]">
              {doctors.filter((d) => d.department === 'General Surgery').map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <input type="text" value={sAnaesthDoc} onChange={(e) => setSAnaesthDoc(e.target.value)} className="px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]" />
            <select value={sAnaesthType} onChange={(e) => setSAnaesthType(e.target.value as Surgery['anaesthesiaType'])} className="px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]">
              <option value="General">General</option>
              <option value="Spinal">Spinal</option>
              <option value="Regional">Regional</option>
              <option value="Local">Local</option>
              <option value="MAC">MAC</option>
            </select>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <select value={sOT} onChange={(e) => setSOT(e.target.value as Surgery['operatingTheatre'])} className="px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]">
              <option value="OT-1">OT-1</option>
              <option value="OT-2">OT-2</option>
              <option value="OT-3">OT-3</option>
              <option value="Minor OT">Minor OT</option>
            </select>
            <input type="date" value={sDate} onChange={(e) => setSDate(e.target.value)} className="px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]" />
            <input type="time" value={sTime} onChange={(e) => setSTime(e.target.value)} className="px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]" />
            <input type="number" value={sDuration} onChange={(e) => setSDuration(e.target.value)} className="px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]" />
          </div>
          <textarea rows={2} placeholder="Additional instructions..." value={sInstructions} onChange={(e) => setSInstructions(e.target.value)} className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setScheduleOpen(false)} className="px-4 py-2 rounded-xl text-[13px] text-[#64748B] cursor-pointer">Cancel</button>
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-semibold bg-[#0891B2] text-white cursor-pointer">
              <Scissors className="w-4 h-4" /> Confirm Booking
            </button>
          </div>
        </form>
      </Modal>

      {/* Pre-Op Modal */}
      <Modal open={!!preOpTarget && !!preOpForm} onClose={() => setPreOpTarget(null)} title={`Pre-operative Assessment – ${preOpTarget?.surgeryCode}`} size="lg">
        {preOpTarget && preOpForm && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              savePreOpAssessment(preOpTarget.id, preOpForm);
              setPreOpTarget(null);
            }}
            className="space-y-3.5 text-[13px]"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-[#F0F9FF] p-3.5 rounded-xl border border-[#BAE6FD]">
              {[
                ['medicalHistoryReviewed', 'Medical history reviewed'],
                ['allergyVerified', 'Allergies verified'],
                ['investigationsReviewed', 'Pre-op labs & imaging reviewed'],
                ['consentVerified', 'Informed consent signed'],
                ['siteVerified', 'Surgical site verified'],
                ['safetyChecklistCompleted', 'WHO Surgical Safety Checklist completed'],
                ['preOpClearance', 'Clinician Pre-operative Clearance Approved'],
              ].map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={Boolean(preOpForm[key as keyof PreOpAssessment])} onChange={(e) => setPreOpForm({ ...preOpForm, [key]: e.target.checked })} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-3">
              <select value={preOpForm.asaClass} onChange={(e) => setPreOpForm({ ...preOpForm, asaClass: e.target.value as ASAClass })} className="px-3 py-2 rounded-xl border border-[#E5E7EB]">
                {(['ASA I', 'ASA II', 'ASA III', 'ASA IV', 'ASA V'] as ASAClass[]).map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
              <select value={preOpForm.fastingStatus} onChange={(e) => setPreOpForm({ ...preOpForm, fastingStatus: e.target.value as PreOpAssessment['fastingStatus'] })} className="px-3 py-2 rounded-xl border border-[#E5E7EB]">
                <option value="NPO > 8 hrs">NPO &gt; 8 hrs</option>
                <option value="NPO 6 hrs">NPO 6 hrs</option>
                <option value="Not Fasted">Not Fasted</option>
              </select>
              <select value={preOpForm.bloodAvailability} onChange={(e) => setPreOpForm({ ...preOpForm, bloodAvailability: e.target.value as PreOpAssessment['bloodAvailability'] })} className="px-3 py-2 rounded-xl border border-[#E5E7EB]">
                <option value="Not Required">Not Required</option>
                <option value="Cross-matched & Ready">Cross-matched &amp; Ready</option>
                <option value="Pending">Pending</option>
              </select>
            </div>
            <textarea rows={2} placeholder="Anaesthesia assessment..." value={preOpForm.anaesthesiaAssessment} onChange={(e) => setPreOpForm({ ...preOpForm, anaesthesiaAssessment: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB]" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPreOpTarget(null)} className="px-4 py-2 rounded-xl text-[#64748B] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#0891B2] text-white font-semibold cursor-pointer">Save Assessment</button>
            </div>
          </form>
        )}
      </Modal>

      {/* Intra-Op Modal */}
      <Modal open={!!intraOpTarget && !!intraForm} onClose={() => setIntraOpTarget(null)} title={`Intra-operative Record – ${intraOpTarget?.surgeryCode}`} size="lg">
        {intraOpTarget && intraForm && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              recordIntraOp(intraOpTarget.id, intraForm);
              setIntraOpTarget(null);
            }}
            className="space-y-3 text-[13px]"
          >
            <div className="grid grid-cols-2 gap-3">
              <input type="text" required placeholder="Procedure Performed *" value={intraForm.procedurePerformed} onChange={(e) => setIntraForm({ ...intraForm, procedurePerformed: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E5E7EB]" />
              <input type="text" placeholder="Surgical Team" value={intraForm.surgicalTeam} onChange={(e) => setIntraForm({ ...intraForm, surgicalTeam: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E5E7EB]" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <input type="time" value={intraForm.startTime} onChange={(e) => setIntraForm({ ...intraForm, startTime: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E5E7EB]" />
              <input type="time" value={intraForm.endTime} onChange={(e) => setIntraForm({ ...intraForm, endTime: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E5E7EB]" />
              <input type="number" placeholder="Blood Loss (mL)" value={intraForm.estimatedBloodLossMl} onChange={(e) => setIntraForm({ ...intraForm, estimatedBloodLossMl: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-[#E5E7EB]" />
            </div>
            <textarea rows={2} required placeholder="Operative Findings *" value={intraForm.operativeFindings} onChange={(e) => setIntraForm({ ...intraForm, operativeFindings: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB]" />
            <textarea rows={2} placeholder="Operative Notes" value={intraForm.operativeNotes} onChange={(e) => setIntraForm({ ...intraForm, operativeNotes: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB]" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setIntraOpTarget(null)} className="px-4 py-2 rounded-xl text-[#64748B] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#0891B2] text-white font-semibold cursor-pointer">Save Operative Record</button>
            </div>
          </form>
        )}
      </Modal>

      {/* Post-Op Modal */}
      <Modal open={!!postOpTarget && !!postForm} onClose={() => setPostOpTarget(null)} title={`Post-operative Care – ${postOpTarget?.surgeryCode}`} size="lg">
        {postOpTarget && postForm && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              savePostOpCare(postOpTarget.id, postForm);
              setPostOpTarget(null);
            }}
            className="space-y-3 text-[13px]"
          >
            <div className="grid grid-cols-3 gap-3">
              <select value={postForm.recoveryStatus} onChange={(e) => setPostForm({ ...postForm, recoveryStatus: e.target.value as PostOpRecord['recoveryStatus'] })} className="px-3 py-2 rounded-xl border border-[#E5E7EB]">
                <option value="Stable">Stable</option>
                <option value="Under Observation">Under Observation</option>
                <option value="Requires Review">Requires Review</option>
                <option value="Transferred to Ward">Transferred to Ward (Mark Completed)</option>
              </select>
              <input type="text" placeholder="Vitals" value={postForm.vitals} onChange={(e) => setPostForm({ ...postForm, vitals: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E5E7EB]" />
              <input type="number" min={0} max={10} placeholder="Pain (0-10)" value={postForm.painScore} onChange={(e) => setPostForm({ ...postForm, painScore: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-[#E5E7EB]" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="text" placeholder="Wound Condition" value={postForm.woundCondition} onChange={(e) => setPostForm({ ...postForm, woundCondition: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E5E7EB]" />
              <input type="text" placeholder="Follow-up Plan" value={postForm.followUpPlan} onChange={(e) => setPostForm({ ...postForm, followUpPlan: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E5E7EB]" />
            </div>
            <textarea rows={2} placeholder="Recovery instructions..." value={postForm.recoveryInstructions} onChange={(e) => setPostForm({ ...postForm, recoveryInstructions: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB]" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPostOpTarget(null)} className="px-4 py-2 rounded-xl text-[#64748B] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#0891B2] text-white font-semibold cursor-pointer">Save Post-Op Care</button>
            </div>
          </form>
        )}
      </Modal>

      {/* Reschedule Modal */}
      <Modal open={!!reschedTarget} onClose={() => setReschedTarget(null)} title="Reschedule Surgery" size="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!reschedTarget) return;
            const res = rescheduleSurgery(reschedTarget.id, rDate, rTime, rOT);
            if (!res.ok) {
              pushToast('error', res.error || 'Conflict');
              return;
            }
            setReschedTarget(null);
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-3 gap-2.5">
            <input type="date" value={rDate} onChange={(e) => setRDate(e.target.value)} className="px-2.5 py-2 rounded-xl border border-[#E5E7EB] text-[13px]" />
            <input type="time" value={rTime} onChange={(e) => setRTime(e.target.value)} className="px-2.5 py-2 rounded-xl border border-[#E5E7EB] text-[13px]" />
            <select value={rOT} onChange={(e) => setROT(e.target.value as Surgery['operatingTheatre'])} className="px-2.5 py-2 rounded-xl border border-[#E5E7EB] text-[13px]">
              <option value="OT-1">OT-1</option>
              <option value="OT-2">OT-2</option>
              <option value="OT-3">OT-3</option>
              <option value="Minor OT">Minor OT</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReschedTarget(null)} className="px-4 py-2 rounded-xl text-[13px] text-[#64748B] cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-[13px] bg-[#0891B2] text-white font-semibold cursor-pointer">Confirm</button>
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal open={!!detailTarget} onClose={() => setDetailTarget(null)} title={detailTarget ? `${detailTarget.procedureName} (${detailTarget.surgeryCode})` : ''} size="lg">
        {detailTarget && (
          <div className="space-y-3 text-[13px]">
            <p><strong>Diagnosis:</strong> {detailTarget.diagnosis}</p>
            <p><strong>OT &amp; Time:</strong> {detailTarget.operatingTheatre} • {detailTarget.scheduledDate} {detailTarget.scheduledTime}</p>
            <p><strong>Pre-Op Clearance:</strong> {detailTarget.preOp.preOpClearance ? 'Cleared' : 'Pending'} ({detailTarget.preOp.asaClass})</p>
            {detailTarget.intraOp.recorded && <p><strong>Operative Findings:</strong> {detailTarget.intraOp.operativeFindings}</p>}
            {detailTarget.postOp.recorded && <p><strong>Post-Op Status:</strong> {detailTarget.postOp.recoveryStatus} | {detailTarget.postOp.woundCondition}</p>}
          </div>
        )}
      </Modal>
    </div>
  );
};
