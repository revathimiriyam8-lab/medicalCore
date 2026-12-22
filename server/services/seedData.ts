import crypto from 'crypto';
import type {
  ActivityLog,
  Admission,
  Appointment,
  Bed,
  Department,
  HospitalSettings,
  InventoryItem,
  Invoice,
  Patient,
  StaffMember,
  StockTransaction,
  StoredUser,
  Ward,
} from '../../shared/types.ts';
import { DEMO_PASSWORD } from '../config.ts';
import { dataFileExists, writeJson } from './storage.ts';

function dateOffset(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function hashPasswordSync(password: string, salt?: string): {
  passwordHash: string;
  passwordSalt: string;
} {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { passwordHash: derived, passwordSalt: actualSalt };
}

export function ensureSeedData(): void {
  const today = dateOffset(0);

  if (!dataFileExists('departments')) {
    const departments: Department[] = [
      {
        id: 'DEPT-GEN',
        name: 'General Medicine',
        code: 'GM',
        headStaffId: 'STF-1001',
        phone: '555-0101',
        email: 'general.med@medicore.sim',
        floor: 'Floor 2',
        description: 'Outpatient administrative intake, general checkups, and internal ward coordination.',
        status: 'Active',
        createdAt: dateOffset(-180),
      },
      {
        id: 'DEPT-CAR',
        name: 'Cardiology Admin',
        code: 'CR',
        headStaffId: 'STF-1002',
        phone: '555-0102',
        email: 'cardiology@medicore.sim',
        floor: 'Floor 3',
        description: 'Non-clinical scheduling and ward logistics for cardiac service simulation.',
        status: 'Active',
        createdAt: dateOffset(-180),
      },
      {
        id: 'DEPT-ORT',
        name: 'Orthopedics & Mobility',
        code: 'OR',
        headStaffId: 'STF-1003',
        phone: '555-0103',
        email: 'orthopedics@medicore.sim',
        floor: 'Floor 3',
        description: 'Mobility clinic scheduling, follow-up coordination, and post-stay administration.',
        status: 'Active',
        createdAt: dateOffset(-150),
      },
      {
        id: 'DEPT-PED',
        name: 'Family & Pediatrics',
        code: 'FP',
        headStaffId: 'STF-1004',
        phone: '555-0104',
        email: 'family@medicore.sim',
        floor: 'Floor 1',
        description: 'Family appointments, routine administrative registrations, and community desk.',
        status: 'Active',
        createdAt: dateOffset(-150),
      },
      {
        id: 'DEPT-ADM',
        name: 'Operations & Billing',
        code: 'OB',
        headStaffId: 'STF-1008',
        phone: '555-0105',
        email: 'ops@medicore.sim',
        floor: 'Floor 1',
        description: 'Central hospital administration, patient accounts, invoicing, and stock control.',
        status: 'Active',
        createdAt: dateOffset(-180),
      },
    ];
    writeJson('departments', departments);
  }

  if (!dataFileExists('staff')) {
    const staff: StaffMember[] = [
      {
        id: 'STF-1001',
        name: 'Dr. Amara Okafor',
        role: 'Doctor',
        departmentId: 'DEPT-GEN',
        qualifications: 'MD, MHA (Fictional)',
        specialization: 'Internal Medicine Operations',
        phone: '555-0201',
        email: 'a.okafor@medicore.sim',
        schedule: 'Mon–Fri · 08:30–16:30',
        employmentStatus: 'Active',
        joinedDate: '2022-03-14',
      },
      {
        id: 'STF-1002',
        name: 'Dr. Henrik Lindholm',
        role: 'Doctor',
        departmentId: 'DEPT-CAR',
        qualifications: 'MD, FACC (Fictional)',
        specialization: 'Cardiology Clinic Lead',
        phone: '555-0202',
        email: 'h.lindholm@medicore.sim',
        schedule: 'Mon–Thu · 09:00–17:00',
        employmentStatus: 'Active',
        joinedDate: '2021-09-01',
      },
      {
        id: 'STF-1003',
        name: 'Dr. Priya Nair',
        role: 'Doctor',
        departmentId: 'DEPT-ORT',
        qualifications: 'MBBS, MS Ortho (Fictional)',
        specialization: 'Orthopedic Scheduling',
        phone: '555-0203',
        email: 'p.nair@medicore.sim',
        schedule: 'Tue–Sat · 08:00–16:00',
        employmentStatus: 'Active',
        joinedDate: '2023-01-10',
      },
      {
        id: 'STF-1004',
        name: 'Dr. Mateo Alvarez',
        role: 'Doctor',
        departmentId: 'DEPT-PED',
        qualifications: 'MD, Pediatrics (Fictional)',
        specialization: 'Family Care Administration',
        phone: '555-0204',
        email: 'm.alvarez@medicore.sim',
        schedule: 'Mon–Fri · 09:00–17:00',
        employmentStatus: 'Active',
        joinedDate: '2022-07-18',
      },
      {
        id: 'STF-1005',
        name: 'Elena Rostova',
        role: 'Nurse',
        departmentId: 'DEPT-GEN',
        qualifications: 'BSN, RN (Fictional)',
        specialization: 'Inpatient Bed Coordinator',
        phone: '555-0205',
        email: 'e.rostova@medicore.sim',
        schedule: 'Shift A · 07:00–15:00',
        employmentStatus: 'Active',
        joinedDate: '2023-04-02',
      },
      {
        id: 'STF-1006',
        name: 'Samuel Boateng',
        role: 'Nurse',
        departmentId: 'DEPT-CAR',
        qualifications: 'RN, Ward Lead (Fictional)',
        specialization: 'Observation Ward Logistics',
        phone: '555-0206',
        email: 's.boateng@medicore.sim',
        schedule: 'Shift B · 15:00–23:00',
        employmentStatus: 'Active',
        joinedDate: '2022-11-20',
      },
      {
        id: 'STF-1007',
        name: 'Maya Chen',
        role: 'Receptionist',
        departmentId: 'DEPT-ADM',
        qualifications: 'BA Healthcare Admin (Fictional)',
        specialization: 'Front Desk & Scheduling',
        phone: '555-0207',
        email: 'm.chen@medicore.sim',
        schedule: 'Mon–Fri · 08:00–16:00',
        employmentStatus: 'Active',
        joinedDate: '2024-02-05',
      },
      {
        id: 'STF-1008',
        name: 'David Morales',
        role: 'Administrator',
        departmentId: 'DEPT-ADM',
        qualifications: 'MBA, Hospital Ops (Fictional)',
        specialization: 'Director of Simulation Ops',
        phone: '555-0208',
        email: 'd.morales@medicore.sim',
        schedule: 'Mon–Fri · 08:30–17:30',
        employmentStatus: 'Active',
        joinedDate: '2020-06-15',
      },
      {
        id: 'STF-1009',
        name: 'Nadia Haddad',
        role: 'Billing Staff',
        departmentId: 'DEPT-ADM',
        qualifications: 'BS Accounting (Fictional)',
        specialization: 'Revenue & Statements',
        phone: '555-0209',
        email: 'n.haddad@medicore.sim',
        schedule: 'Mon–Fri · 09:00–17:00',
        employmentStatus: 'Active',
        joinedDate: '2023-08-12',
      },
      {
        id: 'STF-1010',
        name: 'Owen Gallagher',
        role: 'Nurse',
        departmentId: 'DEPT-ORT',
        qualifications: 'BSN (Fictional)',
        specialization: 'Recovery Floor Intake',
        phone: '555-0210',
        email: 'o.gallagher@medicore.sim',
        schedule: 'Thu–Sun · 07:00–17:00',
        employmentStatus: 'On Leave',
        joinedDate: '2021-10-11',
      },
    ];
    writeJson('staff', staff);
  }

  if (!dataFileExists('patients')) {
    const patients: Patient[] = [
      {
        id: 'PAT-2401',
        name: 'Clara Bennett',
        dateOfBirth: '1988-04-12',
        gender: 'Female',
        phone: '555-3101',
        email: 'clara.bennett@example.sim',
        address: '412 Alder Terrace, Brookhaven',
        emergencyContactName: 'Thomas Bennett',
        emergencyContactPhone: '555-3102',
        registrationDate: dateOffset(-62),
        archived: false,
        notes: 'Fictional record — prefers morning administrative calls.',
        createdAt: dateOffset(-62),
        updatedAt: dateOffset(-5),
      },
      {
        id: 'PAT-2402',
        name: 'Marcus Holloway',
        dateOfBirth: '1974-11-23',
        gender: 'Male',
        phone: '555-3201',
        email: 'm.holloway@example.sim',
        address: '88 Cedar Grove Lane, Brookhaven',
        emergencyContactName: 'Diane Holloway',
        emergencyContactPhone: '555-3202',
        registrationDate: dateOffset(-48),
        archived: false,
        notes: 'Fictional record — inpatient admission simulation active.',
        createdAt: dateOffset(-48),
        updatedAt: dateOffset(-2),
      },
      {
        id: 'PAT-2403',
        name: 'Aisha Patel',
        dateOfBirth: '1995-07-08',
        gender: 'Female',
        phone: '555-3301',
        email: 'aisha.patel@example.sim',
        address: '19 Maple Court, Westside',
        emergencyContactName: 'Rohan Patel',
        emergencyContactPhone: '555-3302',
        registrationDate: dateOffset(-34),
        archived: false,
        notes: 'Fictional record — paperless billing statements enabled.',
        createdAt: dateOffset(-34),
        updatedAt: dateOffset(-1),
      },
      {
        id: 'PAT-2404',
        name: 'Julian Kim',
        dateOfBirth: '1963-02-19',
        gender: 'Male',
        phone: '555-3401',
        email: 'julian.kim@example.sim',
        address: '705 Birchwood Blvd, Northgate',
        emergencyContactName: 'Hanna Kim',
        emergencyContactPhone: '555-3402',
        registrationDate: dateOffset(-29),
        archived: false,
        notes: 'Fictional record — wheelchair-accessible desk check-in.',
        createdAt: dateOffset(-29),
        updatedAt: dateOffset(-3),
      },
      {
        id: 'PAT-2405',
        name: 'Sofia Conti',
        dateOfBirth: '2001-09-30',
        gender: 'Female',
        phone: '555-3501',
        email: 'sofia.conti@example.sim',
        address: '234 Willow Street, Rivermark',
        emergencyContactName: 'Marco Conti',
        emergencyContactPhone: '555-3502',
        registrationDate: dateOffset(-21),
        archived: false,
        notes: 'Fictional record — family intake completed.',
        createdAt: dateOffset(-21),
        updatedAt: dateOffset(-4),
      },
      {
        id: 'PAT-2406',
        name: 'Daniel Mensah',
        dateOfBirth: '1981-06-14',
        gender: 'Male',
        phone: '555-3601',
        email: 'd.mensah@example.sim',
        address: '59 Oakridge Drive, Brookhaven',
        emergencyContactName: 'Grace Mensah',
        emergencyContactPhone: '555-3602',
        registrationDate: dateOffset(-16),
        archived: false,
        notes: 'Fictional record — billing coordinator contact verified.',
        createdAt: dateOffset(-16),
        updatedAt: dateOffset(-1),
      },
      {
        id: 'PAT-2407',
        name: 'Hannah Lindqvist',
        dateOfBirth: '1990-12-03',
        gender: 'Female',
        phone: '555-3701',
        email: 'h.lindqvist@example.sim',
        address: '101 Juniper Road, Westside',
        emergencyContactName: 'Erik Lindqvist',
        emergencyContactPhone: '555-3702',
        registrationDate: dateOffset(-9),
        archived: false,
        notes: 'Fictional record — routine administrative review scheduled.',
        createdAt: dateOffset(-9),
        updatedAt: dateOffset(0),
      },
      {
        id: 'PAT-2408',
        name: 'Robert Takahashi',
        dateOfBirth: '1957-08-27',
        gender: 'Male',
        phone: '555-3801',
        email: 'r.takahashi@example.sim',
        address: '890 Pinecrest Ave, Northgate',
        emergencyContactName: 'Yuki Takahashi',
        emergencyContactPhone: '555-3802',
        registrationDate: dateOffset(-75),
        archived: true,
        notes: 'Fictional record — archived after completing administrative demo cycle.',
        createdAt: dateOffset(-75),
        updatedAt: dateOffset(-14),
      },
    ];
    writeJson('patients', patients);
  }

  if (!dataFileExists('wards')) {
    const wards: Ward[] = [
      {
        id: 'WRD-A',
        name: 'East Wing General',
        departmentId: 'DEPT-GEN',
        floor: 'Floor 2',
        capacity: 6,
        description: 'General observation and short-stay administrative ward.',
      },
      {
        id: 'WRD-B',
        name: 'Cardiology Suites',
        departmentId: 'DEPT-CAR',
        floor: 'Floor 3',
        capacity: 4,
        description: 'Quiet semi-private and private rooms for cardiac service simulation.',
      },
      {
        id: 'WRD-C',
        name: 'Mobility Recovery',
        departmentId: 'DEPT-ORT',
        floor: 'Floor 3',
        capacity: 4,
        description: 'Ground-clearance rooms equipped for orthopedic recovery logistics.',
      },
    ];
    writeJson('wards', wards);
  }

  if (!dataFileExists('beds')) {
    const beds: Bed[] = [
      { id: 'BED-A1', wardId: 'WRD-A', label: 'A-101', bedType: 'General', status: 'Occupied', currentAdmissionId: 'ADM-5001', notes: 'Assigned to PAT-2402' },
      { id: 'BED-A2', wardId: 'WRD-A', label: 'A-102', bedType: 'General', status: 'Available', currentAdmissionId: null, notes: 'Turned over and ready' },
      { id: 'BED-A3', wardId: 'WRD-A', label: 'A-103', bedType: 'Semi-Private', status: 'Available', currentAdmissionId: null, notes: 'Window unit' },
      { id: 'BED-A4', wardId: 'WRD-A', label: 'A-104', bedType: 'Semi-Private', status: 'Maintenance', currentAdmissionId: null, notes: 'Scheduled lighting inspection' },
      { id: 'BED-A5', wardId: 'WRD-A', label: 'A-105', bedType: 'General', status: 'Available', currentAdmissionId: null, notes: '' },
      { id: 'BED-A6', wardId: 'WRD-A', label: 'A-106', bedType: 'Observation', status: 'Occupied', currentAdmissionId: 'ADM-5003', notes: 'Short-stay sim' },
      { id: 'BED-B1', wardId: 'WRD-B', label: 'B-201', bedType: 'Private', status: 'Occupied', currentAdmissionId: 'ADM-5002', notes: 'Private suite' },
      { id: 'BED-B2', wardId: 'WRD-B', label: 'B-202', bedType: 'Private', status: 'Available', currentAdmissionId: null, notes: '' },
      { id: 'BED-B3', wardId: 'WRD-B', label: 'B-203', bedType: 'Semi-Private', status: 'Available', currentAdmissionId: null, notes: '' },
      { id: 'BED-B4', wardId: 'WRD-B', label: 'B-204', bedType: 'Observation', status: 'Available', currentAdmissionId: null, notes: '' },
      { id: 'BED-C1', wardId: 'WRD-C', label: 'C-301', bedType: 'Semi-Private', status: 'Available', currentAdmissionId: null, notes: '' },
      { id: 'BED-C2', wardId: 'WRD-C', label: 'C-302', bedType: 'Private', status: 'Available', currentAdmissionId: null, notes: '' },
      { id: 'BED-C3', wardId: 'WRD-C', label: 'C-303', bedType: 'General', status: 'Maintenance', currentAdmissionId: null, notes: 'Frame calibration' },
      { id: 'BED-C4', wardId: 'WRD-C', label: 'C-304', bedType: 'General', status: 'Available', currentAdmissionId: null, notes: '' },
    ];
    writeJson('beds', beds);
  }

  if (!dataFileExists('admissions')) {
    const admissions: Admission[] = [
      {
        id: 'ADM-5001',
        patientId: 'PAT-2402',
        departmentId: 'DEPT-GEN',
        wardId: 'WRD-A',
