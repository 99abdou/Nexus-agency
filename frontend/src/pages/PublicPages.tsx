import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarCheck,
  Clapperboard,
  Clock,
  Gift,
  Layers,
  Layout,
  MapPin,
  Package,
  Palette,
  Printer,
  Search,
  Shirt,
  Signpost,
  Sparkles,
  Target,
  Tent,
  Truck,
  Video,
  Wand2,
  ZoomIn,
  type LucideIcon,
} from 'lucide-react';
import {
  LIVRABLES_ETAPES_PAR_EXPERTISE,
  type LivrableIconKey,
} from '../data/livrablesEtapes';
import FormulaireDevis from '../../components/devis/FormulaireDevis';
import { getApiBaseUrl } from '../../lib/config';
import {
  AnimatedCounter,
  ClientsMarquee,
  CopyButton,
  LightboxModal,
  MediaCover,
  Reveal,
  WhatsAppCta,
  pad2,
  useReglages,
  type LightboxImage,
} from '../components/SiteChrome';
import { NexusLogo3D } from '../components/NexusLogo3D';
import {
  CHIFFRES_CLES,
  COFFRETS_GALERIE,
  EXPERTISES_PROTOTYPE,
  MARQUEE_ITEMS,
  REALISATIONS_PROTOTYPE,
  type RealisationPrototype,
} from '../data/prototypeData';
import type { RealisationResume } from '../../lib/types';

const BESOINS = [
  {
    titre: 'Institution ou ONG',
    texte:
      'Évaluez notre capacité à décliner une campagne sur plusieurs supports et à organiser son déploiement partout au Sénégal.',
    to: '/realisations',
    cta: 'Voir les campagnes',
  },
  {
    titre: 'Entreprise ou marque',
    texte:
      'Identifiez une prestation, consultez une réalisation comparable et transmettez votre brief au pôle dédié.',
    to: '/expertises',
    cta: 'Parcourir les expertises',
  },
  {
    titre: 'Organisateur ou éditeur',
    texte:
      'Précisez un lieu, une échéance, un tirage Nexus One ou des quantités selon la nature de votre événement.',
    to: '/devis',
    cta: 'Préparer ma demande',
  },
];

function WorkCard({ item }: { item: RealisationResume | RealisationPrototype }) {
  const full = item as RealisationPrototype & { mission?: string; contexte?: string; visuels?: { media: RealisationPrototype['image_partage'] }[] };
  const coverMedia = item.image_partage || full.visuels?.[0]?.media || null;
  const badge = full.categorie_label || full.expertises?.[0]?.titre || (item.est_maquette ? 'Maquette' : 'Réalisation');
  const rightMeta = full.lieu || full.client || '';
  const summary = full.impact || full.mission || full.contexte || '';

  return (
    <Link className="nx-work-card" to={`/realisations/${item.slug}`}>
      <div className="nx-work-thumb">
        <MediaCover media={coverMedia} />
      </div>
      <div className="nx-work-body">
        <div className="nx-work-meta">
          <span className="nx-chip">{badge}</span>
          {rightMeta && <span className="nx-mono-tag" style={{ color: 'var(--nx-muted)' }}>{rightMeta}</span>}
        </div>
        <h3>{item.titre}</h3>
        {summary && <p className="nx-work-impact">{summary}</p>}
      </div>
    </Link>
  );
}

