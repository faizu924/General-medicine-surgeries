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
} from 'lucide-react';
import { useClinicalStore } from '../store/useClinicalStore';
import { TODAY } from '../data/seedData';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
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
      <div>
        <h1 className="text-[20px] font-bold text-[#172033]">IPD &amp; Ward Rounds</h1>
        <p className="text-[12.5px] text-[#64748B]">Inpatient monitoring, daily ward rounds, bed transfers &amp; discharge readiness</p>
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

      <div className="glass-card rounded-[22px] overflow-hidden">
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
              {inpatients.map((ip) => {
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
