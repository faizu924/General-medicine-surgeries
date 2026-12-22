import React, { useState } from 'react';
import { Plus, Trash2, Eye, FileSignature, Printer, Download, Save, AlertTriangle, Search } from 'lucide-react';
import { useClinicalStore } from '../store/useClinicalStore';
import { MEDICINE_CATALOG, TODAY } from '../data/seedData';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { exportPrescriptionPDF } from '../utils/exportUtils';
import type { MedicationItem, Prescription } from '../types/clinical';

export const PrescriptionsPage: React.FC = () => {
  const patients = useClinicalStore((s) => s.patients);
  const doctors = useClinicalStore((s) => s.doctors);
  const currentDoctor = useClinicalStore((s) => s.currentDoctor);
  const selectedPatientId = useClinicalStore((s) => s.selectedPatientId);
  const prescriptions = useClinicalStore((s) => s.prescriptions);
  const savePrescription = useClinicalStore((s) => s.savePrescription);
  const signPrescription = useClinicalStore((s) => s.signPrescription);
  const pushToast = useClinicalStore((s) => s.pushToast);

  const [patientId, setPatientId] = useState(selectedPatientId || patients[0]?.id || '');
  const activePatient = patients.find((p) => p.id === patientId) ?? patients[0];
  const [diagnosis, setDiagnosis] = useState(activePatient?.currentDiagnosis || '');
  const [medSearch, setMedSearch] = useState('');
  const [items, setItems] = useState<MedicationItem[]>([]);
  const [followUpDate, setFollowUpDate] = useState('');
  const [doctorNotes, setDoctorNotes] = useState('');
  const [previewRx, setPreviewRx] = useState<Prescription | null>(null);

  const [mName, setMName] = useState('');
  const [mStrength, setMStrength] = useState('');
  const [mDosage, setMDosage] = useState('1 tablet');
  const [mRoute, setMRoute] = useState<MedicationItem['route']>('Oral');
  const [mFreq, setMFreq] = useState('1-0-1 (BD)');
  const [mDuration, setMDuration] = useState('5 days');
  const [mQty, setMQty] = useState('10 tablets');
  const [mInstr, setMInstr] = useState('After meals');

  const catalogMatches = medSearch.trim() ? MEDICINE_CATALOG.filter((m) => m.name.toLowerCase().includes(medSearch.toLowerCase())) : [];

  const handleAddMedicine = () => {
    if (!mName.trim() || !mStrength.trim()) {
      pushToast('error', 'Medicine name and strength are required.');
      return;
    }
    setItems((prev) => [...prev, { id: `m-${Date.now()}`, name: mName.trim(), strength: mStrength.trim(), dosage: mDosage, route: mRoute, frequency: mFreq, duration: mDuration, quantity: mQty, instructions: mInstr }]);
    setMName('');
    setMStrength('');
    setMedSearch('');
  };

  const handleSave = (status: 'Draft' | 'Signed') => {
    if (!activePatient || !diagnosis.trim() || items.length === 0) {
      pushToast('error', 'Select patient, enter diagnosis, and add at least one medicine.');
      return;
    }
    const res = savePrescription({ patientId: activePatient.id, doctorId: currentDoctor.id, diagnosis: diagnosis.trim(), date: TODAY, items, followUpDate: followUpDate || undefined, doctorNotes: doctorNotes.trim() || undefined, status });
    if (res.ok) {
      setItems([]);
      setDoctorNotes('');
      setFollowUpDate('');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pb-6">
      <section className="lg:col-span-8 glass-card rounded-[22px] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-[20px] font-bold text-[#172033]">Digital Prescription Workspace</h1>
            <p className="text-[12.5px] text-[#64748B]">Create, preview, sign, and export A4 prescriptions</p>
          </div>
          <span className="text-[12.5px] font-medium text-[#64748B]">Prescriber: <strong className="text-[#172033]">{currentDoctor.name}</strong></span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <select value={patientId} onChange={(e) => { setPatientId(e.target.value); const p = patients.find((pat) => pat.id === e.target.value); if (p) setDiagnosis(p.currentDiagnosis); }} className="px-3 py-2 text-[13px] rounded-xl border border-[#E0F2FE] bg-white">
            {patients.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.uhid})</option>)}
          </select>
          <input type="text" placeholder="Diagnosis *" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} className="px-3 py-2 text-[13px] rounded-xl border border-[#E0F2FE] bg-white" />
        </div>

        {activePatient && (
          <div className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-[12.5px] ${activePatient.allergies[0] === 'No Known Drug Allergies' ? 'bg-[#DCFCE7]/60 border-[#BBF7D0] text-[#15803D]' : 'bg-[#FEE2E2] border-[#FECACA] text-[#991B1B]'}`}>
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span><strong>Recorded Allergies:</strong> {activePatient.allergies.join(', ')}</span>
          </div>
        )}

        <div className="p-4 rounded-2xl bg-[#F0F9FF]/70 border border-[#BAE6FD] space-y-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input type="text" value={medSearch} onChange={(e) => setMedSearch(e.target.value)} placeholder="Search medicine catalog (Metformin, Telmisartan, Paracetamol...)" className="w-full pl-8 pr-3 py-1.5 text-[12.5px] rounded-xl border border-[#E0F2FE] bg-white" />
            {catalogMatches.length > 0 && (
              <div className="absolute left-0 right-0 mt-1 bg-white border border-[#BAE6FD] rounded-xl shadow-md z-20 max-h-40 overflow-y-auto">
                {catalogMatches.map((m) => (
                  <button key={m.name} type="button" onClick={() => { setMName(m.name); setMStrength(m.strength); setMRoute(m.defaultRoute); setMFreq(m.defaultFreq); setMedSearch(''); }} className="w-full text-left px-3 py-2 text-[12.5px] hover:bg-[#E0F2FE]/60 flex justify-between cursor-pointer">
                    <span className="font-semibold">{m.name}</span>
                    <span className="text-[#64748B]">{m.strength} • {m.defaultFreq}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <input type="text" placeholder="Medicine Name *" value={mName} onChange={(e) => setMName(e.target.value)} className="px-2.5 py-1.5 text-[12.5px] rounded-lg border border-[#E5E7EB] bg-white" />
            <input type="text" placeholder="Strength *" value={mStrength} onChange={(e) => setMStrength(e.target.value)} className="px-2.5 py-1.5 text-[12.5px] rounded-lg border border-[#E5E7EB] bg-white" />
            <input type="text" placeholder="Dosage" value={mDosage} onChange={(e) => setMDosage(e.target.value)} className="px-2.5 py-1.5 text-[12.5px] rounded-lg border border-[#E5E7EB] bg-white" />
            <select value={mRoute} onChange={(e) => setMRoute(e.target.value as MedicationItem['route'])} className="px-2.5 py-1.5 text-[12.5px] rounded-lg border border-[#E5E7EB] bg-white">
              <option value="Oral">Oral</option><option value="IV">IV</option><option value="IM">IM</option><option value="SC">SC</option><option value="Topical">Topical</option><option value="Inhalation">Inhalation</option>
            </select>
            <input type="text" placeholder="Frequency" value={mFreq} onChange={(e) => setMFreq(e.target.value)} className="px-2.5 py-1.5 text-[12.5px] rounded-lg border border-[#E5E7EB] bg-white" />
            <input type="text" placeholder="Duration" value={mDuration} onChange={(e) => setMDuration(e.target.value)} className="px-2.5 py-1.5 text-[12.5px] rounded-lg border border-[#E5E7EB] bg-white" />
            <input type="text" placeholder="Quantity" value={mQty} onChange={(e) => setMQty(e.target.value)} className="px-2.5 py-1.5 text-[12.5px] rounded-lg border border-[#E5E7EB] bg-white" />
            <input type="text" placeholder="Instructions" value={mInstr} onChange={(e) => setMInstr(e.target.value)} className="px-2.5 py-1.5 text-[12.5px] rounded-lg border border-[#E5E7EB] bg-white" />
          </div>
          <button type="button" onClick={handleAddMedicine} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0369A1] text-[12px] font-semibold cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Add Medicine
          </button>
        </div>

        {items.length > 0 && (
          <div className="overflow-x-auto border border-[#E0F2FE] rounded-xl bg-white">
            <table className="w-full text-left text-[12.5px]">
              <thead className="bg-[#F0F9FF] border-b border-[#E0F2FE] text-[#64748B]">
                <tr><th className="py-2 px-3">Medicine</th><th className="py-2 px-3">Dosage</th><th className="py-2 px-3">Frequency</th><th className="py-2 px-3">Duration</th><th className="py-2 px-3 text-right">Remove</th></tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2 px-3 font-semibold">{item.name} {item.strength}</td>
                    <td className="py-2 px-3">{item.dosage} ({item.route})</td>
                    <td className="py-2 px-3">{item.frequency}</td>
                    <td className="py-2 px-3">{item.duration}</td>
                    <td className="py-2 px-3 text-right">
                      <button type="button" onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))} className="p-1 text-[#B91C1C] hover:bg-[#FEE2E2] rounded-lg cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} className="px-3 py-2 text-[13px] rounded-xl border border-[#E0F2FE] bg-white" />
          <input type="text" placeholder="Doctor Notes / Advice..." value={doctorNotes} onChange={(e) => setDoctorNotes(e.target.value)} className="sm:col-span-2 px-3 py-2 text-[13px] rounded-xl border border-[#E0F2FE] bg-white" />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[#E0F2FE]">
          <button type="button" onClick={() => handleSave('Draft')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#E0F2FE] text-[13px] font-medium cursor-pointer"><Save className="w-4 h-4" /> Save Draft</button>
          <button type="button" onClick={() => handleSave('Signed')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0891B2] hover:bg-[#0E7490] text-white text-[13px] font-semibold cursor-pointer"><FileSignature className="w-4 h-4" /> Sign Prescription</button>
        </div>
      </section>

      <aside className="lg:col-span-4 glass-card rounded-[22px] p-5 space-y-3">
        <h2 className="text-[16px] font-bold text-[#172033]">Prescription History ({prescriptions.length})</h2>
        <div className="space-y-2.5">
          {prescriptions.map((rx) => {
            const p = patients.find((pat) => pat.id === rx.patientId);
            const doc = doctors.find((d) => d.id === rx.doctorId) ?? currentDoctor;
            return (
              <div key={rx.id} className="p-3.5 rounded-2xl border border-[#E0F2FE] bg-white/90 space-y-2">
                <div className="flex items-center justify-between"><span className="text-[12px] font-bold text-[#0891B2]">{rx.rxNumber}</span><StatusBadge status={rx.status} /></div>
                <p className="text-[13px] font-bold text-[#172033]">{p?.name}</p>
                <p className="text-[11.5px] text-[#64748B]">{rx.date} • {rx.items.length} medicine(s)</p>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => setPreviewRx(rx)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F0F9FF] hover:bg-[#E0F2FE] text-[11.5px] font-medium cursor-pointer"><Eye className="w-3.5 h-3.5" /> Preview</button>
                  {rx.status === 'Draft' && <button type="button" onClick={() => signPrescription(rx.id)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#15803D] text-[11.5px] font-semibold cursor-pointer"><FileSignature className="w-3.5 h-3.5" /> Sign</button>}
                  {p && <button type="button" onClick={() => exportPrescriptionPDF(rx, p, doc)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0369A1] text-[11.5px] font-semibold cursor-pointer"><Download className="w-3.5 h-3.5" /> PDF</button>}
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      <Modal open={!!previewRx} onClose={() => setPreviewRx(null)} title={`Prescription – ${previewRx?.rxNumber}`} size="xl">
        {previewRx && (() => {
          const p = patients.find((pat) => pat.id === previewRx.patientId);
          const doc = doctors.find((d) => d.id === previewRx.doctorId) ?? currentDoctor;
          if (!p) return null;
          return (
            <div className="space-y-4">
              <div className="border border-[#E0F2FE] rounded-2xl p-6 bg-white space-y-4">
                <div className="flex justify-between items-start border-b border-[#E5E7EB] pb-4">
                  <div><h3 className="text-[18px] font-bold text-[#0891B2]">BloomLife Hospital</h3><p className="text-[12px] text-[#64748B]">Department of General Medicine &amp; General Surgeries</p></div>
                  <div className="text-right text-[12px]"><p className="font-bold">{doc.name}</p><p className="text-[#64748B]">{doc.qualification}</p></div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[12.5px] bg-[#F0F9FF] p-3 rounded-xl">
                  <p><strong>Patient:</strong> {p.name} ({p.age}Y / {p.gender})</p><p><strong>UHID:</strong> {p.uhid} | <strong>Date:</strong> {previewRx.date}</p>
                  <p><strong>Diagnosis:</strong> {previewRx.diagnosis}</p><p><strong>Allergies:</strong> {p.allergies.join(', ')}</p>
                </div>
                <table className="w-full text-left text-[12.5px]">
                  <thead><tr className="bg-[#0891B2] text-white"><th className="py-2 px-3">#</th><th className="py-2 px-3">Medicine</th><th className="py-2 px-3">Dosage</th><th className="py-2 px-3">Frequency</th><th className="py-2 px-3">Duration</th><th className="py-2 px-3">Instructions</th></tr></thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {previewRx.items.map((it, idx) => (
                      <tr key={it.id}><td className="py-2 px-3">{idx + 1}</td><td className="py-2 px-3 font-semibold">{it.name} {it.strength}</td><td className="py-2 px-3">{it.dosage} ({it.route})</td><td className="py-2 px-3">{it.frequency}</td><td className="py-2 px-3">{it.duration}</td><td className="py-2 px-3">{it.instructions}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E5E7EB] text-[12.5px] cursor-pointer"><Printer className="w-4 h-4" /> Print</button>
                <button type="button" onClick={() => exportPrescriptionPDF(previewRx, p, doc)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0891B2] text-white text-[12.5px] font-semibold cursor-pointer"><Download className="w-4 h-4" /> Download A4 PDF</button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
};
