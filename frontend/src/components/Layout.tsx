import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { getAdminDashboard } from '../lib/adminApi';
import { getAdminSession, setAdminSession } from '../lib/auth';
import { NexusLogo, NexusMark } from './NexusLogo';
import '../styles/admin.css';

export function PublicLayout() {
  return <Outlet />;
}

export function AdminLayout() {
  const session = getAdminSession();
  const navigate = useNavigate();
  const [nbNouvelles, setNbNouvelles] = useState<number>(0);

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
        <div style={{ paddingInline: '0.5rem' }}>
          <Link to="/admin" style={{ textDecoration: 'none' }}>
            <NexusLogo variant="dark" size="sm" />
          </Link>
        </div>

        <div>
          <p className="nx-sidebar-section">Administration</p>
          <nav className="nx-sidebar-nav" aria-label="Navigation administration">
            <NavLink to="/admin" end className="nx-nav-pill">
              <span>Tableau de bord</span>
            </NavLink>

            {isCommercial && (
              <NavLink to="/admin/demandes" className="nx-nav-pill">
                <span>Demandes</span>
                {nbNouvelles > 0 && <span className="nx-nav-count">{nbNouvelles}</span>}
              </NavLink>
            )}

            {(isEditeur || isCommercial) && (
              <NavLink to="/admin/realisations" className="nx-nav-pill">
                <span>Réalisations</span>
              </NavLink>
            )}

            {isAdmin && (
              <NavLink to="/admin/utilisateurs" className="nx-nav-pill">
                <span>Utilisateurs et rôles</span>
              </NavLink>
            )}

            {isCommercial && (
              <NavLink to="/admin/statistiques" className="nx-nav-pill">
                <span>Statistiques</span>
              </NavLink>
            )}

            {(isEditeur || isCommercial) && (
              <NavLink to="/admin/expertises" className="nx-nav-pill">
                <span>Expertises</span>
              </NavLink>
            )}

            {(isEditeur || isCommercial) && (
              <NavLink to="/admin/medias" className="nx-nav-pill">
                <span>Médiathèque</span>
              </NavLink>
            )}

            {isEditeur && (
              <NavLink to="/admin/reglages" className="nx-nav-pill">
                <span>Réglages</span>
              </NavLink>
            )}
          </nav>
        </div>

        <div className="nx-sidebar-footer">
          <Link to="/" className="nx-sidebar-btn">
            Voir le site
          </Link>
          <button type="button" className="nx-sidebar-btn" onClick={deconnecter}>
            Se déconnecter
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
