import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { UsersPage } from './pages/UsersPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ContentPage } from './pages/ContentPage';
import { ConversationsPage } from './pages/ConversationsPage';
import { SettingsPage } from './pages/SettingsPage';
import { GamificationPage } from './pages/GamificationPage';
import { WhitelistPage } from './pages/WhitelistPage';
import { AssessmentsPage } from './pages/AssessmentsPage';
import { LegalDocsPage } from './pages/LegalDocsPage';
import { AboutPage } from './pages/AboutPage';
import { ValidationsPage } from './pages/ValidationsPage';
import { ApprovalsPage } from './pages/ApprovalsPage';
import { EmailTestsPage } from './pages/EmailTestsPage';
import { WikiPage } from './pages/WikiPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { EmailMarketingPage } from './pages/EmailMarketingPage';
import { UnsubscribePage } from './pages/UnsubscribePage';
import { LoginPage } from './pages/LoginPage';
import { useAdminAuth } from './hooks/useAdminAuth';
import { EmpresasPage } from './pages/empresas/EmpresasPage';
import { EmpresaDetailPage } from './pages/empresas/EmpresaDetailPage';
import { HrDashboardPage } from './pages/empresas/HrDashboardPage';
import { PsychologistPage } from './pages/empresas/PsychologistPage';
import { b2b } from './lib/b2b';

export default function App() {
  const { isAdmin, access, canEnter, loading, error, signIn, signOut } = useAdminAuth();

  // Ruta pública de baja de emails (sin login) — antes de cualquier gate.
  if (window.location.pathname.startsWith('/u/')) {
    return <UnsubscribePage />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-text-tertiary">Cargando...</p>
      </div>
    );
  }

  if (!canEnter) {
    return <LoginPage onLogin={signIn} error={error} loading={loading} />;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout onSignOut={signOut} access={access} />}>
          {isAdmin ? (
            <>
              <Route path="/" element={<Dashboard />} />
              <Route path="/users" element={<UsersPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/content" element={<ContentPage />} />
              <Route path="/gamification" element={<GamificationPage />} />
              <Route path="/whitelist" element={<WhitelistPage />} />
              <Route path="/assessments" element={<AssessmentsPage />} />
              <Route path="/legal" element={<LegalDocsPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/validations" element={<ValidationsPage />} />
              <Route path="/approvals" element={<ApprovalsPage />} />
              <Route path="/email-tests" element={<EmailTestsPage />} />
              <Route path="/conversations" element={<ConversationsPage />} />
              <Route path="/wiki" element={<WikiPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/email-marketing" element={<EmailMarketingPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              {/* Módulo Empresas (Kodevant) */}
              <Route path="/empresas" element={<EmpresasPage />} />
              <Route path="/empresas/:id" element={<EmpresaById />} />
              <Route path="/hr" element={<HrWithPicker />} />
              <Route path="/psicologo" element={<PsychologistPage kodevant />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </>
          ) : (
            <>
              {/* Módulo Empresas (RR. HH., administrador de empresa, psicólogo) */}
              <Route path="/" element={<Navigate to={access.role === 'psychologist' ? '/psicologo' : '/hr'} replace />} />
              {access.role !== 'psychologist' && <Route path="/hr" element={<HrDashboardPage companyId={access.companyId} kodevant={false} canManageTeam={access.role === 'company_admin'} />} />}
              {access.role === 'company_admin' && <Route path="/equipo" element={<EmpresaDetailPage companyId={access.companyId} kodevant={false} />} />}
              {access.role === 'psychologist' && <Route path="/psicologo" element={<PsychologistPage kodevant={false} />} />}
              <Route path="*" element={<Navigate to={access.role === 'psychologist' ? '/psicologo' : '/hr'} replace />} />
            </>
          )}
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

function EmpresaById() {
  const { id } = useParams();
  return <EmpresaDetailPage companyId={id ?? null} kodevant />;
}

function HrWithPicker() {
  const params = new URLSearchParams(window.location.search);
  const [companies, setCompanies] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => {
    b2b.listCompanies().then((l) => setCompanies(l.map((c) => ({ id: c.id, name: c.name })))).catch(() => undefined);
  }, []);
  return <HrDashboardPage companyId={params.get('company')} kodevant companies={companies} />;
}
