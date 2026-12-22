import type { HospitalSettings, PublicUser } from '../../shared/types.ts';
import { logActivity } from './activityService.ts';
import { readJson, withStorageLock, writeJson } from './storage.ts';

const DEFAULT_SETTINGS: HospitalSettings = {
  hospitalName: 'MediCore General (Simulation Campus)',
  address: '100 Harborview Way, Brookhaven — Fictional Training Facility',
  phone: '555-0100',
  email: 'admin@medicore.sim',
  timezone: 'UTC',
  appointmentSlotMinutes: 30,
  workdayStart: '08:00',
  workdayEnd: '18:00',
  allowWeekendAppointments: false,
  currencySymbol: '$',
  taxRatePercent: 5,
  invoicePrefix: 'INV-2026',
  paymentTermsDays: 30,
  simulatorNotice:
    'Educational Hospital Administration Simulator — Fictional data only. Not for clinical care, diagnosis, or real patient records.',
};

export function getSettings(): HospitalSettings {
  return { ...DEFAULT_SETTINGS, ...readJson<Partial<HospitalSettings>>('settings', {}) };
}

export async function updateSettings(
  input: Partial<HospitalSettings>,
  actor: PublicUser,
): Promise<HospitalSettings> {
  return withStorageLock(() => {
    const current = getSettings();
    const updated: HospitalSettings = {
      ...current,
      hospitalName:
        input.hospitalName !== undefined
          ? input.hospitalName.trim() || current.hospitalName
          : current.hospitalName,
      address: input.address !== undefined ? input.address.trim() : current.address,
      phone: input.phone !== undefined ? input.phone.trim() : current.phone,
      email: input.email !== undefined ? input.email.trim() : current.email,
      timezone: input.timezone !== undefined ? input.timezone.trim() : current.timezone,
      appointmentSlotMinutes: Math.max(
        15,
        Math.min(120, Number(input.appointmentSlotMinutes) || current.appointmentSlotMinutes),
      ),
      workdayStart:
        input.workdayStart && /^\d{2}:\d{2}$/.test(input.workdayStart)
          ? input.workdayStart
          : current.workdayStart,
      workdayEnd:
        input.workdayEnd && /^\d{2}:\d{2}$/.test(input.workdayEnd)
          ? input.workdayEnd
          : current.workdayEnd,
      allowWeekendAppointments:
        typeof input.allowWeekendAppointments === 'boolean'
          ? input.allowWeekendAppointments
          : current.allowWeekendAppointments,
      currencySymbol:
        input.currencySymbol !== undefined
          ? input.currencySymbol.trim().slice(0, 4) || '$'
          : current.currencySymbol,
      taxRatePercent: Math.max(
        0,
        Math.min(30, input.taxRatePercent !== undefined ? Number(input.taxRatePercent) : current.taxRatePercent),
      ),
      invoicePrefix:
        input.invoicePrefix !== undefined
          ? input.invoicePrefix.trim().replace(/[^A-Za-z0-9-]/g, '').slice(0, 12) || 'INV'
          : current.invoicePrefix,
      paymentTermsDays: Math.max(
        0,
        Math.min(120, Number(input.paymentTermsDays) || current.paymentTermsDays),
      ),
      simulatorNotice:
        input.simulatorNotice !== undefined
          ? input.simulatorNotice.trim()
          : current.simulatorNotice,
    };
    writeJson('settings', updated);
    logActivity(actor, 'Settings', 'Updated settings', updated.hospitalName);
    return updated;
  });
}
