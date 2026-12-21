import type {
  Admission,
  Bed,
  BedStatus,
  Department,
  Patient,
  PublicUser,
  Ward,
} from '../../shared/types.ts';
import { logActivity } from './activityService.ts';
import { makeId, readJson, withStorageLock, writeJson } from './storage.ts';

const VALID_BED_TYPES: Bed['bedType'][] = ['General', 'Semi-Private', 'Private', 'Observation'];
const VALID_BED_STATUSES: BedStatus[] = ['Available', 'Occupied', 'Maintenance'];

export function listWardsAndBeds(): {
  wards: Array<
    Ward & {
      departmentName: string;
      beds: Array<
        Bed & {
          patientName: string | null;
        }
      >;
    }
  >;
  summary: {
    total: number;
    available: number;
    occupied: number;
    maintenance: number;
  };
} {
  const wards = readJson<Ward[]>('wards', []);
  const beds = readJson<Bed[]>('beds', []);
  const departments = readJson<Department[]>('departments', []);
  const admissions = readJson<Admission[]>('admissions', []);
  const patients = readJson<Patient[]>('patients', []);

  const enrichedWards = wards.map((ward) => {
    const wardBeds = beds
      .filter((b) => b.wardId === ward.id)
      .map((bed) => {
        const adm = bed.currentAdmissionId
          ? admissions.find((a) => a.id === bed.currentAdmissionId)
          : null;
        const pat = adm ? patients.find((p) => p.id === adm.patientId) : null;
        return {
          ...bed,
          patientName: pat ? pat.name : null,
        };
      });
    return {
      ...ward,
      departmentName:
        departments.find((d) => d.id === ward.departmentId)?.name || 'Unknown',
      beds: wardBeds,
    };
  });

  return {
    wards: enrichedWards,
    summary: {
      total: beds.length,
      available: beds.filter((b) => b.status === 'Available').length,
      occupied: beds.filter((b) => b.status === 'Occupied').length,
      maintenance: beds.filter((b) => b.status === 'Maintenance').length,
    },
  };
}

export async function createWard(input: Partial<Ward>, actor: PublicUser): Promise<Ward> {
  if (!input.name || input.name.trim().length < 2) {
    throw new Error('Ward name is required.');
  }
  if (!input.departmentId) {
    throw new Error('Department assignment is required.');
  }
  const capacity = Math.max(1, Math.min(60, Number(input.capacity) || 4));
  const ward: Ward = {
    id: makeId('WRD'),
    name: input.name.trim(),
    departmentId: input.departmentId,
    floor: (input.floor || 'Floor 1').trim(),
    capacity,
    description: (input.description || '').trim(),
  };

  return withStorageLock(() => {
    const wards = readJson<Ward[]>('wards', []);
    wards.push(ward);
    writeJson('wards', wards);
    logActivity(actor, 'Beds', 'Created ward', `${ward.name} (capacity ${ward.capacity})`);
    return ward;
  });
}

export async function createBed(input: Partial<Bed>, actor: PublicUser): Promise<Bed> {
  if (!input.wardId) throw new Error('Ward selection is required.');
  if (!input.label || input.label.trim().length < 1) {
    throw new Error('Bed label (e.g. A-107) is required.');
  }

  return withStorageLock(() => {
    const wards = readJson<Ward[]>('wards', []);
    if (!wards.some((w) => w.id === input.wardId)) {
      throw new Error('Selected ward does not exist.');
    }
    const beds = readJson<Bed[]>('beds', []);
    const label = input.label!.trim().toUpperCase();
    if (beds.some((b) => b.wardId === input.wardId && b.label.toUpperCase() === label)) {
      throw new Error(`Bed ${label} already exists in this ward.`);
