import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, Menu, MessageCircle, Sparkles, X } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { CibleMesure, MediaPublic, ReglagesPublics } from '../../lib/types';

gsap.registerPlugin(ScrollTrigger);
import { CLIENTS_CONFIANCE, REGLAGES_PROTOTYPE } from '../data/prototypeData';
import { NexusLogo } from './NexusLogo';

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function useReglages(): ReglagesPublics {
  return REGLAGES_PROTOTYPE;
}

export function MediaCover({
  media,
  className = '',
  fallbackClassName = 'nx-media-fallback',
  eager = false,
}: {
  media?: MediaPublic | null;
  className?: string;
  fallbackClassName?: string;
  eager?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);

  if (!media?.url) {
    return <div className={[fallbackClassName, className].filter(Boolean).join(' ')} aria-hidden="true" />;
  }

  const posX = `${Math.round((media.focal_x ?? 0.5) * 100)}%`;
  const posY = `${Math.round((media.focal_y ?? 0.5) * 100)}%`;

  return (
    <img
      src={media.url}
      alt={media.alt || ''}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onLoad={() => setLoaded(true)}
      className={['nx-media-img', loaded ? 'is-loaded' : '', className].filter(Boolean).join(' ')}
      style={{ objectPosition: `${posX} ${posY}` }}
    />
  );
}

export function WhatsAppCta({
  reglages,
  className = 'nx-cta nx-cta-outline-light',
  label = 'Écrire sur WhatsApp',
  cible: _cible,
}: {
  reglages?: ReglagesPublics | null;
  className?: string;
  label?: string;
  cible?: CibleMesure;
}) {
  const phone = (reglages?.site.numero_whatsapp || '+221 77 000 00 00').replace(/\D/g, '');
  const message = encodeURIComponent(
    reglages?.site.message_whatsapp ||
      'Bonjour NEXUS Agency, je souhaite échanger au sujet d’un projet.',
  );
  const href = `https://wa.me/${phone || '221770000000'}?text=${message}`;

  return (
    <a
      className={className}
      href={href}
      target="_blank"
      rel="noreferrer"
      title="Ouvrir WhatsApp (démo sans suivi API)"
    >
      <MessageCircle size={17} aria-hidden="true" />
      <span>{label}</span>
    </a>
  );
}

export function Reveal({
  children,
  className = '',
  delay = 0,
  as: Tag = 'div',
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  as?: 'div' | 'section' | 'article' | 'header';
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.from(el, {
          y: 26,
          opacity: 0,
          duration: 0.7,
          delay: delay / 1000,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 88%',
            once: true,
          },
        });
      }, el);
      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [delay]);

  return (
    <Tag ref={ref as React.RefObject<never>} className={className}>
      {children}
    </Tag>
  );
}

export function AnimatedCounter({
  value,
  prefix = '',
  suffix = '',
  duration = 1200,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      setDisplay(0);
      const state = { val: 0 };
      const ctx = gsap.context(() => {
        gsap.to(state, {
          val: value,
          duration: duration / 1000,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 88%',
            once: true,
          },
          onUpdate: () => {
            setDisplay(Math.round(state.val));
          },
        });
      }, el);
      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [value, duration]);

  return (
    <span ref={ref} className="nx-counter-value">
      {prefix}
      {display}
      {suffix}
    </span>
  );
}

export function ScrollProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div className="nx-scroll-track" aria-hidden="true">
      <div className="nx-scroll-fill" style={{ transform: `scaleX(${progress})` }} />
    </div>
  );
}

export interface LightboxImage {
  url: string;
  alt: string;
  caption?: string;
}

export function LightboxModal({
  images,
  index,
  onClose,
  onChangeIndex,
}: {
  images: LightboxImage[];
  index: number | null;
  onClose: () => void;
  onChangeIndex: (next: number) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const current = index !== null ? images[index] : null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (index !== null && !dialog.open) {
      dialog.showModal();
    } else if (index === null && dialog.open) {
      dialog.close();
    }
  }, [index]);

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && images.length > 1) {
        onChangeIndex((index + 1) % images.length);
      } else if (e.key === 'ArrowLeft' && images.length > 1) {
        onChangeIndex((index - 1 + images.length) % images.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, images.length, onChangeIndex]);

  return (
    <dialog
      ref={dialogRef}
      className="nx-lightbox"
      aria-label="Aperçu visuel plein écran"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      {current && index !== null && (
        <div className="nx-lightbox-inner">
          <header className="nx-lightbox-bar">
            <span className="nx-mono-tag">
              {pad2(index + 1)} / {pad2(images.length)}
            </span>
            <button
              type="button"
              className="nx-lightbox-close"
              onClick={onClose}
              aria-label="Fermer l'aperçu"
            >
              <X size={20} />
            </button>
          </header>

          <div className="nx-lightbox-stage">
            {images.length > 1 && (
              <button
                type="button"
                className="nx-lightbox-nav nx-lightbox-prev"
                onClick={() => onChangeIndex((index - 1 + images.length) % images.length)}
                aria-label="Image précédente"
              >
                <ChevronLeft size={22} />
              </button>
            )}
            <img src={current.url} alt={current.alt} className="nx-lightbox-img" />
            {images.length > 1 && (
              <button
                type="button"
                className="nx-lightbox-nav nx-lightbox-next"
                onClick={() => onChangeIndex((index + 1) % images.length)}
                aria-label="Image suivante"
              >
                <ChevronRight size={22} />
              </button>
            )}
          </div>

          {current.caption && <p className="nx-lightbox-caption">{current.caption}</p>}
        </div>
      )}
    </dialog>
  );
}

