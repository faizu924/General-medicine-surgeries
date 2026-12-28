import React, { useState } from 'react';
import { ScanLine, Plus, Search, CheckCircle2, Printer, Download, XCircle, Stethoscope, ChevronLeft, ChevronRight } from 'lucide-react';
import { useClinicalStore } from '../store/useClinicalStore';
import { TODAY } from '../data/seedData';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { ConsultationModal } from '../components/ConsultationModal';
import { exportReportPDF } from '../utils/exportUtils';
import type { ImagingModality, ImagingOrder, PriorityLevel } from '../types/clinical';

const MODALITIES: ImagingModality[] = [
  'X-Ray',
  'Ultrasound Abdomen',
  'CT Abdomen',
  'CT Chest',
  'MRI',
  'Doppler Ultrasound',
  'Echocardiogram',
];

export const ImagingPage: React.FC = () => {
  const patients = useClinicalStore((s) => s.patients);
  const currentDoctor = useClinicalStore((s) => s.currentDoctor);
  const selectedPatientId = useClinicalStore((s) => s.selectedPatientId);
  const setSelectedPatientId = useClinicalStore((s) => s.setSelectedPatientId);
  const imagingOrders = useClinicalStore((s) => s.imagingOrders);
  const requestImaging = useClinicalStore((s) => s.requestImaging);
  const markImagingReviewed = useClinicalStore((s) => s.markImagingReviewed);
  const cancelImaging = useClinicalStore((s) => s.cancelImaging);
  const pushToast = useClinicalStore((s) => s.pushToast);

  const [patientSearch, setPatientSearch] = useState('');
  const [requestOpen, setRequestOpen] = useState(false);
  const [consultOpen, setConsultOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');
  const [activeSliceIdx, setActiveSliceIdx] = useState(0);

  const SCAN_VIEWS = [
    { label: 'View 1: Scout / Overview', tag: 'Series 101', detail: 'Primary anatomical survey', img: '/scans/chest-xray.jpg' },
    { label: 'View 2: Axial Plane', tag: 'Series 102', detail: 'Cross-sectional focus', img: '/scans/ct-abdomen.jpg' },
    { label: 'View 3: Sonogram', tag: 'Series 103', detail: 'Ultrasound sector view', img: '/scans/usg-abdomen.jpg' },
    { label: 'View 4: Doppler Flow', tag: 'Series 104', detail: 'Color vascular perfusion', img: '/scans/doppler-scan.jpg' },
    { label: 'View 5: Key Annotated', tag: 'Series 105', detail: 'Radiologist marker frame', img: '/scans/ct-abdomen.jpg' },
  ];

  const getPrimaryScanImg = (mod: ImagingModality, sliceIdx: number) => {
    if (sliceIdx > 0) return SCAN_VIEWS[sliceIdx].img;
    if (mod === 'X-Ray' || mod === 'CT Chest') return '/scans/chest-xray.jpg';
    if (mod === 'Ultrasound Abdomen') return '/scans/usg-abdomen.jpg';
    if (mod === 'Doppler Ultrasound' || mod === 'Echocardiogram') return '/scans/doppler-scan.jpg';
    return '/scans/ct-abdomen.jpg';
  };

  // Subtle per-patient visual differentiation (brightness/contrast/zoom/flip + PACS parameters)
  const getPatientScanStyle = (patId: string, sliceIdx: number) => {
    const seed = patId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) + sliceIdx * 17;
    const brightness = 0.92 + ((seed % 5) * 0.05);
    const contrast = 0.98 + ((seed % 4) * 0.06);
    const scale = 1.0 + ((seed % 3) * 0.05);
    const flip = seed % 2 === 1 && sliceIdx % 2 === 1 ? -1 : 1;
    return {
      transform: `scaleX(${flip}) scale(${scale.toFixed(2)})`,
      filter: `brightness(${brightness.toFixed(2)}) contrast(${contrast.toFixed(2)})`,
    };
  };

  const getPatientPacsMeta = (patId: string) => {
    const num = Number(patId.replace(/\D/g, '')) || 1;
    return {
      depth: `${12 + (num % 5)} cm`,
      gain: `${58 + (num * 3) % 24}%`,
      windowLevel: `WL ${40 + num * 5} / WW ${350 + num * 20}`,
    };
  };

  const [modality, setModality] = useState<ImagingModality>('X-Ray');
  const [bodyRegion, setBodyRegion] = useState('');
  const [indication, setIndication] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('Routine');
  const [requestedDate, setRequestedDate] = useState(TODAY);

  const filteredPatients = patients.filter((p) => {
    const q = patientSearch.toLowerCase();
    return !q || p.name.toLowerCase().includes(q) || p.uhid.toLowerCase().includes(q);
  });

  const activePatient = patients.find((p) => p.id === selectedPatientId) ?? patients[0];
  const patientStudies = imagingOrders.filter((i) => i.patientId === activePatient?.id);
  const activeStudy: ImagingOrder | undefined =
    patientStudies.find((s) => s.id === selectedOrderId) ?? patientStudies[0];

  const handleRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePatient || !bodyRegion.trim() || !indication.trim()) {
      pushToast('error', 'Body region and clinical indication are required.');
      return;
    }
    const res = requestImaging({
      patientId: activePatient.id,
      orderedById: currentDoctor.id,
      modality,
      bodyRegion: bodyRegion.trim(),
      clinicalIndication: indication.trim(),
      priority,
      requestedDate,
    });
    if (!res.ok) {
      pushToast('error', res.error || 'Duplicate request.');
      return;
    }
    setBodyRegion('');
    setIndication('');
    setRequestOpen(false);
  };

  return (
    <div className="space-y-4 pb-6">
      <div>
        <h1 className="text-[20px] font-bold text-[#172033]">Imaging</h1>
        <p className="text-[12.5px] text-[#64748B]">Manage and review diagnostic imaging studies (X-Ray, USG Abdomen, CT, MRI, Doppler)</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Patient List */}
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
                  onClick={() => {
                    setSelectedPatientId(p.id);
                    setSelectedOrderId('');
                  }}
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

        {/* Right Imaging Workspace */}
        {activePatient && (
          <section className="lg:col-span-9 glass-card rounded-[22px] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E0F2FE]">
              <div className="flex items-center gap-3">
                <img src={activePatient.avatar} alt={activePatient.name} className="w-12 h-12 rounded-2xl object-cover border border-white shadow-xs" />
                <div>
                  <h2 className="text-[17px] font-bold text-[#172033]">{activePatient.name}</h2>
                  <p className="text-[12px] text-[#64748B]">UHID: {activePatient.uhid} | {activePatient.age} Years, {activePatient.gender}</p>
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
                  onClick={() => setRequestOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#15803D] text-[12.5px] font-semibold transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Request Imaging
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {/* Imaging Orders List (Top) */}
              <div className="space-y-2">
                <h3 className="text-[13.5px] font-bold text-[#172033]">Imaging Orders ({patientStudies.length})</h3>
                {patientStudies.length === 0 ? (
                  <p className="text-[12.5px] text-[#64748B] py-5 text-center bg-white/70 rounded-2xl border border-[#E0F2FE]">
                    No imaging studies ordered for {activePatient.name}.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {patientStudies.map((img) => (
                      <div
                        key={img.id}
                        onClick={() => {
                          setSelectedOrderId(img.id);
                          setActiveSliceIdx(0);
                        }}
                        className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-center justify-between gap-2 ${
                          activeStudy?.id === img.id
                            ? 'bg-[#E0F2FE]/80 border-[#7DD3FC]'
                            : 'bg-white/90 border-[#E0F2FE] hover:bg-[#E0F2FE]/40'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-[13px] font-bold text-[#172033]">{img.modality} – {img.bodyRegion}</p>
                          <p className="text-[11px] text-[#64748B]">{img.requestNumber} • {img.requestedDate}</p>
                        </div>
                        <StatusBadge status={img.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Scan Photo Viewer & Report (Below Imaging Orders) */}
              {activeStudy && (
                <div className="p-4 rounded-2xl border border-[#BAE6FD] bg-white/90 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[15px] font-bold text-[#172033]">{activeStudy.modality} ({activeStudy.bodyRegion})</p>
                      <p className="text-[11.5px] text-[#64748B]">Report ID: {activeStudy.requestNumber}</p>
                    </div>
                    <StatusBadge status={activeStudy.status} />
                  </div>

                  {/* Main Scan Viewer with Previous / Next Buttons */}
                  <div className="rounded-xl bg-[#0F172A] text-white p-3.5 space-y-2.5 relative overflow-hidden border border-[#1E293B]">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#38BDF8] font-mono px-1">
                      <span>{activeStudy.modality.toUpperCase()} • {SCAN_VIEWS[activeSliceIdx].tag} ({activeSliceIdx + 1}/{SCAN_VIEWS.length})</span>
                      <span>{activePatient.name} • {activePatient.uhid} • {getPatientPacsMeta(activePatient.id).windowLevel}</span>
                    </div>

                    <div className="relative flex items-center justify-center bg-black rounded-lg overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setActiveSliceIdx((i) => (i === 0 ? SCAN_VIEWS.length - 1 : i - 1))}
                        className="absolute left-2.5 z-10 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/15 hover:bg-white/30 text-white text-[12px] font-semibold backdrop-blur-sm transition-all cursor-pointer"
                        aria-label="Previous scan"
                      >
                        <ChevronLeft className="w-4 h-4" /> Prev
                      </button>

                      <img
                        src={getPrimaryScanImg(activeStudy.modality, activeSliceIdx)}
                        alt={`${activeStudy.modality} illustrative scan`}
                        style={getPatientScanStyle(activePatient.id, activeSliceIdx)}
                        className="w-full h-64 object-contain rounded-lg transition-all duration-300"
                      />

                      <div className="absolute bottom-2 left-3 text-[10px] font-mono text-[#38BDF8]/80 pointer-events-none">
                        Depth: {getPatientPacsMeta(activePatient.id).depth} | Gain: {getPatientPacsMeta(activePatient.id).gain}
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveSliceIdx((i) => (i === SCAN_VIEWS.length - 1 ? 0 : i + 1))}
                        className="absolute right-2.5 z-10 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/15 hover:bg-white/30 text-white text-[12px] font-semibold backdrop-blur-sm transition-all cursor-pointer"
                        aria-label="Next scan"
                      >
                        Next <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-[#94A3B8] px-1">
                      <span>{SCAN_VIEWS[activeSliceIdx].label} • {activeStudy.bodyRegion}</span>
                      <span>Illustrative Prototype Sample</span>
                    </div>
                  </div>

                  {/* 5 Clickable Scan Thumbnail Cards */}
                  <div className="grid grid-cols-5 gap-2.5">
                    {SCAN_VIEWS.map((view, idx) => (
                      <button
                        key={view.tag}
                        type="button"
                        onClick={() => setActiveSliceIdx(idx)}
                        className={`p-1.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                          activeSliceIdx === idx
                            ? 'bg-[#0F172A] text-white border-[#38BDF8] ring-2 ring-[#38BDF8]/40'
                            : 'bg-[#1E293B]/90 text-[#CBD5E1] border-[#334155] hover:border-[#38BDF8]'
                        }`}
                      >
                        <img
                          src={idx === 0 ? getPrimaryScanImg(activeStudy.modality, 0) : view.img}
                          alt={view.tag}
                          style={getPatientScanStyle(activePatient.id, idx)}
                          className="w-full h-14 object-cover rounded-lg bg-black"
                        />
                        <span className="text-[10px] font-semibold leading-tight truncate w-full">{view.tag}</span>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] text-[12.5px] space-y-1">
                      <p className="font-bold text-[#0369A1]">Radiologist Findings</p>
                      <p className="text-[#172033]">{activeStudy.radiologistFindings ?? 'Awaiting radiologist report.'}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#DCFCE7]/60 border border-[#BBF7D0] text-[12.5px] space-y-1">
                      <p className="font-bold text-[#15803D]">Clinical Impression</p>
                      <p className="text-[#172033]">{activeStudy.clinicalImpression ?? 'Pending'}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    {activeStudy.status === 'Completed' && (
                      <button
                        type="button"
                        onClick={() => markImagingReviewed(activeStudy.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#15803D] text-[12px] font-semibold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Mark Reviewed
                      </button>
                    )}
                    {(activeStudy.status === 'Requested' || activeStudy.status === 'Scheduled') && (
                      <button
                        type="button"
                        onClick={() => cancelImaging(activeStudy.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FEE2E2] hover:bg-[#FECACA] text-[#B91C1C] text-[12px] font-semibold cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Cancel
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#E5E7EB] hover:bg-[#E0F2FE] text-[12px] font-medium cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" /> Print
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        exportReportPDF(
                          `${activeStudy.modality} Report`,
                          `Request ${activeStudy.requestNumber}`,
                          ['Field', 'Details'],
                          [
                            ['Patient', `${activePatient.name} (${activePatient.uhid})`],
                            ['Study', `${activeStudy.modality} - ${activeStudy.bodyRegion}`],
                            ['Findings', activeStudy.radiologistFindings || 'Pending'],
                            ['Impression', activeStudy.clinicalImpression || 'Pending'],
                          ]
                        )
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#0891B2] hover:bg-[#0E7490] text-white text-[12px] font-semibold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> PDF
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}
      </div>

      {/* Request Imaging Modal */}
      <Modal open={requestOpen} onClose={() => setRequestOpen(false)} title="Request Diagnostic Imaging" size="md">
        <form onSubmit={handleRequest} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#64748B] mb-1">Modality</label>
              <select value={modality} onChange={(e) => setModality(e.target.value as ImagingModality)} className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]">
                {MODALITIES.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#64748B] mb-1">Body Region *</label>
              <input type="text" required value={bodyRegion} onChange={(e) => setBodyRegion(e.target.value)} className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]" />
            </div>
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
            <textarea rows={2} required value={indication} onChange={(e) => setIndication(e.target.value)} className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#E5E7EB]" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setRequestOpen(false)} className="px-4 py-2 rounded-xl text-[13px] text-[#64748B] cursor-pointer">Cancel</button>
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-semibold bg-[#0891B2] text-white cursor-pointer">
              <ScanLine className="w-4 h-4" /> Submit Request
            </button>
          </div>
        </form>
      </Modal>

      {activePatient && <ConsultationModal open={consultOpen} onClose={() => setConsultOpen(false)} patientId={activePatient.id} />}
    </div>
  );
};
