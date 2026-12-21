export type UserRole =
  | 'Administrator'
  | 'Receptionist'
  | 'Doctor'
  | 'Nurse'
  | 'Billing Staff';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  departmentId: string | null;
  status: 'Active' | 'Inactive';
  createdAt: string;
}

export interface StoredUser extends PublicUser {
  passwordHash: string;
  passwordSalt: string;
}

export interface SessionRecord {
  tokenHash: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export interface Patient {
  id: string;
  name: string;
  dateOfBirth: string;
  gender: 'Female' | 'Male' | 'Non-binary' | 'Prefer not to say';
  phone: string;
  email: string;
  address: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  registrationDate: string;
  archived: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  headStaffId: string | null;
  phone: string;
  email: string;
  floor: string;
  description: string;
  status: 'Active' | 'Inactive';
  createdAt: string;
}

export interface StaffMember {
  id: string;
  name: string;
  role: 'Doctor' | 'Nurse' | 'Receptionist' | 'Billing Staff' | 'Administrator';
  departmentId: string;
  qualifications: string;
  specialization: string;
  phone: string;
  email: string;
  schedule: string;
  employmentStatus: 'Active' | 'On Leave' | 'Inactive';
  joinedDate: string;
}

export type AppointmentStatus = 'Scheduled' | 'Confirmed' | 'Completed' | 'Cancelled';

export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  departmentId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM (24h)
  durationMinutes: number;
  type: 'Consultation' | 'Follow-up' | 'Screening Check' | 'Administrative Review';
  status: AppointmentStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Ward {
  id: string;
  name: string;
  departmentId: string;
  floor: string;
  capacity: number;
  description: string;
}

export type BedStatus = 'Available' | 'Occupied' | 'Maintenance';

export interface Bed {
  id: string;
  wardId: string;
  label: string;
  bedType: 'General' | 'Semi-Private' | 'Private' | 'Observation';
  status: BedStatus;
  currentAdmissionId: string | null;
  notes: string;
}

export interface Admission {
  id: string;
  patientId: string;
  departmentId: string;
  wardId: string;
  bedId: string;
  admittingDoctorId: string | null;
  admissionDate: string; // YYYY-MM-DD
  expectedDischargeDate: string; // YYYY-MM-DD
  dischargeDate: string | null;
  status: 'Admitted' | 'Discharged' | 'Pending Discharge';
  reason: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'Consumables' | 'Analgesic Stock' | 'Antiseptic Stock' | 'IV Fluids' | 'Bandages & Dressings' | 'Oral Stock' | 'Cold-Chain Stock';
  quantity: number;
  unit: string;
  batchRef: string;
