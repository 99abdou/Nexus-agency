import React, { useEffect, useRef, useState } from 'react';
import { AdminPageHeader } from '../../components/AdminPageHeader';
import {
  createAdminUser,
  getAdminReglages,
  getAdminUsers,
  updateAdminReglages,
  updateAdminUser,
  type AdminReglages,
  type AdminUserRecord,
} from '../../lib/adminApi';
import { getAdminSession, type UserRole } from '../../lib/auth';

const MATRICE_DROITS = [
  { droit: 'Voir les pages publiques', visiteur: true, editeur: true, commercial: true, admin: true },
  { droit: 'Gérer expertises, réalisations, médias', visiteur: false, editeur: true, commercial: false, admin: true },
  { droit: 'Voir et traiter les demandes de devis', visiteur: false, editeur: false, commercial: true, admin: true },
  { droit: 'Ajouter des notes internes', visiteur: false, editeur: false, commercial: true, admin: true },
  { droit: 'Voir les statistiques', visiteur: false, editeur: false, commercial: true, admin: true },
  { droit: 'Gérer les utilisateurs et les rôles', visiteur: false, editeur: false, commercial: false, admin: true },
];

export function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [email, setEmail] = useState('');
  const [nom, setNom] = useState('');
  const [role, setRole] = useState<UserRole>('commercial');
  const [password, setPassword] = useState('');
  const [erreur, setErreur] = useState('');
  const [modalErreur, setModalErreur] = useState('');
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState('');
  const inviteDialogRef = useRef<HTMLDialogElement>(null);

  const charger = () => {
    getAdminUsers().then(setUsers).catch((e: Error) => setErreur(e.message));
  };

  useEffect(() => {
    charger();
  }, []);

  const ouvrirInvitation = () => {
    setModalErreur('');
    inviteDialogRef.current?.showModal();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur('');
    setModalErreur('');
    setMessage('');
    setEnCours(true);
    try {
      await createAdminUser({ email: email.trim(), nom: nom.trim(), role, password });
      setMessage('Compte utilisateur créé.');
      setEmail('');
      setNom('');
      setPassword('');
      inviteDialogRef.current?.close();
      charger();
    } catch (err) {
      setModalErreur((err as Error).message);
    } finally {
      setEnCours(false);
    }
  };

  return (
    <div>
      <AdminPageHeader
        kicker="ÉQUIPE"
        title="Utilisateurs et rôles"
        actions={
          <button
            type="button"
            className="nx-btn nx-btn-amber nx-btn-sm"
            onClick={ouvrirInvitation}
          >
            Inviter un utilisateur
          </button>
        }
      />

      <main className="nx-content">
        {message && <div className="nx-alert nx-alert-ok" role="status">{message}</div>}
        {erreur && <div className="nx-alert nx-alert-danger" role="alert">{erreur}</div>}

        <section className="nx-card">
          <h2 style={{ margin: '0 0 1rem', fontSize: '1.15rem' }}>Comptes de l&apos;équipe</h2>
          <div tabIndex={0} role="region" aria-label="Comptes de l'équipe" className="nx-table-wrap">
            <table className="nx-table">
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>E-mail</th>
                  <th>Rôle</th>
                  <th>Compte</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <th>{u.nom || u.email}</th>
                    <td data-label="E-mail" style={{ color: '#475569' }}>{u.email}</td>
                    <td data-label="Rôle">
                      <select
                        aria-label={`Rôle de ${u.email}`}
                        value={u.role}
                        style={{
                          padding: '0.4rem 0.75rem',
                          borderRadius: 10,
                          border: '1.5px solid #94a3b8',
                          background: '#ffffff',
                          font: 'inherit',
                          minHeight: 38,
                        }}
                        onChange={async (e) => {
                          try {
                            await updateAdminUser(u.id, { role: e.target.value as UserRole });
                            setMessage(`Rôle mis à jour pour ${u.email}.`);
                            charger();
                          } catch (err) {
                            setErreur((err as Error).message);
                          }
                        }}
                      >
                        <option value="admin">Administrateur</option>
                        <option value="commercial">Commercial</option>
                        <option value="editeur">Éditeur</option>
                        <option value="client">Client</option>
                      </select>
                    </td>
                    <td data-label="Compte">
                      <button
                        type="button"
                        className={`nx-badge ${u.is_active ? 'nx-badge-publie' : 'nx-badge-perdue'}`}
                        style={{ cursor: 'pointer' }}
                        onClick={async () => {
                          await updateAdminUser(u.id, { is_active: !u.is_active });
                          charger();
                        }}
                      >
                        {u.is_active ? 'Actif' : 'Inactif'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="nx-card">
          <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.15rem' }}>Ce que chaque rôle peut faire</h2>
          <p className="nx-kpi-sub" style={{ marginBottom: '1rem' }}>
            Les droits sont appliqués par le serveur, pas seulement masqués dans les écrans.
          </p>

          <div tabIndex={0} role="region" aria-label="Matrice des droits par rôle" className="nx-table-wrap">
            <table className="nx-table">
              <thead>
                <tr>
                  <th>Droit</th>
                  <th>Visiteur</th>
                  <th>Éditeur</th>
                  <th>Commercial</th>
                  <th>Administrateur</th>
                </tr>
              </thead>
              <tbody>
                {MATRICE_DROITS.map((row) => (
                  <tr key={row.droit}>
                    <th>{row.droit}</th>
                    <td data-label="Visiteur" style={{ color: row.visiteur ? '#166534' : '#94a3b8', fontWeight: 700 }}>
                      {row.visiteur ? '✓' : '—'}
                    </td>
                    <td data-label="Éditeur" style={{ color: row.editeur ? '#166534' : '#94a3b8', fontWeight: 700 }}>
                      {row.editeur ? '✓' : '—'}
                    </td>
                    <td data-label="Commercial" style={{ color: row.commercial ? '#166534' : '#94a3b8', fontWeight: 700 }}>
                      {row.commercial ? '✓' : '—'}
                    </td>
                    <td data-label="Administrateur" style={{ color: row.admin ? '#166534' : '#94a3b8', fontWeight: 700 }}>
                      {row.admin ? '✓' : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <dialog
        ref={inviteDialogRef}
        className="nx-dialog"
        aria-labelledby="dlg-invite-title"
        onClick={(e) => {
          if (e.target === inviteDialogRef.current) {
            inviteDialogRef.current?.close();
          }
        }}
      >
        <h2 id="dlg-invite-title" style={{ marginTop: 0 }}>Inviter un utilisateur</h2>
        {modalErreur && <div className="nx-alert nx-alert-danger" role="alert">{modalErreur}</div>}
        <form onSubmit={handleCreate} autoComplete="off">
          <div className="nx-field">
            <label htmlFor="usr-nom">Nom complet</label>
            <input
              id="usr-nom"
              name="nom"
              type="text"
              autoComplete="off"
              placeholder="Ex. Aminata Diallo"
              required
              value={nom}
              onChange={(e) => setNom(e.target.value)}
            />
          </div>
          <div className="nx-field">
            <label htmlFor="usr-email">Adresse e-mail</label>
            <input
              id="usr-email"
              name="email"
              type="email"
              autoComplete="off"
              placeholder="nom@nexusagency.sn"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="nx-field">
            <label htmlFor="usr-role">Rôle</label>
            <select id="usr-role" name="role" value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
              <option value="admin">Administrateur</option>
              <option value="commercial">Commercial</option>
              <option value="editeur">Éditeur</option>
            </select>
          </div>
          <div className="nx-field">
            <label htmlFor="usr-pwd">Mot de passe initial (8 caractères min)</label>
            <input
              id="usr-pwd"
              name="new-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="nx-btn nx-btn-sm" onClick={() => inviteDialogRef.current?.close()}>
              Annuler
            </button>
            <button type="submit" className="nx-btn nx-btn-amber nx-btn-sm" disabled={enCours}>
              {enCours ? 'Création...' : 'Créer le compte'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}

export function AdminReglagesPage() {
  const session = getAdminSession();
  const isAdmin = session?.user.role === 'admin';

  const [reglages, setReglages] = useState<AdminReglages | null>(null);
  const [erreur, setErreur] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    getAdminReglages().then(setReglages).catch((e: Error) => setErreur(e.message));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reglages) return;
    setErreur('');
    setMessage('');
    try {
      const payload: Partial<AdminReglages> = {
        accueil: reglages.accueil,
        agence: reglages.agence,
      };
      if (isAdmin && reglages.site) {
        payload.site = reglages.site;
      }
      const updated = await updateAdminReglages(payload);
      setReglages(updated);
      setMessage('Réglages enregistrés.');
    } catch (err) {
      setErreur((err as Error).message);
    }
  };

  return (
    <div>
      <AdminPageHeader kicker="CONFIGURATION" title="Réglages du site" />
      <main className="nx-content">
        {message && <div className="nx-alert nx-alert-ok" role="status">{message}</div>}
        {erreur && <div className="nx-alert nx-alert-danger" role="alert">{erreur}</div>}
        {reglages && (
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <section className="nx-card">
              <h2 style={{ marginTop: 0 }}>Réglage Accueil</h2>
              <div className="nx-field">
                <label htmlFor="acc-pres">Présentation d&apos;accueil</label>
                <textarea
                  id="acc-pres"
                  value={reglages.accueil.presentation}
                  onChange={(e) =>
                    setReglages({
                      ...reglages,
                      accueil: { ...reglages.accueil, presentation: e.target.value },
                    })
                  }
                />
              </div>
            </section>

            <section className="nx-card">
              <h2 style={{ marginTop: 0 }}>Réglage Agence</h2>
              <div className="nx-field">
                <label htmlFor="ag-pres">Présentation agence</label>
                <textarea
                  id="ag-pres"
                  value={reglages.agence.presentation}
                  onChange={(e) =>
                    setReglages({
                      ...reglages,
                      agence: { ...reglages.agence, presentation: e.target.value },
                    })
                  }
                />
              </div>
              <div className="nx-field">
                <label htmlFor="ag-ancrage">Ancrage au Sénégal</label>
                <textarea
                  id="ag-ancrage"
                  value={reglages.agence.ancrage_senegal}
                  onChange={(e) =>
                    setReglages({
                      ...reglages,
                      agence: { ...reglages.agence, ancrage_senegal: e.target.value },
                    })
                  }
                />
              </div>
              <div className="nx-field">
                <label htmlFor="ag-sign">Signature</label>
                <input
                  id="ag-sign"
                  value={reglages.agence.signature}
                  onChange={(e) =>
                    setReglages({
                      ...reglages,
                      agence: { ...reglages.agence, signature: e.target.value },
                    })
                  }
                />
              </div>
            </section>

            {isAdmin && reglages.site && (
              <section className="nx-card">
                <h2 style={{ marginTop: 0 }}>Réglage Site (Administrateur uniquement)</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                  <div className="nx-field">
                    <label htmlFor="site-wa">Numéro WhatsApp</label>
                    <input
                      id="site-wa"
                      value={reglages.site.numero_whatsapp}
                      onChange={(e) =>
                        setReglages({
                          ...reglages,
                          site: { ...reglages.site!, numero_whatsapp: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="nx-field">
                    <label htmlFor="site-email">E-mail public</label>
                    <input
                      id="site-email"
                      value={reglages.site.email_public}
                      onChange={(e) =>
                        setReglages({
                          ...reglages,
                          site: { ...reglages.site!, email_public: e.target.value },
                        })
                      }
                    />
                  </div>
                </div>
                <div className="nx-field">
                  <label htmlFor="site-conf">Texte de confidentialité</label>
                  <textarea
                    id="site-conf"
                    value={reglages.site.texte_confidentialite}
                    onChange={(e) =>
                      setReglages({
                        ...reglages,
                        site: { ...reglages.site!, texte_confidentialite: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="nx-field">
                  <label htmlFor="site-cons">Durée de conservation</label>
                  <input
                    id="site-cons"
                    value={reglages.site.duree_conservation}
                    onChange={(e) =>
                      setReglages({
                        ...reglages,
                        site: { ...reglages.site!, duree_conservation: e.target.value },
                      })
                    }
                  />
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="checkbox"
                    checked={reglages.site.mesure_activee}
                    onChange={(e) =>
                      setReglages({
                        ...reglages,
                        site: { ...reglages.site!, mesure_activee: e.target.checked },
                      })
                    }
                  />
                  <span>Activer la mesure d&apos;audience (désactivée par défaut)</span>
                </label>
              </section>
            )}

            <div>
              <button type="submit" className="nx-btn nx-btn-amber">
                Enregistrer les réglages
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
