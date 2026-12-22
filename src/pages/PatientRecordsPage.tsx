import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  Download,
  Send,
  Plus,
  AlertTriangle,
  FlaskConical,
  Pill,
  CalendarCheck,
  CheckCircle2,
  Printer,
} from 'lucide-react';
import { useClinicalStore } from '../store/useClinicalStore';
import { TODAY } from '../data/seedData';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { ConsultationModal } from '../components/ConsultationModal';
import { exportLabReportPDF, exportPrescriptionPDF, exportReportPDF } from '../utils/exportUtils';
import type { LabOrder } from '../types/clinical';

export const PatientRecordsPage: React.FC = () => {
  const { patientId: routePatientId } = useParams<{ patientId?: string }>();
  const navigate = useNavigate();

  const patients = useClinicalStore((s) => s.patients);
  const doctors = useClinicalStore((s) => s.doctors);
  const currentDoctor = useClinicalStore((s) => s.currentDoctor);
  const selectedPatientId = useClinicalStore((s) => s.selectedPatientId);
  const setSelectedPatientId = useClinicalStore((s) => s.setSelectedPatientId);
  const appointments = useClinicalStore((s) => s.appointments);
  const labOrders = useClinicalStore((s) => s.labOrders);
  const imagingOrders = useClinicalStore((s) => s.imagingOrders);
  const prescriptions = useClinicalStore((s) => s.prescriptions);
  const followUps = useClinicalStore((s) => s.followUps);
  const alerts = useClinicalStore((s) => s.alerts);
  const addAlert = useClinicalStore((s) => s.addAlert);
  const addVitals = useClinicalStore((s) => s.addVitals);
  const acknowledgeAlert = useClinicalStore((s) => s.acknowledgeAlert);
  const escalateAlert = useClinicalStore((s) => s.escalateAlert);
  const sendNurseMessage = useClinicalStore((s) => s.sendNurseMessage);

  useEffect(() => {
    if (routePatientId && patients.some((p) => p.id === routePatientId)) {
      setSelectedPatientId(routePatientId);
    }
  }, [routePatientId, patients, setSelectedPatientId]);

  const patient = patients.find((p) => p.id === (routePatientId || selectedPatientId)) ?? patients[0];
  const latestVitals = patient?.vitalsHistory[0];
  const patientLabs = labOrders.filter((l) => l.patientId === patient?.id);
  const patientImaging = imagingOrders.filter((i) => i.patientId === patient?.id);
  const patientAlerts = alerts.filter((a) => a.patientId === patient?.id && !a.acknowledged);
  const patientFollowUp = followUps.find((f) => f.patientId === patient?.id && f.status === 'Upcoming');
  const patientApt = appointments.find((a) => a.patientId === patient?.id && a.status !== 'Cancelled');
  const patientRx = prescriptions.find((r) => r.patientId === patient?.id);

  // Modals matching the 4 EMR box modals
  const [consultOpen, setConsultOpen] = useState(false);
  const [vitalsModalOpen, setVitalsModalOpen] = useState(false);
  const [labModalTarget, setLabModalTarget] = useState<LabOrder | null>(null);
  const [labParamSearch, setLabParamSearch] = useState('');
  const [labParamFilter, setLabParamFilter] = useState<'All' | 'Abnormal' | 'Normal'>('All');
  const [rxModalOpen, setRxModalOpen] = useState(false);
  const [rxViewMode, setRxViewMode] = useState<'Previous' | 'Present'>('Present');
  const [vitalsViewMode, setVitalsViewMode] = useState<'Previous' | 'Present' | 'Compare'>('Present');
  const [visitSummaryOpen, setVisitSummaryOpen] = useState(false);
  const [higherAlertsOpen, setHigherAlertsOpen] = useState(false);
  const [alertFilter, setAlertFilter] = useState<'All' | 'Critical' | 'Warning'>('All');
  const [alertModalOpen, setAlertModalOpen] = useState(false);

  const [msgText, setMsgText] = useState('');
  const [newAlertTitle, setNewAlertTitle] = useState('');
  const [newAlertDesc, setNewAlertDesc] = useState('');
  const [vBp, setVBp] = useState('120/80');
  const [vPulse, setVPulse] = useState('78');
  const [vTemp, setVTemp] = useState('98.6');
  const [vSpo2, setVSpo2] = useState('98');
  const [vRr, setVRr] = useState('16');

  if (!patient) return null;

  const bmi = (patient.weightKg / Math.pow(patient.heightCm / 100, 2)).toFixed(1);

  const handleDownloadEMR = () => {
    exportReportPDF(
      `EMR Summary - ${patient.name}`,
      `UHID: ${patient.uhid} | ${patient.age}Y/${patient.gender} | Blood: ${patient.bloodGroup}`,
      ['Section', 'Clinical Details'],
      [
        ['Current Diagnosis', patient.currentDiagnosis],
        ['Allergies', patient.allergies.join(', ')],
        ['Latest Vitals', latestVitals ? `BP ${latestVitals.bp}, HR ${latestVitals.pulse}, SpO2 ${latestVitals.spo2}%, Temp ${latestVitals.temp}°F` : 'None'],
        ['Medications', patient.currentMedications.map((m) => `${m.name} ${m.strength} (${m.frequency})`).join('; ') || 'None'],
        ['Lab Investigations', patientLabs.map((l) => `${l.investigation} (${l.reportStatus})`).join('; ') || 'None'],
      ]
    );
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/appointments')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/90 border border-[#E0F2FE] text-[13px] font-medium text-[#475569] hover:bg-[#E0F2FE] hover:text-[#0891B2] transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Appointments
          </button>
          <select
            value={patient.id}
            onChange={(e) => {
              setSelectedPatientId(e.target.value);
              navigate(`/patient-records/${e.target.value}`);
            }}
            className="px-3 py-1.5 rounded-xl border border-[#E0F2FE] bg-white/90 text-[13px] font-medium text-[#172033] focus:outline-none focus:border-[#0891B2]"
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.uhid})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setVisitSummaryOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/90 border border-[#BAE6FD] text-[12.5px] font-semibold text-[#0369A1] hover:bg-[#E0F2FE] transition-all cursor-pointer"
          >
            <Eye className="w-4 h-4" /> Preview EMR Report
          </button>
          <button
            type="button"
            onClick={handleDownloadEMR}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0891B2] text-white text-[12.5px] font-semibold hover:bg-[#0E7490] hover:shadow-md transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" /> Download PDF
          </button>
        </div>
      </div>

      {/* Patient Banner Card */}
      <section className="glass-card rounded-[22px] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src={patient.avatar}
            alt={patient.name}
            className="w-16 h-16 rounded-2xl object-cover border-2 border-white shadow-sm shrink-0"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[20px] font-bold text-[#172033]">{patient.name}</h1>
              <StatusBadge status={patient.status} />
            </div>
            <p className="text-[12.5px] text-[#64748B] mt-1">
              {patient.age} yrs – {patient.dob} &nbsp;•&nbsp; UHID <strong>{patient.uhid}</strong> &nbsp;•&nbsp; Blood group{' '}
              <strong>{patient.bloodGroup}</strong> &nbsp;•&nbsp; {patient.mobile}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-center px-4 py-1.5 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD]">
            <p className="text-[16px] font-bold text-[#0891B2]">{bmi}</p>
            <p className="text-[10.5px] font-semibold text-[#64748B]">BMI</p>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-[#E0F2FE] border border-[#BAE6FD] text-[#0369A1] text-[12.5px] font-semibold">
            {patient.currentDiagnosis}
          </div>
        </div>
      </section>

      {/* 3-Column EMR Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column (3 cols): Vitals, Laboratory, Prescription */}
        <div className="lg:col-span-3 space-y-4">
          {/* VITALS - TODAY */}
          <div
            onClick={() => setVitalsModalOpen(true)}
            className="glass-card glass-card-hover rounded-[20px] p-4 space-y-3 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[12px] font-bold uppercase tracking-wider text-[#64748B]">Vitals – Today</h2>
              <span className="text-[12px] font-semibold text-[#0891B2]">Edit / Trends &rsaquo;</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB]">
                <p className="text-[11px] text-[#64748B]">Blood pressure</p>
                <p className="text-[16px] font-bold text-[#172033]">{latestVitals?.bp ?? '--'}</p>
                <p className="text-[10px] text-[#94A3B8]">mmHg</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB]">
                <p className="text-[11px] text-[#64748B]">Pulse / HR</p>
                <p className="text-[16px] font-bold text-[#172033]">
                  {latestVitals?.pulse ?? '--'} <span className="text-[11px] font-normal text-[#64748B]">bpm</span>
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB]">
                <p className="text-[11px] text-[#64748B]">Weight</p>
                <p className="text-[15px] font-bold text-[#172033]">{patient.weightKg} kg</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB]">
                <p className="text-[11px] text-[#64748B]">Temperature</p>
                <p className="text-[15px] font-bold text-[#172033]">{latestVitals?.temp ?? '--'} °F</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB]">
                <p className="text-[11px] text-[#64748B]">BMI</p>
                <p className="text-[15px] font-bold text-[#172033]">{bmi}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB]">
                <p className="text-[11px] text-[#64748B]">SpO2</p>
                <p className="text-[15px] font-bold text-[#172033]">{latestVitals?.spo2 ?? '--'}%</p>
              </div>
            </div>
          </div>

          {/* LABORATORY */}
          <div
            onClick={() => {
              if (patientLabs[0]) setLabModalTarget(patientLabs[0]);
            }}
            className="glass-card glass-card-hover rounded-[20px] p-4 space-y-2.5 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[12px] font-bold uppercase tracking-wider text-[#64748B]">Laboratory</h2>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate('/lab-tests');
                }}
                className="text-[12px] font-semibold text-[#0891B2] hover:underline cursor-pointer"
              >
                Manage &rsaquo;
              </button>
            </div>
            {patientLabs.length === 0 ? (
              <p className="text-[12px] text-[#64748B] py-2">No lab orders for this patient.</p>
            ) : (
              <div className="space-y-2">
                {patientLabs.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setLabModalTarget(l);
                    }}
                    className="w-full text-left p-2.5 rounded-xl bg-white/90 border border-[#E0F2FE] hover:bg-[#E0F2FE]/60 hover:border-[#7DD3FC] transition-all cursor-pointer flex items-start gap-2.5"
                  >
                    <FlaskConical className="w-4 h-4 text-[#0891B2] shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-bold text-[#172033] truncate">{l.investigation}</p>
                      <p className="text-[11px] text-[#64748B] truncate">{l.clinicalIndication}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* PRESCRIPTION */}
          <div
            onClick={() => setRxModalOpen(true)}
            className="glass-card glass-card-hover rounded-[20px] p-4 space-y-2.5 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[12px] font-bold uppercase tracking-wider text-[#64748B]">Prescription</h2>
              <span className="text-[12px] font-semibold text-[#0891B2]">Edit / Rx &rsaquo;</span>
            </div>
            {patient.currentMedications.length === 0 ? (
              <p className="text-[12px] text-[#64748B]">No active prescriptions.</p>
            ) : (
              <div className="space-y-2">
                {patient.currentMedications.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setRxModalOpen(true)}
                    className="w-full text-left p-2.5 rounded-xl bg-white/90 border border-[#E0F2FE] hover:bg-[#E0F2FE]/60 transition-all cursor-pointer flex items-start gap-2.5"
                  >
                    <Pill className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-bold text-[#172033]">
                        {m.name} {m.strength}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        {m.frequency} • {m.instructions}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Center Column (6 cols): Today Consultation Form, Timeline, Next Appointment & Nurse Messenger */}
        <div className="lg:col-span-6 space-y-4">
          {/* TODAY CONSULTATION FORM */}
          <div className="glass-card rounded-[20px] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[12.5px] font-bold uppercase tracking-wider text-[#64748B]">
                Today Consultation Form
              </h2>
              <button
                type="button"
                onClick={() => setConsultOpen(true)}
                className="px-4 py-1.5 rounded-xl bg-[#0891B2] text-white text-[12.5px] font-semibold hover:bg-[#0E7490] hover:shadow-md transition-all cursor-pointer"
              >
                Today&apos;s Consultation
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12px]">
              <div>
                <p className="text-[#64748B]">Patient</p>
                <p className="font-bold text-[#172033] mt-0.5">{patient.name}</p>
                <p className="text-[10.5px] text-[#64748B]">{patient.uhid}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Doctor</p>
                <p className="font-bold text-[#172033] mt-0.5">{currentDoctor.name}</p>
                <p className="text-[10.5px] text-[#64748B]">{currentDoctor.department}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Appointment</p>
                <p className="font-bold text-[#172033] mt-0.5">{patientApt?.time ?? '10:00 AM'}</p>
                <p className="text-[10.5px] text-[#64748B]">{patientApt?.date ?? TODAY}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Consultation Type</p>
                <p className="font-bold text-[#172033] mt-0.5 truncate">{patientApt?.reason ?? patient.currentDiagnosis}</p>
                <p className="text-[10.5px] text-[#64748B]">{patientApt?.visitType ?? 'OPD Consultation'}</p>
              </div>
            </div>
          </div>

          {/* CONSULTATION TIMELINE */}
          <div className="glass-card rounded-[20px] p-5 space-y-4">
            <div>
              <h2 className="text-[12.5px] font-bold uppercase tracking-wider text-[#64748B]">Consultation Timeline</h2>
              <p className="text-[12px] text-[#64748B]">Patient clinical visiting &amp; treatment history</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
              {[
                { title: 'Initial Consult', sub: 'Intake & vitals', status: 'Completed', date: '18 Nov 2026', color: 'bg-[#10B981]' },
                { title: 'Follow-up', sub: 'Progress check', status: 'Completed', date: '02 Dec 2026', color: 'bg-[#0891B2]' },
                { title: 'Lab Test', sub: `${patientLabs.length} ordered`, status: 'Processed', date: '15 Dec 2026', color: 'bg-[#0284C7]' },
                { title: 'Report Review', sub: 'Results checked', status: 'Reviewed', date: '21 Dec 2026', color: 'bg-[#14B8A6]' },
                { title: 'Treatment Plan', sub: 'Rx / Surgery', status: 'Active', date: TODAY, color: 'bg-[#38BDF8]' },
                { title: 'Next Visit', sub: 'Follow-up', status: 'Upcoming', date: patientFollowUp?.scheduledDate ?? '28 Dec 2026', color: 'bg-[#22C55E]' },
              ].map((step) => (
                <div key={step.title} className="flex flex-col items-center">
                  <div className="w-full p-2.5 rounded-xl bg-white/90 border border-[#E0F2FE] text-center space-y-1">
                    <p className="text-[10px] text-[#64748B]">{step.date}</p>
                    <p className="text-[11.5px] font-bold text-[#172033] leading-tight">{step.title}</p>
                    <p className="text-[10px] text-[#64748B] truncate">{step.sub}</p>
                    <StatusBadge status={step.status} className="text-[9.5px] px-2 py-0" />
                  </div>
                  <div className={`w-6 h-6 rounded-full ${step.color} text-white flex items-center justify-center mt-2 shadow-xs`}>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
              <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB]">
                <p className="text-[15px] font-bold text-[#172033]">{String(patient.clinicalNotes.length + 2).padStart(2, '0')}</p>
                <p className="text-[11px] text-[#64748B]">Total Visits</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB]">
                <p className="text-[15px] font-bold text-[#172033]">{String(patientLabs.length).padStart(2, '0')}</p>
                <p className="text-[11px] text-[#64748B]">Lab Tests</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB]">
                <p className="text-[15px] font-bold text-[#172033]">{String(patientImaging.length).padStart(2, '0')}</p>
                <p className="text-[11px] text-[#64748B]">Imaging</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#DCFCE7]/70 border border-[#BBF7D0]">
                <p className="text-[11.5px] font-semibold text-[#15803D]">BloomLife Care</p>
                <p className="text-[10.5px] text-[#166534]">Continuous EMR tracking</p>
              </div>
            </div>
          </div>

          {/* NEXT APPOINTMENT + NURSE & CARE MESSENGER */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div
              onClick={() => navigate('/follow-ups')}
              className="glass-card glass-card-hover rounded-[20px] p-4 flex flex-col justify-between cursor-pointer"
            >
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-[12px] font-bold uppercase tracking-wider text-[#64748B]">Next Appointment</h2>
                <span className="text-[11.5px] font-semibold text-[#0891B2]">Manage &rsaquo;</span>
              </div>
              <div className="p-4 rounded-2xl bg-[#DCFCE7]/60 border border-[#BBF7D0] text-center space-y-1">
                <CalendarCheck className="w-5 h-5 text-[#15803D] mx-auto" />
                <p className="text-[15px] font-bold text-[#172033]">
                  {patientFollowUp ? `${patientFollowUp.scheduledDate} • ${patientFollowUp.reason}` : 'No pending follow-up'}
                </p>
                <p className="text-[12px] text-[#475569]">{patientFollowUp?.notes ?? 'Schedule from Follow-ups tab'}</p>
              </div>
            </div>

            <div className="glass-card rounded-[20px] p-4 flex flex-col justify-between space-y-2.5">
              <h2 className="text-[12px] font-bold uppercase tracking-wider text-[#64748B]">Nurse &amp; Care Messenger</h2>
              <div className="space-y-2 max-h-28 overflow-y-auto pr-1">
                {patient.nurseMessages.map((m) => (
                  <div
                    key={m.id}
                    className={`p-2 rounded-xl text-[11.5px] ${
                      m.role === 'Doctor' ? 'bg-[#E0F2FE] text-[#0369A1] ml-4' : 'bg-[#F8FAFC] border border-[#E5E7EB] text-[#172033]'
                    }`}
                  >
                    <p>
                      <strong>{m.sender}:</strong> {m.text}
                    </p>
                    <p className="text-[9.5px] text-[#64748B] mt-0.5">{m.time}</p>
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!msgText.trim()) return;
                  sendNurseMessage(patient.id, msgText.trim());
                  setMsgText('');
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={msgText}
                  onChange={(e) => setMsgText(e.target.value)}
                  placeholder="Message nurse or care team..."
                  className="flex-1 px-3 py-1.5 text-[12px] rounded-xl border border-[#E0F2FE] bg-white focus:outline-none focus:border-[#0891B2]"
                />
                <button
                  type="submit"
                  className="p-2 rounded-xl bg-[#0891B2] text-white hover:bg-[#0E7490] transition-colors cursor-pointer"
                  aria-label="Send message"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Right Column (3 cols): Higher Alerts, Visit Summary, Radiology / Imaging */}
        <div className="lg:col-span-3 space-y-4">
          {/* HIGHER ALERTS */}
          <div
            onClick={() => setHigherAlertsOpen(true)}
            className="glass-card glass-card-hover rounded-[20px] p-4 space-y-2.5 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-bold uppercase tracking-wider text-[#64748B]">Higher Alerts &rsaquo;</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setAlertModalOpen(true);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0891B2] text-white text-[11px] font-semibold hover:bg-[#0E7490] cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Alert
              </button>
            </div>

            {patient.allergies[0] !== 'No Known Drug Allergies' && (
              <div className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FECACA] text-[#991B1B] text-[12px]">
                <p className="font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> Allergy Precaution
                </p>
                <p className="mt-0.5">{patient.allergies.join(', ')}</p>
              </div>
            )}

            {patientAlerts.map((alt) => (
              <div
                key={alt.id}
                className={`p-3 rounded-xl border text-[12px] ${
                  alt.severity === 'high'
                    ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                    : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                }`}
              >
                <p className="font-bold">{alt.title}</p>
                <p className="mt-0.5 opacity-90">{alt.description}</p>
              </div>
            ))}
          </div>

          {/* VISIT SUMMARY */}
          <div
            onClick={() => setVisitSummaryOpen(true)}
            className="glass-card glass-card-hover rounded-[20px] p-4 space-y-2 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[12px] font-bold uppercase tracking-wider text-[#64748B]">Visit Summary</h2>
              <span className="text-[12px] font-semibold text-[#0891B2]">See details &rsaquo;</span>
            </div>
            <p className="text-[12.5px] font-bold text-[#172033]">{patient.currentDiagnosis}</p>
            <p className="text-[12px] text-[#475569]">
              {patient.clinicalNotes[0]?.notes ?? 'Initial intake and clinical assessment documented.'}
            </p>
          </div>

          {/* RADIOLOGY / IMAGING */}
          <div className="glass-card rounded-[20px] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[12px] font-bold uppercase tracking-wider text-[#64748B]">Radiology / Imaging</h2>
              <button
                type="button"
                onClick={() => navigate('/imaging')}
                className="text-[12px] font-semibold text-[#0891B2] hover:underline cursor-pointer"
              >
                Open &rsaquo;
              </button>
            </div>
            {patientImaging.length === 0 ? (
              <p className="text-[12px] text-[#64748B]">No imaging studies ordered.</p>
            ) : (
              (() => {
                const study = patientImaging[0];
                const modalityImageMap: Record<string, Array<{ label: string; src: string }>> = {
                  'X-Ray': [
                    { label: 'PA View', src: '/scans/chest-xray.jpg' },
                    { label: 'AP Scout', src: '/scans/chest-xray.jpg' },
                    { label: 'Lateral', src: '/scans/ct-abdomen.jpg' },
                    { label: 'Marked', src: '/scans/chest-xray.jpg' },
                  ],
                  'Ultrasound Abdomen': [
                    { label: 'Longitudinal', src: '/scans/usg-abdomen.jpg' },
                    { label: 'Transverse', src: '/scans/usg-abdomen.jpg' },
                    { label: 'Focused', src: '/scans/doppler-scan.jpg' },
                    { label: 'Measured', src: '/scans/usg-abdomen.jpg' },
                  ],
                  'CT Abdomen': [
                    { label: 'Axial Slice', src: '/scans/ct-abdomen.jpg' },
                    { label: 'Coronal', src: '/scans/ct-abdomen.jpg' },
                    { label: 'Portal Phase', src: '/scans/usg-abdomen.jpg' },
                    { label: 'Key Frame', src: '/scans/ct-abdomen.jpg' },
                  ],
                  'Doppler Ultrasound': [
                    { label: 'Color Flow', src: '/scans/doppler-scan.jpg' },
                    { label: 'B-Mode', src: '/scans/usg-abdomen.jpg' },
                    { label: 'Spectral', src: '/scans/doppler-scan.jpg' },
                    { label: 'Annotated', src: '/scans/doppler-scan.jpg' },
                  ],
                };
                const slices = modalityImageMap[study.modality] ?? modalityImageMap['CT Abdomen'];
                return (
                  <div className="space-y-2.5">
                    <div className="p-2.5 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] text-[11.5px]">
                      <p className="font-bold text-[#0369A1]">
                        {study.modality} – {study.bodyRegion}
                      </p>
                      <p className="text-[#475569] mt-0.5 line-clamp-2">
                        {study.clinicalImpression ?? study.clinicalIndication}
                      </p>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {slices.map((slice, idx) => {
                        const seed = patient.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0) + idx * 17;
                        const style = {
                          transform: `scaleX(${seed % 2 === 1 && idx % 2 === 1 ? -1 : 1}) scale(${(1 + (seed % 3) * 0.05).toFixed(2)})`,
                          filter: `brightness(${(0.92 + (seed % 5) * 0.05).toFixed(2)}) contrast(${(0.98 + (seed % 4) * 0.06).toFixed(2)})`,
                        };
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => navigate('/imaging')}
                            className="p-1 rounded-xl bg-[#0F172A] text-white hover:bg-[#1E293B] hover:ring-2 hover:ring-[#38BDF8] transition-all cursor-pointer flex flex-col items-center gap-1 overflow-hidden"
                          >
                            <img src={slice.src} alt={`${study.modality} ${slice.label}`} style={style} className="w-full h-11 object-cover rounded-lg bg-black" />
                            <span className="text-[9.5px] font-medium truncate w-full text-center">{slice.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        </div>
      </div>

      {/* Consultation Modal */}
      <ConsultationModal open={consultOpen} onClose={() => setConsultOpen(false)} patientId={patient.id} appointmentId={patientApt?.id} />

      {/* Vital Details Modal with Previous / Present / Compare */}
      <Modal
        open={vitalsModalOpen}
        onClose={() => setVitalsModalOpen(false)}
        title="Vital Details"
        subtitle={`Track and monitor all vital signs for ${patient.name} (${patient.uhid})`}
        size="xl"
      >
        {(() => {
          const prevVitals = patient.vitalsHistory[1] ?? latestVitals;
          const activeV = vitalsViewMode === 'Previous' ? prevVitals : latestVitals;
          const vitalRows = [
            { label: 'Blood Pressure (BP)', val: activeV?.bp ?? '--', prev: prevVitals?.bp ?? '--', unit: 'mmHg', status: 'Recorded' },
            { label: 'Heart Rate (Pulse)', val: activeV?.pulse ?? '--', prev: prevVitals?.pulse ?? '--', unit: 'bpm', status: (activeV?.pulse ?? 0) > 100 ? 'High' : 'Normal' },
            { label: 'Temperature', val: activeV?.temp ?? '--', prev: prevVitals?.temp ?? '--', unit: '°F', status: (activeV?.temp ?? 0) >= 100 ? 'High' : 'Normal' },
            { label: 'Oxygen Saturation (SpO2)', val: activeV?.spo2 ?? '--', prev: prevVitals?.spo2 ?? '--', unit: '%', status: (activeV?.spo2 ?? 100) < 94 ? 'Low' : 'Normal' },
            { label: 'Respiratory Rate (RR)', val: activeV?.rr ?? '--', prev: prevVitals?.rr ?? '--', unit: '/min', status: (activeV?.rr ?? 0) > 20 ? 'High' : 'Normal' },
          ];
          return (
            <div className="space-y-4">
              {/* Toggle Bar: Previous | Present | Compare */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E5E7EB]">
                <div className="flex items-center gap-2 text-[12px]">
                  <span className="px-2.5 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] font-semibold">
                    {patient.vitalsHistory.length} reading(s)
                  </span>
                  <span className="text-[#64748B]">Latest: {latestVitals?.recordedAt ?? 'Not recorded'}</span>
                </div>
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F1F5F9]">
                  {(['Previous', 'Present', 'Compare'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setVitalsViewMode(mode)}
                      className={`px-3 py-1 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${
                        vitalsViewMode === mode
                          ? mode === 'Compare'
                            ? 'bg-[#E0F2FE] text-[#0369A1] shadow-xs'
                            : 'bg-white text-[#0891B2] shadow-xs'
                          : 'text-[#64748B] hover:text-[#172033]'
                      }`}
                    >
                      {mode === 'Previous' ? '← Previous' : mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                {vitalRows.map((row) => (
                  <div key={row.label} className="p-3.5 rounded-2xl border border-[#E0F2FE] bg-[#F8FAFC] grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                    <div>
                      <p className="text-[13px] font-bold text-[#172033]">{row.label}</p>
                      <p className="text-[11px] text-[#64748B]">Last recorded: {activeV?.recordedAt ?? 'N/A'}</p>
                    </div>
                    <div className="text-center sm:text-left">
                      <p className="text-[10.5px] text-[#64748B]">
                        {vitalsViewMode === 'Compare' ? 'Previous → Present' : `${vitalsViewMode} reading`}
                      </p>
                      <p className="text-[19px] font-bold text-[#0891B2]">
                        {vitalsViewMode === 'Compare' ? `${row.prev} → ${row.val}` : row.val}{' '}
                        <span className="text-[11.5px] font-normal text-[#64748B]">{row.unit}</span>
                      </p>
                    </div>
                    <div className="sm:text-right">
                      <StatusBadge status={row.status} />
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addVitals(patient.id, {
                    recordedAt: `${TODAY} ${new Date().toTimeString().slice(0, 5)}`,
                    bp: vBp,
                    pulse: Number(vPulse) || 78,
                    temp: Number(vTemp) || 98.6,
                    spo2: Number(vSpo2) || 98,
                    rr: Number(vRr) || 16,
                  });
                }}
                className="p-3.5 rounded-2xl bg-[#F0F9FF] border border-[#BAE6FD] space-y-2.5"
              >
                <p className="text-[12px] font-bold text-[#0369A1]">Record Updated Vitals</p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <input type="text" value={vBp} onChange={(e) => setVBp(e.target.value)} placeholder="BP" className="px-2.5 py-1.5 text-[12.5px] rounded-xl border border-[#E5E7EB] bg-white" />
                  <input type="number" value={vPulse} onChange={(e) => setVPulse(e.target.value)} placeholder="Pulse" className="px-2.5 py-1.5 text-[12.5px] rounded-xl border border-[#E5E7EB] bg-white" />
                  <input type="number" step="0.1" value={vTemp} onChange={(e) => setVTemp(e.target.value)} placeholder="Temp" className="px-2.5 py-1.5 text-[12.5px] rounded-xl border border-[#E5E7EB] bg-white" />
                  <input type="number" value={vSpo2} onChange={(e) => setVSpo2(e.target.value)} placeholder="SpO2" className="px-2.5 py-1.5 text-[12.5px] rounded-xl border border-[#E5E7EB] bg-white" />
                  <input type="number" value={vRr} onChange={(e) => setVRr(e.target.value)} placeholder="RR" className="px-2.5 py-1.5 text-[12.5px] rounded-xl border border-[#E5E7EB] bg-white" />
                </div>
                <div className="flex justify-end gap-2">
                  <button type="submit" className="px-4 py-1.5 rounded-xl bg-[#0891B2] hover:bg-[#0E7490] text-white text-[12px] font-semibold cursor-pointer">
                    Save Vitals
                  </button>
                  <button type="button" onClick={() => setVitalsModalOpen(false)} className="px-4 py-1.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-[12px] font-semibold cursor-pointer">
                    Done
                  </button>
                </div>
              </form>
            </div>
          );
        })()}
      </Modal>

      {/* 1. Laboratory Test Parameter Cards Modal */}
      <Modal
        open={!!labModalTarget}
        onClose={() => {
          setLabModalTarget(null);
          setLabParamSearch('');
          setLabParamFilter('All');
        }}
        title="Laboratory Test"
        size="xl"
      >
        {labModalTarget && (() => {
          const allParams = labModalTarget.results ?? [];
          const abnormalCount = allParams.filter((r) => r.flag !== 'Normal').length;
          const normalCount = allParams.filter((r) => r.flag === 'Normal').length;
          const filteredParams = allParams.filter((r) => {
            if (labParamFilter === 'Abnormal' && r.flag === 'Normal') return false;
            if (labParamFilter === 'Normal' && r.flag !== 'Normal') return false;
            if (labParamSearch.trim() && !r.parameter.toLowerCase().includes(labParamSearch.toLowerCase())) return false;
            return true;
          });

          return (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl border border-[#E0F2FE] bg-[#F8FAFC] text-[12.5px]">
                <div>
                  <p className="font-bold text-[#172033]">{patient.name}</p>
                  <p className="text-[11px] text-[#64748B]">UHID: {patient.uhid} | {patient.gender} | {patient.age} Years</p>
                </div>
                <div>
                  <p className="font-bold text-[#172033]">{labModalTarget.investigation}</p>
                  <p className="text-[11px] text-[#64748B]">{labModalTarget.category}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#64748B]">Report Date</p>
                  <p className="font-bold text-[#172033]">{labModalTarget.reportedAt ?? labModalTarget.requestedDate}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13.5px] font-bold text-[#172033]">Test Parameters</span>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={labParamSearch}
                    onChange={(e) => setLabParamSearch(e.target.value)}
                    placeholder="Search parameters..."
                    className="px-3 py-1.5 text-[12px] rounded-xl border border-[#E5E7EB] bg-white focus:outline-none focus:border-[#0891B2]"
                  />
                  {(['All', 'Abnormal', 'Normal'] as const).map((f) => {
                    const count = f === 'All' ? allParams.length : f === 'Abnormal' ? abnormalCount : normalCount;
                    return (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setLabParamFilter(f)}
                        className={`px-3 py-1 rounded-xl text-[12px] font-semibold cursor-pointer transition-all ${
                          labParamFilter === f ? 'bg-[#0891B2] text-white' : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E0F2FE]'
                        }`}
                      >
                        {f} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredParams.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {filteredParams.map((r, idx) => (
                    <div
                      key={idx}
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
                      <p className={`text-[22px] font-bold mt-1.5 ${r.flag === 'Critical' || r.flag === 'High' ? 'text-[#B91C1C]' : 'text-[#172033]'}`}>
                        {r.value}
                      </p>
                      <p className="text-[11px] text-[#64748B]">{r.unit}</p>
                      <p className="text-[10.5px] text-[#94A3B8] mt-1">Ref: {r.referenceRange}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[13px] text-[#64748B] py-6 text-center">No matching test parameters.</p>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={() => exportLabReportPDF(labModalTarget, patient, doctors.find((d) => d.id === labModalTarget.orderedById) ?? currentDoctor)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#BAE6FD] bg-white hover:bg-[#E0F2FE] text-[#0369A1] text-[13px] font-semibold cursor-pointer"
                >
                  <Download className="w-4 h-4" /> Download PDF
                </button>
                <button type="button" onClick={() => setLabModalTarget(null)} className="px-5 py-2 rounded-xl bg-[#0891B2] hover:bg-[#0E7490] text-white text-[13px] font-semibold cursor-pointer">
                  Done
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* 2. BloomLife Prescription Modal with Previous / Present toggle */}
      <Modal open={rxModalOpen} onClose={() => setRxModalOpen(false)} title="BloomLife Hospital – Prescription" size="xl">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[12px] text-[#64748B]">Viewing {rxViewMode.toLowerCase()} prescription record</span>
            <div className="inline-flex rounded-full bg-[#F1F5F9] p-1">
              {(['Previous', 'Present'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setRxViewMode(mode)}
                  className={`px-3.5 py-1 rounded-full text-[12px] font-semibold transition-all cursor-pointer ${
                    rxViewMode === mode ? 'bg-[#67B5D1] text-white shadow-xs' : 'text-[#475569] hover:text-[#0891B2]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-2xl bg-[#F0F9FF] border border-[#BAE6FD] text-[12.5px]">
            <div><p className="text-[11px] text-[#64748B]">Patient</p><p className="font-bold">{patient.name}</p><p className="text-[10.5px] text-[#64748B]">{patient.uhid}</p></div>
            <div><p className="text-[11px] text-[#64748B]">Prescription Date</p><p className="font-bold">{rxViewMode === 'Previous' ? '18 Nov 2026' : (patientRx?.date ?? TODAY)}</p></div>
            <div><p className="text-[11px] text-[#64748B]">Prescribed By</p><p className="font-bold">{currentDoctor.name}</p></div>
            <div><p className="text-[11px] text-[#64748B]">Prescription ID</p><p className="font-bold">{rxViewMode === 'Previous' ? 'RX-2611-014' : (patientRx?.rxNumber ?? 'ACTIVE-EMR')}</p></div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
            <table className="w-full text-left text-[12.5px] border-collapse">
              <thead>
                <tr className="bg-[#67B5D1] text-white">
                  <th className="py-2.5 px-3">S.No</th>
                  <th className="py-2.5 px-3">Medicine / Supplement</th>
                  <th className="py-2.5 px-3">Dosage</th>
                  <th className="py-2.5 px-3">Frequency</th>
                  <th className="py-2.5 px-3">Duration</th>
                  <th className="py-2.5 px-3">Instructions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {patient.currentMedications.map((m, idx) => (
                  <tr key={m.id}>
                    <td className="py-3 px-3">{idx + 1}</td>
                    <td className="py-3 px-3"><p className="font-bold text-[#172033]">{m.name} {m.strength}</p><p className="text-[11px] text-[#64748B]">{patient.currentDiagnosis}</p></td>
                    <td className="py-3 px-3">{m.dosage} ({m.route})</td>
                    <td className="py-3 px-3 font-medium">{m.frequency}</td>
                    <td className="py-3 px-3">{m.duration}</td>
                    <td className="py-3 px-3 text-[#475569]">{m.instructions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-[12px] text-[#475569] space-y-1">
            <p className="font-bold text-[#172033]">Advice / Notes</p>
            <p>• Follow the dosage and timing written above.</p>
            <p>• Avoid unprescribed NSAIDs or herbal supplements.</p>
            <p>• Take medicines as instructed by {currentDoctor.name}.</p>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => { setRxModalOpen(false); navigate('/prescriptions'); }} className="px-4 py-2 rounded-xl bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0369A1] text-[12.5px] font-semibold cursor-pointer">Open Rx Builder</button>
            <button type="button" onClick={() => setRxModalOpen(false)} className="px-4 py-2 rounded-xl border border-[#E5E7EB] text-[12.5px] cursor-pointer">Close</button>
            <button
              type="button"
              onClick={() => {
                if (patientRx) {
                  exportPrescriptionPDF(patientRx, patient, doctors.find((d) => d.id === patientRx.doctorId) ?? currentDoctor);
                } else {
                  window.print();
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#67B5D1] hover:bg-[#0891B2] text-white text-[12.5px] font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" /> Print Prescription
            </button>
          </div>
        </div>
      </Modal>

      {/* 3. Visit Summary Modal */}
      <Modal open={visitSummaryOpen} onClose={() => setVisitSummaryOpen(false)} title="Visit Summary" subtitle="Patient consultation overview" size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-2xl bg-[#F0F9FF] border border-[#BAE6FD] text-[12.5px]">
            <div><p className="text-[11px] text-[#64748B]">Visit Date</p><p className="font-bold">{patientApt?.date ?? TODAY}</p></div>
            <div><p className="text-[11px] text-[#64748B]">Visit Type</p><p className="font-bold">{patientApt?.reason ?? patient.currentDiagnosis}</p></div>
            <div><p className="text-[11px] text-[#64748B]">Attending Doctor</p><p className="font-bold">{currentDoctor.name}</p></div>
            <div><p className="text-[11px] text-[#64748B]">Department</p><p className="font-bold">{currentDoctor.department}</p></div>
          </div>

          <div className="p-4 rounded-2xl border border-[#E5E7EB] bg-white space-y-3">
            <h3 className="text-[13.5px] font-bold text-[#172033]">Visit Summary</h3>
            {patient.clinicalNotes.length === 0 ? (
              <p className="text-[12.5px] text-[#64748B]">Initial consultation and baseline vitals documented.</p>
            ) : (
              <div className="divide-y divide-[#F1F5F9]">
                {patient.clinicalNotes.map((cn) => (
                  <div key={cn.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[13px] font-bold text-[#172033]">{cn.type}</p>
                      <p className="text-[12px] text-[#475569] mt-0.5">{cn.notes}</p>
                    </div>
                    <span className="text-[11px] text-[#64748B] whitespace-nowrap">{cn.date}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-4 rounded-2xl border border-[#E0F2FE] bg-[#F8FAFC] text-[12.5px] space-y-1">
            <p className="font-bold text-[#172033]">Clinical Context</p>
            <p className="text-[#475569]">
              <strong>Primary Diagnosis:</strong> {patient.currentDiagnosis} •{' '}
              <strong>Vitals:</strong> BP {latestVitals?.bp ?? '--'} mmHg, HR {latestVitals?.pulse ?? '--'} bpm, SpO2 {latestVitals?.spo2 ?? '--'}%.
            </p>
          </div>

          {/* Assessment + Plan & Next Steps */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px]">
            <div className="p-4 rounded-2xl bg-[#DCFCE7]/50 border border-[#BBF7D0] space-y-1.5">
              <p className="font-bold text-[#15803D]">Assessment</p>
              <p className="text-[#172033]">
                {patient.currentDiagnosis} reviewed. Latest vitals recorded on {latestVitals?.recordedAt ?? TODAY}.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#F0F9FF] border border-[#BAE6FD] space-y-1.5">
              <p className="font-bold text-[#0369A1]">Plan &amp; Next Steps</p>
              <p className="text-[#172033]">
                Next Visit: <strong>{patientFollowUp?.scheduledDate ?? 'To be scheduled'}</strong> ({patientFollowUp?.reason ?? 'Follow-up review'})
              </p>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E0F2FE] text-[#0369A1] text-[11px] font-semibold">
                {patientFollowUp?.notes ?? 'Review pending investigations'}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E5E7EB] text-[12.5px] cursor-pointer"><Printer className="w-4 h-4" /> Print Summary</button>
            <button type="button" onClick={handleDownloadEMR} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0369A1] text-[12.5px] font-semibold cursor-pointer"><Download className="w-4 h-4" /> Download PDF</button>
            <button type="button" onClick={() => setVisitSummaryOpen(false)} className="px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-[12.5px] font-semibold cursor-pointer">Close</button>
          </div>
        </div>
      </Modal>

      {/* 4. Higher Alerts Modal */}
      <Modal open={higherAlertsOpen} onClose={() => setHigherAlertsOpen(false)} title="Higher Alerts" subtitle="Clinical red-flag warnings, precautions & active escalations" size="lg">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB] text-[12.5px]">
            <div><p className="text-[11px] text-[#64748B]">Patient</p><p className="font-bold">{patient.name}</p></div>
            <div><p className="text-[11px] text-[#64748B]">Primary Diagnosis</p><p className="font-bold">{patient.currentDiagnosis}</p></div>
            <div><p className="text-[11px] text-[#64748B]">Critical Flags</p><p className="font-bold text-[#B91C1C]">{patientAlerts.filter((a) => a.severity === 'high').length} Critical</p></div>
            <button type="button" onClick={() => setAlertModalOpen(true)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#0891B2] text-white text-[12px] font-semibold cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Add Alert
            </button>
          </div>

          <div className="flex gap-2">
            {(['All', 'Critical', 'Warning'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setAlertFilter(tab)}
                className={`px-3.5 py-1 rounded-xl text-[12px] font-semibold cursor-pointer ${
                  alertFilter === tab ? 'bg-[#0891B2] text-white' : 'bg-[#F1F5F9] text-[#475569]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {patientAlerts
              .filter((a) => alertFilter === 'All' || (alertFilter === 'Critical' ? a.severity === 'high' : a.severity === 'medium'))
              .map((alt) => (
                <div
                  key={alt.id}
                  className={`p-4 rounded-2xl border space-y-2.5 ${
                    alt.severity === 'high' ? 'bg-[#FEF2F2] border-[#FECACA]' : 'bg-[#FFFBEB] border-[#FDE68A]'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[13.5px] text-[#172033]">{alt.title}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase text-white ${alt.severity === 'high' ? 'bg-[#EF4444]' : 'bg-[#F59E0B]'}`}>
                      {alt.severity === 'high' ? 'Critical Red Flag' : 'Warning Monitor'}
                    </span>
                  </div>
                  <p className="text-[12.5px] text-[#475569]">{alt.description}</p>
                  <div className="flex flex-wrap justify-end gap-2">
                    <button type="button" onClick={() => acknowledgeAlert(alt.id)} className="px-3 py-1 rounded-lg bg-white border border-[#E5E7EB] text-[11.5px] font-medium cursor-pointer">
                      Acknowledge
                    </button>
                    {alt.severity !== 'high' && (
                      <button type="button" onClick={() => escalateAlert(alt.id)} className="px-3 py-1 rounded-lg bg-white border border-[#FECACA] text-[#B91C1C] text-[11.5px] font-semibold cursor-pointer">
                        Escalate to Critical
                      </button>
                    )}
                    <button type="button" onClick={() => acknowledgeAlert(alt.id)} className="px-3 py-1 rounded-lg bg-white border border-[#E5E7EB] text-[11.5px] font-medium cursor-pointer">
                      Resolve &amp; Dismiss
                    </button>
                  </div>
                </div>
              ))}
            {patientAlerts.length === 0 && (
              <p className="text-[13px] text-[#64748B] py-4 text-center">No active alerts for {patient.name}.</p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#E5E7EB]">
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E5E7EB] text-[12.5px] cursor-pointer"><Printer className="w-4 h-4" /> Print Alerts</button>
            <button type="button" onClick={() => setHigherAlertsOpen(false)} className="px-4 py-2 rounded-xl bg-[#0891B2] text-white text-[12.5px] font-semibold cursor-pointer">Close</button>
          </div>
        </div>
      </Modal>

      {/* Add Alert Modal */}
      <Modal open={alertModalOpen} onClose={() => setAlertModalOpen(false)} title="Add Clinical Alert" size="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newAlertTitle.trim()) return;
            addAlert({
              patientId: patient.id,
              category: 'Abnormal Vitals',
              title: newAlertTitle.trim(),
              description: `${patient.name} (${patient.uhid}) – ${newAlertDesc.trim()}`,
              severity: 'medium',
              targetRoute: `/patient-records/${patient.id}`,
            });
            setNewAlertTitle('');
            setNewAlertDesc('');
            setAlertModalOpen(false);
          }}
          className="space-y-3"
        >
          <input type="text" required placeholder="Alert title *" value={newAlertTitle} onChange={(e) => setNewAlertTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-[13px]" />
          <textarea rows={2} placeholder="Clinical details..." value={newAlertDesc} onChange={(e) => setNewAlertDesc(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-[13px]" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAlertModalOpen(false)} className="px-4 py-2 rounded-xl text-[13px] text-[#64748B] cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#0891B2] text-white text-[13px] font-semibold cursor-pointer">Add Alert</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
