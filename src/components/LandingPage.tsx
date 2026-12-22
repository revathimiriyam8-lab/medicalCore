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
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#596363]">
            <a
              href="#modules"
              className="hover:text-[#0F766E] transition-colors whitespace-nowrap shrink-0"
            >
              Modules
            </a>
            <a
              href="#workflows"
              className="hover:text-[#0F766E] transition-colors whitespace-nowrap shrink-0"
            >
              Workflows
            </a>
            <a
              href="#roles"
              className="hover:text-[#0F766E] transition-colors whitespace-nowrap shrink-0"
            >
              Roles
            </a>
            <a
              href="#safety"
              className="hover:text-[#0F766E] transition-colors whitespace-nowrap shrink-0"
            >
              Safety
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Button variant="ghost" size="sm" onClick={onLogin}>
              Login
            </Button>
            <Button variant="primary" size="sm" onClick={onGetStarted}>
              Get Started
            </Button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-6 pt-14 pb-16 lg:pt-20 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold text-[#C26B27] tracking-wide mb-3">
                Educational Hospital Administration Simulator
              </p>
              <h1
                className="text-[clamp(2.25rem,4vw,3.5rem)] font-bold tracking-tight leading-[1.08] text-[#222A2A]"
                style={{ textWrap: 'balance' }}
              >
                Calm, structured operations for every hospital desk.
              </h1>
              <p className="mt-5 text-base text-[#596363] leading-relaxed max-w-xl">
                MediCore brings patient intake, appointment scheduling, ward and bed allocation,
                stock-control inventory, billing statements, and role-based reporting into one
                focused administrative training workspace.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button variant="primary" size="lg" onClick={onGetStarted}>
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Button>
                <Button variant="secondary" size="lg" onClick={onLogin}>
                  Sign in to Demo Roles
                </Button>
              </div>
              <p className="mt-6 text-xs text-[#596363] leading-relaxed max-w-lg">
                Fictional demonstration data only · JSON file persistence · No medical diagnosis or
                clinical recommendations.
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[300px] lg:min-h-[420px] rounded-xl overflow-hidden border border-[#E5E3DC] bg-[#EEF6F5]">
                <SafeImage
                  src={IMAGES.hero}
                  alt="MediCore hospital administration atrium with warm limestone and teal glass panels"
                  className="w-full h-full object-cover"
                  fallbackTitle="MediCore Administration Atrium"
                />
              </div>
            </div>
          </div>

          {/* Full-width concise operational strip below hero */}
          <div className="mt-14 pt-8 border-t border-[#E5E3DC] grid grid-cols-2 md:grid-cols-4 gap-8">
            <div>
              <p className="text-2xl font-bold text-[#222A2A] font-mono tabular-nums">11</p>
              <p className="text-xs text-[#596363] mt-1">Integrated administrative modules</p>
