// TypeScript contracts matching PostgreSQL schema and /api/pg endpoints

export type UserRole = 'patient' | 'doctor' | 'admin' | 'hospital' | 'staff';
export type AccountStatus = 'active' | 'restricted' | 'blocked';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  accountStatus: AccountStatus;
  accessRestrictions?: string[];
  locationCity?: string | null;
  locationState?: string | null;
  createdAt: string;
}

export interface PatientProfile {
  id: string;
  userId: string;
  dob?: string | null;
  bloodGroup?: string | null;
  allergies?: string[];
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
}

export interface DoctorProfile {
  id: string;
  userId: string;
  specialty: string;
  experienceYears: number;
  licenseNumber?: string | null;
  bio?: string | null;
  verified: boolean;
}

export interface DoctorOrganization {
  id: string;
  doctorId: string;
  organizationId: string;
  clinicName?: string | null;
  clinicAddress?: string | null;
  consultationFee: number;
  status: 'active' | 'away' | 'inactive';
  isPrimary: boolean;
  organization?: {
    id: string;
    name: string;
    type: 'hospital' | 'clinic';
    city?: string | null;
    address: string;
  };
}

export interface Doctor {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  role: 'doctor';
  profile?: DoctorProfile;
  organizations?: DoctorOrganization[];
  availability?: Array<{
    dayOfWeek: number;
    startTime: string;
    endTime: string;
  }>;
}

export type AppointmentStatus =
  | 'pending'
  | 'assigned'
  | 'confirmed'
  | 'rejected'
  | 'blocked'
  | 'completed'
  | 'cancelled'
  | 'no_show';

export type AppointmentType = 'clinic' | 'video' | 'home_visit';

export interface AppointmentSlot {
  id: string;
  doctorId: string;
  organizationId: string;
  slotStart: string;
  slotEnd: string;
  status: 'open' | 'booked';
}

export interface Appointment {
  id: string;
  patientId: string;
  doctorId?: string | null;
  organizationId: string;
  slotId?: string | null;
  date: string;
  timeSlot: string;
  status: AppointmentStatus;
  type?: AppointmentType;
  notes?: string | null;
  slot?: { id?: string; startTime?: string; endTime?: string } | null;
  patient?: { id: string; name: string; email: string; phone?: string | null };
  doctor?: { id: string; name: string; email: string; phone?: string | null };
  organization?: { id: string; name: string; address?: string };
  createdAt: string;
}

export type DocumentType =
  | 'prescription'
  | 'report'
  | 'lab_result'
  | 'scan'
  | 'document'
  | 'other';

export interface MedicalDocument {
  id: string;
  patientId: string;
  uploadedById: string;
  appointmentId?: string | null;
  organizationId?: string | null;
  docType: DocumentType;
  fileUrl: string;
  fileMime: string;
  fileSize: number;
  createdAt: string;
}

export interface LabTest {
  id: string;
  name: string;
  category: string;
  description?: string | null;
  price: number;
  sampleType?: string | null;
  fastingRequired?: boolean;
  tatHours?: number;
}

export interface LabBooking {
  id: string;
  patientId: string;
  testId: string;
  status: 'pending' | 'sample_collected' | 'processing' | 'completed' | 'cancelled';
  bookingDate: string;
  collectionType: 'home' | 'lab';
  test?: LabTest;
  resultSummary?: string | null;
  createdAt: string;
}

export interface HealthPackage {
  id: string;
  name: string;
  category?: string;
  price: number;
  originalPrice?: number;
  testCount: number;
  features: string[];
  description?: string;
}

export interface FamilyRelationship {
  id: string;
  primaryUserId: string;
  relatedUserId?: string | null;
  relatedUserEmail: string;
  relationshipType: 'spouse' | 'child' | 'parent' | 'sibling' | 'other';
  status: 'pending' | 'accepted' | 'rejected' | 'revoked';
  relatedUser?: {
    id: string;
    name: string;
    email: string;
  } | null;
}
