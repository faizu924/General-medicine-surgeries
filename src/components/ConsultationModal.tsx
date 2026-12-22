import React, { useState } from 'react';
import { Modal } from './ui/Modal';
import { useClinicalStore } from '../store/useClinicalStore';
import { TODAY } from '../data/seedData';
import { AlertTriangle, CheckCircle2, Printer } from 'lucide-react';

interface ConsultationModalProps {
  open: boolean;
  onClose: () => void;
  patientId?: string;
  appointmentId?: string;
}

export const ConsultationModal: React.FC<ConsultationModalProps> = ({
  open,
  onClose,
  patientId: initialPatientId,
  appointmentId,
}) => {
  const patients = useClinicalStore((s) => s.patients);
  const completeConsultation = useClinicalStore((s) => s.completeConsultation);
  const pushToast = useClinicalStore((s) => s.pushToast);

  const [patientId, setPatientId] = useState(initialPatientId || patients[0]?.id || '');
  const activePatientId = initialPatientId || patientId;
  const patient = patients.find((p) => p.id === activePatientId);
  const latestVitals = patient?.vitalsHistory[0];

  const [chiefComplaints, setChiefComplaints] = useState('');
  const [hpi, setHpi] = useState('');
  const [bp, setBp] = useState(latestVitals?.bp || '124/80');
  const [pulse, setPulse] = useState(String(latestVitals?.pulse || 78));
  const [temp, setTemp] = useState(String(latestVitals?.temp || 98.6));
  const [spo2, setSpo2] = useState(String(latestVitals?.spo2 || 98));
  const [rr, setRr] = useState(String(latestVitals?.rr || 16));
  const [examination, setExamination] = useState('');
  const [diagnosis, setDiagnosis] = useState(patient?.currentDiagnosis || '');
  const [selectedLabs, setSelectedLabs] = useState<string[]>(['Complete Blood Count (CBC)']);
  const [selectedImaging, setSelectedImaging] = useState<string[]>([]);
  const [treatmentPlan, setTreatmentPlan] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpInstructions, setFollowUpInstructions] = useState('');

  const toggleItem = (list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>, item: string) => {
    setList(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePatientId || !chiefComplaints.trim() || !diagnosis.trim()) {
      pushToast('error', 'Please enter Chief Complaints and Assessment / Diagnosis.');
      return;
    }

    completeConsultation({
      appointmentId,
      patientId: activePatientId,
      chiefComplaints: chiefComplaints.trim(),
      hpi: hpi.trim(),
      vitals: {
        recordedAt: `${TODAY} ${new Date().toTimeString().slice(0, 5)}`,
        bp: bp || '120/80',
        pulse: Number(pulse) || 78,
        temp: Number(temp) || 98.6,
        spo2: Number(spo2) || 98,
        rr: Number(rr) || 16,
      },
      examination: examination.trim(),
      diagnosis: diagnosis.trim(),
      investigationsNote: [...selectedLabs, ...selectedImaging].join(', '),
      treatmentPlan: treatmentPlan.trim(),
      followUpDate: followUpDate || undefined,
      followUpInstructions: followUpInstructions.trim(),
    });

    setChiefComplaints('');
    setHpi('');
    setExamination('');
    setTreatmentPlan('');
    setFollowUpDate('');
    setFollowUpInstructions('');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Today's Consultation Form"
      subtitle={
        patient
          ? `${patient.name} (${patient.uhid}) • ${patient.age}Y / ${patient.gender} • ${TODAY}`
          : 'Select a patient to begin consultation'
      }
      size="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {!initialPatientId && (
          <div>
            <label className="block text-[11.5px] font-semibold uppercase tracking-wide text-[#64748B] mb-1">
              Select Patient *
            </label>
            <select
              value={activePatientId}
              onChange={(e) => setPatientId(e.target.value)}
              className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB] bg-white focus:outline-none focus:border-[#0891B2]"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.uhid}) – {p.age}Y/{p.gender}
                </option>
              ))}
            </select>
          </div>
        )}

        {patient && patient.allergies.length > 0 && patient.allergies[0] !== 'No Known Drug Allergies' && (
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FEE2E2] border border-[#FECACA] text-[#991B1B] text-[12.5px]">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              <strong>Allergies:</strong> {patient.allergies.join(', ')}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left 8 cols: Vitals, Assessment, Medications/Plan, Advice */}
          <div className="lg:col-span-8 space-y-3.5">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#64748B] mb-1.5">
                Vitals Recorded Today
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <input type="text" placeholder="BP" value={bp} onChange={(e) => setBp(e.target.value)} className="px-2.5 py-1.5 text-[12.5px] rounded-xl border border-[#E5E7EB]" />
                <input type="number" placeholder="Pulse" value={pulse} onChange={(e) => setPulse(e.target.value)} className="px-2.5 py-1.5 text-[12.5px] rounded-xl border border-[#E5E7EB]" />
                <input type="number" step="0.1" placeholder="Temp" value={temp} onChange={(e) => setTemp(e.target.value)} className="px-2.5 py-1.5 text-[12.5px] rounded-xl border border-[#E5E7EB]" />
                <input type="number" placeholder="SpO2" value={spo2} onChange={(e) => setSpo2(e.target.value)} className="px-2.5 py-1.5 text-[12.5px] rounded-xl border border-[#E5E7EB]" />
                <input type="number" placeholder="RR" value={rr} onChange={(e) => setRr(e.target.value)} className="px-2.5 py-1.5 text-[12.5px] rounded-xl border border-[#E5E7EB]" />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#64748B] mb-1">
                Chief Complaints &amp; HPI *
              </label>
              <textarea
                rows={2}
                required
                value={chiefComplaints}
                onChange={(e) => setChiefComplaints(e.target.value)}
                placeholder="e.g., Fever for 3 days, right iliac fossa tenderness, glycemic review..."
                className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB] focus:outline-none focus:border-[#0891B2]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#64748B] mb-1">
                Assessment / Provisional Diagnosis *
              </label>
              <input
                type="text"
                required
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB] focus:outline-none focus:border-[#0891B2]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#64748B] mb-1">
                Examination &amp; Treatment Plan
              </label>
              <textarea
                rows={2}
                value={treatmentPlan}
                onChange={(e) => setTreatmentPlan(e.target.value)}
                placeholder="Systemic exam findings, medication adjustments, surgical plan..."
                className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB] focus:outline-none focus:border-[#0891B2]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#64748B] mb-1">
                  Next Visit Date
                </label>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#64748B] mb-1">
                  Advice / Follow-up Notes
                </label>
                <input
                  type="text"
                  value={followUpInstructions}
                  onChange={(e) => setFollowUpInstructions(e.target.value)}
                  placeholder="Low-sodium diet, warning signs..."
                  className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]"
                />
              </div>
            </div>
          </div>

          {/* Right 4 cols: Lab & Radiology Checkboxes matching Consultation Form Modal */}
          <div className="lg:col-span-4 bg-[#F0F9FF]/70 border border-[#BAE6FD]/70 rounded-2xl p-4 space-y-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#0369A1] mb-2">Laboratory</p>
              <div className="space-y-1.5 text-[12.5px]">
                {['Complete Blood Count (CBC)', 'HbA1c & FBS', 'Renal Function Test (RFT)', 'Liver Function Test (LFT)'].map((lab) => (
                  <label key={lab} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedLabs.includes(lab)}
                      onChange={() => toggleItem(selectedLabs, setSelectedLabs, lab)}
                      className="rounded text-[#0891B2]"
                    />
                    <span>{lab}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#0369A1] mb-2">Radiology</p>
              <div className="space-y-1.5 text-[12.5px]">
                {['Chest X-Ray PA', 'Ultrasound Abdomen', 'CT Abdomen', 'Doppler Ultrasound'].map((img) => (
                  <label key={img} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedImaging.includes(img)}
                      onChange={() => toggleItem(selectedImaging, setSelectedImaging, img)}
                      className="rounded text-[#0891B2]"
                    />
                    <span>{img}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E5E7EB]">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E5E7EB] text-[13px] font-medium text-[#172033] hover:bg-[#E0F2FE] hover:border-[#7DD3FC] transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Print Rx
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-[13px] font-semibold bg-[#0D9488] text-white hover:bg-[#0F766E] hover:shadow-md transition-all cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" /> Save to record
          </button>
        </div>
      </form>
    </Modal>
  );
};
