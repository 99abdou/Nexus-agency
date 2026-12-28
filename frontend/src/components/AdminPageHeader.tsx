import React, { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, Clock, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getAdminSession, type UserRole } from '../lib/auth';
import { useAdminNotifications } from './AdminNotificationsProvider';

const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrateur',
  editeur: 'Éditeur',
  commercial: 'Commercial',
  client: 'Client',
};

function getInitials(nom: string, email: string): string {
  const src = (nom || email || 'AD').trim();
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return src.slice(0, 2).toUpperCase();
}

function formatRelativeTime(isoDate: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000));
  if (diffSec < 60) return "À l'instant";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Il y a ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `Il y a ${diffH} h`;
  return new Date(isoDate).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
  });
}

export function AdminPageHeader({
  kicker,
  title,
  actions,
}: {
  kicker: string;
  title: string;
  actions?: React.ReactNode;
}) {
  const session = getAdminSession();
  const navigate = useNavigate();
  const roleLabel = session ? ROLE_LABELS[session.user.role] : '—';
  const initials = session ? getInitials(session.user.nom, session.user.email) : 'AD';

  const {
    enabled,
    totalNouvelles,
    unreadCount,
    lastSeenId,
    notifications,
    justArrived,
    markAllAsSeen,
    markItemAsSeen,
  } = useAdminNotifications();

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  const badgeCount = enabled ? unreadCount : 0;
  const bellLabel =
    badgeCount > 0
      ? `Notifications (${badgeCount} nouvelle${badgeCount > 1 ? 's' : ''})`
      : 'Notifications';

  return (
    <header className="nx-topbar">
      <div>
        <p className="nx-kicker">{kicker}</p>
        <h1 className="nx-page-title">{title}</h1>
      </div>
      <div className="nx-topbar-right">
        {actions}
        {enabled && (
          <div className="nx-notif-wrap" ref={menuRef}>
            <button
              type="button"
              className={`nx-btn nx-btn-sm nx-notif-trigger ${justArrived ? 'is-ringing' : ''}`}
              aria-label={bellLabel}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              title={bellLabel}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <Bell size={16} aria-hidden="true" />
              {badgeCount > 0 && (
                <span className="nx-notif-badge" aria-hidden="true">
                  {badgeCount > 99 ? '99+' : badgeCount}
                </span>
              )}
            </button>

            {menuOpen && (
              <div className="nx-notif-panel" role="menu" aria-label="Dernières demandes reçues">
                <div className="nx-notif-head">
                  <div>
                    <p className="nx-notif-title">Notifications</p>
                    <p className="nx-notif-subtitle">
                      {totalNouvelles > 0
                        ? `${totalNouvelles} demande${totalNouvelles > 1 ? 's' : ''} nouvelle${totalNouvelles > 1 ? 's' : ''}`
                        : 'Aucune nouvelle demande'}
                    </p>
                  </div>
                  {badgeCount > 0 && (
                    <button
                      type="button"
                      className="nx-notif-mark-btn"
                      onClick={() => markAllAsSeen()}
                    >
                      <CheckCheck size={14} aria-hidden="true" />
                      <span>Tout vu</span>
                    </button>
                  )}
                </div>

                <div className="nx-notif-list">
                  {notifications.length === 0 ? (
                    <div className="nx-notif-empty">
                      Aucune demande enregistrée pour le moment.
                    </div>
                  ) : (
                    notifications.slice(0, 8).map((item) => {
                      const isUnread = item.est_nouvelle && item.id > lastSeenId;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="menuitem"
                          className={`nx-notif-item ${isUnread ? 'is-unread' : ''}`}
                          onClick={() => {
                            markItemAsSeen(item.id);
                            setMenuOpen(false);
                            navigate(`/admin/demandes/${item.id}`);
                          }}
                        >
                          <span
                            className={`nx-notif-dot ${item.est_nouvelle ? 'is-new' : ''}`}
                            aria-hidden="true"
                          />
                          <div className="nx-notif-item-body">
                            <p className="nx-notif-item-title">
                              <strong>{item.nom}</strong>
                              <span className="nx-ref-pill nx-notif-ref">{item.reference}</span>
                            </p>
                            <p className="nx-notif-item-meta">
                              <span>{item.prestation_libelle}</span>
                              <span className="nx-notif-time">
                                <Clock size={11} aria-hidden="true" />
                                {formatRelativeTime(item.created_at)}
                              </span>
                            </p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                <button
                  type="button"
                  className="nx-notif-footer"
                  onClick={() => {
                    markAllAsSeen();
                    setMenuOpen(false);
                    navigate('/admin/demandes');
                  }}
                >
                  <span>Voir toutes les demandes</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}
        <span className="nx-role-pill">Rôle : {roleLabel}</span>
        <span className="nx-avatar" aria-label={`Compte ${session?.user.nom || session?.user.email}`}>
          {initials}
        </span>
      </div>
    </header>
  );
}
