export type DoctorAvailabilityStatus = "ONLINE" | "BUSY" | "OFFLINE";
export type ConsultationMethod = "CHAT" | "AUDIO" | "VIDEO";
export type ConsultationStatus =
  | "DRAFT"
  | "AWAITING_PAYMENT"
  | "PAID"
  | "WAITING_FOR_ASSIGNMENT"
  | "DOCTOR_ASSIGNED"
  | "AWAITING_DOCTOR_ACCEPTANCE"
  | "ACCEPTED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export interface PatientProfile {
  id: string;
  fullName: string;
  dateOfBirth?: string | null;
  gender?: string | null;
  city?: string | null;
  country?: string | null;
  phone?: string | null;
  photoUrl?: string | null;
}

export interface DoctorDocument {
  id: string;
  type: string;
  fileUrl: string;
  uploadedAt: string;
}

export interface DoctorAvailabilitySlot {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface DoctorProfile {
  id: string;
  userId: string;
  fullName: string;
  specialty: string;
  subSpecialty?: string | null;
  qualification?: string | null;
  experienceYears: number;
  languages: string[];
  hospitalAffiliation?: string | null;
  licenseNumber?: string | null;
  homeopathicQualified: boolean;
  status: string;
  availability: DoctorAvailabilityStatus;
  photoUrl?: string | null;
  bio?: string | null;
  documents?: DoctorDocument[];
  availabilitySlots?: DoctorAvailabilitySlot[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ConsultationFile {
  id: string;
  fileUrl: string;
  fileName: string;
  uploadedAt: string;
}

export interface Payment {
  id: string;
  amount: number;
  currency: string;
  status: string;
  method?: string | null;
  reference?: string | null;
  paidAt?: string | null;
  createdAt: string;
}

export interface PrescriptionItem {
  id?: string;
  medicineName: string;
  strength?: string | null;
  dosage?: string | null;
  frequency?: string | null;
  duration?: string | null;
}

export interface Prescription {
  id: string;
  diagnosis?: string | null;
  advice?: string | null;
  recommendedTests?: string | null;
  followUpDate?: string | null;
  notes?: string | null;
  createdAt: string;
  items: PrescriptionItem[];
}

export interface Consultation {
  id: string;
  status: ConsultationStatus;
  healthConcern?: string | null;
  symptoms?: string | null;
  symptomDuration?: string | null;
  symptomSeverity?: string | null;
  preferredLanguage?: string | null;
  method?: ConsultationMethod | null;
  homeopathicPreference?: boolean;
  isEmergency?: boolean;
  feeAmount: number;
  createdAt: string;
  paidAt?: string | null;
  assignedAt?: string | null;
  acceptedAt?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  patient?: PatientProfile | null;
  doctor?: DoctorProfile | null;
  files?: ConsultationFile[];
  payment?: Payment | null;
  prescription?: Prescription | null;
}

export interface ConsultationMessage {
  id: string;
  consultationId: string;
  senderId: string;
  senderRole: "PATIENT" | "DOCTOR" | "AGENT" | "ADMIN";
  content: string;
  createdAt: string;
}

export interface DashboardSummary {
  availability: DoctorAvailabilityStatus;
  patientsWaiting: number;
  newAssignments: number;
  completedToday: number;
  earningsTodayCents: number;
}

export interface EarningsSummary {
  thisMonth: { completed: number; gross: number; net: number };
  allTime: { completed: number; gross: number; net: number };
  pendingPayout: number;
  paidPayout: number;
  payouts: Array<{
    id: string;
    amount: number;
    status: "PENDING" | "PAID";
    paidAt?: string | null;
    createdAt: string;
  }>;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body?: string | null;
  read: boolean;
  createdAt: string;
}
