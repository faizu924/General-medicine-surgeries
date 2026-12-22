export type Gender = 'Male' | 'Female' | 'Other';
export type PatientCareStatus = 'OPD' | 'IPD' | 'Post-Op' | 'Discharged';
export type PriorityLevel = 'Routine' | 'Urgent' | 'Emergency';

export interface Doctor {
  id: string;
  name: string;
  initials: string;
  specialization: string;
  department: 'General Medicine' | 'General Surgery';
  regNumber: string;
  qualification: string;
}

export interface VitalsRecord {
  id: string;
  recordedAt: string;
  bp: string;
  pulse: number;
  temp: number; // °F
  spo2: number; // %
  rr: number; // /min
  bloodSugar?: number; // mg/dL
  painScore?: number; // 0-10
}

export interface ClinicalNote {
  id: string;
  date: string;
  author: string;
  type: 'OPD Consultation' | 'Ward Round' | 'Pre-Op Note' | 'Post-Op Note' | 'Clinical Note';
  chiefComplaints?: string;
  historyOfPresentIllness?: string;
  examination?: string;
  diagnosis?: string;
  plan?: string;
  followUpInstructions?: string;
  notes: string;
}

export interface PatientDocument {
  id: string;
  title: string;
  category: 'Discharge Summary' | 'Lab Report' | 'Imaging Report' | 'Consent Form' | 'Referral';
  date: string;
  addedBy: string;
}

export interface AdmissionRecord {
  id: string;
  admissionDate: string;
  dischargeDate?: string;
  ward: string;
  bed: string;
  diagnosis: string;
  attendingDoctor: string;
  summary: string;
}

export interface MedicationItem {
  id: string;
  name: string;
  strength: string;
  dosage: string;
  route: 'Oral' | 'IV' | 'IM' | 'SC' | 'Topical' | 'Inhalation';
  frequency: string;
  duration: string;
  quantity: string;
  instructions: string;
}

export interface NurseMessage {
  id: string;
  sender: string;
  role: 'Nurse' | 'Doctor';
  text: string;
  time: string;
}

export interface Patient {
  id: string;
  uhid: string;
  name: string;
  avatar: string;
  age: number;
  gender: Gender;
  dob: string;
  mobile: string;
  bloodGroup: string;
  heightCm: number;
  weightKg: number;
  allergies: string[];
  currentDiagnosis: string;
  status: PatientCareStatus;
  existingConditions: string[];
  diabetesHistory: string;
  hypertensionHistory: string;
  previousSurgeries: string[];
  familyHistory: string;
  currentMedications: MedicationItem[];
  vitalsHistory: VitalsRecord[];
  clinicalNotes: ClinicalNote[];
  admissionHistory: AdmissionRecord[];
  documents: PatientDocument[];
  nurseMessages: NurseMessage[];
}

export type AppointmentStatus = 'Scheduled' | 'Arrived' | 'In Progress' | 'Completed' | 'Cancelled';
export type VisitType = 'New Consultation' | 'Follow-up' | 'Pre-op Review' | 'Post-op Review' | 'Emergency';

export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  department: 'General Medicine' | 'General Surgery';
  date: string;
  time: string;
  reason: string;
  visitType: VisitType;
  priority: PriorityLevel;
  status: AppointmentStatus;
  notes?: string;
}

export type LabInvestigationType =
  | 'Complete Blood Count (CBC)'
  | 'Liver Function Test (LFT)'
  | 'Renal Function Test (RFT)'
  | 'Fasting Blood Sugar'
  | 'HbA1c'
  | 'Lipid Profile'
  | 'Thyroid Function Test'
  | 'Urine Routine'
  | 'Serum Electrolytes'
  | 'CRP and ESR'
  | 'Blood Culture'
  | 'PT/INR'
  | 'Coagulation Profile'
  | 'Pre-operative Investigations';

export type SampleStatus = 'Pending Collection' | 'Collected' | 'In Lab' | 'Processed';
export type ReportStatus = 'Pending' | 'In Progress' | 'Ready' | 'Reviewed' | 'Cancelled';
export type LabFlag = 'Normal' | 'High' | 'Low' | 'Critical';

export interface LabResultParameter {
  parameter: string;
  value: string;
  unit: string;
  referenceRange: string;
  flag: LabFlag;
}

export interface LabOrder {
  id: string;
  orderNumber: string;
  patientId: string;
  orderedById: string;
  investigation: LabInvestigationType;
  category: string;
  clinicalIndication: string;
  priority: PriorityLevel;
  requestedDate: string;
  doctorNotes?: string;
  sampleStatus: SampleStatus;
  reportStatus: ReportStatus;
  results?: LabResultParameter[];
  reportedAt?: string;
  reviewedBy?: string;
}

export type ImagingModality =
  | 'X-Ray'
  | 'Ultrasound Abdomen'
  | 'CT Abdomen'
  | 'CT Chest'
  | 'MRI'
  | 'Doppler Ultrasound'
  | 'Echocardiogram';

export type ImagingStatus = 'Requested' | 'Scheduled' | 'Completed' | 'Reviewed' | 'Cancelled';

export interface ImagingOrder {
  id: string;
  requestNumber: string;
  patientId: string;
  orderedById: string;
  modality: ImagingModality;
  bodyRegion: string;
  clinicalIndication: string;
  priority: PriorityLevel;
  requestedDate: string;
  status: ImagingStatus;
  radiologistFindings?: string;
  clinicalImpression?: string;
  reportedAt?: string;
  reviewedBy?: string;
}

