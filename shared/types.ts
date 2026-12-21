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
