import React, { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Briefcase,
  ExternalLink,
  Image,
  Inbox,
  Layers,
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
} from 'lucide-react';
import { getAdminDashboard } from '../lib/adminApi';
import { getAdminSession, setAdminSession } from '../lib/auth';
import { NexusLogo, NexusMark } from './NexusLogo';
import { PublicFooter, PublicNavbar, ScrollProgressBar } from './SiteChrome';
import '../styles/admin.css';
import '../styles/public.css';

export function PublicLayout() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  return (
    <div className="nx-pub-root">
      <a className="nx-skip-link" href="#contenu">
        Aller au contenu principal
      </a>
      <ScrollProgressBar />
      <PublicNavbar />
      <div className="nx-route-stage" key={location.pathname}>
        <Outlet />
      </div>
      <PublicFooter />
    </div>
  );
}

export function AdminLayout() {
  const session = getAdminSession();
  const navigate = useNavigate();
  const [nbNouvelles, setNbNouvelles] = React.useState<number>(0);

  const role = session?.user.role;
  const isAdmin = role === 'admin';
  const isEditeur = role === 'editeur' || isAdmin;
  const isCommercial = role === 'commercial' || isAdmin;

  useEffect(() => {
    if (!session || !isCommercial) return;
    getAdminDashboard(30)
      .then((d) => {
        if (typeof d.total_nouvelles === 'number') {
          setNbNouvelles(d.total_nouvelles);
        }
      })
      .catch(() => {});
  }, [isCommercial]);

  if (!session) {
    return <Outlet />;
  }

  const deconnecter = () => {
    setAdminSession(null);
    navigate('/admin/login');
  };

  return (
    <div className="nx-admin-root">
      <aside className="nx-sidebar" aria-label="Menu d'administration">
        <div className="nx-sidebar-brand">
          <Link to="/admin" style={{ textDecoration: 'none', display: 'inline-block' }}>
            <NexusLogo variant="dark" size="sm" />
          </Link>
        </div>

        <div>
          <p className="nx-sidebar-section">Administration</p>
          <nav className="nx-sidebar-nav" aria-label="Navigation administration">
            <NavLink to="/admin" end className="nx-nav-pill">
              <span className="nx-nav-pill-inner">
                <LayoutDashboard size={17} aria-hidden="true" />
                <span>Tableau de bord</span>
              </span>
            </NavLink>

            {isCommercial && (
              <NavLink to="/admin/demandes" className="nx-nav-pill">
                <span className="nx-nav-pill-inner">
                  <Inbox size={17} aria-hidden="true" />
                  <span>Demandes</span>
                </span>
                {nbNouvelles > 0 && <span className="nx-nav-count">{nbNouvelles}</span>}
              </NavLink>
            )}

            {(isEditeur || isCommercial) && (
              <NavLink to="/admin/realisations" className="nx-nav-pill">
                <span className="nx-nav-pill-inner">
                  <Briefcase size={17} aria-hidden="true" />
                  <span>Réalisations</span>
                </span>
              </NavLink>
            )}

            {isAdmin && (
              <NavLink to="/admin/utilisateurs" className="nx-nav-pill">
                <span className="nx-nav-pill-inner">
                  <Users size={17} aria-hidden="true" />
                  <span>Utilisateurs et rôles</span>
                </span>
              </NavLink>
            )}

            {isCommercial && (
              <NavLink to="/admin/statistiques" className="nx-nav-pill">
                <span className="nx-nav-pill-inner">
                  <BarChart3 size={17} aria-hidden="true" />
                  <span>Statistiques</span>
                </span>
              </NavLink>
            )}

            {(isEditeur || isCommercial) && (
              <NavLink to="/admin/expertises" className="nx-nav-pill">
                <span className="nx-nav-pill-inner">
                  <Layers size={17} aria-hidden="true" />
                  <span>Expertises</span>
                </span>
              </NavLink>
            )}

            {(isEditeur || isCommercial) && (
              <NavLink to="/admin/medias" className="nx-nav-pill">
                <span className="nx-nav-pill-inner">
                  <Image size={17} aria-hidden="true" />
                  <span>Médiathèque</span>
                </span>
              </NavLink>
            )}

            {isEditeur && (
              <NavLink to="/admin/reglages" className="nx-nav-pill">
                <span className="nx-nav-pill-inner">
                  <Settings size={17} aria-hidden="true" />
                  <span>Réglages</span>
                </span>
              </NavLink>
            )}
          </nav>
        </div>

        <div className="nx-sidebar-footer">
          <div className="nx-sidebar-user">
            <span className="nx-avatar" aria-hidden="true">
              {(session.user.nom || session.user.email || 'A').slice(0, 2).toUpperCase()}
            </span>
            <div className="nx-sidebar-user-info">
              <p className="nx-sidebar-user-name">{session.user.nom || session.user.email}</p>
              <p className="nx-sidebar-user-role">{session.user.role}</p>
            </div>
          </div>
          <Link to="/" className="nx-sidebar-btn">
            <ExternalLink size={15} aria-hidden="true" />
            <span>Voir le site</span>
          </Link>
          <button type="button" className="nx-sidebar-btn" onClick={deconnecter}>
            <LogOut size={15} aria-hidden="true" />
            <span>Se déconnecter</span>
          </button>
        </div>
      </aside>

      <div className="nx-main-area">
        <NexusMark className="nx-watermark nx-watermark-admin" stroke="#F9A818" dots="#0F1C36" />
        <Outlet />
      </div>
    </div>
  );
}