export type SurgeryStatus =
  | 'Scheduled'
  | 'Pre-op Pending'
  | 'Cleared for Surgery'
  | 'In Progress'
  | 'Post-op Care'
  | 'Completed'
  | 'Cancelled';

export type ASAClass = 'ASA I' | 'ASA II' | 'ASA III' | 'ASA IV' | 'ASA V';

export interface PreOpAssessment {
  completed: boolean;
  assessedBy?: string;
  assessedAt?: string;
  medicalHistoryReviewed: boolean;
  allergyVerified: boolean;
  investigationsReviewed: boolean;
  anaesthesiaAssessment: string;
  asaClass: ASAClass;
  fastingStatus: 'NPO > 8 hrs' | 'NPO 6 hrs' | 'Not Fasted';
  consentVerified: boolean;
  siteVerified: boolean;
  bloodAvailability: 'Not Required' | 'Cross-matched & Ready' | 'Pending';
  preOpClearance: boolean;
  safetyChecklistCompleted: boolean;
  notes?: string;
}

export interface IntraOpRecord {
  recorded: boolean;
  procedurePerformed: string;
  surgicalTeam: string;
  startTime: string;
  endTime: string;
  anaesthesiaDetails: string;
  operativeFindings: string;
  estimatedBloodLossMl: number;
  specimenDetails: string;
  complications: string;
  operativeNotes: string;
}

export interface PostOpRecord {
  recorded: boolean;
  recoveryStatus: 'Stable' | 'Under Observation' | 'Requires Review' | 'Transferred to Ward';
  vitals: string;
  painScore: number;
  woundCondition: string;
  drainStatus: string;
  fluidBalance: string;
  postOpMedications: string;
  complications: string;
  recoveryInstructions: string;
  followUpPlan: string;
  updatedAt?: string;
}

export interface Surgery {
  id: string;
  surgeryCode: string;
  patientId: string;
  procedureName: string;
  diagnosis: string;
  surgeryType: 'Elective' | 'Emergency' | 'Day Care';
  surgeonId: string;
  anaesthesiologist: string;
  anaesthesiaType: 'General' | 'Spinal' | 'Local' | 'Regional' | 'MAC';
  operatingTheatre: 'OT-1' | 'OT-2' | 'OT-3' | 'Minor OT';
  scheduledDate: string;
  scheduledTime: string;
  estimatedDurationMins: number;
  priority: PriorityLevel;
  status: SurgeryStatus;
  instructions?: string;
  preOp: PreOpAssessment;
  intraOp: IntraOpRecord;
  postOp: PostOpRecord;
}

export type InpatientStatus = 'Admitted' | 'Post-Op' | 'Requires Review' | 'Discharge Ready' | 'Discharged';

export interface WardRoundNote {
  id: string;
  date: string;
  doctorName: string;
  complaints: string;
  vitals: VitalsRecord;
  examination: string;
  clinicalProgress: string;
  fluidIntakeMl: number;
  fluidOutputMl: number;
  medicationReview: string;
  woundAssessment: string;
  investigationReview: string;
  treatmentPlan: string;
  nextReviewDate: string;
  notes: string;
}

export interface Inpatient {
  id: string;
  patientId: string;
  admissionDate: string;
  ward: string;
  bedNumber: string;
  diagnosis: string;
  assignedDoctorId: string;
  currentCondition: 'Stable' | 'Guarded' | 'Critical' | 'Improving';
  status: InpatientStatus;
  isPostOp: boolean;
  lastWardRound?: string;
  wardRounds: WardRoundNote[];
  pendingBedTransfer?: {
    targetWard: string;
    reason: string;
    requestedAt: string;
    status: 'Pending Front Desk' | 'Approved';
  };
  dischargeSummary?: {
    preparedAt: string;
    finalDiagnosis: string;
    courseInHospital: string;
    dischargeMedications: string;
    followUpPlan: string;
  };
}

export interface Prescription {
  id: string;
  rxNumber: string;
  patientId: string;
  doctorId: string;
  diagnosis: string;
  date: string;
  items: MedicationItem[];
  followUpDate?: string;
  doctorNotes?: string;
  status: 'Draft' | 'Signed';
  signedAt?: string;
}

export type FollowUpCategory =
  | 'Diabetes review'
  | 'Hypertension review'
  | 'Medication review'
  | 'Investigation review'
  | 'Post-operative review'
  | 'Wound dressing'
  | 'Suture removal'
  | 'Chronic disease monitoring';

export type FollowUpStatus = 'Upcoming' | 'Completed' | 'Overdue' | 'Cancelled';

export interface FollowUp {
  id: string;
  patientId: string;
  diagnosis: string;
  previousVisitDate: string;
  reason: FollowUpCategory;
  scheduledDate: string;
  assignedDoctorId: string;
  status: FollowUpStatus;
  notes?: string;
}

export interface ClinicalAlert {
  id: string;
  patientId: string;
  category: 'Critical Lab' | 'Abnormal Vitals' | 'Pre-Op Clearance' | 'Post-Op Review';
  title: string;
  description: string;
  severity: 'high' | 'medium';
  targetRoute: string;
  timestamp: string;
  acknowledged: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  route?: string;
  patientId?: string;
}