export function HomePage() {
  const reglages = useReglages();
  const heroRef = useRef<HTMLElement | null>(null);
  const studioPreviewRef = useRef<HTMLElement | null>(null);
  const [activeExpSlug, setActiveExpSlug] = useState(EXPERTISES_PROTOTYPE[0].slug);
  const [spotlight, setSpotlight] = useState({ x: 65, y: 35, active: false });
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.from('.nx-hero-cover-img', {
          scale: 1.09,
          opacity: 0.4,
          duration: 1.35,
          ease: 'power2.out',
        });

        gsap.to('.nx-hero-cover-img', {
          yPercent: 12,
          ease: 'none',
          scrollTrigger: {
            trigger: hero,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });

        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        tl.from('.nx-hero-copy > *', {
          y: 28,
          opacity: 0,
          duration: 0.72,
          stagger: 0.09,
          clearProps: 'transform,opacity',
        }).from(
          '.nx-hero-visual',
          {
            scale: 0.94,
            y: 18,
            duration: 0.75,
            clearProps: 'transform',
          },
          '-=0.55',
        );
      }, hero);
      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  useEffect(() => {
    const preview = studioPreviewRef.current;
    if (!preview) return;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          preview,
          { opacity: 0.35, y: 12 },
          { opacity: 1, y: 0, duration: 0.38, ease: 'power2.out', clearProps: 'transform,opacity' },
        );
      }, preview);
      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [activeExpSlug]);

  const activeExp =
    EXPERTISES_PROTOTYPE.find((e) => e.slug === activeExpSlug) ?? EXPERTISES_PROTOTYPE[0];
  const nexusOne = EXPERTISES_PROTOTYPE.find((e) => e.est_nexus_one);
  const [homeRealisations, setHomeRealisations] = useState<typeof REALISATIONS_PROTOTYPE>([]);

  useEffect(() => {
    const chargerHomeRealisations = () => {
      fetch(`${getApiBaseUrl()}/realisations/`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          const list = Array.isArray(data) ? data : data?.results;
          if (Array.isArray(list)) {
            setHomeRealisations(list);
          }
        })
        .catch(() => {});
    };

    chargerHomeRealisations();
    window.addEventListener('focus', chargerHomeRealisations);
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('nexus-realisations');
      bc.onmessage = () => chargerHomeRealisations();
    } catch {}

    return () => {
      window.removeEventListener('focus', chargerHomeRealisations);
      if (bc) bc.close();
    };
  }, []);

  const choisies = homeRealisations.slice(0, 3);

  const coffretsImages: LightboxImage[] = useMemo(
    () =>
      COFFRETS_GALERIE.map((c) => ({
        url: c.img,
        alt: `${c.titre} — ${c.tag}`,
        caption: `${c.titre} · Gamme ${c.tag} personnalisable par gravure laser ou marquage UV`,
      })),
    [],
  );

  const handleHeroPointer = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setSpotlight({ x, y, active: true });
  };

  return (
    <main id="contenu">
      {/* HERO 3D INTERACTIF */}
      <section
        ref={heroRef}
        className="nx-hero-stage"
        onPointerMove={handleHeroPointer}
        onPointerLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
      >
        <div className="nx-hero-cover" aria-hidden="true">
          <img
            className="nx-hero-cover-img"
            src="/media/hero-cover.jpg"
            alt=""
            loading="eager"
            fetchPriority="high"
          />
        </div>
        <div className="nx-hero-grid-bg" aria-hidden="true" />
        <div
          className="nx-hero-spotlight"
          aria-hidden="true"
          style={{
            left: `${spotlight.x}%`,
            top: `${spotlight.y}%`,
            opacity: spotlight.active ? 1 : 0.45,
          }}
        />

        <div className="nx-container nx-hero-layout">
          <div className="nx-hero-copy">
            <p className="nx-kicker">
              <span className="nx-kicker-dot" aria-hidden="true" />
              <span>Agence de communication 360° · Dakar, Sénégal</span>
            </p>
            <h1 className="nx-display">
              Nous concevons, produisons et{' '}
              <span className="nx-hero-accent">déployons vos campagnes.</span>
            </h1>
            <p className="nx-lead">{reglages.accueil.presentation}</p>
            <div className="nx-hero-actions">
              <Link className="nx-cta nx-cta-amber" to="/realisations">
                <span>Voir nos réalisations</span>
                <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
              <Link className="nx-cta nx-cta-ghost" to="/devis">
                <span>Demander un devis</span>
              </Link>
            </div>
            <div className="nx-hero-pills">
              <span className="nx-hero-pill">Conseil 360°</span>
              <span className="nx-hero-pill">Identité & Digital</span>
              <span className="nx-hero-pill">Impression Nexus One</span>
              <span className="nx-hero-pill">Objets & Textile</span>
              <span className="nx-hero-pill">Événementiel & Stands</span>
            </div>
          </div>

          <div className="nx-hero-visual">
            <NexusLogo3D />
          </div>
        </div>
      </section>

      {/* RUBAN MARQUEE */}
      <div className="nx-marquee" aria-hidden="true">
        <div className="nx-marquee-track">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((label, idx) => (
            <span className="nx-marquee-item" key={`${label}-${idx}`}>
              <span>{label}</span>
              <span className="nx-marquee-sep" />
            </span>
          ))}
        </div>
      </div>

      {/* 01 · L'AGENCE & CHIFFRES CLES */}
      <section className="nx-band nx-band-paper">
        <div className="nx-container">
          <Reveal>
            <p className="nx-section-index">01 · L’agence</p>
            <div className="nx-split nx-split-agence">
              <h2 className="nx-section-title">
                Une agence, toute la chaîne de communication.
              </h2>
              <div>
                <p className="nx-prose" style={{ marginBottom: '1rem' }}>
                  {reglages.agence.presentation}
                </p>
                <Link className="nx-link-arrow" to="/agence">
                  <span>Découvrir notre méthode et notre ancrage</span>
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </Reveal>

          <div className="nx-stats-grid">
            {CHIFFRES_CLES.map((stat, idx) => (
              <Reveal key={stat.label} delay={idx * 70} className="nx-stat-card">
                <AnimatedCounter
                  value={stat.valeur}
                  prefix={stat.prefixe}
                  suffix={stat.suffixe}
                />
                <p className="nx-stat-label">{stat.label}</p>
                <p className="nx-stat-detail">{stat.detail}</p>
              </Reveal>
            ))}
          </div>

          <Reveal delay={140}>
            <ClientsMarquee />
          </Reveal>
        </div>
      </section>

      {/* 02 · STUDIO INTERACTIF DES 6 EXPERTISES */}
      <section className="nx-band nx-band-dark">
        <div className="nx-container">
          <Reveal>
            <p className="nx-section-index">02 · Expertises</p>
            <div className="nx-split nx-split-agence">
              <h2 className="nx-section-title">Six pôles intégrés, un seul interlocuteur.</h2>
              <p className="nx-prose">
                Sélectionnez une discipline pour explorer les livrables, les délais indicatifs et un
                exemple de production réalisée par nos équipes.
              </p>
            </div>
          </Reveal>

          <div className="nx-studio-grid">
            <div className="nx-studio-list" role="tablist" aria-label="Pôles d'expertise NEXUS">
              {EXPERTISES_PROTOTYPE.map((exp, i) => {
                const isActive = exp.slug === activeExp.slug;
                return (
                  <button
                    key={exp.slug}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={['nx-studio-tab', isActive ? 'is-active' : ''].filter(Boolean).join(' ')}
                    onClick={() => setActiveExpSlug(exp.slug)}
                  >
                    <span className="nx-studio-num">{pad2(i + 1)}</span>
                    <span className="nx-studio-tab-title">
                      {exp.titre}
                    </span>
                    <ArrowRight size={17} aria-hidden="true" />
                  </button>
                );
              })}
            </div>

            <article ref={studioPreviewRef} className="nx-studio-preview" key={activeExp.slug} role="tabpanel">
              <div className="nx-studio-media">
                <MediaCover media={activeExp.visuel_principal} eager />
              </div>
              <div className="nx-studio-body">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="nx-chip">
                    {activeExp.est_nexus_one ? 'Pôle intégré Nexus One' : `Pôle ${pad2(activeExp.ordre)}`}
                  </span>
                  <span className="nx-mono-tag" style={{ color: 'rgba(255,255,255,0.72)', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Clock size={14} aria-hidden="true" />
                    {activeExp.delai_moyen}
                  </span>
                </div>
                <h3 style={{ margin: 0, fontFamily: 'var(--nx-font-display)', fontSize: '1.85rem' }}>
                  {activeExp.accroche}
                </h3>
                <p className="nx-prose">{activeExp.resume}</p>
                <ul className="nx-studio-bullets">
                  {activeExp.livrables.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
                <div className="nx-hero-actions" style={{ marginTop: '0.5rem' }}>
                  <Link className="nx-cta nx-cta-amber nx-cta-sm" to={`/devis?prestation=${activeExp.slug}`}>
                    <span>Chiffrer ce besoin</span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </Link>
                  <Link className="nx-cta nx-cta-outline-light nx-cta-sm" to={`/expertises/${activeExp.slug}`}>
                    <span>Voir la fiche complète</span>
                  </Link>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 03 · PAR BESOIN */}
      <section className="nx-band nx-band-white">
        <div className="nx-container">
          <Reveal>
            <p className="nx-section-index">03 · Par besoin</p>
            <h2 className="nx-section-title">Un parcours adapté à votre organisation.</h2>
          </Reveal>
          <div className="nx-cards-3">
            {BESOINS.map((b, idx) => (
              <Reveal key={b.titre} delay={idx * 90}>
                <Link className="nx-need" to={b.to}>
                  <span className="nx-chip">Parcours {pad2(idx + 1)}</span>
                  <h3>{b.titre}</h3>
                  <p>{b.texte}</p>
                  <span className="nx-link-arrow">
                    <span>{b.cta}</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 04 · REALISATIONS PHARES */}
      <section className="nx-band nx-band-paper">
        <div className="nx-container">
          <Reveal>
            <p className="nx-section-index">04 · Réalisations</p>
            <div className="nx-split nx-split-agence">
              <h2 className="nx-section-title">Projets déployés sur le terrain.</h2>
              <Link className="nx-link-arrow" to="/realisations">
                <span>Explorer toutes les réalisations ({homeRealisations.length})</span>
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </Reveal>

          <div className="nx-work-grid">
            {choisies.map((item, idx) => (
              <Reveal key={item.slug} delay={idx * 90}>
                <WorkCard item={item} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 05 · NEXUS ONE & COFFRETS VIP */}
      {nexusOne && (
        <section className="nx-band nx-band-dark">
          <div className="nx-container">
            <Reveal>
              <div className="nx-one-banner">
                <div>
                  <p className="nx-section-index" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                    <Printer size={15} aria-hidden="true" />
                    <span>Pôle impression rapide · Nexus One</span>
                  </p>
                  <h2 className="nx-section-title">
                    Offset Man Roland, grand format & finitions prestige.
                  </h2>
                  <p className="nx-prose" style={{ marginTop: '1rem' }}>
                    {nexusOne.resume}
                  </p>
                  <div className="nx-hero-actions">
                    <Link className="nx-cta nx-cta-amber" to={`/devis?prestation=${nexusOne.slug}`}>
                      <span>Préparer une demande de tirage</span>
                      <ArrowUpRight size={17} aria-hidden="true" />
                    </Link>
                    <Link className="nx-cta nx-cta-outline-light" to={`/expertises/${nexusOne.slug}`}>
                      <span>Découvrir Nexus One</span>
                    </Link>
                  </div>
                </div>

                <div className="nx-one-gallery">
                  <div className="nx-one-photo">
                    <img src="/media/imprimerie-man-roland.png" alt="Presse offset Man Roland" loading="lazy" />
                  </div>
                  <div className="nx-one-photo">
                    <img src="/media/imprimerie-sac-dore.png" alt="Sacs luxe finition dorée" loading="lazy" />
                  </div>
                  <div className="nx-one-photo">
                    <img src="/media/imprimerie-pliage.png" alt="Ligne de pliage et façonnage" loading="lazy" />
                  </div>
                  <div className="nx-one-photo">
                    <img src="/media/imprimerie-calendrier.png" alt="Calendriers institutionnels" loading="lazy" />
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal delay={120}>
              <div style={{ marginTop: '3.25rem' }}>
                <div className="nx-split nx-split-agence">
                  <div>
                    <p className="nx-section-index">Dotations & Coffrets VIP</p>
                    <h3 className="nx-section-title" style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.25rem)' }}>
                      Cliquez sur un modèle pour l’inspecter en détail.
                    </h3>
                  </div>
                  <Link className="nx-link-arrow" to="/devis?prestation=objets-publicitaires-textile">
                    <span>Commander des coffrets personnalisés</span>
                    <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                </div>

                <div className="nx-coffrets-rail">
                  {COFFRETS_GALERIE.map((c, idx) => (
                    <button
                      type="button"
                      key={c.titre}
                      className="nx-coffret-tile"
                      onClick={() => setLightboxIdx(idx)}
                      aria-label={`Voir ${c.titre} en plein écran`}
                    >
                      <img src={c.img} alt={c.titre} loading="lazy" />
                      <div className="nx-coffret-tile-meta">
                        <strong>{c.titre}</strong>
                        <span>Gamme {c.tag}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* CTA FINAL */}
      <section className="nx-band nx-band-paper">
        <div className="nx-container">
          <Reveal>
            <p className="nx-section-index">Un projet en tête ?</p>
            <div className="nx-split nx-split-cta">
              <h2 className="nx-section-title">Parlons de votre prochain déploiement.</h2>
              <div>
                <p className="nx-prose">
                  Décrivez votre besoin via le formulaire structuré (avec simulation de confirmation
                  instantanée) ou ouvrez directement un échange WhatsApp.
                </p>
                <div className="nx-hero-actions">
                  <Link className="nx-cta nx-cta-navy" to="/devis">
                    <span>Demander un devis</span>
                    <ArrowUpRight size={17} aria-hidden="true" />
                  </Link>
                  <WhatsAppCta reglages={reglages} className="nx-cta nx-cta-outline-dark" />
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <LightboxModal
        images={coffretsImages}
        index={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChangeIndex={(next) => setLightboxIdx(next)}
      />
    </main>
  );
}

export function AgencePage() {
  const reglages = useReglages();
  const etapes = reglages.agence.etapes_brief_livraison;

  return (
    <main id="contenu">
      <header className="nx-page-hero">
        <div className="nx-container">
          <p className="nx-kicker">
            <span className="nx-kicker-dot" aria-hidden="true" />
            <span>L’agence</span>
          </p>
          <h1 className="nx-display">{reglages.agence.signature}</h1>
          <p className="nx-lead">{reglages.agence.presentation}</p>
        </div>
      </header>

      <section className="nx-band nx-band-paper">
        <div className="nx-container">
          <Reveal>
            <p className="nx-section-index">01 · Ancrage au Sénégal</p>
            <div className="nx-split nx-split-agence">
              <h2 className="nx-section-title">Une équipe d’ici, pour des projets d’ici.</h2>
              <p className="nx-prose">{reglages.agence.ancrage_senegal}</p>
            </div>
            <ClientsMarquee compact />
          </Reveal>
        </div>
      </section>

      <section className="nx-band nx-band-white">
        <div className="nx-container">
          <Reveal>
            <p className="nx-section-index">02 · Notre méthode</p>
            <h2 className="nx-section-title">Du brief à la livraison sur site.</h2>
          </Reveal>
          <div className="nx-steps">
            {etapes.map((etape, i) => (
              <Reveal key={etape.titre} delay={i * 75} className="nx-step">
                <span className="nx-chip">Étape {pad2(i + 1)}</span>
                <strong>{etape.titre}</strong>
                <p>{etape.description}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="nx-band nx-band-dark">
        <div className="nx-container">
          <Reveal>
            <h2 className="nx-section-title">Parlons de votre prochain projet.</h2>
            <p className="nx-prose" style={{ marginTop: '0.85rem', maxWidth: '58ch' }}>
              Décrivez votre besoin, même si les quantités ne sont pas encore figées : nous vous
              aidons à cadrer le dispositif et les délais.
            </p>
            <div className="nx-hero-actions">
              <Link className="nx-cta nx-cta-amber" to="/devis">
                <span>Demander un devis</span>
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
              <Link className="nx-cta nx-cta-ghost" to="/realisations">
                <span>Voir nos réalisations</span>
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  );
}

export function ExpertisesPage() {
  const [expertises, setExpertises] = useState(EXPERTISES_PROTOTYPE);

  useEffect(() => {
    fetch(`${getApiBaseUrl()}/expertises/`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.results;
        if (Array.isArray(list) && list.length > 0) {
          setExpertises(
            list.map((apiExp) => {
              const fallback = EXPERTISES_PROTOTYPE.find((p) => p.slug === apiExp.slug);
              return {
                ...(fallback || {}),
                ...apiExp,
                visuel_principal: apiExp.visuel_principal || fallback?.visuel_principal,
                delai_moyen: apiExp.delai_moyen || fallback?.delai_moyen || 'Sur devis',
                accroche: apiExp.accroche || fallback?.accroche || apiExp.resume,
                points_cles: apiExp.points_cles || fallback?.points_cles || [],
              };
            }),
          );
        }
      })
      .catch(() => {});
  }, []);

  return (
    <main id="contenu">
      <header className="nx-page-hero">
        <div className="nx-container">
          <p className="nx-kicker">
            <span className="nx-kicker-dot" aria-hidden="true" />
            <span>Expertises</span>
          </p>
          <h1 className="nx-display">Six expertises, un seul interlocuteur.</h1>
          <p className="nx-lead">
            Conseil, création, impression Nexus One, audiovisuel, objets et événementiel : explorez
            chaque pôle, ses livrables et ses réalisations associées.
          </p>
        </div>
      </header>

      <section className="nx-band nx-band-paper">
        <div className="nx-container">
          <div className="nx-work-grid">
            {expertises.map((exp, i) => (
              <Reveal key={exp.slug} delay={i * 75}>
                <Link className="nx-work-card" to={`/expertises/${exp.slug}`}>
                  <div className="nx-work-thumb">
                    <MediaCover media={exp.visuel_principal} />
                  </div>
                  <div className="nx-work-body">
                    <div className="nx-work-meta">
                      <span className="nx-chip">Pôle {pad2(i + 1)}</span>
                      <span className="nx-mono-tag" style={{ color: 'var(--nx-muted)' }}>
                        {exp.delai_moyen}
                      </span>
                    </div>
                    <h3>{exp.titre}</h3>
                    <p className="nx-prose" style={{ fontSize: '0.92rem' }}>
                      {exp.resume}
                    </p>
                    <span className="nx-link-arrow" style={{ marginTop: 'auto', paddingTop: '0.5rem' }}>
                      <span>Explorer les livrables</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

const LIVRABLE_ICONS: Record<LivrableIconKey, LucideIcon> = {
  search: Search,
  target: Target,
  calendar: CalendarCheck,
  palette: Palette,
  book: BookOpen,
  layout: Layout,
  layers: Layers,
  printer: Printer,
  sparkles: Sparkles,
  clapperboard: Clapperboard,
  video: Video,
  wand: Wand2,
  gift: Gift,
  shirt: Shirt,
  package: Package,
  tent: Tent,
  signpost: Signpost,
  truck: Truck,
};

export function ExpertiseDetailPage() {
  const { slug = '' } = useParams();
  const reglages = useReglages();
  const [expertise, setExpertise] = useState(
    () => EXPERTISES_PROTOTYPE.find((e) => e.slug === slug) ?? null,
  );
  const [loading, setLoading] = useState(!expertise);

  useEffect(() => {
    const local = EXPERTISES_PROTOTYPE.find((e) => e.slug === slug) ?? null;
    setExpertise(local);
    setLoading(!local);
    fetch(`${getApiBaseUrl()}/expertises/${slug}/`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.slug) {
          setExpertise(data);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading && !expertise) {
    return (
      <main id="contenu" className="nx-page-hero">
        <div className="nx-container">
          <h1 className="nx-display">Chargement…</h1>
        </div>
      </main>
    );
  }

  if (!expertise) {
    return (
      <main id="contenu" className="nx-page-hero">
        <div className="nx-container">
          <h1 className="nx-display">Expertise introuvable.</h1>
          <div className="nx-hero-actions">
            <Link className="nx-cta nx-cta-amber" to="/expertises">
              Toutes les expertises
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const index = Math.max(0, EXPERTISES_PROTOTYPE.findIndex((e) => e.slug === expertise.slug));
  const associee = REALISATIONS_PROTOTYPE.find(
    (r) => r.slug === expertise.realisation_associee?.slug,
  );

  return (
    <main id="contenu">
      <header className="nx-page-hero">
        <div className="nx-container">
          <p className="nx-kicker">
            <span className="nx-kicker-dot" aria-hidden="true" />
            <span>
              Expertise {pad2(index + 1)} sur {pad2(EXPERTISES_PROTOTYPE.length)} · Délai indicatif :{' '}
              {expertise.delai_moyen}
            </span>
          </p>
          <h1 className="nx-display">{expertise.titre}</h1>
          <p className="nx-lead">{expertise.resume}</p>
          <div className="nx-hero-actions">
            <Link className="nx-cta nx-cta-amber" to={`/devis?prestation=${expertise.slug}`}>
              <span>Demander un devis pour ce pôle</span>
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
            <WhatsAppCta
              reglages={reglages}
              cible={{ cible_type: 'expertise', cible_slug: expertise.slug }}
            />
          </div>
        </div>
      </header>

      <section className="nx-band nx-band-white">
        <div className="nx-container">
          {(() => {
            const configEtapes = LIVRABLES_ETAPES_PAR_EXPERTISE[expertise.slug];
            if (!configEtapes) {
              return (
                <Reveal>
                  <p className="nx-section-index">Livrables possibles</p>
                  <h2 className="nx-section-title">{expertise.accroche}</h2>
                  <ul className="nx-livrables" style={{ marginTop: '1.75rem' }}>
                    {expertise.livrables.map((l) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
                </Reveal>
              );
            }
            return (
              <Reveal>
                <div className="nx-deliv-header">
                  <div>
                    <p className="nx-section-index">Livrables possibles</p>
                    <h2 className="nx-section-title">Ce que vous recevez</h2>
                  </div>
                  <p className="nx-deliv-intro">{configEtapes.intro}</p>
                </div>

                <div className="nx-deliv-grid">
                  {configEtapes.etapes.map((etape) => {
                    const IconComp = LIVRABLE_ICONS[etape.icon];
                    return (
                      <article
                        key={etape.num}
                        className={`nx-deliv-card ${etape.featured ? 'is-featured' : ''}`}
                      >
                        <div className="nx-deliv-card-top">
                          <span className="nx-deliv-icon" aria-hidden="true">
                            <IconComp size={20} />
                          </span>
                          <span className="nx-deliv-num" aria-hidden="true">
                            {etape.num}
                          </span>
                        </div>
                        <h3 className="nx-deliv-card-title">{etape.titre}</h3>
                        <p className="nx-deliv-card-desc">{etape.description}</p>
                        <hr className="nx-deliv-divider" />
                        <ul className="nx-deliv-list">
                          {etape.points.map((pt) => (
                            <li key={pt}>{pt}</li>
                          ))}
                        </ul>
                      </article>
                    );
                  })}
                </div>

                <div className="nx-deliv-callout">
                  <div>
                    <h3 className="nx-deliv-callout-title">
                      Un besoin qui ne rentre pas dans ces cases ?
                    </h3>
                    <p className="nx-deliv-callout-desc">
                      Décrivez-le nous, nous composons la mission avec vous.
                    </p>
                  </div>
                  <Link className="nx-cta nx-cta-amber" to={`/devis?prestation=${expertise.slug}`}>
                    <span>Demander un devis</span>
                    <ArrowUpRight size={17} aria-hidden="true" />
                  </Link>
                </div>
              </Reveal>
            );
          })()}

          {expertise.est_nexus_one && (
            <Reveal delay={90}>
              <div className="nx-one-banner" style={{ marginTop: '2.5rem', color: 'var(--nx-white)' }}>
                <div>
                  <p className="nx-section-index">Offre d’impression rapide</p>
                  <h3 className="nx-section-title">Nexus One Express</h3>
                  <p className="nx-prose" style={{ marginTop: '0.75rem' }}>
                    Besoin d’un tirage urgent ? Indiquez votre support, format, quantité et finition :
                    nos équipes calibrent la production sur presses offset ou numériques.
                  </p>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                  <Link className="nx-cta nx-cta-amber" to={`/devis?prestation=${expertise.slug}`}>
                    <span>Préparer une demande de tirage</span>
                    <ArrowUpRight size={17} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {associee && (
        <section className="nx-band nx-band-paper">
          <div className="nx-container">
            <Reveal>
              <p className="nx-section-index">Réalisation associée</p>
              <div className="nx-work-grid" style={{ gridTemplateColumns: 'minmax(0, 440px)' }}>
                <WorkCard item={associee} />
              </div>
            </Reveal>
          </div>
        </section>
      )}

      <section className="nx-band nx-band-dark">
        <div className="nx-container">
          <p className="nx-section-index">Autres pôles d’expertise</p>
          <div className="nx-studio-list" style={{ marginTop: '1.25rem' }}>
            {EXPERTISES_PROTOTYPE.map((e, i) => (
              <Link
                key={e.slug}
                to={`/expertises/${e.slug}`}
                className={['nx-studio-tab', e.slug === expertise.slug ? 'is-active' : '']
                  .filter(Boolean)
                  .join(' ')}
                style={{ textDecoration: 'none' }}
              >
                <span className="nx-studio-num">{pad2(i + 1)}</span>
                <span className="nx-studio-tab-title">{e.titre}</span>
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

export function RealisationsPage() {
  const [filtre, setFiltre] = useState('');
  const [items, setItems] = useState<typeof REALISATIONS_PROTOTYPE>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const chargerRealisations = () => {
      fetch(`${getApiBaseUrl()}/realisations/`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          const list = Array.isArray(data) ? data : data?.results;
          if (Array.isArray(list)) {
            setItems(list);
          }
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    };

    chargerRealisations();
    window.addEventListener('focus', chargerRealisations);

    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('nexus-realisations');
      bc.onmessage = () => chargerRealisations();
    } catch {}

    return () => {
      window.removeEventListener('focus', chargerRealisations);
      if (bc) bc.close();
    };
  }, []);

  const visible = filtre
    ? items.filter((r) => r.expertises.some((e) => e.slug === filtre))
    : items;

  return (
    <main id="contenu">
      <header className="nx-page-hero">
        <div className="nx-container">
          <p className="nx-kicker">
            <span className="nx-kicker-dot" aria-hidden="true" />
            <span>Réalisations</span>
          </p>
          <h1 className="nx-display">Ce que nous savons concevoir, produire et déployer.</h1>
          <p className="nx-lead">
            Filtrez par pôle d’expertise pour explorer les déploiements, impressions Nexus One,
            coffrets VIP et dispositifs événementiels.
          </p>
        </div>
      </header>

      <section className="nx-band nx-band-paper">
        <div className="nx-container">
          <div className="nx-filters" role="group" aria-label="Filtrer les réalisations par expertise">
            <button
              type="button"
              className={`nx-filter ${filtre === '' ? 'is-on' : ''}`}
              onClick={() => setFiltre('')}
            >
              Toutes ({items.length})
            </button>
            {EXPERTISES_PROTOTYPE.map((e) => (
              <button
                type="button"
                key={e.slug}
                className={`nx-filter ${filtre === e.slug ? 'is-on' : ''}`}
                onClick={() => setFiltre(e.slug)}
              >
                {e.titre}
              </button>
            ))}
          </div>

          <p className="nx-prose" style={{ marginBottom: '0.5rem' }}>
            {loading
              ? 'Chargement des réalisations…'
              : `${visible.length} réalisation${visible.length > 1 ? 's' : ''} affichée${visible.length > 1 ? 's' : ''}.`}
          </p>

          <div className="nx-work-grid">
            {visible.map((item, idx) => (
              <Reveal key={`${filtre}-${item.slug}`} delay={idx * 65}>
                <WorkCard item={item} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="nx-band nx-band-dark">
        <div className="nx-container">
          <Reveal>
            <h2 className="nx-section-title">Un projet comparable au vôtre ?</h2>
            <p className="nx-prose" style={{ marginTop: '0.85rem' }}>
              Ouvrez directement un brief prérempli depuis n’importe quelle étude de cas.
            </p>
            <div className="nx-hero-actions">
              <Link className="nx-cta nx-cta-amber" to="/devis">
                <span>Demander un devis</span>
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  );
}

export function RealisationDetailPage() {
  const { slug = '' } = useParams();
  const reglages = useReglages();
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [item, setItem] = useState(() => REALISATIONS_PROTOTYPE.find((r) => r.slug === slug) ?? null);
  const [loading, setLoading] = useState(!item);

  useEffect(() => {
    const local = REALISATIONS_PROTOTYPE.find((r) => r.slug === slug) ?? null;
    setItem(local);
    setLoading(!local);
    fetch(`${getApiBaseUrl()}/realisations/${slug}/`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.slug) {
          setItem(data);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading && !item) {
    return (
      <main id="contenu" className="nx-page-hero">
        <div className="nx-container">
          <h1 className="nx-display">Chargement…</h1>
        </div>
      </main>
    );
  }

  if (!item) {
    return (
      <main id="contenu" className="nx-page-hero">
        <div className="nx-container">
          <h1 className="nx-display">Réalisation introuvable.</h1>
          <div className="nx-hero-actions">
            <Link className="nx-cta nx-cta-amber" to="/realisations">
              Toutes les réalisations
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const expertises = item.expertises || [];
  const visuels = item.visuels || [];
  const livrables = item.livrables || [];
  const prestation = expertises[0]?.slug;
  const lightboxImages: LightboxImage[] = visuels.map((v) => ({
    url: v.media.url,
    alt: v.media.alt,
    caption: v.legende,
  }));

  return (
    <main id="contenu">
      <header className="nx-page-hero">
        <div className="nx-container">
          <p className="nx-kicker">
            <span className="nx-kicker-dot" aria-hidden="true" />
            <span>
              {item.categorie_label || expertises[0]?.titre || 'Réalisation'}
              {(item.annee || item.published_at) &&
                ` · ${item.annee || new Date(item.published_at as string).getFullYear()}`}
            </span>
          </p>
          <h1 className="nx-display">{item.titre}</h1>
          <div className="nx-hero-actions" style={{ marginTop: '1.25rem' }}>
            {expertises.map((e) => (
              <Link className="nx-pill-tag" key={e.slug} to={`/expertises/${e.slug}`}>
                {e.titre}
              </Link>
            ))}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', marginTop: '1.35rem', color: 'rgba(255,255,255,0.8)', fontSize: '0.92rem' }}>
            {item.autorisation_citation && item.client && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <Layers size={15} color="#f9a818" aria-hidden="true" />
                Client : {item.client}
              </span>
            )}
            {item.lieu && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <MapPin size={15} color="#f9a818" aria-hidden="true" />
                {item.lieu}
              </span>
            )}
          </div>
        </div>
      </header>

      <section className="nx-band nx-band-paper">
        <div className="nx-container">
          <p className="nx-section-index">Galerie du projet (cliquez pour agrandir)</p>
          <div className="nx-gallery">
            {visuels.map((v, idx) => (
              <figure
                className="nx-gallery-item"
                key={`${v.ordre}-${v.legende}`}
                onClick={() => setLightboxIdx(idx)}
                tabIndex={0}
                role="button"
                aria-label={`Agrandir : ${v.legende}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setLightboxIdx(idx);
                  }
                }}
              >
                <div style={{ position: 'relative' }}>
                  <MediaCover media={v.media} eager={idx === 0} />
                  <span
                    style={{
                      position: 'absolute',
                      right: '0.75rem',
                      bottom: '0.75rem',
                      width: 34,
                      height: 34,
                      borderRadius: '50%',
                      background: 'rgba(15,28,54,0.82)',
                      color: '#fff',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                    aria-hidden="true"
                  >
                    <ZoomIn size={16} />
                  </span>
                </div>
                {v.legende && <figcaption>{v.legende}</figcaption>}
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="nx-band nx-band-white">
        <div className="nx-container">
          <div className="nx-split nx-split-agence">
            <Reveal>
              <p className="nx-section-index">Contexte</p>
              <p className="nx-prose">{item.contexte}</p>
            </Reveal>
            <Reveal delay={90}>
              <p className="nx-section-index">Mission de NEXUS</p>
              <p className="nx-prose">{item.mission}</p>
            </Reveal>
          </div>

          {(livrables.length > 0 || item.credits) && (
            <Reveal delay={140}>
              {livrables.length > 0 && (
                <>
                  <p className="nx-section-index" style={{ marginTop: '2.5rem' }}>
                    Livrables réalisés
                  </p>
                  <ul className="nx-livrables">
                    {livrables.map((l) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
                </>
              )}
              {item.credits && (
                <p className="nx-prose" style={{ marginTop: '1.25rem', fontSize: '0.9rem' }}>
                  Crédits : {item.credits}
                </p>
              )}
            </Reveal>
          )}
        </div>
      </section>

      <section className="nx-band nx-band-paper">
        <div className="nx-container">
          <Reveal>
            <h2 className="nx-section-title">Un projet comparable au vôtre ?</h2>
            <p className="nx-prose" style={{ marginTop: '0.75rem' }}>
              Votre brief sera prérempli avec l’expertise principale de ce projet.
            </p>
            <div className="nx-hero-actions">
              <Link
                className="nx-cta nx-cta-navy"
                to={prestation ? `/devis?prestation=${prestation}` : '/devis'}
              >
                <span>Demander un projet similaire</span>
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
              <CopyButton text={typeof window !== 'undefined' ? window.location.href : ''} />
              <WhatsAppCta
                reglages={reglages}
                className="nx-cta nx-cta-outline-dark"
                cible={{ cible_type: 'realisation', cible_slug: item.slug }}
              />
            </div>
          </Reveal>
        </div>
      </section>

      <LightboxModal
        images={lightboxImages}
        index={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChangeIndex={(next) => setLightboxIdx(next)}
      />
    </main>
  );
}

export function DevisPage() {
  const reglages = useReglages();
  const [params] = useSearchParams();
  const [forcerExemple, setForcerExemple] = useState(params.get('exemple') === '1');

  return (
    <main id="contenu">
      <header className="nx-page-hero">
        <div className="nx-container">
          <p className="nx-kicker">
            <span className="nx-kicker-dot" aria-hidden="true" />
            <span>Contact et devis · Simulation prototype</span>
          </p>
          <h1 className="nx-display">Décrivez votre besoin, nous préparons votre devis.</h1>
          <p className="nx-lead">
            Une commande d’imprimerie urgente Nexus One ou un brief de campagne 360° : le
            formulaire s’adapte dynamiquement à votre prestation (aucun appel backend actif).
          </p>
        </div>
      </header>

      <section className="nx-band nx-band-paper">
        <div className="nx-container nx-contact">
          <div className="nx-form-card">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
                marginBottom: '1.35rem',
                paddingBottom: '1rem',
                borderBottom: '1px solid var(--nx-border-light)',
              }}
            >
              <span className="nx-chip">
                <Sparkles size={13} aria-hidden="true" />
                Simulation locale active
              </span>
              <button
                type="button"
                className="nx-filter"
                onClick={() => setForcerExemple(true)}
              >
                Préremplir un exemple (500 brochures A5)
              </button>
            </div>

            <FormulaireDevis
              exemplePreRempli={forcerExemple}
              texteConfidentialite={reglages.site.texte_confidentialite}
            />
          </div>

          <aside className="nx-aside-box">
            <h2>Écrire directement</h2>
            <p>
              Ouvrez WhatsApp avec un message prérempli, modifiable avant envoi, ou scannez le QR
              code depuis votre téléphone.
            </p>
            <pre>{reglages.site.message_whatsapp}</pre>
            <div className="nx-hero-actions" style={{ marginTop: '0.5rem' }}>
              <WhatsAppCta reglages={reglages} />
            </div>

            <div className="nx-qr-box">
              <img src="/media/whatsapp-qr.png" alt="QR Code WhatsApp NEXUS Agency" />
              <div>
                <strong style={{ display: 'block', fontSize: '0.92rem' }}>
                  Accès rapide WhatsApp
                </strong>
                <span style={{ fontSize: '0.82rem', color: 'var(--nx-muted)' }}>
                  {reglages.site.numero_whatsapp}
                </span>
              </div>
            </div>

            <p style={{ marginTop: '1.25rem' }}>
              Par e-mail :{' '}
              <a href={`mailto:${reglages.site.email_public}`} style={{ color: 'var(--nx-amber)' }}>
                {reglages.site.email_public}
              </a>
            </p>

            <h2 style={{ marginTop: '1.5rem' }}>Et après l’envoi ?</h2>
            <p>
              Une référence unique est générée immédiatement. Une fois les endpoints branchés, le
              dossier est routé vers l’équipe commerciale et vous recevez un retour chiffré sous 48h.
            </p>
          </aside>
        </div>
      </section>
    </main>
  );
}

export function PreviewPage() {
  const { type = '', slug = '' } = useParams();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const isExpertise = type === 'expertises' || type === 'expertise';

  const fallbackExpertise = isExpertise
    ? EXPERTISES_PROTOTYPE.find((e) => e.slug === slug) ?? EXPERTISES_PROTOTYPE[0]
    : null;
  const fallbackRealisation = !isExpertise
    ? REALISATIONS_PROTOTYPE.find((r) => r.slug === slug) ?? REALISATIONS_PROTOTYPE[0]
    : null;

  const [data, setData] = useState<{
    titre?: string;
    resume?: string;
    mission?: string;
    contexte?: string;
    livrables?: string | string[];
    client?: string;
    visuels?: { media: { url: string; alt?: string }; legende?: string }[];
  } | null>(fallbackExpertise || fallbackRealisation);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    const endpointType = isExpertise ? 'expertises' : 'realisations';
    const query = token ? `?token=${encodeURIComponent(token)}` : '';
    fetch(`${getApiBaseUrl()}/preview/${endpointType}/${slug}/${query}`)
      .then(async (res) => {
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.detail || 'Impossible de charger la prévisualisation.');
        }
        return res.json();
      })
      .then((json) => {
        if (json && json.titre) {
          setData(json);
          setErreur('');
        }
      })
      .catch((e: Error) => {
        if (token) setErreur(e.message);
      });
  }, [isExpertise, slug, token]);

  return (
    <main id="contenu">
      <header className="nx-page-hero">
        <div className="nx-container">
          <p className="nx-kicker">Prévisualisation</p>
          <h1 className="nx-display">{data?.titre || 'Prévisualisation'}</h1>
          <p className="nx-lead">{data?.resume || data?.mission || data?.contexte}</p>
        </div>
      </header>
      <section className="nx-band nx-band-paper">
        <div className="nx-container">
          {erreur && (
            <p style={{ color: '#b91c1c', marginBottom: '1rem', fontWeight: 600 }}>{erreur}</p>
          )}
          {data?.client && (
            <p style={{ marginBottom: '0.75rem' }}>
              <strong>Client :</strong> {data.client}
            </p>
          )}
          {data?.contexte && (
            <p style={{ marginBottom: '0.75rem' }}>
              <strong>Contexte :</strong> {data.contexte}
            </p>
          )}
          {data?.livrables && (
            <p style={{ marginBottom: '1.25rem' }}>
              <strong>Livrables :</strong>{' '}
              {Array.isArray(data.livrables) ? data.livrables.join(', ') : data.livrables}
            </p>
          )}
          {Array.isArray(data?.visuels) && data.visuels.length > 0 && (
            <div className="nx-work-grid" style={{ marginBottom: '1.5rem' }}>
              {data.visuels.map((v, idx) => (
                <div key={idx} className="nx-work-card" style={{ overflow: 'hidden' }}>
                  <div className="nx-work-thumb">
                    <img src={v.media.url} alt={v.media.alt || data.titre || ''} />
                  </div>
                  {v.legende && (
                    <div className="nx-work-body">
                      <p className="nx-prose" style={{ margin: 0 }}>{v.legende}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          <Link className="nx-cta nx-cta-navy" to="/">
            Retour à l’accueil
          </Link>
        </div>
      </section>
    </main>
  );
}
