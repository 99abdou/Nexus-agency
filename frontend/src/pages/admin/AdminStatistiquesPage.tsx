import React, { useEffect, useState } from 'react';
import { AdminPageHeader } from '../../components/AdminPageHeader';
import { getAdminStatistiques, type AdminStatistiquesResponse } from '../../lib/adminApi';

export function AdminStatistiquesPage() {
  const [stats, setStats] = useState<AdminStatistiquesResponse | null>(null);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    getAdminStatistiques()
      .then(setStats)
      .catch((e: Error) => setErreur(e.message));
  }, []);

  return (
    <div>
      <AdminPageHeader kicker="MESURE D'AUDIENCE" title="Statistiques mensuelles" />

      <main className="nx-content">
        {erreur && <div className="nx-alert nx-alert-danger">{erreur}</div>}
        {stats && (
          <>
            <section className="nx-kpi-grid">
              <div className="nx-card">
                <p className="nx-kpi-label">FUSEAU HORAIRE</p>
                <p className="nx-kpi-val" style={{ fontSize: '1.35rem' }}>
                  {stats.fuseau_horaire}
                </p>
              </div>
              <div className="nx-card">
                <p className="nx-kpi-label">MESURE</p>
                <span className={`nx-badge ${stats.mesure_activee ? 'nx-badge-publie' : 'nx-badge-brouillon'}`}>
                  {stats.mesure_activee ? 'Activée' : 'Désactivée'}
                </span>
              </div>
              <div className="nx-card">
                <p className="nx-kpi-label">TOTAL DEMANDES EN BASE</p>
                <p className="nx-kpi-val">{stats.total_demandes_enregistrees}</p>
              </div>
            </section>

            <div className="nx-alert nx-alert-warn">
              <strong>Note importante :</strong> {stats.avertissement_whatsapp}
            </div>

            <section className="nx-card" style={{ padding: '0.5rem 1rem' }}>
              <div tabIndex={0} role="region" aria-label="Tableau mensuel" className="nx-table-wrap">
                <table className="nx-table">
                  <thead>
                    <tr>
                      <th>Mois</th>
                      <th>Vues expertises</th>
                      <th>Vues réalisations</th>
                      <th>Vues site</th>
                      <th>Demandes confirmées</th>
                      <th>Clics WhatsApp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.lignes_mensuelles.length === 0 ? (
                      <tr>
                        <td colSpan={6}>Aucun événement enregistré pour le moment.</td>
                      </tr>
                    ) : (
                      stats.lignes_mensuelles.map((ligne) => (
                        <tr key={ligne.mois}>
                          <th>{ligne.mois}</th>
                          <td data-label="Vues expertises">{ligne.vues_expertises}</td>
                          <td data-label="Vues réalisations">{ligne.vues_realisations}</td>
                          <td data-label="Vues site">{ligne.vues_site}</td>
                          <td data-label="Demandes confirmées">
                            <strong>{ligne.demandes_confirmees}</strong>
                          </td>
                          <td data-label="Clics WhatsApp">{ligne.clics_whatsapp}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
