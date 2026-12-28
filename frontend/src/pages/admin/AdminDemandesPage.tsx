import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, ChevronRight, Download, Eye, RefreshCw, Search, UserCheck } from 'lucide-react';
import { ADMIN_DEMANDES_UPDATED_EVENT } from '../../components/AdminNotificationsProvider';
import { AdminPageHeader } from '../../components/AdminPageHeader';
import {
  exportAdminDemandesCsv,
  getAdminDemandes,
  type AdminDemande,
  type AdminDemandesResponse,
} from '../../lib/adminApi';
import { OPTIONS_PRESTATION } from '../../../components/devis/validation';

function getEcheanceBadgeInfo(echeance: string): {
  label: string;
  variant: 'critique' | 'urgent' | 'court' | 'date' | 'normal';
  showCalendar: boolean;
} | null {
  const val = (echeance || '').trim();
  if (!val) return null;
  const lower = val.toLowerCase();
  if (lower.includes('très urgent') || lower.includes('tres urgent') || lower.includes('dans la journée')) {
    return { label: val, variant: 'critique', showCalendar: false };
  }
  if (lower.includes('urgent') || lower.includes('48h')) {
    return { label: val, variant: 'urgent', showCalendar: false };
  }
  if (lower.includes('sous 7 jours')) {
    return { label: val, variant: 'court', showCalendar: false };
  }
  if (lower.startsWith('échéance le') || lower.startsWith('echeance le')) {
    return { label: val, variant: 'date', showCalendar: true };
  }
  return { label: val, variant: 'normal', showCalendar: false };
}

