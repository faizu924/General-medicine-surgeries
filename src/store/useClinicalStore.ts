import { create } from 'zustand';
import {
  SEED_ALERTS,
  SEED_APPOINTMENTS,
  SEED_DOCTORS,
  SEED_FOLLOWUPS,
  SEED_IMAGING,
  SEED_INPATIENTS,
  SEED_LAB_ORDERS,
  SEED_NOTIFICATIONS,
  SEED_PATIENTS,
  SEED_PRESCRIPTIONS,
  SEED_SURGERIES,
  TODAY,
} from '../data/seedData';
import { dispatchHospitalEvent } from '../services/hospitalApi';
import type {
  Appointment,
  AppointmentStatus,
  AppNotification,
  ClinicalAlert,
  ClinicalNote,
  Doctor,
  FollowUp,
  FollowUpStatus,
  ImagingOrder,
  IntraOpRecord,
  Inpatient,
  LabOrder,
  Patient,
  PostOpRecord,
  PreOpAssessment,
  Prescription,
  Surgery,
  VitalsRecord,
  WardRoundNote,
} from '../types/clinical';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface ClinicalStoreState {
  currentDoctor: Doctor;
  doctors: Doctor[];
  patients: Patient[];
  selectedPatientId: string;
  appointments: Appointment[];
  labOrders: LabOrder[];
  imagingOrders: ImagingOrder[];
  surgeries: Surgery[];
  inpatients: Inpatient[];
  prescriptions: Prescription[];
  followUps: FollowUp[];
  alerts: ClinicalAlert[];
  notifications: AppNotification[];
  toasts: ToastMessage[];
  isLoggedOut: boolean;

  pushToast: (type: ToastMessage['type'], text: string) => void;
  dismissToast: (id: string) => void;
  setSelectedPatientId: (id: string) => void;
  setLoggedOut: (val: boolean) => void;

  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  acknowledgeAlert: (id: string) => void;
  escalateAlert: (id: string) => void;
  addAlert: (alert: Omit<ClinicalAlert, 'id' | 'timestamp' | 'acknowledged'>) => void;

  addPatient: (patient: Omit<Patient, 'id' | 'uhid' | 'avatar' | 'dob' | 'vitalsHistory' | 'clinicalNotes' | 'admissionHistory' | 'documents' | 'currentMedications' | 'nurseMessages'>) => { ok: boolean; error?: string; patient?: Patient };
  addClinicalNote: (patientId: string, note: Omit<ClinicalNote, 'id'>) => void;
  addVitals: (patientId: string, vitals: Omit<VitalsRecord, 'id'>) => void;
  sendNurseMessage: (patientId: string, text: string) => void;

  addAppointment: (apt: Omit<Appointment, 'id' | 'status'>) => { ok: boolean; error?: string };
  updateAppointmentStatus: (id: string, status: AppointmentStatus) => void;
  rescheduleAppointment: (id: string, date: string, time: string) => void;
  completeConsultation: (payload: {
    appointmentId?: string;
    patientId: string;
    chiefComplaints: string;
    hpi: string;
    vitals: Omit<VitalsRecord, 'id'>;
    examination: string;
    diagnosis: string;
    investigationsNote: string;
    treatmentPlan: string;
    followUpDate?: string;
    followUpInstructions: string;
  }) => void;

  orderLabTest: (order: Omit<LabOrder, 'id' | 'orderNumber' | 'sampleStatus' | 'reportStatus' | 'category'> & { category?: string }) => { ok: boolean; error?: string };
  markLabReviewed: (id: string) => void;
  cancelLabOrder: (id: string) => void;

  requestImaging: (order: Omit<ImagingOrder, 'id' | 'requestNumber' | 'status'>) => { ok: boolean; error?: string };
  markImagingReviewed: (id: string) => void;
  cancelImaging: (id: string) => void;

  scheduleSurgery: (data: Omit<Surgery, 'id' | 'surgeryCode' | 'status' | 'preOp' | 'intraOp' | 'postOp'>) => { ok: boolean; error?: string };
  rescheduleSurgery: (id: string, date: string, time: string, ot: Surgery['operatingTheatre']) => { ok: boolean; error?: string };
  savePreOpAssessment: (id: string, preOp: PreOpAssessment) => void;
  startSurgery: (id: string) => { ok: boolean; error?: string };
  recordIntraOp: (id: string, intraOp: IntraOpRecord) => void;
  completeSurgery: (id: string, postOp?: Partial<PostOpRecord>) => { ok: boolean; error?: string };
  savePostOpCare: (id: string, postOp: PostOpRecord) => void;
  cancelSurgery: (id: string) => void;

  recordWardRound: (inpatientId: string, round: Omit<WardRoundNote, 'id'>) => void;
  requestBedTransfer: (inpatientId: string, targetWard: string, reason: string) => void;
  prepareDischargeSummary: (inpatientId: string, summary: NonNullable<Inpatient['dischargeSummary']>) => void;
  markDischargeReady: (inpatientId: string) => void;

  savePrescription: (rx: Omit<Prescription, 'id' | 'rxNumber'>) => { ok: boolean; rx?: Prescription };
  updatePrescription: (id: string, updates: Partial<Prescription>) => void;
  signPrescription: (id: string) => void;

  scheduleFollowUp: (fu: Omit<FollowUp, 'id' | 'status'>) => { ok: boolean; error?: string };
  rescheduleFollowUp: (id: string, scheduledDate: string) => void;
  updateFollowUpStatus: (id: string, status: FollowUpStatus) => void;
}

