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
