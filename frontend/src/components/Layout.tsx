import React, { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Briefcase,
  ExternalLink,
  Image,
  Inbox,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
} from 'lucide-react';
import { changePassword, getAdminSession, setAdminSession } from '../lib/auth';
import {
  AdminNotificationsProvider,
  useAdminNotifications,
} from './AdminNotificationsProvider';
import { NexusLogo, NexusMark } from './NexusLogo';
import { PublicFooter, PublicNavbar, ScrollProgressBar } from './SiteChrome';
import '../styles/admin.css';
import '../styles/public.css';

export function PublicLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const showHomeBack = ['/agence', '/expertises', '/realisations'].includes(location.pathname);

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
      {showHomeBack && (
        <div
          className="nx-container"
          style={{ paddingTop: '5.5rem', paddingBottom: '0.25rem' }}
        >
          <button
            type="button"
            onClick={() => navigate('/')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.45rem 0.9rem',
              borderRadius: '999px',
              border: '1px solid rgba(15, 28, 54, 0.14)',
              background: '#ffffff',
              color: '#0f1c36',
              fontSize: '0.84rem',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 1px 3px rgba(15, 23, 42, 0.06)',
            }}
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Retour à l&apos;accueil</span>
          </button>
        </div>
      )}
      <div className="nx-route-stage" key={location.pathname}>
        <Outlet />
      </div>
      <PublicFooter />
    </div>
  );
}

export function AdminLayout() {
  const session = getAdminSession();
  if (!session) {
    return <Outlet />;
  }
  return (
    <AdminNotificationsProvider>
      <AdminLayoutInner />
    </AdminNotificationsProvider>
  );
}

function AdminLayoutInner() {
  const session = getAdminSession();
  const navigate = useNavigate();
  const { totalNouvelles } = useAdminNotifications();
  const [fallbackNouvelles, setFallbackNouvelles] = React.useState<number>(0);
  const pwdDialogRef = React.useRef<HTMLDialogElement>(null);
  const [currentPwd, setCurrentPwd] = React.useState('');
  const [newPwd, setNewPwd] = React.useState('');
  const [confirmPwd, setConfirmPwd] = React.useState('');
  const [pwdErr, setPwdErr] = React.useState('');
  const [pwdOk, setPwdOk] = React.useState('');
  const [pwdLoading, setPwdLoading] = React.useState(false);

  const role = session?.user.role;
  const isAdmin = role === 'admin';
  const isEditeur = role === 'editeur' || isAdmin;
  const isCommercial = role === 'commercial' || isAdmin;
  const nbNouvelles = isCommercial ? totalNouvelles : 0;

  if (!session) {
    return <Outlet />;
  }

  const deconnecter = () => {
    setAdminSession(null);
    navigate('/admin/login');
  };

  const ouvrirModaleMotDePasse = () => {
    setPwdErr('');
    setPwdOk('');
    setCurrentPwd('');
    setNewPwd('');
    setConfirmPwd('');
    pwdDialogRef.current?.showModal();
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdErr('');
    setPwdOk('');
    if (newPwd !== confirmPwd) {
      setPwdErr('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setPwdLoading(true);
    try {
      const msg = await changePassword('admin', currentPwd, newPwd, confirmPwd);
      setPwdOk(msg);
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
    } catch (err) {
      setPwdErr((err as Error).message);
    } finally {
      setPwdLoading(false);
    }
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
          <button type="button" className="nx-sidebar-btn" onClick={ouvrirModaleMotDePasse}>
            <KeyRound size={15} aria-hidden="true" />
            <span>Mot de passe</span>
          </button>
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

      <dialog
        ref={pwdDialogRef}
        className="nx-dialog"
        aria-labelledby="dlg-pwd-title"
        onClick={(e) => {
          if (e.target === pwdDialogRef.current) {
            pwdDialogRef.current?.close();
          }
        }}
      >
        <h2 id="dlg-pwd-title" style={{ marginTop: 0 }}>Changer mon mot de passe</h2>
        {pwdOk && <div className="nx-alert nx-alert-ok" role="status">{pwdOk}</div>}
        {pwdErr && <div className="nx-alert nx-alert-danger" role="alert">{pwdErr}</div>}
        <form onSubmit={handleChangePassword} autoComplete="off">
          <div className="nx-field">
            <label htmlFor="pwd-current">Mot de passe actuel</label>
            <input
              id="pwd-current"
              name="current-password"
              type="password"
              autoComplete="current-password"
              required
              value={currentPwd}
              onChange={(e) => setCurrentPwd(e.target.value)}
            />
          </div>
          <div className="nx-field">
            <label htmlFor="pwd-new">Nouveau mot de passe (8 caractères min)</label>
            <input
              id="pwd-new"
              name="new-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
            />
          </div>
          <div className="nx-field">
            <label htmlFor="pwd-confirm">Confirmer le nouveau mot de passe</label>
            <input
              id="pwd-confirm"
              name="confirm-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={confirmPwd}
              onChange={(e) => setConfirmPwd(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="nx-btn nx-btn-sm" onClick={() => pwdDialogRef.current?.close()}>
              Fermer
            </button>
            <button type="submit" className="nx-btn nx-btn-amber nx-btn-sm" disabled={pwdLoading}>
              {pwdLoading ? 'Enregistrement...' : 'Mettre à jour'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
