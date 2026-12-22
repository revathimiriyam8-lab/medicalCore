import { ArrowRight, ShieldCheck } from 'lucide-react';
import { Button, SafeImage } from './ui/Primitives';

const IMAGES = {
  hero: '/src/assets/images/hero_hospital_atrium_1797833913023.jpg',
  desk: '/src/assets/images/module_operations_desk_1797833911919.jpg',
  ward: '/src/assets/images/module_ward_interior_1797833913072.jpg',
  pharmacy: '/src/assets/images/module_pharmacy_stock_1797833911819.jpg',
};

const MODULES = [
  {
    num: '01',
    title: 'Patient Registry & History',
    detail:
      'Register fictional patients with emergency contacts, search and archive records, and inspect unified appointment, admission, and invoice histories.',
  },
  {
    num: '02',
    title: 'Conflict-Free Scheduling',
    detail:
      'Coordinate doctors, departments, and rooms across calendar and list views. Server-side validation blocks overlapping appointment slots.',
  },
  {
    num: '03',
    title: 'Admissions, Wards & Beds',
    detail:
      'Assign patients strictly to available beds across wards, prevent double-allocation, and release beds automatically upon discharge.',
  },
  {
    num: '04',
    title: 'Stock-Control Pharmacy',
    detail:
      'Track batch references, stock-in and stock-out movements, low-stock thresholds, and expiry alerts strictly as an inventory simulation.',
  },
  {
    num: '05',
    title: 'Administrative Billing',
    detail:
      'Generate itemized statements with server-computed discounts, tax, balances, payment logs, and clean print-ready invoice views.',
  },
  {
    num: '06',
    title: 'Reports, Exports & Backups',
    detail:
      'Review registration trends, bed utilization, and billing summaries with one-click CSV and JSON exports plus full snapshot backup and restore.',
  },
];

const ROLES = [
  {
    role: 'Administrator',
    scope: 'All 11 modules, departments, staff, user access control, and JSON backup/restore.',
  },
  {
    role: 'Receptionist',
    scope: 'Patient registration, appointment calendar, front-desk scheduling, and read-only billing.',
  },
  {
    role: 'Doctor',
    scope: 'Assigned schedules, patient profiles, admissions review, wards, and stock visibility.',
  },
  {
    role: 'Nurse',
    scope: 'Bed availability board, admissions & discharges, ward maintenance, and stock movements.',
  },
  {
    role: 'Billing Staff',
    scope: 'Invoice generation, payment recording, printable statements, and financial reports.',
  },
];

export function LandingPage({
  onLogin,
  onGetStarted,
}: {
  onLogin: () => void;
  onGetStarted: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#222A2A]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur border-b border-[#E5E3DC]">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-xl font-bold tracking-tight text-[#222A2A] whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            MediCore