export function AdminDemandesPage() {
  const navigate = useNavigate();
  const [demandes, setDemandes] = useState<AdminDemande[]>([]);
  const [compteurs, setCompteurs] = useState<AdminDemandesResponse['compteurs_statuts']>({
    toutes: 0,
    nouvelle: 0,
    en_cours: 0,
    en_attente: 0,
    a_reviser: 0,
    devis_envoye: 0,
    acceptee: 0,
    refusee: 0,
    cloturee: 0,
  });
  const [alertes, setAlertes] = useState({ nb_echecs: 0, nb_attente_prolongee: 0, delai_alerte_minutes: 5 });
  const [search, setSearch] = useState('');
  const [prestation, setPrestation] = useState('');
  const [statut, setStatut] = useState('');
  const [assigneeAMoi, setAssigneeAMoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const onNewDemande = () => setRefreshTick((v) => v + 1);
    window.addEventListener(ADMIN_DEMANDES_UPDATED_EVENT, onNewDemande);
    return () => window.removeEventListener(ADMIN_DEMANDES_UPDATED_EVENT, onNewDemande);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      getAdminDemandes({
        search: search || undefined,
        prestation: prestation || undefined,
        statut_commercial: statut || undefined,
        assignee_a: assigneeAMoi ? 'me' : undefined,
      })
        .then((res) => {
          setDemandes(res.results);
          setCompteurs(res.compteurs_statuts);
          setAlertes(res.alertes);
        })
        .catch((e: Error) => setErreur(e.message));
    }, 150);
    return () => clearTimeout(timer);
  }, [search, prestation, statut, assigneeAMoi, refreshTick]);

  const tabs = [
    { code: '', label: 'TOUTES', count: compteurs.toutes },
    { code: 'nouvelle', label: 'NOUVELLE', count: compteurs.nouvelle },
    { code: 'en_cours', label: 'EN COURS', count: compteurs.en_cours },
    { code: 'en_attente', label: 'EN ATTENTE', count: compteurs.en_attente },
    { code: 'a_reviser', label: 'À RÉVISER', count: compteurs.a_reviser },
    { code: 'devis_envoye', label: 'DEVIS ENVOYÉ', count: compteurs.devis_envoye },
    { code: 'acceptee', label: 'ACCEPTÉE', count: compteurs.acceptee },
    { code: 'refusee', label: 'REFUSÉE', count: compteurs.refusee },
    { code: 'cloturee', label: 'CLÔTURÉE', count: compteurs.cloturee },
  ];

  const workflowSteps = [
    { code: 'nouvelle', label: 'Nouvelle', dot: '#f59e0b' },
    { code: 'en_cours', label: 'En cours', dot: '#3b82f6' },
    { code: 'en_attente', label: 'En attente', dot: '#64748b' },
    { code: 'a_reviser', label: 'À réviser', dot: '#ec4899' },
    { code: 'devis_envoye', label: 'Devis envoyé', dot: '#8b5cf6' },
    { code: 'acceptee', label: 'Acceptée', dot: '#10b981' },
    { code: 'refusee', label: 'Refusée', dot: '#ef4444' },
    { code: 'cloturee', label: 'Clôturée', dot: '#0f172a' },
  ];

  return (
    <div>
      <AdminPageHeader
        kicker="SUIVI COMMERCIAL"
        title="Demandes de devis"
        actions={
          <button
            type="button"
            className="nx-btn nx-btn-sm"
            onClick={() => exportAdminDemandesCsv().catch((e: Error) => setErreur(e.message))}
          >
            <Download size={14} aria-hidden="true" />
            <span>Exporter CSV</span>
          </button>
        }
      />

      <main className="nx-content">
        {(alertes.nb_echecs > 0 || alertes.nb_attente_prolongee > 0) && (
          <div className="nx-alert nx-alert-warn" role="alert">
            <strong>Alerte notification e-mail :</strong> {alertes.nb_echecs} en échec et{' '}
            {alertes.nb_attente_prolongee} en attente depuis plus de {alertes.delai_alerte_minutes} min.
          </div>
        )}

        {erreur && <div className="nx-alert nx-alert-danger">{erreur}</div>}

        <div className="nx-dem-toolbar">
          <div className="nx-dem-tabs" role="tablist" aria-label="Filtrer par statut">
            {tabs.map((t) => (
              <button
                key={t.code || 'all'}
                type="button"
                role="tab"
                aria-selected={statut === t.code}
                className={`nx-dem-tab ${statut === t.code ? 'is-active' : ''}`}
                onClick={() => setStatut(t.code)}
              >
                <span>{t.label}</span>
                <span className="nx-dem-tab-count">{t.count}</span>
              </button>
            ))}
          </div>

          <div className="nx-dem-tools">
            <div className="nx-dem-search">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                aria-label="Rechercher par client, référence ou texte"
                placeholder="Rechercher client, référence…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              aria-label="Filtrer par prestation"
              value={prestation}
              onChange={(e) => setPrestation(e.target.value)}
              style={{
                padding: '0.46rem 0.75rem',
                border: '1px solid var(--nx-border)',
                borderRadius: 10,
                background: '#ffffff',
                fontSize: '0.84rem',
              }}
            >
              <option value="">Toutes les prestations</option>
              {OPTIONS_PRESTATION.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              className={`nx-btn nx-btn-sm nx-filter-mine ${assigneeAMoi ? 'is-active' : ''}`}
              aria-pressed={assigneeAMoi}
              onClick={() => setAssigneeAMoi((prev) => !prev)}
            >
              <UserCheck size={14} aria-hidden="true" />
              <span>Assignées à moi</span>
            </button>

            <button
              type="button"
              className="nx-btn nx-btn-sm"
              aria-label="Rafraîchir"
              title="Rafraîchir"
              onClick={() => setRefreshTick((v) => v + 1)}
            >
              <RefreshCw size={14} aria-hidden="true" />
            </button>
          </div>
        </div>

        <section className="nx-card">
          <div style={{ marginBottom: '0.85rem' }}>
            <h2 className="nx-card-title" style={{ marginBottom: '0.15rem' }}>
              Suivi des demandes &amp; devis
            </h2>
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--nx-muted)' }}>
              Gérez vos demandes entrantes, assignations et statuts commerciaux
            </p>
          </div>

          <div className="nx-dem-workflow" aria-label="Workflow commercial">
            <span className="nx-dem-wf-label">WORKFLOW</span>
            {workflowSteps.map((step, idx) => (
              <React.Fragment key={step.code}>
                <button
                  type="button"
                  className={`nx-dem-wf-step ${statut === step.code ? 'is-active' : ''}`}
                  onClick={() => setStatut(statut === step.code ? '' : step.code)}
                >
                  <span className="nx-dem-wf-dot" style={{ background: step.dot }} />
                  <span>{step.label}</span>
                </button>
                {idx < workflowSteps.length - 1 && (
                  <ChevronRight size={14} color="#94a3b8" aria-hidden="true" />
                )}
              </React.Fragment>
            ))}
          </div>

          <div tabIndex={0} role="region" aria-label="Liste des demandes de devis" className="nx-table-wrap">
            <table className="nx-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Date</th>
                  <th>Référence</th>
                  <th>Prestation</th>
                  <th>Urgence / Échéance</th>
                  <th>Statut</th>
                  <th>Assignée à</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {demandes.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: 'var(--nx-muted)' }}>
                      Aucune demande trouvée.
                    </td>
                  </tr>
                ) : (
                  demandes.map((d) => {
                    const initials = (d.nom || 'CL')
                      .split(/\s+/)
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((p) => p[0])
                      .join('')
                      .toUpperCase();
                    return (
                      <tr
                        key={d.id}
                        className="is-clickable"
                        onClick={() => navigate(`/admin/demandes/${d.id}`)}
                      >
                        <td data-label="Client">
                          <div className="nx-table-client">
                            <span className="nx-table-avatar" aria-hidden="true">{initials}</span>
                            <span className="nx-table-client-name">{d.nom}</span>
                          </div>
                        </td>
                        <td data-label="Date" style={{ fontSize: '0.84rem', color: '#475569' }}>
                          {new Date(d.created_at).toLocaleDateString('fr-FR')}
                        </td>
                        <td data-label="Référence">
                          <span className="nx-ref-pill">{d.reference}</span>
                        </td>
                        <td data-label="Prestation">
                          <span className="nx-prestation-tag">{d.prestation_libelle}</span>
                        </td>
                        <td data-label="Urgence / Échéance">
                          {(() => {
                            const info = getEcheanceBadgeInfo(d.echeance);
                            if (!info) {
                              return <span style={{ color: '#94a3b8', fontSize: '0.84rem' }}>—</span>;
                            }
                            return (
                              <span className={`nx-urg-badge nx-urg-${info.variant}`}>
                                {info.showCalendar && <Calendar size={12} aria-hidden="true" />}
                                <span>{info.label}</span>
                              </span>
                            );
                          })()}
                        </td>
                        <td data-label="Statut">
                          <span className={`nx-badge nx-badge-${d.statut_commercial}`}>
                            {d.statut_commercial_libelle}
                          </span>
                        </td>
                        <td data-label="Assignée à" style={{ fontSize: '0.84rem' }}>
                          {d.assignee_a_nom || 'Non assignée'}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <span className="nx-btn nx-btn-sm" style={{ pointerEvents: 'none' }}>
                            <Eye size={14} aria-hidden="true" />
                            <span>Ouvrir</span>
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="nx-dem-footer">
            <span>
              Affichage de <strong>{demandes.length}</strong> demande{demandes.length > 1 ? 's' : ''} sur{' '}
              <strong>{compteurs.toutes}</strong>
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}
