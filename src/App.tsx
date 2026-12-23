import { useEffect, useState } from 'react';
import type { AppModule, PublicUser } from '../shared/types';
import { AuthScreen } from './components/AuthScreen';
import { LandingPage } from './components/LandingPage';
import { WorkspaceShell } from './components/WorkspaceShell';
import { AdmissionsView } from './components/modules/AdmissionsView';
import { AppointmentsView } from './components/modules/AppointmentsView';
import { BedsView } from './components/modules/BedsView';
import { BillingView } from './components/modules/BillingView';
import { DashboardView } from './components/modules/DashboardView';
import { DepartmentsView } from './components/modules/DepartmentsView';
import { InventoryView } from './components/modules/InventoryView';
import { PatientsView } from './components/modules/PatientsView';
import { ReportsView } from './components/modules/ReportsView';
import { SettingsView } from './components/modules/SettingsView';
import { StaffView } from './components/modules/StaffView';
import { apiRequest, setSessionToken } from './lib/api';

type Screen = 'landing' | 'login' | 'register' | 'workspace';

export default function App() {
  const [screen, setScreen] = useState<Screen>('landing');
  const [checkingSession, setCheckingSession] = useState(true);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [allowedModules, setAllowedModules] = useState<AppModule[]>([]);
  const [activeModule, setActiveModule] = useState<AppModule>('dashboard');

  useEffect(() => {
    apiRequest<{ user: PublicUser; allowedModules: AppModule[] }>('/api/auth/me')
      .then((res) => {
        setUser(res.user);
        setAllowedModules(res.allowedModules);
        setActiveModule(res.allowedModules[0] || 'dashboard');
        setScreen('workspace');
      })
      .catch(() => {
        setScreen('landing');
      })
      .finally(() => setCheckingSession(false));
  }, []);

  async function handleLogout() {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear client state regardless
    }
    setSessionToken(null);
    setUser(null);
    setAllowedModules([]);
    setActiveModule('dashboard');
    setScreen('landing');
  }

  function handleSelectModule(mod: AppModule) {
    if (allowedModules.includes(mod)) {
      setActiveModule(mod);
    }
  }

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center">
        <p className="text-sm text-[#596363]">Loading MediCore...</p>
      </div>
    );
  }

  if (screen === 'landing') {
    return (
      <LandingPage
        onLogin={() => setScreen('login')}
        onGetStarted={() => setScreen('register')}
      />
    );
  }

  if (screen === 'login' || screen === 'register') {
    return (
      <AuthScreen
        initialMode={screen}
        onBack={() => setScreen('landing')}
        onAuthenticated={(payload) => {
          setUser(payload.user);
          setAllowedModules(payload.allowedModules);
          setActiveModule(payload.allowedModules[0] || 'dashboard');
          setScreen('workspace');
        }}
      />
    );
  }

  if (!user) {
    return (
      <LandingPage
        onLogin={() => setScreen('login')}
        onGetStarted={() => setScreen('register')}
      />
    );
  }

  return (
    <WorkspaceShell
      user={user}
      allowedModules={allowedModules}
      activeModule={activeModule}
      onSelectModule={handleSelectModule}
      onLogout={handleLogout}
    >
      {activeModule === 'dashboard' && (
        <DashboardView
          allowedModules={allowedModules}
          onNavigate={handleSelectModule}
        />
      )}
      {activeModule === 'patients' && <PatientsView role={user.role} />}
      {activeModule === 'staff' && <StaffView role={user.role} />}
      {activeModule === 'departments' && <DepartmentsView role={user.role} />}
      {activeModule === 'appointments' && <AppointmentsView role={user.role} />}
      {activeModule === 'admissions' && <AdmissionsView role={user.role} />}
      {activeModule === 'beds' && <BedsView role={user.role} />}
      {activeModule === 'inventory' && <InventoryView role={user.role} />}
      {activeModule === 'billing' && <BillingView role={user.role} />}
      {activeModule === 'reports' && <ReportsView />}
      {activeModule === 'settings' && <SettingsView currentUser={user} />}
    </WorkspaceShell>
  );
}