export function CopyButton({ text, label = 'Copier le lien' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      /* ignore */
    }
  };

  return (
    <button type="button" className="nx-cta nx-cta-outline-dark" onClick={handleCopy}>
      {copied ? <Check size={16} aria-hidden="true" /> : null}
      <span>{copied ? 'Lien copié' : label}</span>
    </button>
  );
}

export function ClientsMarquee({ compact = false }: { compact?: boolean }) {
  const row1 = CLIENTS_CONFIANCE.slice(0, 10);
  const row2 = CLIENTS_CONFIANCE.slice(10);

  return (
    <div className={['nx-clients-showcase', compact ? 'is-compact' : ''].filter(Boolean).join(' ')}>
      <div className="nx-clients-head">
        <p className="nx-section-index">Références</p>
        <h3 className="nx-clients-title">Ils nous ont fait confiance</h3>
      </div>

      <div className="nx-clients-marquee" aria-label="Organisations et marques clientes de NEXUS Agency">
        <div className="nx-clients-track">
          {[...row1, ...row1].map((client, idx) => (
            <div className="nx-client-card" key={`r1-${client.nom}-${idx}`} title={client.nom}>
              <img src={client.logo} alt={client.nom} loading="lazy" />
            </div>
          ))}
        </div>

        <div className="nx-clients-track nx-clients-track-reverse">
          {[...row2, ...row2].map((client, idx) => (
            <div className="nx-client-card" key={`r2-${client.nom}-${idx}`} title={client.nom}>
              <img src={client.logo} alt={client.nom} loading="lazy" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const NAV_LINKS = [
  { to: '/', label: 'Accueil', end: true },
  { to: '/agence', label: 'L’agence' },
  { to: '/expertises', label: 'Expertises' },
  { to: '/realisations', label: 'Réalisations' },
];

export function PublicNavbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={['nx-nav-shell', scrolled ? 'is-scrolled' : ''].filter(Boolean).join(' ')}>
      <div className="nx-nav-inner">
        <Link to="/" className="nx-nav-brand" aria-label="Accueil NEXUS Agency">
          <NexusLogo variant="dark" size="sm" />
        </Link>

        <nav className="nx-nav-links" aria-label="Navigation principale">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                ['nx-nav-link', isActive ? 'is-active' : ''].filter(Boolean).join(' ')
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="nx-nav-actions">
          <span className="nx-proto-pill" title="Interface prototype sans appels API backend">
            <Sparkles size={13} aria-hidden="true" />
            <span>Prototype UI</span>
          </span>
          <Link to="/devis" className="nx-cta nx-cta-amber nx-cta-sm">
            <span>Demander un devis</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
          <button
            type="button"
            className="nx-burger"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="nx-mobile-drawer" role="dialog" aria-label="Menu mobile">
          <nav className="nx-mobile-nav">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  ['nx-mobile-link', isActive ? 'is-active' : ''].filter(Boolean).join(' ')
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link to="/devis" className="nx-cta nx-cta-amber" style={{ marginTop: '0.75rem' }}>
              <span>Demander un devis</span>
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="nx-footer">
      <div className="nx-container nx-footer-grid">
        <div className="nx-footer-brand">
          <NexusLogo variant="dark" size="md" showSlogan />
          <p className="nx-footer-desc">
            Agence sénégalaise de communication 360° — Conseil, création, impression Nexus One,
            audiovisuel, objets publicitaires et événementiel.
          </p>
        </div>

        <div>
          <p className="nx-footer-heading">Navigation</p>
          <ul className="nx-footer-list">
            <li>
              <Link to="/">Accueil</Link>
            </li>
            <li>
              <Link to="/agence">L’agence</Link>
            </li>
            <li>
              <Link to="/expertises">Nos 6 expertises</Link>
            </li>
            <li>
              <Link to="/realisations">Réalisations</Link>
            </li>
            <li>
              <Link to="/devis">Demander un devis</Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="nx-footer-heading">Pôles d’expertise</p>
          <ul className="nx-footer-list">
            <li>
              <Link to="/expertises/conseil-campagnes-360">Conseil & campagnes 360°</Link>
            </li>
            <li>
              <Link to="/expertises/creation-graphique-identite">Création graphique</Link>
            </li>
            <li>
              <Link to="/expertises/impression-edition">Impression Nexus One</Link>
            </li>
            <li>
              <Link to="/expertises/objets-publicitaires-textile">Objets & textile</Link>
            </li>
            <li>
              <Link to="/expertises/evenementiel-stands-signaletique">Événementiel & stands</Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="nx-footer-heading">Présence & contact</p>
          <ul className="nx-footer-list nx-footer-meta">
            <li>Dakar, Sénégal · Déploiement 14 régions</li>
            <li>contact@nexus-agency.sn</li>
            <li>+221 77 000 00 00</li>
          </ul>
          <div style={{ marginTop: '1rem' }}>
            <WhatsAppCta reglages={REGLAGES_PROTOTYPE} className="nx-cta nx-cta-outline-light nx-cta-sm" />
          </div>
        </div>
      </div>

      <div className="nx-container nx-footer-bottom">
        <span>© {new Date().getFullYear()} NEXUS Agency — We create and connect.</span>
        <span className="nx-mono-tag">PROTOTYPE FRONTEND · ENDPOINTS NON BRANCHÉS</span>
      </div>
    </footer>
  );
}
