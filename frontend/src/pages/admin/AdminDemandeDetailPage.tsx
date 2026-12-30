import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BellRing,
  CheckCircle2,
  ExternalLink,
  FileText,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { AdminPageHeader } from '../../components/AdminPageHeader';
import {
  ajouterEchangeAdminDemande,
  ajouterNoteAdminDemande,
  ajouterPropositionAdminDemande,
  ajouterRappelAdminDemande,
  deleteAdminDemande,
  deletePropositionAdminDemande,
  deleteRappelAdminDemande,
  getAdminDemandeDetail,
  getAdminEquipe,
  relancerAdminDemande,
  updateAdminDemandeTraitement,
  updatePropositionAdminDemande,
  updateRappelAdminDemande,
  type AdminDemande,
  type CanalEchange,
  type EquipeMembre,
  type StatutCommercial,
  type StatutProposition,
} from '../../lib/adminApi';
import { getAdminSession } from '../../lib/auth';

const FIELD_LABELS: Record<string, string> = {
  support: 'Support',
  format: 'Format',
  quantite: 'Quantité',
  finition: 'Finition',
  article: 'Article',
  marquage: 'Marquage',
  date: 'Date souhaitée',
  lieux: 'Lieux',
  nombreSites: 'Nombre de sites',
};

const CANAL_LABELS: Record<CanalEchange, string> = {
  appel: 'Appel téléphonique',
  email: 'E-mail',
  whatsapp: 'WhatsApp',
  reunion: 'Réunion',
  autre: 'Autre',
};

const PROP_STATUT_LABELS: Record<StatutProposition, string> = {
  brouillon: 'Brouillon',
  envoyee: 'Envoyée',
  acceptee: 'Acceptée',
  refusee: 'Refusée',
};

function normalizeWhatsappNumber(phone: string): string {
  return phone.replace(/[^\d]/g, '');
}

