import React from 'react';
import { getAdminSession, type UserRole } from '../lib/auth';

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
  const roleLabel = session ? ROLE_LABELS[session.user.role] : '—';
  const initials = session ? getInitials(session.user.nom, session.user.email) : 'AD';

  return (
    <header className="nx-topbar">
      <div>
        <p className="nx-kicker">{kicker}</p>
        <h1 className="nx-page-title">{title}</h1>
      </div>
      <div className="nx-topbar-right">
        {actions}
        <span className="nx-role-pill">Rôle : {roleLabel}</span>
        <span className="nx-avatar" aria-label={`Compte ${session?.user.nom || session?.user.email}`}>
          {initials}
        </span>
      </div>
    </header>
  );
}
