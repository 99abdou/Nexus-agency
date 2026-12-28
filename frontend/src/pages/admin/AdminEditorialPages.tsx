import React, { useEffect, useState } from 'react';
import { Eye, Pencil, Plus, X } from 'lucide-react';
import { showToast } from '../../components/Toast';
import { ExternalLink, Trash2 } from 'lucide-react';
import { AdminPageHeader } from '../../components/AdminPageHeader';
import {
  deleteAdminExpertise,
  deleteAdminMedia,
  deleteAdminRealisation,
  genererPreviewToken,
  getAdminExpertises,
  getAdminMedias,
  getAdminRealisations,
  saveAdminExpertise,
  saveAdminRealisation,
  updateAdminMedia,
  uploadAdminMedia,
  type AdminExpertise,
  type AdminMedia,
  type AdminRealisation,
} from '../../lib/adminApi';
import { getAdminSession } from '../../lib/auth';

function slugifier(texte: string): string {
  return texte
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function AdminRealisationsPage() {
  const session = getAdminSession();
  const canEdit = session?.user.role === 'admin' || session?.user.role === 'editeur';

  const [realisations, setRealisations] = useState<AdminRealisation[]>([]);
  const [expertises, setExpertises] = useState<AdminExpertise[]>([]);
  const [medias, setMedias] = useState<AdminMedia[]>([]);
  const [erreur, setErreur] = useState('');
  const [message, setMessage] = useState('');

  const [editId, setEditId] = useState<number | undefined>(undefined);
  const [titre, setTitre] = useState('');
  const [slug, setSlug] = useState('');
  const [selectedExp, setSelectedExp] = useState<number[]>([]);
  const [mission, setMission] = useState('');
  const [contexte, setContexte] = useState('');
  const [client, setClient] = useState('');
  const [lieu, setLieu] = useState('');
  const [livrablesTexte, setLivrablesTexte] = useState('');
  const [autorisation, setAutorisation] = useState(false);
  const [estMaquette, setEstMaquette] = useState(false);
  const [photoFiles, setPhotoFiles] = useState<FileList | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminRealisation | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const charger = () => {
    Promise.allSettled([getAdminRealisations(), getAdminExpertises(), getAdminMedias()]).then(
      ([realsRes, expsRes, medsRes]) => {
        if (realsRes.status === 'fulfilled') {
          const val = realsRes.value as unknown;
          setRealisations(Array.isArray(val) ? val : ((val as { results?: AdminRealisation[] })?.results ?? []));
        }
        if (expsRes.status === 'fulfilled') {
          const val = expsRes.value as unknown;
          setExpertises(Array.isArray(val) ? val : ((val as { results?: AdminExpertise[] })?.results ?? []));
        }
        if (medsRes.status === 'fulfilled') {
          const val = medsRes.value as unknown;
          setMedias(Array.isArray(val) ? val : ((val as { results?: AdminMedia[] })?.results ?? []));
        }
        const firstErr = [realsRes, expsRes, medsRes].find((r) => r.status === 'rejected') as
          | PromiseRejectedResult
          | undefined;
        if (firstErr) {
          setErreur((firstErr.reason as Error)?.message || 'Erreur de chargement');
        }
      },
    );
  };

  useEffect(() => {
    charger();
  }, []);

  const resetForm = () => {
    setEditId(undefined);
    setTitre('');
    setSlug('');
    setSelectedExp([]);
    setMission('');
    setContexte('');
    setClient('');
    setLieu('');
    setLivrablesTexte('');
    setAutorisation(false);
    setEstMaquette(false);
    setPhotoFiles(null);
    setFieldErrors({});
    setShowModal(true);
  };

  const chargerPourEdition = (r: AdminRealisation) => {
    setEditId(r.id);
    setTitre(r.titre);
    setSlug(r.slug);
    setSelectedExp(r.expertises);
    setMission(r.mission);
    setContexte(r.contexte);
    setClient(r.client);
    setLieu(r.lieu || '');
    setLivrablesTexte((r.livrables || []).join('\n'));
    setAutorisation(r.autorisation_citation);
    setEstMaquette(r.est_maquette);
    setFieldErrors({});
    setShowModal(true);
  };

  const enregistrer = async (targetStatus: 'brouillon' | 'publie') => {
    setErreur('');
    setFieldErrors({});
    setMessage('');
    const localErrors: Record<string, string> = {};
    if (!titre.trim()) localErrors.titre = 'Le titre est obligatoire.';
    if (!slug.trim()) localErrors.slug = 'Le slug URL est obligatoire.';
    if (targetStatus === 'publie' && client.trim() && !autorisation) {
      localErrors.autorisation_citation =
        "Cochez l'autorisation de citer le client pour publier.";
    }
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }
    setEnCours(true);

    try {
      const visuelsInput: { media: number; legende: string; ordre: number }[] = [];
      let imagePartageId: number | undefined = undefined;

      if (photoFiles && photoFiles.length > 0) {
        for (let i = 0; i < photoFiles.length; i += 1) {
          const fd = new FormData();
          fd.append('fichier', photoFiles[i]);
          fd.append('titre', `${titre} — photo ${i + 1}`);
          fd.append('alt', `Visuel ${titre}`);
          const uploaded = await uploadAdminMedia(fd);
          if (i === 0) imagePartageId = uploaded.id;
          visuelsInput.push({ media: uploaded.id, legende: titre, ordre: i + 1 });
        }
      }

      const payload: Partial<AdminRealisation> & { visuels_input?: unknown[] } = {
        titre: titre.trim(),
        slug: (slug || slugifier(titre)).trim(),
        expertises: selectedExp,
        mission,
        contexte,
        client,
        lieu: lieu.trim(),
        livrables: livrablesTexte
          .split('\n')
          .map((ligne) => ligne.trim())
          .filter(Boolean),
        autorisation_citation: autorisation,
        est_maquette: estMaquette,
        status: targetStatus,
      };
      if (imagePartageId) payload.image_partage = imagePartageId;
      if (visuelsInput.length > 0) payload.visuels_input = visuelsInput;

      await saveAdminRealisation(payload, editId);
      const okMsg =
        targetStatus === 'publie'
          ? 'Réalisation publiée.'
          : editId
            ? 'Réalisation mise à jour.'
            : 'Brouillon enregistré.';
      setMessage(okMsg);
      showToast(okMsg, 'success');
      try {
        const bc = new BroadcastChannel('nexus-realisations');
        bc.postMessage('updated');
        bc.close();
      } catch {}
      resetForm();
      setShowModal(false);
      charger();
    } catch (err) {
      const apiErr = err as Error & { fieldErrors?: Record<string, string> };
      if (apiErr.fieldErrors) {
        setFieldErrors(apiErr.fieldErrors);
      } else {
        setErreur(apiErr.message);
      }
    } finally {
      setEnCours(false);
    }
  };

  const ouvrirPreview = async (r: AdminRealisation) => {
    try {
      const token = await genererPreviewToken('realisation', r.slug);
      window.open(
        `/preview/realisations/${encodeURIComponent(r.slug)}?token=${encodeURIComponent(token)}`,
        '_blank',
      );
    } catch (err) {
      setErreur((err as Error).message);
    }
  };

  const nbPubliees = realisations.filter((r) => r.status === 'publie').length;
  const nbBrouillons = realisations.filter((r) => r.status === 'brouillon').length;

  const expNameById = new Map(expertises.map((e) => [e.id, e.titre]));
  const mediaById = new Map(medias.map((m) => [m.id, m]));

  return (
    <div>
      <AdminPageHeader
        kicker="CONTENU DU SITE"
        title="Réalisations"
        actions={
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <span className="nx-role-pill">
              {nbPubliees} publiée{nbPubliees > 1 ? 's' : ''} · {nbBrouillons} brouillon
              {nbBrouillons > 1 ? 's' : ''}
            </span>
            {canEdit && (
              <button
                type="button"
                className="nx-btn nx-btn-amber nx-btn-sm"
                onClick={() => {
                  resetForm();
                  setShowModal(true);
                }}
              >
                <Plus size={15} aria-hidden="true" />
                <span>Ajouter une réalisation</span>
              </button>
            )}
          </div>
        }
      />

      <main className="nx-content">
        {message && <div className="nx-alert nx-alert-ok" role="status">{message}</div>}
        {erreur && <div className="nx-alert nx-alert-danger" role="alert">{erreur}</div>}

        <div className="nx-proj-grid" aria-label="Liste des réalisations">
          {realisations.map((r) => {
            const firstVisuel = r.visuels?.[0]?.media_detail || (r.visuels?.[0]?.media ? mediaById.get(r.visuels[0].media) : undefined);
            const expNames = r.expertises
              .map((id) => expNameById.get(id))
              .filter(Boolean) as string[];
            return (
              <article key={r.id} className="nx-proj-card">
                <div className="nx-proj-thumb">
                  {firstVisuel ? (
                    <img src={firstVisuel.url} alt={firstVisuel.alt || r.titre} />
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        display: 'grid',
                        placeItems: 'center',
                        color: 'rgba(255,255,255,0.45)',
                        fontSize: '0.82rem',
                      }}
                    >
                      Aucun visuel
                    </div>
                  )}
                  <span className="nx-proj-badge">
                    {r.status === 'publie' ? 'Publiée' : 'Brouillon'}
                  </span>
                  {canEdit && (
                    <div
                      style={{
                        position: 'absolute',
                        top: '0.75rem',
                        right: '0.75rem',
                        display: 'flex',
                        gap: '0.4rem',
                      }}
                    >
                      <button
                        type="button"
                        className="nx-proj-edit-btn"
                        style={{ position: 'static' }}
                        aria-label={`Prévisualiser ${r.titre}`}
                        title="Prévisualiser"
                        onClick={() => ouvrirPreview(r)}
                      >
                        <Eye size={15} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="nx-proj-edit-btn"
                        style={{ position: 'static' }}
                        aria-label={`Modifier ${r.titre}`}
                        title="Modifier"
                        onClick={() => chargerPourEdition(r)}
                      >
                        <Pencil size={15} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="nx-proj-edit-btn"
                        style={{ position: 'static', color: '#b91c1c' }}
                        aria-label={`Supprimer ${r.titre}`}
                        title="Supprimer"
                        onClick={() => setDeleteTarget(r)}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
                <div className="nx-proj-body">
                  <h3 className="nx-proj-title">{r.titre}</h3>
                  <p className="nx-proj-desc">{r.mission || r.contexte || 'Aucune description.'}</p>
                  {expNames.length > 0 && (
                    <div className="nx-proj-tags">
                      {expNames.map((name) => (
                        <span key={name} className="nx-proj-tag">
                          {name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {canEdit && showModal && (
          <div
            className="nx-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={editId ? 'Modifier la réalisation' : 'Ajouter une réalisation'}
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowModal(false);
            }}
          >
            <section className="nx-modal-panel">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1rem',
                }}
              >
                <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
                  {editId ? 'Modifier la réalisation' : 'Nouvelle réalisation'}
                </h2>
                <button
                  type="button"
                  className="nx-btn nx-btn-sm"
                  aria-label="Fermer"
                  onClick={() => setShowModal(false)}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>

              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  enregistrer('brouillon');
                }}
              >
                {erreur && (
                  <div className="nx-alert nx-alert-danger" role="alert" style={{ marginBottom: '1rem' }}>
                    {erreur}
                  </div>
                )}
                <div className="nx-field">
                  <label htmlFor="real-titre">Titre *</label>
                  <input
                    id="real-titre"
                    required
                    value={titre}
                    onChange={(e) => {
                      setTitre(e.target.value);
                      if (!editId) setSlug(slugifier(e.target.value));
                    }}
                  />
                  {fieldErrors.titre && (
                    <span style={{ color: '#b91c1c', fontSize: '0.78rem', fontWeight: 600 }}>
                      {fieldErrors.titre}
                    </span>
                  )}
                </div>

                <div className="nx-field">
                  <label htmlFor="real-slug">Slug URL</label>
                  <input
                    id="real-slug"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                  />
                  {fieldErrors.slug && (
                    <span style={{ color: '#b91c1c', fontSize: '0.78rem', fontWeight: 600 }}>
                      {fieldErrors.slug}
                    </span>
                  )}
                </div>

                <div className="nx-field">
                  <label>Expertises concernées</label>
                  <div className="nx-pills-row">
                    {expertises.length === 0 ? (
                      <span style={{ fontSize: '0.8rem', color: 'var(--nx-muted)', padding: '0.25rem 0.5rem' }}>
                        Aucune expertise enregistrée (ajoutez-en dans l&apos;onglet Expertises).
                      </span>
                    ) : (
                      expertises.map((exp) => {
                      const active = selectedExp.includes(exp.id);
                      return (
                        <button
                          key={exp.id}
                          type="button"
                          className={`nx-pill ${active ? 'is-active' : ''}`}
                          onClick={() =>
                            setSelectedExp((prev) =>
                              active ? prev.filter((id) => id !== exp.id) : [...prev, exp.id],
                            )
                          }
                        >
                          {exp.titre}
                        </button>
                      );
                    })
                    )}
                  </div>
                </div>

                <div className="nx-field">
                  <label htmlFor="real-mission">Rôle de NEXUS</label>
                  <input
                    id="real-mission"
                    placeholder="Ex. : conception, fabrication, installation"
                    value={mission}
                    onChange={(e) => setMission(e.target.value)}
                  />
                </div>

                <div className="nx-field">
                  <label htmlFor="real-contexte">Contexte</label>
                  <textarea
                    id="real-contexte"
                    value={contexte}
                    onChange={(e) => setContexte(e.target.value)}
                  />
                </div>

                <div className="nx-field">
                  <label htmlFor="real-client">Client (autorisation de citer obtenue)</label>
                  <input
                    id="real-client"
                    value={client}
                    onChange={(e) => setClient(e.target.value)}
                  />
                </div>

                <div className="nx-field">
                  <label htmlFor="real-lieu">Lieu</label>
                  <input
                    id="real-lieu"
                    placeholder="Ex. : Dakar & Thiès"
                    value={lieu}
                    onChange={(e) => setLieu(e.target.value)}
                  />
                </div>

                <div className="nx-field">
                  <label htmlFor="real-livrables">Livrables réalisés (un par ligne)</label>
                  <textarea
                    id="real-livrables"
                    placeholder={'Panneaux grand format 4×3 m\nKakemonos urbains\nTotems d’accueil'}
                    value={livrablesTexte}
                    onChange={(e) => setLivrablesTexte(e.target.value)}
                    rows={4}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginBottom: '1rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem' }}>
                    <input
                      type="checkbox"
                      checked={autorisation}
                      onChange={(e) => setAutorisation(e.target.checked)}
                    />
                    <span>Autorisation explicite de citer le client</span>
                  </label>
                  {fieldErrors.autorisation_citation && (
                    <span style={{ color: '#b91c1c', fontSize: '0.78rem', fontWeight: 600 }}>
                      {fieldErrors.autorisation_citation}
                    </span>
                  )}
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem' }}>
                    <input
                      type="checkbox"
                      checked={estMaquette}
                      onChange={(e) => setEstMaquette(e.target.checked)}
                    />
                    <span>Indicateur maquette</span>
                  </label>
                </div>

                <div className="nx-field">
                  <label htmlFor="real-photos">Photos</label>
                  <label htmlFor="real-photos" className="nx-dropzone">
                    {photoFiles && photoFiles.length > 0
                      ? `${photoFiles.length} fichier(s) sélectionné(s)`
                      : 'Glissez des photos ici ou parcourez vos fichiers'}
                    <input
                      id="real-photos"
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      style={{ display: 'none' }}
                      onChange={(e) => setPhotoFiles(e.target.files)}
                    />
                  </label>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <button
                    type="submit"
                    className="nx-btn nx-btn-amber"
                    style={{ width: '100%' }}
                    disabled={enCours}
                  >
                    {enCours ? 'Enregistrement…' : 'Enregistrer le brouillon'}
                  </button>
                  <button
                    type="button"
                    className="nx-btn nx-btn-navy"
                    style={{ width: '100%' }}
                    disabled={enCours}
                    onClick={() => enregistrer('publie')}
                  >
                    Publier la réalisation
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        {canEdit && deleteTarget && (
          <div
            className="nx-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Confirmer la suppression"
            onClick={(e) => {
              if (e.target === e.currentTarget) setDeleteTarget(null);
            }}
          >
            <section className="nx-modal-panel" style={{ maxWidth: 440 }}>
              <div className="nx-card-head">
                <h2 className="nx-card-title" style={{ margin: 0 }}>
                  Supprimer la réalisation ?
                </h2>
                <button
                  type="button"
                  className="nx-btn nx-btn-sm"
                  aria-label="Fermer"
                  onClick={() => setDeleteTarget(null)}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
              <p style={{ margin: '0.5rem 0 1.25rem', color: 'var(--nx-muted)', fontSize: '0.92rem' }}>
                Voulez-vous réellement supprimer <strong>{deleteTarget.titre}</strong> ? Cette action est irréversible.
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                <button
                  type="button"
                  className="nx-btn"
                  onClick={() => setDeleteTarget(null)}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  className="nx-btn nx-btn-danger"
                  onClick={async () => {
                    const target = deleteTarget;
                    setDeleteTarget(null);
                    try {
                      await deleteAdminRealisation(target.id);
                      setMessage('Réalisation supprimée.');
                      showToast('Réalisation supprimée.', 'success');
                      try {
                        const bc = new BroadcastChannel('nexus-realisations');
                        bc.postMessage('updated');
                        bc.close();
                      } catch {}
                      charger();
                    } catch (err) {
                      const msg = (err as Error).message;
                      setErreur(msg);
                      showToast(msg, 'error');
                    }
                  }}
                >
                  Supprimer
                </button>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export function AdminExpertisesPage() {
  const session = getAdminSession();
  const canEdit = session?.user.role === 'admin' || session?.user.role === 'editeur';

  const [expertises, setExpertises] = useState<AdminExpertise[]>([]);
  const [erreur, setErreur] = useState('');
  const [message, setMessage] = useState('');
  const [editId, setEditId] = useState<number | undefined>(undefined);
  const [titre, setTitre] = useState('');
  const [slug, setSlug] = useState('');
  const [resume, setResume] = useState('');
  const [ordre, setOrdre] = useState(1);
  const [estNexusOne, setEstNexusOne] = useState(false);
  const [statusVal, setStatusVal] = useState<'brouillon' | 'publie'>('publie');

  const charger = () => {
    getAdminExpertises().then(setExpertises).catch((e: Error) => setErreur(e.message));
  };

  useEffect(() => {
    charger();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur('');
    setMessage('');
    try {
      await saveAdminExpertise(
        { titre, slug, resume, ordre, est_nexus_one: estNexusOne, status: statusVal },
        editId,
      );
      setMessage(editId ? 'Expertise mise à jour.' : 'Expertise créée.');
      setEditId(undefined);
      setTitre('');
      setSlug('');
      setResume('');
      charger();
    } catch (err) {
      setErreur((err as Error).message);
    }
  };

  return (
    <div>
      <AdminPageHeader kicker="CONTENU DU SITE" title="Expertises" />
      <main className="nx-content">
        {message && <div className="nx-alert nx-alert-ok" role="status">{message}</div>}
        {erreur && <div className="nx-alert nx-alert-danger" role="alert">{erreur}</div>}

        {canEdit && (
          <form onSubmit={handleSave} className="nx-card">
            <h2 style={{ marginTop: 0 }}>{editId ? "Modifier l'expertise" : 'Nouvelle expertise'}</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem' }}>
              <div className="nx-field">
                <label htmlFor="exp-titre">Titre</label>
                <input id="exp-titre" required value={titre} onChange={(e) => setTitre(e.target.value)} />
              </div>
              <div className="nx-field">
                <label htmlFor="exp-slug">Slug</label>
                <input id="exp-slug" required value={slug} onChange={(e) => setSlug(e.target.value)} />
              </div>
              <div className="nx-field">
                <label htmlFor="exp-ordre">Ordre</label>
                <input
                  id="exp-ordre"
                  type="number"
                  value={ordre}
                  onChange={(e) => setOrdre(Number(e.target.value))}
                />
              </div>
              <div className="nx-field">
                <label htmlFor="exp-status">Statut</label>
                <select
                  id="exp-status"
                  value={statusVal}
                  onChange={(e) => setStatusVal(e.target.value as 'brouillon' | 'publie')}
                >
                  <option value="publie">Publié</option>
                  <option value="brouillon">Brouillon</option>
                </select>
              </div>
            </div>
            <div className="nx-field">
              <label htmlFor="exp-resume">Résumé</label>
              <textarea id="exp-resume" required value={resume} onChange={(e) => setResume(e.target.value)} />
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <input type="checkbox" checked={estNexusOne} onChange={(e) => setEstNexusOne(e.target.checked)} />
              <span>Indicateur Nexus One</span>
            </label>
            <button type="submit" className="nx-btn nx-btn-amber">
              {editId ? 'Enregistrer' : 'Créer'}
            </button>
          </form>
        )}

        <div className="nx-card" style={{ padding: '0.5rem 1rem' }}>
          <div tabIndex={0} role="region" aria-label="Liste des expertises" className="nx-table-wrap">
            <table className="nx-table">
              <thead>
                <tr>
                  <th>Ordre</th>
                  <th>Titre</th>
                  <th>Slug</th>
                  <th>Nexus One</th>
                  <th>Statut</th>
                  {canEdit && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {expertises.map((exp) => (
                  <tr key={exp.id}>
                    <th>{exp.ordre}</th>
                    <td data-label="Titre">{exp.titre}</td>
                    <td data-label="Slug">{exp.slug}</td>
                    <td data-label="Nexus One">{exp.est_nexus_one ? 'Oui' : 'Non'}</td>
                    <td data-label="Statut">
                      <span className={`nx-badge nx-badge-${exp.status}`}>{exp.status}</span>
                    </td>
                    {canEdit && (
                      <td data-label="Actions">
                        <div style={{ display: 'flex', gap: '0.35rem' }}>
                          <button
                            type="button"
                            className="nx-btn nx-btn-sm"
                            onClick={() => {
                              setEditId(exp.id);
                              setTitre(exp.titre);
                              setSlug(exp.slug);
                              setResume(exp.resume);
                              setOrdre(exp.ordre);
                              setEstNexusOne(exp.est_nexus_one);
                              setStatusVal(exp.status);
                            }}
                          >
                            Modifier
                          </button>
                          <button
                            type="button"
                            className="nx-btn nx-btn-sm nx-btn-danger"
                            onClick={async () => {
                              await deleteAdminExpertise(exp.id);
                              charger();
                            }}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}

export function AdminMediasPage() {
  const session = getAdminSession();
  const canEdit = session?.user.role === 'admin' || session?.user.role === 'editeur';

  const [medias, setMedias] = useState<AdminMedia[]>([]);
  const [titre, setTitre] = useState('');
  const [alt, setAlt] = useState('');
  const [focalX, setFocalX] = useState('0.5');
  const [focalY, setFocalY] = useState('0.5');
  const [cropX, setCropX] = useState('');
  const [cropY, setCropY] = useState('');
  const [cropW, setCropW] = useState('');
  const [cropH, setCropH] = useState('');
  const [fichier, setFichier] = useState<File | null>(null);
  const [erreur, setErreur] = useState('');
  const [message, setMessage] = useState('');

  const charger = () => {
    getAdminMedias().then(setMedias).catch((e: Error) => setErreur(e.message));
  };

  useEffect(() => {
    charger();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fichier) {
      setErreur('Veuillez choisir un fichier image.');
      return;
    }
    setErreur('');
    setMessage('');
    const fd = new FormData();
    fd.append('fichier', fichier);
    fd.append('titre', titre);
    fd.append('alt', alt);
    fd.append('focal_x', focalX);
    fd.append('focal_y', focalY);
    if (cropX && cropY && cropW && cropH) {
      fd.append('crop_x', cropX);
      fd.append('crop_y', cropY);
      fd.append('crop_width', cropW);
      fd.append('crop_height', cropH);
    }
    try {
      await uploadAdminMedia(fd);
      setMessage('Image téléversée et traitée.');
      setTitre('');
      setAlt('');
      setFichier(null);
      charger();
    } catch (err) {
      setErreur((err as Error).message);
    }
  };

  return (
    <div>
      <AdminPageHeader kicker="CONTENU DU SITE" title="Médiathèque" />
      <main className="nx-content">
        {message && <div className="nx-alert nx-alert-ok" role="status">{message}</div>}
        {erreur && <div className="nx-alert nx-alert-danger" role="alert">{erreur}</div>}

        {canEdit && (
          <form onSubmit={handleUpload} className="nx-card">
            <h2 style={{ marginTop: 0 }}>Ajouter une image (point focal & recadrage)</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem' }}>
              <div className="nx-field">
                <label htmlFor="med-file">Fichier image</label>
                <input
                  id="med-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  required
                  onChange={(e) => setFichier(e.target.files?.[0] || null)}
                />
              </div>
              <div className="nx-field">
                <label htmlFor="med-titre">Titre interne</label>
                <input id="med-titre" value={titre} onChange={(e) => setTitre(e.target.value)} />
              </div>
              <div className="nx-field">
                <label htmlFor="med-alt">Texte alternatif *</label>
                <input id="med-alt" required value={alt} onChange={(e) => setAlt(e.target.value)} />
              </div>
              <div className="nx-field">
                <label htmlFor="med-fx">Point focal X (0 à 1)</label>
                <input id="med-fx" value={focalX} onChange={(e) => setFocalX(e.target.value)} />
              </div>
              <div className="nx-field">
                <label htmlFor="med-fy">Point focal Y (0 à 1)</label>
                <input id="med-fy" value={focalY} onChange={(e) => setFocalY(e.target.value)} />
              </div>
              <div className="nx-field">
                <label htmlFor="med-cx">Recadrage X (px)</label>
                <input id="med-cx" value={cropX} onChange={(e) => setCropX(e.target.value)} />
              </div>
              <div className="nx-field">
                <label htmlFor="med-cy">Recadrage Y (px)</label>
                <input id="med-cy" value={cropY} onChange={(e) => setCropY(e.target.value)} />
              </div>
              <div className="nx-field">
                <label htmlFor="med-cw">Largeur (px)</label>
                <input id="med-cw" value={cropW} onChange={(e) => setCropW(e.target.value)} />
              </div>
              <div className="nx-field">
                <label htmlFor="med-ch">Hauteur (px)</label>
                <input id="med-ch" value={cropH} onChange={(e) => setCropH(e.target.value)} />
              </div>
            </div>
            <button type="submit" className="nx-btn nx-btn-amber">
              Téléverser le média
            </button>
          </form>
        )}

        <div className="nx-kpi-grid">
          {medias.map((m) => (
            <article key={m.id} className="nx-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <img
                src={m.url}
                alt={m.alt}
                style={{
                  width: '100%',
                  height: 150,
                  objectFit: 'cover',
                  objectPosition: `${m.focal_x * 100}% ${m.focal_y * 100}%`,
                  borderRadius: 10,
                }}
              />
              <strong>{m.titre || `Média #${m.id}`}</strong>
              <span style={{ fontSize: '0.84rem', color: '#64748b' }}>
                {m.alt} · {m.largeur}×{m.hauteur} px
              </span>
              {canEdit && (
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto' }}>
                  <button
                    type="button"
                    className="nx-btn nx-btn-sm"
                    onClick={async () => {
                      await updateAdminMedia(m.id, { focal_x: 0.5, focal_y: 0.5 });
                      charger();
                    }}
                  >
                    Recentrer
                  </button>
                  <button
                    type="button"
                    className="nx-btn nx-btn-sm nx-btn-danger"
                    onClick={async () => {
                      try {
                        await deleteAdminMedia(m.id);
                        charger();
                      } catch (err) {
                        setErreur((err as Error).message);
                      }
                    }}
                  >
                    Supprimer
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
