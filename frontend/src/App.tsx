import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout, PublicLayout } from './components/Layout';
import { ToastContainer } from './components/Toast';
import { getAdminSession, type UserRole } from './lib/auth';
import { ClientLoginPage, ClientRegisterPage, MonEspacePage } from './pages/ClientAuthPages';
import {
  AgencePage,
  DevisPage,
  ExpertiseDetailPage,
  ExpertisesPage,
  HomePage,
  PreviewPage,
  RealisationDetailPage,
  RealisationsPage,
} from './pages/PublicPages';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminDemandeDetailPage } from './pages/admin/AdminDemandeDetailPage';
import { AdminDemandesPage } from './pages/admin/AdminDemandesPage';
import {
  AdminExpertisesPage,
  AdminMediasPage,
  AdminRealisationsPage,
} from './pages/admin/AdminEditorialPages';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminStatistiquesPage } from './pages/admin/AdminStatistiquesPage';
import { AdminReglagesPage, AdminUsersPage } from './pages/admin/AdminSystemPages';

function RequireStaffRole({
  rolesAutorises,
  children,
}: {
  rolesAutorises: UserRole[];
  children: React.ReactElement;
}) {
  const session = getAdminSession();
  if (!session) {
    return <Navigate to="/admin/login" replace />;
  }
  if (!rolesAutorises.includes(session.user.role)) {
    return <Navigate to="/admin" replace />;
  }
  return children;
}

export function App() {
  return (
    <BrowserRouter>
      <ToastContainer />
      <Routes>
        {/* Site public + espace client */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/agence" element={<AgencePage />} />
          <Route path="/expertises" element={<ExpertisesPage />} />
          <Route path="/expertises/:slug" element={<ExpertiseDetailPage />} />
          <Route path="/realisations" element={<RealisationsPage />} />
          <Route path="/realisations/:slug" element={<RealisationDetailPage />} />
          <Route path="/contact" element={<DevisPage />} />
          <Route path="/devis" element={<DevisPage />} />
          <Route path="/connexion" element={<ClientLoginPage />} />
          <Route path="/inscription" element={<ClientRegisterPage />} />
          <Route path="/mon-espace" element={<MonEspacePage />} />
          <Route path="/preview/:type/:slug" element={<PreviewPage />} />
        </Route>

        {/* Connexion Administration séparée */}
        <Route path="/admin/login" element={<AdminLoginPage />} />

        {/* Pages Administration protégées par RBAC */}
        <Route
          path="/admin"
          element={
            <RequireStaffRole rolesAutorises={['admin', 'editeur', 'commercial']}>
              <AdminLayout />
            </RequireStaffRole>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route
            path="demandes"
            element={
              <RequireStaffRole rolesAutorises={['admin', 'commercial']}>
                <AdminDemandesPage />
              </RequireStaffRole>
            }
          />
          <Route
            path="demandes/:id"
            element={
              <RequireStaffRole rolesAutorises={['admin', 'commercial']}>
                <AdminDemandeDetailPage />
              </RequireStaffRole>
            }
          />
          <Route
            path="statistiques"
            element={
              <RequireStaffRole rolesAutorises={['admin', 'commercial']}>
                <AdminStatistiquesPage />
              </RequireStaffRole>
            }
          />
          <Route
            path="realisations"
            element={
              <RequireStaffRole rolesAutorises={['admin', 'editeur', 'commercial']}>
                <AdminRealisationsPage />
              </RequireStaffRole>
            }
          />
          <Route
            path="expertises"
            element={
              <RequireStaffRole rolesAutorises={['admin', 'editeur', 'commercial']}>
                <AdminExpertisesPage />
              </RequireStaffRole>
            }
          />
          <Route
            path="medias"
            element={
              <RequireStaffRole rolesAutorises={['admin', 'editeur', 'commercial']}>
                <AdminMediasPage />
              </RequireStaffRole>
            }
          />
          <Route
            path="reglages"
            element={
              <RequireStaffRole rolesAutorises={['admin', 'editeur']}>
                <AdminReglagesPage />
              </RequireStaffRole>
            }
          />
          <Route
            path="utilisateurs"
            element={
              <RequireStaffRole rolesAutorises={['admin']}>
                <AdminUsersPage />
              </RequireStaffRole>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
