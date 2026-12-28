import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BedDouble,
  AlertCircle,
  Scissors,
  CheckCircle2,
  Stethoscope,
  Eye,
  FlaskConical,
  ArrowRightLeft,
  FileCheck2,
  LayoutGrid,
  List,
  Search,
  X,
  FileText,
} from 'lucide-react';
import { useClinicalStore } from '../store/useClinicalStore';
import { TODAY } from '../data/seedData';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { PatientQueueSidebar } from '../components/ui/PatientQueueSidebar';
import type { Inpatient } from '../types/clinical';

export const IPDWardRoundsPage: React.FC = () => {
  const navigate = useNavigate();
  const patients = useClinicalStore((s) => s.patients);
  const doctors = useClinicalStore((s) => s.doctors);
  const currentDoctor = useClinicalStore((s) => s.currentDoctor);
  const inpatients = useClinicalStore((s) => s.inpatients);
  const setSelectedPatientId = useClinicalStore((s) => s.setSelectedPatientId);
  const recordWardRound = useClinicalStore((s) => s.recordWardRound);
  const requestBedTransfer = useClinicalStore((s) => s.requestBedTransfer);
  const prepareDischargeSummary = useClinicalStore((s) => s.prepareDischargeSummary);
  const markDischargeReady = useClinicalStore((s) => s.markDischargeReady);

  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [selectedSidebarId, setSelectedSidebarId] = useState<string>(inpatients[0]?.patientId || '');
  const [expandedId, setExpandedId] = useState<string | null>(inpatients[0]?.id || null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  const [roundTarget, setRoundTarget] = useState<Inpatient | null>(null);
  const [transferTarget, setTransferTarget] = useState<Inpatient | null>(null);
  const [dischargeTarget, setDischargeTarget] = useState<Inpatient | null>(null);

  const [complaints, setComplaints] = useState('');
  const [bp, setBp] = useState('124/80');
  const [pulse, setPulse] = useState('80');
  const [temp, setTemp] = useState('98.6');
  const [spo2, setSpo2] = useState('98');
  const [rr, setRr] = useState('18');
  const [exam, setExam] = useState('');
  const [progress, setProgress] = useState('');
  const [intake, setIntake] = useState('1500');
  const [output, setOutput] = useState('1200');
  const [medReview, setMedReview] = useState('');
  const [wound, setWound] = useState('');
  const [invReview, setInvReview] = useState('');
  const [plan, setPlan] = useState('');
  const [nextDate, setNextDate] = useState('2026-12-23');
  const [notes, setNotes] = useState('');

  const [targetWard, setTargetWard] = useState('Medical ICU');
  const [transferReason, setTransferReason] = useState('');

  const [finalDiag, setFinalDiag] = useState('');
  const [course, setCourse] = useState('');
  const [dischMeds, setDischMeds] = useState('');
  const [dischPlan, setDischPlan] = useState('');

  const totalAdmitted = inpatients.length;
  const requiresReview = inpatients.filter((i) => i.status === 'Requires Review' || i.status === 'Admitted').length;
  const postOpCount = inpatients.filter((i) => i.isPostOp).length;
  const dischargeReadyCount = inpatients.filter((i) => i.status === 'Discharge Ready').length;

  const filteredInpatients = inpatients.filter((ip) => {
    if (statusFilter !== 'All' && ip.status !== statusFilter) return false;
    if (search.trim()) {
      const p = patients.find((pat) => pat.id === ip.patientId);
      const q = search.toLowerCase();
      if (
        !p?.name.toLowerCase().includes(q) &&
        !p?.uhid.toLowerCase().includes(q) &&
        !ip.diagnosis.toLowerCase().includes(q) &&
        !ip.bedNumber.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const sidebarItems = inpatients
    .map((ip) => {
      const p = patients.find((pat) => pat.id === ip.patientId);
      if (!p) return null;
      return { id: p.id, name: p.name, subtitle: `${ip.bedNumber} • ${ip.diagnosis}` };
    })
    .filter((x): x is { id: string; name: string; subtitle: string } => x !== null);

  const handleSaveRound = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roundTarget) return;
    recordWardRound(roundTarget.id, {
      date: `${TODAY} ${new Date().toTimeString().slice(0, 5)}`,
      doctorName: currentDoctor.name,
      complaints,
      vitals: { id: `v-${Date.now()}`, recordedAt: `${TODAY} ${new Date().toTimeString().slice(0, 5)}`, bp, pulse: Number(pulse) || 80, temp: Number(temp) || 98.6, spo2: Number(spo2) || 98, rr: Number(rr) || 18 },
      examination: exam,
      clinicalProgress: progress,
      fluidIntakeMl: Number(intake) || 0,
      fluidOutputMl: Number(output) || 0,
      medicationReview: medReview,
      woundAssessment: wound,
      investigationReview: invReview,
      treatmentPlan: plan,
      nextReviewDate: nextDate,
      notes,
    });
    setRoundTarget(null);
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold text-[#172033]">IPD &amp; Ward Rounds</h1>
          <p className="text-[12.5px] text-[#64748B]">Inpatient monitoring, daily ward rounds, bed transfers &amp; discharge readiness</p>
        </div>
        <div className="inline-flex rounded-xl border border-[#BAE6FD] bg-white/90 p-0.5 self-start sm:self-auto">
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
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Admitted', val: totalAdmitted, icon: BedDouble, bg: 'bg-[#E0F2FE] text-[#0891B2]' },
          { label: 'Requiring Review', val: requiresReview, icon: AlertCircle, bg: 'bg-[#FEF3C7] text-[#B45309]' },
          { label: 'Post-Op Inpatients', val: postOpCount, icon: Scissors, bg: 'bg-[#E0F2FE] text-[#0369A1]' },
          { label: 'Discharge Ready', val: dischargeReadyCount, icon: CheckCircle2, bg: 'bg-[#DCFCE7] text-[#15803D]' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="glass-card rounded-2xl p-4 flex items-center gap-3.5">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${card.bg}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[12px] text-[#64748B] font-medium">{card.label}</p>
                <p className="text-[22px] font-bold text-[#172033] leading-none mt-1">{card.val}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <PatientQueueSidebar
          items={sidebarItems}
          selectedId={selectedSidebarId}
          onSelect={(patId) => {
            setSelectedSidebarId(patId);
            const match = inpatients.find((ip) => ip.patientId === patId);
            if (match) {
              if (statusFilter !== 'All' && match.status !== statusFilter) setStatusFilter('All');
              setSearch('');
              setExpandedId(match.id);
              setViewMode('cards');
            }
          }}
        />

        <section className="lg:col-span-9 glass-card rounded-[22px] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search inpatient name, UHID, bed, or diagnosis..."
                className="w-full pl-10 pr-4 py-2 text-[13px] rounded-xl border border-[#E0F2FE] bg-white/90 focus:outline-none focus:border-[#0891B2]"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 text-[13px] rounded-xl border border-[#E0F2FE] bg-white/90 focus:outline-none focus:border-[#0891B2]"
            >
              <option value="All">All Status</option>
              <option value="Admitted">Admitted</option>
              <option value="Requires Review">Requires Review</option>
              <option value="Under Observation">Under Observation</option>
              <option value="Discharge Ready">Discharge Ready</option>
            </select>
          </div>

          {viewMode === 'cards' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 items-start">
              {filteredInpatients.map((ip) => {
                const p = patients.find((pat) => pat.id === ip.patientId);
                const doc = doctors.find((d) => d.id === ip.assignedDoctorId);
                const v = p?.vitalsHistory[0];
                if (!p) return null;
                const isExpanded = expandedId === ip.id;
                const priorityLabel = ip.currentCondition === 'Critical' ? 'High' : ip.status === 'Requires Review' ? 'Medium' : 'Low';
                const priorityBadgeStyle =
                  priorityLabel === 'High'
                    ? 'bg-[#FEE2E2] text-[#DC2626]'
                    : priorityLabel === 'Medium'
                      ? 'bg-[#FEF3C7] text-[#D97706]'
                      : 'bg-[#DCFCE7] text-[#15803D]';

                if (isExpanded) {
                  return (
                    <div
                      key={ip.id}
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
                          <span className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E0F2FE] text-[#0369A1] text-[11px] font-semibold">
                            <BedDouble className="w-3 h-3" />
                            {ip.bedNumber}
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
                                <StatusBadge status={ip.status} />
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
                                <dt className="text-[#64748B]">1. Ward / Bed</dt>
                                <dd className="font-semibold text-[#172033] text-right truncate">{ip.ward} • {ip.bedNumber}</dd>
                              </div>
                              <div className="flex items-center justify-between gap-3">
                                <dt className="text-[#64748B]">2. Admitted</dt>
                                <dd className="font-semibold text-[#172033] text-right">{ip.admissionDate}</dd>
                              </div>
                              <div className="flex items-center justify-between gap-3">
                                <dt className="text-[#64748B]">3. Diagnosis</dt>
                                <dd className="font-semibold text-[#172033] text-right truncate">{ip.diagnosis}</dd>
                              </div>
                              <div className="flex items-center justify-between gap-3">
                                <dt className="text-[#64748B]">4. Vitals</dt>
                                <dd className="font-semibold text-[#172033] text-right">{v ? `BP ${v.bp} • SpO2 ${v.spo2}%` : 'No vitals'}</dd>
                              </div>
                              <div className="flex items-center justify-between gap-3">
                                <dt className="text-[#64748B]">5. Doctor</dt>
                                <dd className="font-semibold text-[#172033] text-right truncate">{doc?.name || 'Attending'}</dd>
                              </div>
                            </dl>
                          </div>

                          <div className="mt-3.5 pt-2.5 border-t border-[#F1F5F9] flex flex-wrap sm:flex-nowrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setRoundTarget(ip)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer"
                            >
                              <Stethoscope className="w-3.5 h-3.5" />
                              Ward Round
                            </button>
                            <button
                              type="button"
                              onClick={() => setTransferTarget(ip)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#B45309] text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer"
                            >
                              <ArrowRightLeft className="w-3.5 h-3.5" />
                              Transfer
                            </button>
                            {ip.status !== 'Discharge Ready' && (
                              <button
                                type="button"
                                onClick={() => markDischargeReady(ip.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ml-auto"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Discharge Ready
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
                    key={ip.id}
                    onClick={() => {
                      setExpandedId(ip.id);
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
                    <p className="text-[11.5px] text-[#64748B] truncate w-full mt-0.5">{ip.diagnosis}</p>
                    <p className="text-[11px] text-[#64748B] mt-2">{p.age} Y • {p.gender}</p>
                    <p className="text-[11px] font-semibold text-[#172033] mt-0.5">{p.uhid}</p>
                    <div className="w-full pt-3 mt-3 border-t border-[#F1F5F9] flex justify-center">
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#E0F2FE] text-[#0369A1] text-[11px] font-semibold">
                        <BedDouble className="w-3 h-3" />
                        {ip.bedNumber}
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
                    <th className="py-3 px-4">Ward / Bed</th>
                    <th className="py-3 px-3">Patient &amp; UHID</th>
                    <th className="py-3 px-3">Diagnosis</th>
                    <th className="py-3 px-3">Latest Vitals</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Last Round</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] text-[12.5px]">
                  {filteredInpatients.map((ip) => {
                const p = patients.find((pat) => pat.id === ip.patientId);
                const doc = doctors.find((d) => d.id === ip.assignedDoctorId);
                const v = p?.vitalsHistory[0];
                if (!p) return null;
                return (
                  <tr key={ip.id} className="hover:bg-[#E0F2FE]/40 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md bg-[#E0F2FE] text-[#0369A1] font-semibold text-[11.5px]">{ip.bedNumber}</span>
                      <p className="text-[11px] text-[#64748B] mt-0.5">{ip.ward}</p>
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-bold text-[#172033]">{p.name}</p>
                      <p className="text-[11px] text-[#64748B]">{p.uhid} • Adm: {ip.admissionDate}</p>
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-semibold text-[#172033]">{ip.diagnosis}</p>
                      <p className="text-[11px] text-[#64748B]">{doc?.name}</p>
                    </td>
                    <td className="py-3 px-3 text-[11.5px] text-[#475569] whitespace-nowrap">
                      {v ? <><p>BP {v.bp} • HR {v.pulse}</p><p>SpO2 {v.spo2}% • T {v.temp}°F</p></> : 'No vitals'}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex flex-col gap-1 items-start">
                        <StatusBadge status={ip.currentCondition} />
                        <StatusBadge status={ip.status} />
                      </div>
                    </td>
                    <td className="py-3 px-3 text-[11.5px] text-[#64748B] whitespace-nowrap">{ip.lastWardRound ?? 'Pending'}</td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap items-center justify-end gap-1">
                        <button type="button" onClick={() => { setSelectedPatientId(p.id); navigate(`/patient-records/${p.id}`); }} className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#E0F2FE] text-[#475569] cursor-pointer" title="View EMR">
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => setRoundTarget(ip)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0369A1] text-[11.5px] font-semibold cursor-pointer">
                          <Stethoscope className="w-3.5 h-3.5" /> Ward Round
                        </button>
                        <button type="button" onClick={() => { setSelectedPatientId(p.id); navigate('/lab-tests'); }} className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#E0F2FE] text-[#0891B2] cursor-pointer" title="Order Test">
                          <FlaskConical className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => setTransferTarget(ip)} className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#FEF3C7] text-[#B45309] cursor-pointer" title="Bed Transfer">
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => { setDischargeTarget(ip); setFinalDiag(ip.diagnosis); }} className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#E0F2FE] text-[#0369A1] cursor-pointer" title="Discharge Summary">
                          <FileCheck2 className="w-3.5 h-3.5" />
                        </button>
                        {ip.status !== 'Discharge Ready' && (
                          <button type="button" onClick={() => markDischargeReady(ip.id)} className="px-2 py-1 rounded-lg bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#15803D] text-[11px] font-semibold cursor-pointer">
                            Discharge Ready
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

      {/* Ward Round Modal */}
      <Modal open={!!roundTarget} onClose={() => setRoundTarget(null)} title="Ward Round Documentation" size="xl">
        <form onSubmit={handleSaveRound} className="space-y-3 text-[13px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input type="text" required placeholder="Current Complaints *" value={complaints} onChange={(e) => setComplaints(e.target.value)} className="px-3 py-2 rounded-xl border border-[#E5E7EB]" />
            <input type="text" required placeholder="Clinical Progress *" value={progress} onChange={(e) => setProgress(e.target.value)} className="px-3 py-2 rounded-xl border border-[#E5E7EB]" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 bg-[#F0F9FF] p-3 rounded-xl border border-[#BAE6FD]">
            <input type="text" placeholder="BP" value={bp} onChange={(e) => setBp(e.target.value)} className="px-2 py-1.5 rounded-lg border border-[#E5E7EB] bg-white" />
            <input type="number" placeholder="Pulse" value={pulse} onChange={(e) => setPulse(e.target.value)} className="px-2 py-1.5 rounded-lg border border-[#E5E7EB] bg-white" />
            <input type="number" step="0.1" placeholder="Temp" value={temp} onChange={(e) => setTemp(e.target.value)} className="px-2 py-1.5 rounded-lg border border-[#E5E7EB] bg-white" />
            <input type="number" placeholder="SpO2" value={spo2} onChange={(e) => setSpo2(e.target.value)} className="px-2 py-1.5 rounded-lg border border-[#E5E7EB] bg-white" />
            <input type="number" placeholder="RR" value={rr} onChange={(e) => setRr(e.target.value)} className="px-2 py-1.5 rounded-lg border border-[#E5E7EB] bg-white" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <input type="number" placeholder="Intake (mL)" value={intake} onChange={(e) => setIntake(e.target.value)} className="px-3 py-2 rounded-xl border border-[#E5E7EB]" />
            <input type="number" placeholder="Output (mL)" value={output} onChange={(e) => setOutput(e.target.value)} className="px-3 py-2 rounded-xl border border-[#E5E7EB]" />
            <input type="text" placeholder="Wound Assessment" value={wound} onChange={(e) => setWound(e.target.value)} className="px-3 py-2 rounded-xl border border-[#E5E7EB]" />
            <input type="date" value={nextDate} onChange={(e) => setNextDate(e.target.value)} className="px-3 py-2 rounded-xl border border-[#E5E7EB]" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <textarea rows={2} placeholder="Physical Examination" value={exam} onChange={(e) => setExam(e.target.value)} className="px-3 py-2 rounded-xl border border-[#E5E7EB]" />
            <textarea rows={2} placeholder="Medication Review" value={medReview} onChange={(e) => setMedReview(e.target.value)} className="px-3 py-2 rounded-xl border border-[#E5E7EB]" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input type="text" placeholder="Investigation Review" value={invReview} onChange={(e) => setInvReview(e.target.value)} className="px-3 py-2 rounded-xl border border-[#E5E7EB]" />
            <input type="text" required placeholder="Treatment Plan *" value={plan} onChange={(e) => setPlan(e.target.value)} className="px-3 py-2 rounded-xl border border-[#E5E7EB]" />
            <input type="text" placeholder="Doctor Notes" value={notes} onChange={(e) => setNotes(e.target.value)} className="px-3 py-2 rounded-xl border border-[#E5E7EB]" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRoundTarget(null)} className="px-4 py-2 rounded-xl text-[#64748B] cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#0891B2] text-white font-semibold cursor-pointer">Save Ward Round</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!transferTarget} onClose={() => setTransferTarget(null)} title="Request Bed Transfer" size="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (transferTarget) requestBedTransfer(transferTarget.id, targetWard, transferReason);
            setTransferReason('');
            setTransferTarget(null);
          }}
          className="space-y-3 text-[13px]"
        >
          <select value={targetWard} onChange={(e) => setTargetWard(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB]">
            <option value="Medical ICU">Medical ICU</option>
            <option value="Surgical ICU">Surgical ICU</option>
            <option value="Surgical Ward A">Surgical Ward A</option>
            <option value="Medical Ward A">Medical Ward A</option>
          </select>
          <textarea rows={2} required placeholder="Reason for transfer *" value={transferReason} onChange={(e) => setTransferReason(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB]" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setTransferTarget(null)} className="px-4 py-2 rounded-xl text-[#64748B] cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#0891B2] text-white font-semibold cursor-pointer">Send Request</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!dischargeTarget} onClose={() => setDischargeTarget(null)} title="Prepare Discharge Summary" size="lg">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (dischargeTarget) prepareDischargeSummary(dischargeTarget.id, { preparedAt: TODAY, finalDiagnosis: finalDiag, courseInHospital: course, dischargeMedications: dischMeds, followUpPlan: dischPlan });
            setDischargeTarget(null);
          }}
          className="space-y-3 text-[13px]"
        >
          <input type="text" required placeholder="Final Diagnosis *" value={finalDiag} onChange={(e) => setFinalDiag(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB]" />
          <textarea rows={2} required placeholder="Course in Hospital *" value={course} onChange={(e) => setCourse(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB]" />
          <textarea rows={2} placeholder="Discharge Medications" value={dischMeds} onChange={(e) => setDischMeds(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB]" />
          <input type="text" placeholder="Follow-up Plan" value={dischPlan} onChange={(e) => setDischPlan(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB]" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDischargeTarget(null)} className="px-4 py-2 rounded-xl text-[#64748B] cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#0891B2] text-white font-semibold cursor-pointer">Save Summary</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
