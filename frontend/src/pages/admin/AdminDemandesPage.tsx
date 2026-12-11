import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminPageHeader } from '../../components/AdminPageHeader';
import {
  exportAdminDemandesCsv,
  getAdminDemandes,
  type AdminDemande,
  type AdminDemandesResponse,
} from '../../lib/adminApi';
import { OPTIONS_PRESTATION } from '../../../components/devis/validation';

export function AdminDemandesPage() {
  const navigate = useNavigate();
  const [demandes, setDemandes] = useState<AdminDemande[]>([]);
  const [compteurs, setCompteurs] = useState<AdminDemandesResponse['compteurs_statuts']>({
    toutes: 0,
    nouvelle: 0,
    en_cours: 0,
    devis_envoye: 0,
    gagnee: 0,
    perdue: 0,
  });
  const [alertes, setAlertes] = useState({ nb_echecs: 0, nb_attente_prolongee: 0, delai_alerte_minutes: 5 });
  const [search, setSearch] = useState('');
  const [prestation, setPrestation] = useState('');
  const [statut, setStatut] = useState('');
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      getAdminDemandes({
        search: search || undefined,
        prestation: prestation || undefined,
        statut_commercial: statut || undefined,
      })
        .then((res) => {
          setDemandes(res.results);
          setCompteurs(res.compteurs_statuts);
          setAlertes(res.alertes);
        })
        .catch((e: Error) => setErreur(e.message));
    }, 150);
    return () => clearTimeout(timer);
  }, [search, prestation, statut]);

  const statutsPills = [
    { code: '', label: `Toutes (${compteurs.toutes})` },
    { code: 'nouvelle', label: `Nouvelle (${compteurs.nouvelle})` },
    { code: 'en_cours', label: `En cours (${compteurs.en_cours})` },
    { code: 'devis_envoye', label: `Devis envoyé (${compteurs.devis_envoye})` },
    { code: 'gagnee', label: `Gagnée (${compteurs.gagnee})` },
    { code: 'perdue', label: `Perdue (${compteurs.perdue})` },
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
            Exporter en CSV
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

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '1rem',
          }}
        >
          <div className="nx-field" style={{ margin: 0 }}>
            <label htmlFor="dem-search">Rechercher (nom, référence, texte)</label>
            <input
              id="dem-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="nx-field" style={{ margin: 0 }}>
            <label htmlFor="dem-prestation">Prestation</label>
            <select
              id="dem-prestation"
              value={prestation}
              onChange={(e) => setPrestation(e.target.value)}
            >
              <option value="">Toutes les prestations</option>
              {OPTIONS_PRESTATION.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="nx-pills-row">
          {statutsPills.map((p) => (
            <button
              key={p.code || 'all'}
              type="button"
              className={`nx-pill ${statut === p.code ? 'is-active' : ''}`}
              onClick={() => setStatut(p.code)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569' }}>
          {demandes.length} demande{demandes.length > 1 ? 's' : ''} affichée{demandes.length > 1 ? 's' : ''}
        </p>

        <div className="nx-card" style={{ padding: '0.5rem 1rem' }}>
          <div tabIndex={0} role="region" aria-label="Liste des demandes de devis" className="nx-table-wrap">
            <table className="nx-table">
              <thead>
                <tr>
                  <th>Référence</th>
                  <th>Nom</th>
                  <th>Prestation</th>
                  <th>Besoin</th>
                  <th>Statut</th>
                  <th>Date</th>
                  <th>Assignée à</th>
                </tr>
              </thead>
              <tbody>
                {demandes.length === 0 ? (
                  <tr>
                    <td colSpan={7}>Aucune demande trouvée.</td>
                  </tr>
                ) : (
                  demandes.map((d) => (
                    <tr
                      key={d.id}
                      className="is-clickable"
                      onClick={() => navigate(`/admin/demandes/${d.id}`)}
                    >
                      <th>{d.reference}</th>
                      <td data-label="Nom">{d.nom}</td>
                      <td data-label="Prestation">{d.prestation_libelle}</td>
                      <td data-label="Besoin" style={{ maxWidth: 260 }}>
                        {d.description.length > 85 ? `${d.description.slice(0, 85)}…` : d.description}
                      </td>
                      <td data-label="Statut">
                        <span className={`nx-badge nx-badge-${d.statut_commercial}`}>
                          {d.statut_commercial_libelle}
                        </span>
                      </td>
                      <td data-label="Date">
                        {new Date(d.created_at).toLocaleDateString('fr-FR', {
                          day: '2-digit',
                          month: 'short',
                        })}
                      </td>
                      <td data-label="Assignée à">{d.assignee_a_nom}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
