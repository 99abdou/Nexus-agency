import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { RefreshCw, Trash2 } from 'lucide-react';
import { AdminPageHeader } from '../../components/AdminPageHeader';
import {
  ajouterNoteAdminDemande,
  deleteAdminDemande,
  getAdminDemandeDetail,
  getAdminEquipe,
  relancerAdminDemande,
  updateAdminDemandeTraitement,
  type AdminDemande,
  type EquipeMembre,
  type StatutCommercial,
} from '../../lib/adminApi';
import { getAdminSession } from '../../lib/auth';

export function AdminDemandeDetailPage() {
  const { id = '' } = useParams();
  const demandeId = Number(id);
  const navigate = useNavigate();
  const session = getAdminSession();
  const isAdmin = session?.user.role === 'admin';

  const [demande, setDemande] = useState<AdminDemande | null>(null);
  const [equipe, setEquipe] = useState<EquipeMembre[]>([]);
  const [statut, setStatut] = useState<StatutCommercial>('nouvelle');
  const [assigneeId, setAssigneeId] = useState<string>('');
  const [noteText, setNoteText] = useState('');
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');
  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!demandeId) return;
    Promise.all([getAdminDemandeDetail(demandeId), getAdminEquipe()])
      .then(([d, eq]) => {
        setDemande(d);
        setStatut(d.statut_commercial);
        setAssigneeId(d.assignee_a ? String(d.assignee_a) : '');
        setEquipe(eq);
      })
      .catch((e: Error) => setErreur(e.message));
  }, [demandeId]);

  const handleSaveTraitement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!demande) return;
    setErreur('');
    setMessage('');
    try {
      const updated = await updateAdminDemandeTraitement(demande.id, {
        statut_commercial: statut,
        assignee_a: assigneeId ? Number(assigneeId) : null,
      });
      setDemande(updated);
      setMessage('Traitement enregistré.');
    } catch (err) {
      setErreur((err as Error).message);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!demande || !noteText.trim()) return;
    setErreur('');
    setMessage('');
    try {
      const updated = await ajouterNoteAdminDemande(demande.id, noteText.trim());
      setDemande(updated);
      setNoteText('');
      setMessage('Note interne ajoutée.');
    } catch (err) {
      setErreur((err as Error).message);
    }
  };

  const handleRelancer = async () => {
    if (!demande) return;
    setErreur('');
    setMessage('');
    try {
      const res = await relancerAdminDemande(demande.id);
      setDemande(res.demande);
      setMessage(res.succes ? 'Notification e-mail renvoyée.' : "L'envoi a encore échoué.");
    } catch (err) {
      setErreur((err as Error).message);
    }
  };

  const handleDelete = async () => {
    if (!demande) return;
    try {
      await deleteAdminDemande(demande.id);
      deleteDialogRef.current?.close();
      navigate('/admin/demandes');
    } catch (err) {
      setErreur((err as Error).message);
    }
  };

  return (
    <div>
      <AdminPageHeader
        kicker="DÉTAIL DE LA DEMANDE"
        title={demande ? `Demande ${demande.reference}` : 'Chargement…'}
        actions={
          <Link to="/admin/demandes" className="nx-btn nx-btn-sm">
            ← Retour à la liste
          </Link>
        }
      />

      <main className="nx-content">
        <p style={{ margin: 0, fontSize: '0.88rem', color: '#64748b' }}>
          <Link to="/admin/demandes">Demandes</Link> / {demande?.reference || id}
        </p>

        {message && <div className="nx-alert nx-alert-ok" role="status">{message}</div>}
        {erreur && <div className="nx-alert nx-alert-danger" role="alert">{erreur}</div>}

        {demande && (
          <div className="nx-split-2 nx-split-2-eq">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <section className="nx-card">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '1rem',
                    gap: '0.5rem',
                  }}
                >
                  <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Demande {demande.reference}</h2>
                  <span className={`nx-badge nx-badge-${demande.statut_commercial}`}>
                    {demande.statut_commercial_libelle}
                  </span>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                    gap: '1rem',
                    marginBottom: '1rem',
                  }}
                >
                  <div>
                    <p className="nx-kpi-label" style={{ marginBottom: 2 }}>NOM</p>
                    <p style={{ margin: 0 }}>{demande.nom}</p>
                  </div>
                  <div>
                    <p className="nx-kpi-label" style={{ marginBottom: 2 }}>PRESTATION</p>
                    <p style={{ margin: 0 }}>{demande.prestation_libelle}</p>
                  </div>
                  <div>
                    <p className="nx-kpi-label" style={{ marginBottom: 2 }}>REÇUE LE</p>
                    <p style={{ margin: 0 }}>
                      {new Date(demande.created_at).toLocaleString('fr-FR')}
                    </p>
                  </div>
                  <div>
                    <p className="nx-kpi-label" style={{ marginBottom: 2 }}>CONTACT</p>
                    <p style={{ margin: 0 }}>
                      {demande.telephone ? `Téléphone : ${demande.telephone}` : ''}
                      {demande.telephone && demande.email ? <br /> : null}
                      {demande.email ? `E-mail : ${demande.email}` : ''}
                    </p>
                  </div>
                  <div>
                    <p className="nx-kpi-label" style={{ marginBottom: 2 }}>VILLE</p>
                    <p style={{ margin: 0 }}>{demande.ville || 'Non précisée'}</p>
                  </div>
                  <div>
                    <p className="nx-kpi-label" style={{ marginBottom: 2 }}>ÉCHÉANCE / BUDGET</p>
                    <p style={{ margin: 0 }}>
                      {demande.echeance || 'Non précisée'}
                      {demande.budget_fcfa ? ` · ${demande.budget_fcfa.toLocaleString('fr-FR')} FCFA` : ''}
                    </p>
                  </div>
                </div>

                <div style={{ marginBottom: '0.85rem' }}>
                  <p className="nx-kpi-label" style={{ marginBottom: 4 }}>DESCRIPTION DU BESOIN</p>
                  <p style={{ margin: 0 }}>{demande.description}</p>
                </div>

                {demande.impression && (
                  <p style={{ margin: '0.5rem 0', fontSize: '0.9rem' }}>
                    <strong>Précisions · Impression :</strong>{' '}
                    {JSON.stringify(demande.impression)}
                  </p>
                )}
                {demande.objets_textile && (
                  <p style={{ margin: '0.5rem 0', fontSize: '0.9rem' }}>
                    <strong>Précisions · Objets & textile :</strong>{' '}
                    {JSON.stringify(demande.objets_textile)}
                  </p>
                )}
                {demande.evenement_campagne && (
                  <p style={{ margin: '0.5rem 0', fontSize: '0.9rem' }}>
                    <strong>Précisions · Événement & campagne :</strong>{' '}
                    {JSON.stringify(demande.evenement_campagne)}
                  </p>
                )}
              </section>

              <section className="nx-card">
                <h2 style={{ margin: '0 0 1rem', fontSize: '1.1rem' }}>Notes internes</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginBottom: '1rem' }}>
                  {demande.notes_internes.map((n) => (
                    <div
                      key={n.id}
                      style={{
                        background: '#f8fafc',
                        borderRadius: 10,
                        padding: '0.75rem 0.9rem',
                        border: '1px solid #e2e8f0',
                      }}
                    >
                      <p style={{ margin: '0 0 0.25rem', fontSize: '0.8rem', color: '#64748b' }}>
                        {n.auteur_nom} · {new Date(n.created_at).toLocaleString('fr-FR')}
                      </p>
                      <p style={{ margin: 0 }}>{n.contenu}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddNote}>
                  <div className="nx-field">
                    <label htmlFor="note-contenu">Ajouter une note (visible par l&apos;équipe uniquement)</label>
                    <textarea
                      id="note-contenu"
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      required
                    />
                  </div>
                  <button type="submit" className="nx-btn nx-btn-amber">
                    Ajouter la note
                  </button>
                </form>
              </section>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <section className="nx-card">
                <h2 style={{ margin: '0 0 1rem', fontSize: '1.1rem' }}>Traitement</h2>
                <form onSubmit={handleSaveTraitement}>
                  <div className="nx-field">
                    <label htmlFor="tr-statut">Statut</label>
                    <select
                      id="tr-statut"
                      value={statut}
                      onChange={(e) => setStatut(e.target.value as StatutCommercial)}
                    >
                      <option value="nouvelle">Nouvelle</option>
                      <option value="en_cours">En cours</option>
                      <option value="en_attente">En attente</option>
                      <option value="a_reviser">À réviser</option>
                      <option value="devis_envoye">Devis envoyé</option>
                      <option value="acceptee">Acceptée</option>
                      <option value="refusee">Refusée</option>
                      <option value="cloturee">Clôturée</option>
                    </select>
                  </div>

                  <div className="nx-field">
                    <label htmlFor="tr-assign">Assignée à</label>
                    <select
                      id="tr-assign"
                      value={assigneeId}
                      onChange={(e) => setAssigneeId(e.target.value)}
                    >
                      <option value="">Non assignée</option>
                      {equipe.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nom} ({m.role})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    <button type="submit" className="nx-btn nx-btn-amber" style={{ width: '100%' }}>
                      Enregistrer
                    </button>
                    {demande.telephone && (
                      <a href={`tel:${demande.telephone}`} className="nx-btn" style={{ width: '100%' }}>
                        Appeler le client
                      </a>
                    )}
                    {isAdmin && (
                      <button
                        type="button"
                        className="nx-btn nx-btn-sm"
                        style={{ width: '100%' }}
                        onClick={handleRelancer}
                      >
                        <RefreshCw size={15} aria-hidden="true" />
                        <span>Relancer notification e-mail ({demande.etat_notification})</span>
                      </button>
                    )}
                    {isAdmin && (
                      <button
                        type="button"
                        className="nx-btn nx-btn-sm nx-btn-danger"
                        style={{ width: '100%' }}
                        onClick={() => deleteDialogRef.current?.showModal()}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                        <span>Supprimer la demande</span>
                      </button>
                    )}
                  </div>
                </form>
              </section>

              <section className="nx-card">
                <h2 style={{ margin: '0 0 0.85rem', fontSize: '1.1rem' }}>Historique</h2>
                <ol style={{ margin: 0, paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {demande.historique.map((h) => (
                    <li key={h.id} style={{ fontSize: '0.9rem' }}>
                      <span style={{ color: '#64748b' }}>
                        {new Date(h.created_at).toLocaleString('fr-FR')} ·{' '}
                      </span>
                      {h.action}
                    </li>
                  ))}
                </ol>
              </section>
            </div>
          </div>
        )}
      </main>

      <dialog ref={deleteDialogRef} className="nx-dialog" aria-labelledby="dlg-del-title">
        <h2 id="dlg-del-title" style={{ marginTop: 0 }}>Confirmer la suppression</h2>
        <p>Voulez-vous vraiment supprimer définitivement la demande {demande?.reference} ?</p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
          <button type="button" className="nx-btn nx-btn-sm" onClick={() => deleteDialogRef.current?.close()}>
            Annuler
          </button>
          <button type="button" className="nx-btn nx-btn-sm nx-btn-danger" onClick={handleDelete}>
            Supprimer
          </button>
        </div>
      </dialog>
    </div>
  );
}
