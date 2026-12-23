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
            </div>
            <div>
              <p className="text-2xl font-bold text-[#0F766E] font-mono tabular-nums">5</p>
              <p className="text-xs text-[#596363] mt-1">Role-restricted staff accounts</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#222A2A] font-mono tabular-nums">100%</p>
              <p className="text-xs text-[#596363] mt-1">Fictional simulation records</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#C26B27] font-mono tabular-nums">JSON</p>
              <p className="text-xs text-[#596363] mt-1">Local atomic file persistence</p>
            </div>
          </div>
        </section>

        {/* Core Modules Section */}
        <section id="modules" className="bg-white border-y border-[#E5E3DC] py-20">
          <div className="max-w-6xl mx-auto px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#0F766E] mb-2">Core Modules</p>
              <h2 className="text-3xl font-bold tracking-tight text-[#222A2A]">
                Built around realistic administrative handoffs.
              </h2>
              <p className="text-sm text-[#596363] mt-3 leading-relaxed">
                Every workflow enforces server-side rules—preventing overlapping appointments,
                occupied bed assignments, negative stock movements, and client-tampered invoice
                totals.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10">
              {MODULES.map((m) => (
                <div key={m.num} className="pt-5 border-t border-[#E5E3DC]">
                  <p className="font-mono text-xs text-[#C26B27] font-medium mb-2">{m.num}.</p>
                  <h3 className="text-base font-semibold text-[#222A2A]">{m.title}</h3>
                  <p className="text-sm text-[#596363] mt-2 leading-relaxed">{m.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Editorial Visual Walkthrough */}
        <section id="workflows" className="max-w-6xl mx-auto px-6 py-20">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <article className="space-y-4">
              <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E5E3DC] bg-[#F3F1EC]">
                <SafeImage
                  src={IMAGES.desk}
                  alt="Modern healthcare administration office desk"
                  className="w-full h-full object-cover"
                  fallbackTitle="Front-Desk Operations"
                />
              </div>
              <div>
                <h3 className="text-base font-semibold text-[#222A2A]">Front-Desk & Intake</h3>
                <p className="text-sm text-[#596363] mt-1.5 leading-relaxed">
                  Register patients, confirm daily appointments, and print clean administrative
                  statements without clutter.
                </p>
              </div>
            </article>

            <article className="space-y-4">
              <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E5E3DC] bg-[#F3F1EC]">
                <SafeImage
                  src={IMAGES.ward}
                  alt="Sunlit hospital recovery ward interior with teal accent blanket"
                  className="w-full h-full object-cover"
                  fallbackTitle="Ward & Bed Control"
                />
              </div>
              <div>
                <h3 className="text-base font-semibold text-[#222A2A]">Ward & Bed Control</h3>
                <p className="text-sm text-[#596363] mt-1.5 leading-relaxed">
                  Visualize Available, Occupied, and Maintenance beds per ward and link every
                  admission atomically to a free bed.
                </p>
              </div>
            </article>

            <article className="space-y-4">
              <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E5E3DC] bg-[#F3F1EC]">
                <SafeImage
                  src={IMAGES.pharmacy}
                  alt="Orderly hospital pharmacy stock-control storeroom"
                  className="w-full h-full object-cover"
                  fallbackTitle="Inventory Logistics"
                />
              </div>
              <div>
                <h3 className="text-base font-semibold text-[#222A2A]">Stock Logistics Only</h3>
                <p className="text-sm text-[#596363] mt-1.5 leading-relaxed">
                  Monitor batch quantities, reorder points, and expiry flags for consumables and
                  supplies with full movement logs.
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* Role Matrix */}
        <section id="roles" className="bg-white border-y border-[#E5E3DC] py-20">
          <div className="max-w-6xl mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold text-[#0F766E] mb-2">Role-Based Access</p>
                <h2 className="text-3xl font-bold tracking-tight text-[#222A2A]">
                  Tailored access for five hospital roles.
                </h2>
                <p className="text-sm text-[#596363] mt-3 leading-relaxed">
                  Every API route verifies the active session and role permissions on the server.
                  Switch between demonstration accounts on the sign-in screen to inspect how
                  permissions shape navigation and actions.
                </p>
                <div className="mt-6">
                  <Button variant="primary" onClick={onLogin}>
                    Explore Demo Accounts
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <div className="lg:col-span-7 divide-y divide-[#E5E3DC] border-y border-[#E5E3DC]">
                {ROLES.map((item) => (
                  <div
                    key={item.role}
                    className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-baseline"
                  >
                    <p className="sm:col-span-4 text-sm font-semibold text-[#222A2A]">
                      {item.role}
                    </p>
                    <p className="sm:col-span-8 text-sm text-[#596363] leading-relaxed">
                      {item.scope}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Safety & Educational Scope Notice */}
        <section id="safety" className="max-w-6xl mx-auto px-6 py-16">
          <div className="bg-[#EEF6F5] border border-[#C9E0DC] rounded-xl p-7 flex flex-col sm:flex-row gap-5 items-start">
            <ShieldCheck className="w-6 h-6 text-[#0F766E] shrink-0 mt-0.5" />
            <div className="space-y-2">
              <h3 className="text-base font-semibold text-[#182020]">
                Simulation & Safety Notice
              </h3>
              <p className="text-sm text-[#394A48] leading-relaxed max-w-3xl">
                MediCore is an educational hospital administration simulator built exclusively with
                fictional sample data. It does not diagnose medical conditions, recommend
                treatments, prescribe medications, claim clinical compliance, or replace production
                healthcare systems. Do not enter real patient or personal health information.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E5E3DC] py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#596363]">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-[#222A2A]">MediCore</span>
            <span aria-hidden="true">·</span>
            <span>Hospital Administration Simulator (Educational Use)</span>
          </div>
          <div className="flex items-center gap-5">
            <button onClick={onLogin} className="hover:text-[#0F766E] cursor-pointer">
              Login
            </button>
            <button onClick={onGetStarted} className="hover:text-[#0F766E] cursor-pointer">
              Register
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
