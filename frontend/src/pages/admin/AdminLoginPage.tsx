import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { NexusLogo, NexusMark } from '../../components/NexusLogo';
import { loginAdmin } from '../../lib/auth';
import '../../styles/admin.css';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur('');
    setEnCours(true);
    try {
      await loginAdmin(email, password);
      navigate('/admin');
    } catch (err) {
      setErreur((err as Error).message);
    } finally {
      setEnCours(false);
    }
  };

  return (
    <div className="nx-login-root">
      <div className="nx-login-glow" aria-hidden="true" />
      <NexusMark className="nx-watermark nx-watermark-login" stroke="#F9A818" dots="#FFFFFF" />

      <header className="nx-login-brand">
        <NexusLogo variant="dark" size="md" showSlogan />
        <div>
          <p className="nx-login-kicker">Espace équipe</p>
          <h1 className="nx-login-hero">Pilotage simple des demandes et du site.</h1>
        </div>
      </header>

      <main className="nx-login-panel">
        <div className="nx-login-card">
          <h2>Connexion</h2>

          {erreur && (
            <div className="nx-alert nx-alert-danger" role="alert" style={{ marginBottom: '1rem' }}>
              {erreur}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="nx-field">
              <label htmlFor="admin-email">Adresse e-mail</label>
              <input
                id="admin-email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="nx-field">
              <label htmlFor="admin-password">Mot de passe</label>
              <div style={{ display: 'flex', gap: '0.45rem' }}>
                <input
                  id="admin-password"
                  name="password"
                  type={showPwd ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="nx-btn nx-btn-sm"
                  style={{ borderRadius: 10, borderColor: '#94a3b8' }}
                  aria-pressed={showPwd}
                  aria-label={showPwd ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  onClick={() => setShowPwd((v) => !v)}
                >
                  {showPwd ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="nx-btn nx-btn-amber"
              style={{ width: '100%', marginTop: '0.4rem' }}
              disabled={enCours}
            >
              {enCours ? 'Connexion…' : 'Se connecter'}
            </button>
          </form>

          <p className="nx-footer-note">
            5 essais max. Mot de passe oublié : un administrateur.
          </p>
        </div>
      </main>
    </div>
  );
}
