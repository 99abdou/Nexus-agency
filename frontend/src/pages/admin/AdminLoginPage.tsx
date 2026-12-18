import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { NexusLogo } from '../../components/NexusLogo';
import { loginAdmin } from '../../lib/auth';
import '../../styles/admin.css';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [remember, setRemember] = useState(true);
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
      <div
        className="nx-login-bg"
        style={{ backgroundImage: 'url(/media/hero-cover.jpg)' }}
        aria-hidden="true"
      />

      <header className="nx-login-brand">
        <div className="nx-login-topbar">
          <NexusLogo variant="dark" size="md" />
          <Link to="/" className="nx-login-top-back">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Retour au site</span>
          </Link>
        </div>

        <div className="nx-login-hero-block">
          <h1 className="nx-login-hero">Pilotez vos demandes. Déployez vos projets.</h1>
          <p className="nx-login-sub">
            Centralisez le suivi commercial, vos réalisations, vos expertises et la médiathèque
            depuis votre espace d&apos;administration NEXUS.
          </p>
          <div className="nx-login-dots" aria-hidden="true">
            <span className="nx-login-dot is-active" />
            <span className="nx-login-dot" />
            <span className="nx-login-dot" />
          </div>
        </div>
      </header>

      <main className="nx-login-panel">
        <div className="nx-login-card">
          <div className="nx-login-card-head">
            <h2>Bon retour !</h2>
            <p className="nx-login-card-desc">
              Connectez-vous pour accéder à votre espace d&apos;administration.
            </p>
          </div>

          {erreur && (
            <div className="nx-alert nx-alert-danger" role="alert" style={{ marginBottom: '1.15rem' }}>
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '0.1rem' }} aria-hidden="true" />
              <span>{erreur}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="nx-field">
              <label htmlFor="admin-email">E-mail</label>
              <input
                id="admin-email"
                name="email"
                type="email"
                autoComplete="username"
                placeholder="Saisissez votre e-mail"
                spellCheck={false}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="nx-field">
              <label htmlFor="admin-password">Mot de passe</label>
              <div className="nx-input-wrap has-right-btn">
                <input
                  id="admin-password"
                  name="password"
                  type={showPwd ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Saisissez votre mot de passe"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ paddingInlineStart: '0.8rem' }}
                />
                <button
                  type="button"
                  className="nx-input-eye-btn"
                  aria-pressed={showPwd}
                  aria-label={showPwd ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  onClick={() => setShowPwd((v) => !v)}
                >
                  {showPwd ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                </button>
              </div>
            </div>

            <div className="nx-login-row">
              <label className="nx-login-remember">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                <span>Se souvenir de moi</span>
              </label>
              <span className="nx-login-forgot">Mot de passe oublié ?</span>
            </div>

            <button
              type="submit"
              className="nx-login-submit"
              disabled={enCours}
            >
              {enCours ? 'Connexion…' : 'Se connecter'}
            </button>
          </form>

          <p className="nx-footer-note">
            5 essais max. Mot de passe oublié : contactez un administrateur.
          </p>
        </div>
      </main>
    </div>
  );
}
