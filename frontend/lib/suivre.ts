import type { CibleMesure, TypeEvenementMesure } from './types';
import { getApiBaseUrl } from './config';

/**
 * Enregistre un événement de suivi anonyme ('fiche_vue' ou 'clic_whatsapp').
 * Ne bloque jamais l'expérience utilisateur en cas d'erreur réseau.
 */
export async function suivre(
  type: TypeEvenementMesure,
  cible: CibleMesure = { cible_type: 'site' },
): Promise<void> {
  try {
    await fetch(`${getApiBaseUrl()}/mesure/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        type,
        cible_type: cible.cible_type,
        cible_slug: cible.cible_slug ?? '',
      }),
      keepalive: true,
    });
  } catch {
    // Silencieux côté visiteur : la mesure ne doit jamais casser la navigation
  }
}
