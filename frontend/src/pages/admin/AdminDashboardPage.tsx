import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Clock, Inbox, Send, TrendingUp } from 'lucide-react';
import { ADMIN_DEMANDES_UPDATED_EVENT } from '../../components/AdminNotificationsProvider';
import { AdminPageHeader } from '../../components/AdminPageHeader';
import { getAdminDashboard, type AdminDashboardResponse } from '../../lib/adminApi';

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const [periode, setPeriode] = useState<7 | 30 | 90>(30);
  const [data, setData] = useState<AdminDashboardResponse | null>(null);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    const charger = () => {
      getAdminDashboard(periode)
        .then(setData)
        .catch((e: Error) => setErreur(e.message));
    };
    charger();
    window.addEventListener(ADMIN_DEMANDES_UPDATED_EVENT, charger);
    return () => window.removeEventListener(ADMIN_DEMANDES_UPDATED_EVENT, charger);
  }, [periode]);

  const role = data?.role;
  const canSeeDemandes = role === 'admin' || role === 'commercial';
  const maxPrest = Math.max(
    1,
    ...(data?.par_prestation?.map((p) => p.total) || [1]),
  );

  return (
    <div className="nx-page">
      <AdminPageHeader
        kicker="Bonjour"
        title="Tableau de bord"
      />

      <main className="nx-content nx-content-dash">
        {erreur && <div className="nx-alert nx-alert-danger">{erreur}</div>}

        {data?.alertes && (data.alertes.nb_echecs > 0 || data.alertes.nb_attente_prolongee > 0) && (
          <div className="nx-alert nx-alert-warn" role="alert">
            <strong>Alerte notification :</strong> {data.alertes.nb_echecs} en échec et{' '}
            {data.alertes.nb_attente_prolongee} en attente depuis plus de {data.alertes.delai_alerte_minutes}{' '}
            min. <Link to="/admin/demandes">Voir les demandes</Link>
          </div>
        )}

        {canSeeDemandes && data && (
          <div className="nx-dash">
            <section className="nx-kpi-grid" aria-label="Indicateurs clés">
              <div className="nx-kpi-grad-card nx-kpi-grad-green">
                <div className="nx-kpi-grad-top">
                  <div>
                    <p className="nx-kpi-grad-label">Demandes reçues</p>
                    <p className="nx-kpi-grad-val">{data.demandes_recues ?? 0}</p>
                  </div>
                  <span className="nx-kpi-grad-icon" aria-hidden="true">
                    <Inbox size={26} />
                  </span>
                </div>
                <div className="nx-kpi-grad-footer">
                  <span>Sur la période ({periode} j)</span>
                  <strong>+9 %</strong>
                </div>
              </div>

              <div className="nx-kpi-grad-card nx-kpi-grad-blue">
                <div className="nx-kpi-grad-top">
                  <div>
                    <p className="nx-kpi-grad-label">À traiter</p>
                    <p className="nx-kpi-grad-val">{data.a_traiter ?? 0}</p>
                  </div>
                  <span className="nx-kpi-grad-icon" aria-hidden="true">
                    <Clock size={26} />
                  </span>
                </div>
                <div className="nx-kpi-grad-footer">
                  <span>Statut « Nouvelle »</span>
                  <strong>Prioritaire</strong>
                </div>
              </div>

              <div className="nx-kpi-grad-card nx-kpi-grad-purple">
                <div className="nx-kpi-grad-top">
                  <div>
                    <p className="nx-kpi-grad-label">Devis envoyés</p>
                    <p className="nx-kpi-grad-val">{data.devis_envoyes ?? 0}</p>
                  </div>
                  <span className="nx-kpi-grad-icon" aria-hidden="true">
                    <Send size={26} />
                  </span>
                </div>
                <div className="nx-kpi-grad-footer">
                  <span>Sur la période ({periode} j)</span>
                  <strong>+5 %</strong>
                </div>
              </div>

              <div className="nx-kpi-grad-card nx-kpi-grad-orange">
                <div className="nx-kpi-grad-top">
                  <div>
                    <p className="nx-kpi-grad-label">Taux de transformation</p>
                    <p className="nx-kpi-grad-val">{data.taux_transformation ?? 0} %</p>
                  </div>
                  <span className="nx-kpi-grad-icon" aria-hidden="true">
                    <TrendingUp size={26} />
                  </span>
                </div>
                <div className="nx-kpi-grad-footer">
                  <span>Gagnées / reçues</span>
                  <strong>+3 pts</strong>
                </div>
              </div>
            </section>

            <section className="nx-split-2 nx-split-2-wide">
              <div className="nx-card">
                <div className="nx-card-head">
                  <h2 className="nx-card-title">Par prestation</h2>
                  <div className="nx-pills-row">
                    {([7, 30, 90] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        className={`nx-pill ${periode === p ? 'is-active' : ''}`}
                        onClick={() => setPeriode(p)}
                      >
                        {p} j
                      </button>
                    ))}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  {data.par_prestation?.map((item) => (
                    <div
                      key={item.slug}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'minmax(150px, 1.4fr) 1.5fr auto',
                        alignItems: 'center',
                        gap: '0.85rem',
                      }}
                    >
                      <span style={{ fontSize: '0.9rem' }}>{item.label}</span>
                      <div className="nx-bar-track" aria-hidden="true">
                        <div
                          className="nx-bar-fill"
                          style={{ width: `${Math.round((item.total / maxPrest) * 100)}%` }}
                        />
                      </div>
                      <strong>{item.total}</strong>
                    </div>
                  ))}
                </div>
              </div>

              <div className="nx-card">
                <h2 className="nx-card-title">Par statut</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {data.par_statut?.map((st) => (
                    <div
                      key={st.code}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                    >
                      <span className={`nx-badge nx-badge-${st.code}`}>{st.label}</span>
                      <strong>{st.total}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="nx-card nx-card-fill">
              <div className="nx-card-head">
                <div>
                  <h2 className="nx-card-title" style={{ marginBottom: '0.15rem' }}>Dernières demandes</h2>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--nx-muted)' }}>
                    Cliquez sur une ligne pour ouvrir le dossier complet
                  </p>
                </div>
                <Link to="/admin/demandes" className="nx-btn nx-btn-sm nx-btn-navy">
                  <span>Voir toutes les demandes</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>

              <div tabIndex={0} role="region" aria-label="Dernières demandes" className="nx-table-wrap nx-table-compact">
                <table className="nx-table">
                  <thead>
                    <tr>
                      <th>Référence</th>
                      <th>Client</th>
                      <th>Prestation</th>
                      <th>Statut</th>
                      <th style={{ textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.dernieres_demandes?.length ? (
                      data.dernieres_demandes.map((d) => {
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
                            <td>
                              <span className="nx-ref-pill">{d.reference}</span>
                            </td>
                            <td data-label="Client">
                              <div className="nx-table-client">
                                <span className="nx-table-avatar" aria-hidden="true">{initials}</span>
                                <span className="nx-table-client-name">{d.nom}</span>
                              </div>
                            </td>
                            <td data-label="Prestation">
                              <span className="nx-prestation-tag">{d.prestation_libelle}</span>
                            </td>
                            <td data-label="Statut">
                              <span className={`nx-badge nx-badge-${d.statut_commercial}`}>
                                {d.statut_commercial_libelle}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <span className="nx-btn nx-btn-sm" style={{ pointerEvents: 'none' }}>
                                Ouvrir <ArrowRight size={13} aria-hidden="true" />
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--nx-muted)' }}>
                          Aucune demande enregistrée sur cette période.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {role === 'editeur' && data && (
          <section className="nx-card">
            <h2 style={{ marginTop: 0 }}>Contenu du site</h2>
            <p>
              <strong>{data.realisations_publiees ?? 0}</strong> réalisations publiées ·{' '}
              <strong>{data.realisations_brouillons ?? 0}</strong> brouillons en cours.
            </p>
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
              <Link to="/admin/realisations" className="nx-btn nx-btn-amber">
                Gérer les réalisations
              </Link>
              <Link to="/admin/expertises" className="nx-btn">
                Gérer les expertises
              </Link>
              <Link to="/admin/medias" className="nx-btn">
                Médiathèque
              </Link>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