function renderPrecisionsBlock(titre: string, data: Record<string, unknown> | null) {
  if (!data) return null;
  const entries = Object.entries(data).filter(
    ([, val]) => val !== null && val !== undefined && String(val).trim() !== '',
  );
  if (entries.length === 0) return null;

  return (
    <div
      style={{
        marginTop: '0.85rem',
        padding: '0.85rem 1rem',
        borderRadius: 12,
        background: '#f8fafc',
        border: '1px solid #e2e8f0',
      }}
    >
      <p className="nx-kpi-label" style={{ margin: '0 0 0.55rem' }}>
        {titre}
      </p>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '0.65rem',
        }}
      >
        {entries.map(([key, val]) => (
          <div key={key}>
            <p style={{ margin: 0, fontSize: '0.75rem', color: '#64748b' }}>
              {FIELD_LABELS[key] || key}
            </p>
            <p style={{ margin: '0.1rem 0 0', fontSize: '0.9rem', fontWeight: 600, color: '#0f1c36' }}>
              {String(val)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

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

  // Échanges commerciaux
  const [echangeCanal, setEchangeCanal] = useState<CanalEchange>('appel');
  const [echangeDate, setEchangeDate] = useState('');
  const [echangeResume, setEchangeResume] = useState('');

  // Propositions commerciales
  const [propTitre, setPropTitre] = useState('');
  const [propMontant, setPropMontant] = useState('');
  const [propValidite, setPropValidite] = useState('');
  const [propFile, setPropFile] = useState<File | null>(null);
  const [propDetails, setPropDetails] = useState('');
  const [propStatut, setPropStatut] = useState<StatutProposition>('brouillon');
  const propFileInputRef = useRef<HTMLInputElement>(null);

  // Rappels commerciaux
  const [rappelDate, setRappelDate] = useState('');
  const [rappelMotif, setRappelMotif] = useState('');
  const [rappelRespId, setRappelRespId] = useState('');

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
        setRappelRespId(d.assignee_a ? String(d.assignee_a) : session?.user.id ? String(session.user.id) : '');
        setEquipe(eq);
      })
      .catch((e: Error) => setErreur(e.message));
  }, [demandeId, session?.user.id]);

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

  const handleAddEchange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!demande || !echangeResume.trim()) return;
    setErreur('');
    setMessage('');
    try {
      const updated = await ajouterEchangeAdminDemande(demande.id, {
        canal: echangeCanal,
        resume: echangeResume.trim(),
        date_echange: echangeDate ? new Date(echangeDate).toISOString() : undefined,
      });
      setDemande(updated);
      setEchangeResume('');
      setEchangeDate('');
      setMessage('Échange enregistré.');
    } catch (err) {
      setErreur((err as Error).message);
    }
  };

  const handleAddProposition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!demande || !propTitre.trim()) return;
    setErreur('');
    setMessage('');
    try {
      const updated = await ajouterPropositionAdminDemande(demande.id, {
        titre: propTitre.trim(),
        montant_fcfa: propMontant.trim() ? Number(propMontant.trim()) : null,
        validite_jusqu_au: propValidite || null,
        fichier_document: propFile,
        details: propDetails.trim(),
        statut: propStatut,
      });
      setDemande(updated);
      setPropTitre('');
      setPropMontant('');
      setPropValidite('');
      setPropFile(null);
      if (propFileInputRef.current) propFileInputRef.current.value = '';
      setPropDetails('');
      setPropStatut('brouillon');
      setMessage('Proposition enregistrée.');
    } catch (err) {
      setErreur((err as Error).message);
    }
  };

  const handleUpdatePropStatut = async (propId: number, newStatut: StatutProposition) => {
    if (!demande) return;
    setErreur('');
    setMessage('');
    try {
      const updated = await updatePropositionAdminDemande(demande.id, propId, { statut: newStatut });
      setDemande(updated);
      setMessage('Statut de la proposition mis à jour.');
    } catch (err) {
      setErreur((err as Error).message);
    }
  };

  const handleDeleteProp = async (propId: number) => {
    if (!demande) return;
    setErreur('');
    setMessage('');
    try {
      const updated = await deletePropositionAdminDemande(demande.id, propId);
      setDemande(updated);
      setMessage('Proposition supprimée.');
    } catch (err) {
      setErreur((err as Error).message);
    }
  };

  const handleAddRappel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!demande || !rappelDate || !rappelMotif.trim()) return;
    setErreur('');
    setMessage('');
    try {
      const updated = await ajouterRappelAdminDemande(demande.id, {
        date_rappel: new Date(rappelDate).toISOString(),
        motif: rappelMotif.trim(),
        responsable: rappelRespId ? Number(rappelRespId) : null,
      });
      setDemande(updated);
      setRappelDate('');
      setRappelMotif('');
      setMessage('Rappel programmé.');
    } catch (err) {
      setErreur((err as Error).message);
    }
  };

  const handleToggleRappel = async (rappelId: number, currentEffectue: boolean) => {
    if (!demande) return;
    setErreur('');
    setMessage('');
    try {
      const updated = await updateRappelAdminDemande(demande.id, rappelId, {
        effectue: !currentEffectue,
      });
      setDemande(updated);
      setMessage(!currentEffectue ? 'Rappel marqué comme effectué.' : 'Rappel rouvert.');
    } catch (err) {
      setErreur((err as Error).message);
    }
  };

  const handleDeleteRappel = async (rappelId: number) => {
    if (!demande) return;
    setErreur('');
    setMessage('');
    try {
      const updated = await deleteRappelAdminDemande(demande.id, rappelId);
      setDemande(updated);
      setMessage('Rappel supprimé.');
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

  const waNumber = demande?.telephone ? normalizeWhatsappNumber(demande.telephone) : '';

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
            {/* COLONNE GAUCHE : Besoins, Échanges, Propositions, Notes */}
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
                  <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Besoin client · {demande.reference}</h2>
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
                    <p className="nx-kpi-label" style={{ marginBottom: 2 }}>NOM / ORGANISATION</p>
                    <p style={{ margin: 0, fontWeight: 600 }}>
                      {demande.nom}
                      {demande.organisation ? ` · ${demande.organisation}` : ''}
                    </p>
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
                      {demande.telephone ? `Tél. : ${demande.telephone}` : ''}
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

                {/* Boutons de contact rapide */}
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                  {demande.telephone && (
                    <a href={`tel:${demande.telephone}`} className="nx-btn nx-btn-sm">
                      <Phone size={14} aria-hidden="true" />
                      <span>Appeler</span>
                    </a>
                  )}
                  {demande.email && (
                    <a
                      href={`mailto:${demande.email}?subject=${encodeURIComponent(`Demande de devis ${demande.reference}`)}`}
                      className="nx-btn nx-btn-sm"
                    >
                      <Mail size={14} aria-hidden="true" />
                      <span>Envoyer un e-mail</span>
                    </a>
                  )}
                  {waNumber && (
                    <a
                      href={`https://wa.me/${waNumber}?text=${encodeURIComponent(`Bonjour ${demande.nom}, nous faisons suite à votre demande ${demande.reference} chez NEXUS Agency.`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="nx-btn nx-btn-sm"
                    >
                      <MessageCircle size={14} aria-hidden="true" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                </div>

                <div style={{ marginBottom: '0.5rem' }}>
                  <p className="nx-kpi-label" style={{ marginBottom: 4 }}>DESCRIPTION DU BESOIN</p>
                  <p style={{ margin: 0, whiteSpace: 'pre-line' }}>{demande.description}</p>
                </div>

                {renderPrecisionsBlock('Précisions · Impression (Nexus One)', demande.impression)}
                {renderPrecisionsBlock('Précisions · Objets & textile', demande.objets_textile)}
                {renderPrecisionsBlock('Précisions · Événement & campagne', demande.evenement_campagne)}
              </section>

              {/* ÉCHANGES COMMERCIAUX */}
              <section className="nx-card">
                <h2 style={{ margin: '0 0 0.85rem', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <MessageSquare size={17} aria-hidden="true" />
                  <span>Échanges avec le client ({demande.echanges?.length ?? 0})</span>
                </h2>

                {demande.echanges && demande.echanges.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1rem' }}>
                    {demande.echanges.map((ech) => (
                      <div
                        key={ech.id}
                        style={{
                          background: '#f8fafc',
                          borderRadius: 10,
                          padding: '0.75rem 0.9rem',
                          border: '1px solid #e2e8f0',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                          <span className="nx-badge nx-badge-en_cours">{ech.canal_libelle}</span>
                          <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                            {ech.auteur_nom} · {new Date(ech.date_echange).toLocaleString('fr-FR')}
                          </span>
                        </div>
                        <p style={{ margin: 0, fontSize: '0.9rem', whiteSpace: 'pre-line' }}>{ech.resume}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ margin: '0 0 1rem', fontSize: '0.86rem', color: '#64748b' }}>
                    Aucun échange enregistré pour le moment.
                  </p>
                )}

                <form onSubmit={handleAddEchange}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem' }}>
                    <div className="nx-field">
                      <label htmlFor="ech-canal">Canal</label>
                      <select
                        id="ech-canal"
                        value={echangeCanal}
                        onChange={(e) => setEchangeCanal(e.target.value as CanalEchange)}
                      >
                        {Object.entries(CANAL_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>{v}</option>
                        ))}
                      </select>
                    </div>
                    <div className="nx-field">
                      <label htmlFor="ech-date">Date (optionnel)</label>
                      <input
                        id="ech-date"
                        type="datetime-local"
                        value={echangeDate}
                        onChange={(e) => setEchangeDate(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="nx-field">
                    <label htmlFor="ech-resume">Résumé de l&apos;échange *</label>
                    <textarea
                      id="ech-resume"
                      rows={3}
                      placeholder="Ex. : Le client confirme 500 exemplaires, demande un devis avant vendredi."
                      value={echangeResume}
                      onChange={(e) => setEchangeResume(e.target.value)}
                      required
                    />
                  </div>
                  <button type="submit" className="nx-btn nx-btn-amber nx-btn-sm">
                    <Plus size={14} aria-hidden="true" />
                    <span>Enregistrer l&apos;échange</span>
                  </button>
                </form>
              </section>

              {/* PROPOSITIONS COMMERCIALES */}
              <section className="nx-card">
                <h2 style={{ margin: '0 0 0.85rem', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <FileText size={17} aria-hidden="true" />
                  <span>Propositions commerciales ({demande.propositions?.length ?? 0})</span>
                </h2>

                {demande.propositions && demande.propositions.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', marginBottom: '1rem' }}>
                    {demande.propositions.map((prop) => (
                      <div
                        key={prop.id}
                        style={{
                          background: '#f8fafc',
                          borderRadius: 12,
                          padding: '0.85rem 1rem',
                          border: '1px solid #e2e8f0',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <div>
                            <p style={{ margin: 0, fontWeight: 700, color: '#0f1c36' }}>{prop.titre}</p>
                            <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#475569' }}>
                              {prop.montant_fcfa ? `${prop.montant_fcfa.toLocaleString('fr-FR')} FCFA` : 'Montant non précisé'}
                              {prop.validite_jusqu_au ? ` · Valide jusqu'au ${new Date(prop.validite_jusqu_au).toLocaleDateString('fr-FR')}` : ''}
                            </p>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <select
                              aria-label={`Statut de la proposition ${prop.titre}`}
                              value={prop.statut}
                              onChange={(e) => handleUpdatePropStatut(prop.id, e.target.value as StatutProposition)}
                              style={{
                                padding: '0.25rem 0.5rem',
                                borderRadius: 8,
                                border: '1px solid #cbd5e1',
                                fontSize: '0.78rem',
                                background: '#ffffff',
                              }}
                            >
                              {Object.entries(PROP_STATUT_LABELS).map(([k, v]) => (
                                <option key={k} value={k}>{v}</option>
                              ))}
                            </select>
                            <button
                              type="button"
                              className="nx-btn nx-btn-sm nx-btn-danger"
                              aria-label={`Supprimer ${prop.titre}`}
                              onClick={() => handleDeleteProp(prop.id)}
                            >
                              <Trash2 size={13} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                        {prop.details && (
                          <p style={{ margin: '0.45rem 0 0', fontSize: '0.86rem', color: '#334155', whiteSpace: 'pre-line' }}>
                            {prop.details}
                          </p>
                        )}
                        {(prop.fichier_document_url || prop.lien_document) && (
                          <a
                            href={prop.fichier_document_url || prop.lien_document}
                            target="_blank"
                            rel="noreferrer"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', marginTop: '0.45rem', fontSize: '0.82rem', fontWeight: 600 }}
                          >
                            <ExternalLink size={13} aria-hidden="true" />
                            <span>
                              {prop.fichier_document_nom
                                ? `Ouvrir ${prop.fichier_document_nom}`
                                : 'Ouvrir le document'}
                            </span>
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ margin: '0 0 1rem', fontSize: '0.86rem', color: '#64748b' }}>
                    Aucune proposition enregistrée pour le moment.
                  </p>
                )}

                <form onSubmit={handleAddProposition}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem' }}>
                    <div className="nx-field">
                      <label htmlFor="prop-titre">Titre / Référence *</label>
                      <input
                        id="prop-titre"
                        type="text"
                        placeholder="Ex. : Devis v1 — Brochures A5"
                        value={propTitre}
                        onChange={(e) => setPropTitre(e.target.value)}
                        required
                      />
                    </div>
                    <div className="nx-field">
                      <label htmlFor="prop-montant">Montant (FCFA)</label>
                      <input
                        id="prop-montant"
                        type="number"
                        min={1}
                        step={1}
                        value={propMontant}
                        onChange={(e) => setPropMontant(e.target.value)}
                      />
                    </div>
                    <div className="nx-field">
                      <label htmlFor="prop-validite">Valide jusqu&apos;au</label>
                      <input
                        id="prop-validite"
                        type="date"
                        value={propValidite}
                        onChange={(e) => setPropValidite(e.target.value)}
                      />
                    </div>
                    <div className="nx-field">
                      <label htmlFor="prop-statut">Statut</label>
                      <select
                        id="prop-statut"
                        value={propStatut}
                        onChange={(e) => setPropStatut(e.target.value as StatutProposition)}
                      >
                        {Object.entries(PROP_STATUT_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>{v}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="nx-field">
                    <label htmlFor="prop-file">Document / PDF (depuis votre ordinateur, max 15 Mo)</label>
                    <input
                      ref={propFileInputRef}
                      id="prop-file"
                      type="file"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg"
                      onChange={(e) => setPropFile(e.target.files?.[0] || null)}
                    />
                    {propFile && (
                      <p style={{ margin: '0.25rem 0 0', fontSize: '0.78rem', color: '#475569' }}>
                        Fichier sélectionné : <strong>{propFile.name}</strong>
                      </p>
                    )}
                  </div>
                  <div className="nx-field">
                    <label htmlFor="prop-details">Détails / Conditions</label>
                    <textarea
                      id="prop-details"
                      rows={2}
                      value={propDetails}
                      onChange={(e) => setPropDetails(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="nx-btn nx-btn-amber nx-btn-sm">
                    <Plus size={14} aria-hidden="true" />
                    <span>Enregistrer la proposition</span>
                  </button>
                </form>
              </section>

              {/* NOTES INTERNES */}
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
                  <button type="submit" className="nx-btn nx-btn-amber nx-btn-sm">
                    Ajouter la note
                  </button>
                </form>
              </section>
            </div>

            {/* COLONNE DROITE : Traitement, Rappels, Historique */}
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

              {/* RAPPELS COMMERCIAUX */}
              <section className="nx-card">
                <h2 style={{ margin: '0 0 0.85rem', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <BellRing size={17} aria-hidden="true" />
                  <span>Rappels programmés ({demande.rappels?.filter((r) => !r.effectue).length ?? 0} actif{(demande.rappels?.filter((r) => !r.effectue).length ?? 0) > 1 ? 's' : ''})</span>
                </h2>

                {demande.rappels && demande.rappels.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', marginBottom: '1rem' }}>
                    {demande.rappels.map((rap) => {
                      const isLate = !rap.effectue && new Date(rap.date_rappel).getTime() < Date.now();
                      return (
                        <div
                          key={rap.id}
                          style={{
                            padding: '0.65rem 0.8rem',
                            borderRadius: 10,
                            border: `1px solid ${isLate ? '#fecaca' : rap.effectue ? '#e2e8f0' : '#fde68a'}`,
                            background: isLate ? '#fef2f2' : rap.effectue ? '#f8fafc' : '#fffbeb',
                            opacity: rap.effectue ? 0.72 : 1,
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                            <div>
                              <p style={{ margin: 0, fontWeight: 600, fontSize: '0.88rem', textDecoration: rap.effectue ? 'line-through' : 'none' }}>
                                {rap.motif}
                              </p>
                              <p style={{ margin: '0.2rem 0 0', fontSize: '0.76rem', color: isLate ? '#b91c1c' : '#64748b' }}>
                                {new Date(rap.date_rappel).toLocaleString('fr-FR')} · {rap.responsable_nom}
                                {isLate ? ' (En retard)' : ''}
                              </p>
                            </div>
                            <div style={{ display: 'flex', gap: '0.3rem', flexShrink: 0 }}>
                              <button
                                type="button"
                                className="nx-btn nx-btn-sm"
                                aria-label={rap.effectue ? 'Rouvrir le rappel' : 'Marquer effectué'}
                                title={rap.effectue ? 'Rouvrir' : 'Marquer effectué'}
                                onClick={() => handleToggleRappel(rap.id, rap.effectue)}
                              >
                                <CheckCircle2 size={13} aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                className="nx-btn nx-btn-sm nx-btn-danger"
                                aria-label="Supprimer le rappel"
                                onClick={() => handleDeleteRappel(rap.id)}
                              >
                                <Trash2 size={13} aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p style={{ margin: '0 0 0.85rem', fontSize: '0.85rem', color: '#64748b' }}>
                    Aucun rappel programmé.
                  </p>
                )}

                <form onSubmit={handleAddRappel}>
                  <div className="nx-field">
                    <label htmlFor="rap-date">Date et heure *</label>
                    <input
                      id="rap-date"
                      type="datetime-local"
                      value={rappelDate}
                      onChange={(e) => setRappelDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="nx-field">
                    <label htmlFor="rap-motif">Motif du rappel *</label>
                    <input
                      id="rap-motif"
                      type="text"
                      placeholder="Ex. : Relancer pour validation du devis"
                      value={rappelMotif}
                      onChange={(e) => setRappelMotif(e.target.value)}
                      required
                    />
                  </div>
                  <div className="nx-field">
                    <label htmlFor="rap-resp">Responsable</label>
                    <select
                      id="rap-resp"
                      value={rappelRespId}
                      onChange={(e) => setRappelRespId(e.target.value)}
                    >
                      <option value="">Moi / assigné</option>
                      {equipe.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nom} ({m.role})
                        </option>
                      ))}
                    </select>
                  </div>
                  <button type="submit" className="nx-btn nx-btn-amber nx-btn-sm" style={{ width: '100%' }}>
                    <Plus size={14} aria-hidden="true" />
                    <span>Programmer le rappel</span>
                  </button>
                </form>
              </section>

              <section className="nx-card">
                <h2 style={{ margin: '0 0 0.85rem', fontSize: '1.1rem' }}>Historique des actions</h2>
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