function parseTimeToMins(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function checkSurgeryConflict(
  surgeries: Surgery[],
  date: string,
  time: string,
  durationMins: number,
  ot: Surgery['operatingTheatre'],
  surgeonId: string,
  excludeId?: string
): string | null {
  const newStart = parseTimeToMins(time);
  const newEnd = newStart + durationMins;
  for (const s of surgeries) {
    if (s.id === excludeId || s.status === 'Cancelled' || s.scheduledDate !== date) continue;
    const sStart = parseTimeToMins(s.scheduledTime);
    const sEnd = sStart + s.estimatedDurationMins;
    if (!(newStart < sEnd && newEnd > sStart)) continue;
    if (s.operatingTheatre === ot) return `Operating theatre ${ot} is already booked at ${s.scheduledTime}.`;
    if (s.surgeonId === surgeonId) return `Surgeon already has ${s.procedureName} at ${s.scheduledTime}.`;
  }
  return null;
}

export const useClinicalStore = create<ClinicalStoreState>((set, get) => ({
  currentDoctor: SEED_DOCTORS[0],
  doctors: SEED_DOCTORS,
  patients: SEED_PATIENTS,
  selectedPatientId: SEED_PATIENTS[0].id,
  appointments: SEED_APPOINTMENTS,
  labOrders: SEED_LAB_ORDERS,
  imagingOrders: SEED_IMAGING,
  surgeries: SEED_SURGERIES,
  inpatients: SEED_INPATIENTS,
  prescriptions: SEED_PRESCRIPTIONS,
  followUps: SEED_FOLLOWUPS,
  alerts: SEED_ALERTS,
  notifications: SEED_NOTIFICATIONS,
  toasts: [],
  isLoggedOut: false,

  pushToast: (type, text) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts, { id, type, text }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 3500);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  setSelectedPatientId: (id) => set({ selectedPatientId: id }),
  setLoggedOut: (val) => set({ isLoggedOut: val }),

  markNotificationRead: (id) =>
    set((s) => ({ notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
  markAllNotificationsRead: () =>
    set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
  acknowledgeAlert: (id) =>
    set((s) => ({ alerts: s.alerts.map((a) => (a.id === id ? { ...a, acknowledged: true } : a)) })),

  escalateAlert: (id) =>
    set((s) => ({ alerts: s.alerts.map((a) => (a.id === id ? { ...a, severity: 'high' } : a)) })),

  addAlert: (alert) => {
    const newAlert: ClinicalAlert = {
      ...alert,
      id: `alt-${Date.now()}`,
      timestamp: `${TODAY} ${new Date().toTimeString().slice(0, 5)}`,
      acknowledged: false,
    };
    set((s) => ({ alerts: [newAlert, ...s.alerts] }));
    get().pushToast('info', 'Clinical alert added.');
  },

  addPatient: (data) => {
    const duplicate = get().patients.find(
      (p) => p.mobile.replace(/\s+/g, '') === data.mobile.replace(/\s+/g, '') && p.name.toLowerCase() === data.name.toLowerCase()
    );
    if (duplicate) return { ok: false, error: `Patient ${duplicate.name} (${duplicate.uhid}) already exists.` };
    const nextNum = 101 + get().patients.length;
    const newPatient: Patient = {
      ...data,
      id: `pat-${Date.now()}`,
      uhid: `BLH260${nextNum}`,
      avatar: `/avatars/patient-${(get().patients.length % 5) + 1}.jpg`,
      dob: '01 Jan 1980',
      currentMedications: [],
      vitalsHistory: [],
      clinicalNotes: [],
      admissionHistory: [],
      documents: [],
      nurseMessages: [],
    };
    set((s) => ({ patients: [newPatient, ...s.patients], selectedPatientId: newPatient.id }));
    dispatchHospitalEvent('emr', `Registered patient ${newPatient.uhid}`);
    get().pushToast('success', `Patient ${newPatient.name} (${newPatient.uhid}) registered.`);
    return { ok: true, patient: newPatient };
  },

  addClinicalNote: (patientId, note) => {
    const fullNote: ClinicalNote = { ...note, id: `cn-${Date.now()}` };
    set((s) => ({
      patients: s.patients.map((p) => (p.id === patientId ? { ...p, clinicalNotes: [fullNote, ...p.clinicalNotes] } : p)),
    }));
    get().pushToast('success', 'Clinical note added to EMR.');
  },

  addVitals: (patientId, vitals) => {
    const fullVitals: VitalsRecord = { ...vitals, id: `v-${Date.now()}` };
    set((s) => ({
      patients: s.patients.map((p) => (p.id === patientId ? { ...p, vitalsHistory: [fullVitals, ...p.vitalsHistory] } : p)),
    }));
    get().pushToast('success', 'Vitals recorded.');
  },

  sendNurseMessage: (patientId, text) => {
    const doc = get().currentDoctor;
    const msg = {
      id: `nm-${Date.now()}`,
      sender: doc.name,
      role: 'Doctor' as const,
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    set((s) => ({
      patients: s.patients.map((p) => (p.id === patientId ? { ...p, nurseMessages: [...p.nurseMessages, msg] } : p)),
    }));
  },

  addAppointment: (apt) => {
    const duplicate = get().appointments.find(
      (a) => a.patientId === apt.patientId && a.date === apt.date && a.time === apt.time && a.status !== 'Cancelled'
    );
    if (duplicate) return { ok: false, error: 'Duplicate appointment for this patient at the same time.' };
    const newApt: Appointment = { ...apt, id: `apt-${Date.now()}`, status: 'Scheduled' };
    set((s) => ({ appointments: [newApt, ...s.appointments] }));
    dispatchHospitalEvent('frontDesk', `Booked OPD appointment`);
    get().pushToast('success', 'Appointment scheduled.');
    return { ok: true };
  },

  updateAppointmentStatus: (id, status) => {
    set((s) => ({ appointments: s.appointments.map((a) => (a.id === id ? { ...a, status } : a)) }));
    get().pushToast('info', `Appointment marked ${status}.`);
  },

  rescheduleAppointment: (id, date, time) => {
    set((s) => ({
      appointments: s.appointments.map((a) => (a.id === id ? { ...a, date, time, status: 'Scheduled' } : a)),
    }));
    get().pushToast('success', `Rescheduled to ${date} ${time}.`);
  },

  completeConsultation: (payload) => {
    const doctor = get().currentDoctor;
    const nowStr = `${TODAY} ${new Date().toTimeString().slice(0, 5)}`;
    const newNote: ClinicalNote = {
      id: `cn-${Date.now()}`,
      date: nowStr,
      author: doctor.name,
      type: 'OPD Consultation',
      chiefComplaints: payload.chiefComplaints,
      historyOfPresentIllness: payload.hpi,
      examination: payload.examination,
      diagnosis: payload.diagnosis,
      plan: payload.treatmentPlan,
      followUpInstructions: payload.followUpInstructions,
      notes: payload.investigationsNote ? `Investigations: ${payload.investigationsNote}` : payload.treatmentPlan,
    };
    const newVitals: VitalsRecord = { ...payload.vitals, id: `v-${Date.now()}` };
    set((s) => ({
      patients: s.patients.map((p) =>
        p.id === payload.patientId
          ? {
              ...p,
              currentDiagnosis: payload.diagnosis || p.currentDiagnosis,
              vitalsHistory: [newVitals, ...p.vitalsHistory],
              clinicalNotes: [newNote, ...p.clinicalNotes],
            }
          : p
      ),
      appointments: payload.appointmentId
        ? s.appointments.map((a) => (a.id === payload.appointmentId ? { ...a, status: 'Completed' } : a))
        : s.appointments,
    }));
    if (payload.followUpDate) {
      set((s) => ({
        followUps: [
          {
            id: `fu-${Date.now()}`,
            patientId: payload.patientId,
            diagnosis: payload.diagnosis,
            previousVisitDate: TODAY,
            reason: 'Medication review',
            scheduledDate: payload.followUpDate!,
            assignedDoctorId: doctor.id,
            status: 'Upcoming',
            notes: payload.followUpInstructions,
          },
          ...s.followUps,
        ],
      }));
    }
    get().pushToast('success', 'Consultation saved to patient EMR.');
  },

  orderLabTest: (order) => {
    const duplicate = get().labOrders.find(
      (l) => l.patientId === order.patientId && l.investigation === order.investigation && l.requestedDate === order.requestedDate && l.reportStatus !== 'Cancelled'
    );
    if (duplicate) return { ok: false, error: `${order.investigation} already ordered for this date.` };
    const orderNum = `LAB-2612-${String(get().labOrders.length + 1).padStart(3, '0')}`;
    const newOrder: LabOrder = {
      ...order,
      category: order.category || 'Clinical Lab',
      id: `lab-${Date.now()}`,
      orderNumber: orderNum,
      sampleStatus: 'Pending Collection',
      reportStatus: 'Pending',
    };
    set((s) => ({ labOrders: [newOrder, ...s.labOrders] }));
    get().pushToast('success', `Lab order ${orderNum} created.`);
    return { ok: true };
  },

  markLabReviewed: (id) => {
    const docName = get().currentDoctor.name;
    set((s) => ({ labOrders: s.labOrders.map((l) => (l.id === id ? { ...l, reportStatus: 'Reviewed', reviewedBy: docName } : l)) }));
    get().pushToast('success', 'Lab report marked as reviewed.');
  },

  cancelLabOrder: (id) => {
    set((s) => ({ labOrders: s.labOrders.map((l) => (l.id === id ? { ...l, reportStatus: 'Cancelled' } : l)) }));
    get().pushToast('info', 'Lab order cancelled.');
  },

  requestImaging: (order) => {
    const duplicate = get().imagingOrders.find(
      (i) => i.patientId === order.patientId && i.modality === order.modality && i.requestedDate === order.requestedDate && i.status !== 'Cancelled'
    );
    if (duplicate) return { ok: false, error: `${order.modality} already requested for this date.` };
    const reqNum = `IMG-2612-${String(get().imagingOrders.length + 1).padStart(3, '0')}`;
    const newImg: ImagingOrder = { ...order, id: `img-${Date.now()}`, requestNumber: reqNum, status: 'Requested' };
    set((s) => ({ imagingOrders: [newImg, ...s.imagingOrders] }));
    get().pushToast('success', `Imaging request ${reqNum} submitted.`);
    return { ok: true };
  },

  markImagingReviewed: (id) => {
    const docName = get().currentDoctor.name;
    set((s) => ({ imagingOrders: s.imagingOrders.map((i) => (i.id === id ? { ...i, status: 'Reviewed', reviewedBy: docName } : i)) }));
    get().pushToast('success', 'Imaging report marked reviewed.');
  },

  cancelImaging: (id) => {
    set((s) => ({ imagingOrders: s.imagingOrders.map((i) => (i.id === id ? { ...i, status: 'Cancelled' } : i)) }));
    get().pushToast('info', 'Imaging request cancelled.');
  },

  scheduleSurgery: (data) => {
    const conflict = checkSurgeryConflict(get().surgeries, data.scheduledDate, data.scheduledTime, data.estimatedDurationMins, data.operatingTheatre, data.surgeonId);
    if (conflict) return { ok: false, error: conflict };
    const code = `OT-2612-${String(get().surgeries.length + 1).padStart(2, '0')}`;
    const newSurgery: Surgery = {
      ...data,
      id: `surg-${Date.now()}`,
      surgeryCode: code,
      status: 'Pre-op Pending',
      preOp: { completed: false, medicalHistoryReviewed: false, allergyVerified: false, investigationsReviewed: false, anaesthesiaAssessment: '', asaClass: 'ASA I', fastingStatus: 'Not Fasted', consentVerified: false, siteVerified: false, bloodAvailability: 'Not Required', preOpClearance: false, safetyChecklistCompleted: false },
      intraOp: { recorded: false, procedurePerformed: '', surgicalTeam: '', startTime: '', endTime: '', anaesthesiaDetails: '', operativeFindings: '', estimatedBloodLossMl: 0, specimenDetails: '', complications: '', operativeNotes: '' },
      postOp: { recorded: false, recoveryStatus: 'Stable', vitals: '', painScore: 0, woundCondition: '', drainStatus: '', fluidBalance: '', postOpMedications: '', complications: '', recoveryInstructions: '', followUpPlan: '' },
    };
    set((s) => ({ surgeries: [newSurgery, ...s.surgeries] }));
    get().pushToast('success', `Surgery ${code} scheduled in ${data.operatingTheatre}.`);
    return { ok: true };
  },

  rescheduleSurgery: (id, date, time, ot) => {
    const existing = get().surgeries.find((s) => s.id === id);
    if (!existing) return { ok: false, error: 'Surgery not found.' };
    const conflict = checkSurgeryConflict(get().surgeries, date, time, existing.estimatedDurationMins, ot, existing.surgeonId, id);
    if (conflict) return { ok: false, error: conflict };
    set((s) => ({ surgeries: s.surgeries.map((surg) => (surg.id === id ? { ...surg, scheduledDate: date, scheduledTime: time, operatingTheatre: ot } : surg)) }));
    get().pushToast('success', `Surgery rescheduled to ${date} ${time}.`);
    return { ok: true };
  },

  savePreOpAssessment: (id, preOp) => {
    const isCleared =
      preOp.medicalHistoryReviewed &&
      preOp.allergyVerified &&
      preOp.investigationsReviewed &&
      preOp.consentVerified &&
      preOp.siteVerified &&
      preOp.preOpClearance &&
      preOp.safetyChecklistCompleted &&
      preOp.fastingStatus !== 'Not Fasted';
    set((s) => ({
      surgeries: s.surgeries.map((surg) =>
        surg.id === id
          ? { ...surg, preOp: { ...preOp, completed: isCleared, assessedAt: `${TODAY} ${new Date().toTimeString().slice(0, 5)}` }, status: isCleared ? 'Cleared for Surgery' : 'Pre-op Pending' }
          : surg
      ),
    }));
    get().pushToast(isCleared ? 'success' : 'info', isCleared ? 'Cleared for surgery.' : 'Pre-op saved (pending clearance).');
  },

  startSurgery: (id) => {
    const surg = get().surgeries.find((s) => s.id === id);
    if (!surg) return { ok: false, error: 'Surgery not found.' };
    if (!surg.preOp.preOpClearance || !surg.preOp.safetyChecklistCompleted) {
      return { ok: false, error: 'Clinician pre-op clearance and safety checklist must be completed first.' };
    }
    set((s) => ({ surgeries: s.surgeries.map((item) => (item.id === id ? { ...item, status: 'In Progress' } : item)) }));
    get().pushToast('success', `Surgery ${surg.surgeryCode} started.`);
    return { ok: true };
  },

  recordIntraOp: (id, intraOp) => {
    set((s) => ({ surgeries: s.surgeries.map((item) => (item.id === id ? { ...item, intraOp: { ...intraOp, recorded: true } } : item)) }));
    get().pushToast('success', 'Intra-operative notes saved.');
  },

  completeSurgery: (id, postOpInit) => {
    const surg = get().surgeries.find((s) => s.id === id);
    if (!surg) return { ok: false, error: 'Surgery not found.' };
    if (!surg.intraOp.recorded) return { ok: false, error: 'Please record intra-operative findings first.' };
    set((s) => ({
      surgeries: s.surgeries.map((item) =>
        item.id === id ? { ...item, status: 'Post-op Care', postOp: { ...item.postOp, ...postOpInit, recorded: true, updatedAt: `${TODAY} ${new Date().toTimeString().slice(0, 5)}` } } : item
      ),
      inpatients: s.inpatients.map((ip) => (ip.patientId === surg.patientId ? { ...ip, isPostOp: true, status: 'Post-Op' } : ip)),
      patients: s.patients.map((p) => (p.id === surg.patientId ? { ...p, status: 'Post-Op' } : p)),
    }));
    get().pushToast('success', 'Surgery completed; patient moved to Post-op Care.');
    return { ok: true };
  },

  savePostOpCare: (id, postOp) => {
    set((s) => ({
      surgeries: s.surgeries.map((item) =>
        item.id === id ? { ...item, status: postOp.recoveryStatus === 'Transferred to Ward' ? 'Completed' : 'Post-op Care', postOp: { ...postOp, recorded: true, updatedAt: `${TODAY} ${new Date().toTimeString().slice(0, 5)}` } } : item
      ),
    }));
    get().pushToast('success', 'Post-operative care updated.');
  },

  cancelSurgery: (id) => {
    set((s) => ({ surgeries: s.surgeries.map((item) => (item.id === id ? { ...item, status: 'Cancelled' } : item)) }));
    get().pushToast('info', 'Surgery cancelled.');
  },

  recordWardRound: (inpatientId, round) => {
    const ip = get().inpatients.find((i) => i.id === inpatientId);
    if (!ip) return;
    const fullRound: WardRoundNote = { ...round, id: `wr-${Date.now()}` };
    const note: ClinicalNote = {
      id: `cn-${Date.now()}`,
      date: round.date,
      author: round.doctorName,
      type: 'Ward Round',
      chiefComplaints: round.complaints,
      examination: round.examination,
      plan: round.treatmentPlan,
      notes: `${round.clinicalProgress} | I/O: ${round.fluidIntakeMl}/${round.fluidOutputMl} mL`,
    };
    set((s) => ({
      inpatients: s.inpatients.map((item) =>
        item.id === inpatientId ? { ...item, lastWardRound: round.date, wardRounds: [fullRound, ...item.wardRounds], status: item.isPostOp ? 'Post-Op' : 'Admitted' } : item
      ),
      patients: s.patients.map((p) =>
        p.id === ip.patientId ? { ...p, vitalsHistory: [round.vitals, ...p.vitalsHistory], clinicalNotes: [note, ...p.clinicalNotes] } : p
      ),
    }));
    get().pushToast('success', 'Ward round documented.');
  },

  requestBedTransfer: (inpatientId, targetWard, reason) => {
    set((s) => ({
      inpatients: s.inpatients.map((ip) =>
        ip.id === inpatientId ? { ...ip, pendingBedTransfer: { targetWard, reason, requestedAt: `${TODAY} ${new Date().toTimeString().slice(0, 5)}`, status: 'Pending Front Desk' } } : ip
      ),
    }));
    get().pushToast('success', `Bed transfer to ${targetWard} requested.`);
  },

  prepareDischargeSummary: (inpatientId, summary) => {
    set((s) => ({ inpatients: s.inpatients.map((ip) => (ip.id === inpatientId ? { ...ip, dischargeSummary: summary } : ip)) }));
    get().pushToast('success', 'Discharge summary prepared.');
  },

  markDischargeReady: (inpatientId) => {
    set((s) => ({ inpatients: s.inpatients.map((ip) => (ip.id === inpatientId ? { ...ip, status: 'Discharge Ready' } : ip)) }));
    get().pushToast('success', 'Patient marked Discharge Ready.');
  },

  savePrescription: (rx) => {
    const rxNum = `RX-2612-${String(get().prescriptions.length + 1).padStart(3, '0')}`;
    const newRx: Prescription = {
      ...rx,
      id: `rx-${Date.now()}`,
      rxNumber: rxNum,
      signedAt: rx.status === 'Signed' ? `${TODAY} ${new Date().toTimeString().slice(0, 5)}` : undefined,
    };
    set((s) => ({
      prescriptions: [newRx, ...s.prescriptions],
      patients: rx.status === 'Signed' ? s.patients.map((p) => (p.id === rx.patientId ? { ...p, currentMedications: [...rx.items, ...p.currentMedications] } : p)) : s.patients,
    }));
    get().pushToast('success', rx.status === 'Signed' ? `Prescription ${rxNum} signed.` : `Draft ${rxNum} saved.`);
    return { ok: true, rx: newRx };
  },

  updatePrescription: (id, updates) => {
    set((s) => ({ prescriptions: s.prescriptions.map((r) => (r.id === id ? { ...r, ...updates } : r)) }));
    get().pushToast('success', 'Prescription updated.');
  },

  signPrescription: (id) => {
    const rx = get().prescriptions.find((r) => r.id === id);
    if (!rx) return;
    const nowStr = `${TODAY} ${new Date().toTimeString().slice(0, 5)}`;
    set((s) => ({
      prescriptions: s.prescriptions.map((r) => (r.id === id ? { ...r, status: 'Signed', signedAt: nowStr } : r)),
      patients: s.patients.map((p) => (p.id === rx.patientId ? { ...p, currentMedications: [...rx.items, ...p.currentMedications] } : p)),
    }));
    get().pushToast('success', `Prescription ${rx.rxNumber} signed.`);
  },

  scheduleFollowUp: (fu) => {
    const duplicate = get().followUps.find(
      (f) => f.patientId === fu.patientId && f.scheduledDate === fu.scheduledDate && f.reason === fu.reason && f.status !== 'Cancelled'
    );
    if (duplicate) return { ok: false, error: 'Follow-up already scheduled on this date.' };
    set((s) => ({ followUps: [{ ...fu, id: `fu-${Date.now()}`, status: 'Upcoming' }, ...s.followUps] }));
    get().pushToast('success', 'Follow-up scheduled.');
    return { ok: true };
  },

  rescheduleFollowUp: (id, scheduledDate) => {
    set((s) => ({ followUps: s.followUps.map((f) => (f.id === id ? { ...f, scheduledDate, status: 'Upcoming' } : f)) }));
    get().pushToast('success', `Rescheduled to ${scheduledDate}.`);
  },

  updateFollowUpStatus: (id, status) => {
    set((s) => ({ followUps: s.followUps.map((f) => (f.id === id ? { ...f, status } : f)) }));
    get().pushToast('info', `Follow-up marked ${status}.`);
  },
}));
