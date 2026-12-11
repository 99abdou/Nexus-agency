import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AdminPageHeader } from '../../components/AdminPageHeader';
import { getAdminDashboard, type AdminDashboardResponse } from '../../lib/adminApi';

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const [periode, setPeriode] = useState<7 | 30 | 90>(30);
  const [data, setData] = useState<AdminDashboardResponse | null>(null);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    getAdminDashboard(periode)
      .then(setData)
      .catch((e: Error) => setErreur(e.message));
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
        actions={
          canSeeDemandes ? (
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
          ) : undefined
        }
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
              <div className="nx-card">
                <p className="nx-kpi-label">DEMANDES REÇUES</p>
                <p className="nx-kpi-val">{data.demandes_recues ?? 0}</p>
                <p className="nx-kpi-sub">sur la période</p>
              </div>
              <div className="nx-card">
                <p className="nx-kpi-label">À TRAITER</p>
                <p className="nx-kpi-val" style={{ color: '#b45309' }}>
                  {data.a_traiter ?? 0}
                </p>
                <p className="nx-kpi-sub">statut « Nouvelle »</p>
              </div>
              <div className="nx-card">
                <p className="nx-kpi-label">DEVIS ENVOYÉS</p>
                <p className="nx-kpi-val">{data.devis_envoyes ?? 0}</p>
                <p className="nx-kpi-sub">sur la période</p>
              </div>
              <div className="nx-card">
                <p className="nx-kpi-label">TAUX DE TRANSFORMATION</p>
                <p className="nx-kpi-val" style={{ color: '#166534' }}>
                  {data.taux_transformation ?? 0} %
                </p>
                <p className="nx-kpi-sub">demandes gagnées / reçues</p>
              </div>
            </section>

            <section className="nx-split-2 nx-split-2-wide">
              <div className="nx-card">
                <h2 className="nx-card-title">Par prestation</h2>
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
                <h2>Dernières demandes</h2>
                <Link to="/admin/demandes" className="nx-btn nx-btn-sm">
                  Tout voir
                </Link>
              </div>

              <div tabIndex={0} role="region" aria-label="Dernières demandes" className="nx-table-wrap nx-table-compact">
                <table className="nx-table">
                  <thead>
                    <tr>
                      <th>Référence</th>
                      <th>Nom</th>
                      <th>Prestation</th>
                      <th>Statut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.dernieres_demandes?.length ? (
                      data.dernieres_demandes.map((d) => (
                        <tr
                          key={d.id}
                          className="is-clickable"
                          onClick={() => navigate(`/admin/demandes/${d.id}`)}
                        >
                          <th>{d.reference}</th>
                          <td data-label="Nom">{d.nom}</td>
                          <td data-label="Prestation">{d.prestation_libelle}</td>
                          <td data-label="Statut">
                            <span className={`nx-badge nx-badge-${d.statut_commercial}`}>
                              {d.statut_commercial_libelle}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4}>Aucune demande enregistrée.</td>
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
